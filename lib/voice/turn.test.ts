// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { VoiceEvent } from "./catalog";
import { bounds, pickEvents, research, selectEvents, calendarSelection, turnSchema } from "./turn";

const now = new Date("2026-12-18T18:30:00Z"); // Saturday, 01:30 in Đà Lạt
const event = (startsAt: string, endsAt: string | null = null): VoiceEvent => ({
  startsAt, endsAt, id: "b657e424-681f-41fb-bc69-3071f8fb98c1", slug: "live-music",
  title: "Live music", originalTitle: "Nhạc sống", venue: "House", category: "performance",
});
const tonight = { window: "tonight", topic: "music", picks: [0] } as const;

describe("voice time windows", () => {
  it("keeps the preceding evening until 04:00 ICT while calendar days turn over at midnight", () => {
    expect(bounds("tonight", now)).toEqual({
      start: new Date("2026-12-18T10:00Z"), end: new Date("2026-12-18T21:00Z"),
    });
    expect(bounds("tonight", new Date("2026-12-18T21:00Z"))?.start).toEqual(new Date("2026-12-19T10:00Z"));
    expect(bounds("today", now)).toEqual({
      start: new Date("2026-12-18T17:00Z"), end: new Date("2026-12-19T17:00Z"),
    });
    expect(bounds("tomorrow", now)).toEqual({
      start: new Date("2026-12-19T17:00Z"), end: new Date("2026-12-20T17:00Z"),
    });
    expect(bounds("weekend", now)?.start).toEqual(bounds("today", now)?.start);
    expect(bounds("week", now)?.end).toEqual(new Date("2026-12-25T18:30Z"));
  });

  it("resolves only unique, in-window picks in rank order and caps local results at three", () => {
    const long = event("2026-12-18T02:00Z", "2026-12-20T02:00Z");
    const live = event("2026-12-18T17:30Z");
    const soon = event("2026-12-18T19:00Z");
    const late = event("2026-12-18T20:59Z");
    const catalog = [
      long, live, soon, late,
      event("2026-12-18T14:30Z"), // inferred end exactly now
      event("2026-12-18T15:00Z", now.toISOString()),
      event("2026-12-18T21:00Z"), // 04:00 ICT, exclusive end
      event("2026-12-18T20:00Z"),
    ];
    expect(pickEvents(catalog, { ...tonight, picks: [0, 4, 5, 6, 56, 2, 2, 1, 3, 7] }, now))
      .toEqual([soon, live, late]);
    expect(pickEvents(catalog, { window: "now", topic: "events", picks: [0, 1, 2] }, now)).toEqual([long, live]);
    expect(pickEvents(catalog, { window: "other", topic: "events", picks: [0] }, now)).toEqual([]);
  });

  it("limits instant calendar recommendations to the generic tonight question in the active language", () => {
    const example = "Qu’est-ce qu’il y a ce soir ?";
    for (const text of [example, "Hey, what's going on tonight?", "Tối nay có gì?"]) {
      expect(calendarSelection({ locale: "fr", question: text, history: [] }, example, [event(""), event("")])).toMatchObject({ window: "tonight", picks: [0, 1] });
    }
    for (const text of ["Any jazz tonight?", "What about tomorrow?", "Only the second one"]) {
      expect(calendarSelection({ locale: "fr", question: text, history: [] }, example, [event(""), event("")])).toBeNull();
    }
  });

  it("resolves only an explicit first result against the latest public list", () => {
    const first = event("2027-01-01T13:00Z");
    const another = { ...first, id: "35f83e34-975d-4484-8f13-c86d7b609712" };
    const history = [{ question: "Tonight?", ids: [first.id, another.id] }];
    const pick = (question: string, catalog = [another, first]) =>
      calendarSelection({ locale: "en", question, history }, "Tonight?", catalog);
    expect(pick("Where’s the first one?")).toMatchObject({ detail: "place", picks: [1] });
    expect(pick("Sự kiện đầu tiên ở đâu vậy?")).toMatchObject({ detail: "place", picks: [1] });
    expect(pick("When does the first one start?")).toMatchObject({ detail: "time", picks: [1] });
    expect(pick("Where’s the first one?", [another])).toMatchObject({ picks: [] });
    for (const q of ["Tonight?", "Where is it?", "Where is the second one?", "Where is the first one tomorrow?"]) {
      expect(pick(q)).toBeNull();
    }
  });
});

describe("voice turn schema", () => {
  const query = { locale: "en", question: "Tonight?" };
  const previous = { question: "Which ones?", ids: [] };
  it("rejects unbounded, unsupported or client-provided discovery fields", () => {
    expect(turnSchema.parse(query)).toEqual({ ...query, history: [] });
    for (const invalid of [
      { locale: "invalid" }, { question: "   " }, { question: "x".repeat(281) },
      { history: [previous, previous, previous] }, { history: [{ ...previous, ids: ["untrusted"] }] },
      { history: [{ ...previous, ids: Array(4).fill(event("").id) }] },
      { history: [{ ...previous, action: "publish" }] }, { urls: ["https://caller.invalid"] },
      { task: "discover" }, { picks: [0] }, { id: event("").id },
    ]) expect(turnSchema.safeParse({ ...query, ...invalid }).success).toBe(false);
  });

  it("rejects freeform answers, unknown topics, non-index picks and oversized model replies", async () => {
    for (const invalid of [
      { answer: "Invented show" }, { topic: "https://caller.invalid" }, { window: "next year" },
      { picks: [-1] }, { picks: [1.5] }, { picks: [event("").id] }, { picks: [0, 1, 2, 3] },
    ]) {
      await expect(selectEvents(async () => ({ ...tonight, ...invalid }), turnSchema.parse(query),
        [], now, new AbortController().signal)).rejects.toThrow();
    }
  });

  it("does no web search for immediate or out-of-scope requests", async () => {
    const call = vi.fn();
    for (const window of ["now", "other"] as const) {
      await research(call, { window, topic: "events", picks: [] }, now);
    }
    expect(call).not.toHaveBeenCalled();
  });
});
