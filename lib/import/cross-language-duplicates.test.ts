import { describe, expect, it, vi } from "vitest";

vi.mock("./utils", async () => {
  const actual = await vi.importActual<typeof import("./utils")>("./utils");
  return {
    ...actual,
    downloadAndUploadImage: vi.fn(async () => "https://cdn.dalat.app/event-media/x.jpg"),
    findVerifiedOrganizer: vi.fn(async () => null),
  };
});
vi.mock("@/lib/event-translation", () => ({
  schedulePublishedEventTranslation: vi.fn(),
}));
vi.mock("@/lib/translations", () => ({
  triggerTranslationServer: vi.fn(async () => ({ ok: true, localesWritten: 0 })),
}));
vi.mock("./safe-url", async () => {
  const actual = await vi.importActual<typeof import("./safe-url")>("./safe-url");
  return { ...actual, isSafePublicHttpUrl: vi.fn(async () => true) };
});

import {
  crossLanguageDuplicateMatch,
  duplicateArtistTokens,
} from "./duplicate-key";
import { evaluateReviewEvent, type ReviewEventSnapshot } from "./review-gate";
import { ingestScoutEvent } from "./scout-ingest";
import { scoutIngestSchema } from "./scout-schema";

const oldEvent = {
  id: "f9a64d3f-9780-4648-9609-8d11b70f257e",
  slug: "anh-tu-lyly-tai-lululola-show-02012027",
  title: "Anh Tú & LyLy tại Lululola Show | 02/01/2027",
  starts_at: "2027-01-02T10:00:00Z",
  ends_at: "2027-01-02T12:00:00Z",
  venue_id: null as string | null,
  location_name: "Lululola Coffee+",
  status: "published",
  created_at: "2026-12-12T10:55:56Z",
  external_chat_url: "https://www.ticketgo.vn/event/ve-anh-tu-lyly-lululola-da-lat-02-01-2027",
  source_metadata: {
    source_url: "https://www.ticketgo.vn/event/ve-anh-tu-lyly-lululola-da-lat-02-01-2027",
  } as Record<string, unknown>,
};

const newEvent = {
  ...oldEvent,
  id: "de9ab23b-aad4-4513-ac62-d724442f4f80",
  slug: "anh-tu-lyly-live-show-in-da-lat-02012027",
  title: "Anh Tú & LyLy Live Show in Da Lat | 02/01/2027",
  ends_at: "2027-01-02T12:30:00Z",
  status: "draft",
  created_at: "2026-12-23T10:57:25Z",
  external_chat_url: "https://lululolashow.com/show/2027-01-02-ns",
  source_metadata: {
    source_url: "https://lululolashow.com/show/2027-01-02-ns",
  } as Record<string, unknown>,
};

const now = new Date("2026-12-23T11:00:00Z");

type Row = typeof oldEvent;

function database(rows: Row[] = [oldEvent], discovery: Array<{ event_id: string; source_ref: string }> = []) {
  const writes: Array<{ table: string; operation: string; row: Record<string, unknown> }> = [];
  const from = vi.fn((table: string) => {
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];
    let operation: "read" | "insert" | "update" = "read";
    let written: Record<string, unknown> = {};
    const builder: Record<string, unknown> = {};
    const chain = () => builder;

    function result() {
      if (operation !== "read") {
        if (table === "events" && operation === "insert") {
          return { data: { id: newEvent.id, slug: newEvent.slug }, error: null };
        }
        return { data: Array.isArray(written) ? written : written, error: null };
      }
      let data: Array<Record<string, unknown>> =
        table === "events"
          ? (rows as unknown as Array<Record<string, unknown>>)
          : table === "event_discovery"
            ? discovery
            : [];
      data = data.filter((row) => filters.every((filter) => filter(row)));
      return { data, error: null, count: data.length };
    }

    builder.select = vi.fn(chain);
    builder.order = vi.fn(chain);
    builder.range = vi.fn(chain);
    builder.limit = vi.fn(chain);
    builder.ilike = vi.fn(chain);
    builder.eq = vi.fn((key: string, value: unknown) => {
      filters.push((row) => row[key] === value);
      return builder;
    });
    builder.neq = vi.fn((key: string, value: unknown) => {
      filters.push((row) => row[key] !== value);
      return builder;
    });
    builder.in = vi.fn((key: string, values: unknown[]) => {
      filters.push((row) => values.includes(row[key]));
      return builder;
    });
    builder.gte = vi.fn((key: string, value: string) => {
      filters.push((row) => Date.parse(String(row[key])) >= Date.parse(value));
      return builder;
    });
    builder.lte = vi.fn((key: string, value: string) => {
      filters.push((row) => Date.parse(String(row[key])) <= Date.parse(value));
      return builder;
    });
    builder.lt = vi.fn((key: string, value: string) => {
      filters.push((row) => Date.parse(String(row[key])) < Date.parse(value));
      return builder;
    });
    builder.insert = vi.fn((row: Record<string, unknown>) => {
      operation = "insert";
      written = row;
      writes.push({ table, operation, row });
      return builder;
    });
    builder.update = vi.fn((row: Record<string, unknown>) => {
      operation = "update";
      written = row;
      writes.push({ table, operation, row });
      return builder;
    });
    builder.delete = vi.fn(chain);
    builder.maybeSingle = vi.fn(async () => {
      if (table === "profiles") return { data: { id: "import-account" }, error: null };
      const { data, error } = result();
      return { data: Array.isArray(data) ? (data[0] ?? null) : data, error };
    });
    builder.single = vi.fn(async () => result());
    builder.then = (
      resolve: (value: unknown) => unknown,
      reject: (reason: unknown) => unknown,
    ) => Promise.resolve(result()).then(resolve, reject);
    return builder;
  });
  return { client: { from } as never, writes };
}

function reviewDraft(row: Row = newEvent): ReviewEventSnapshot {
  return {
    ...row,
    description:
      "Canonical facts from source: Anh Tú & LyLy live at Lululola Coffee+, Đà Lạt, 02/01/2027 at 17:00.",
    address: "32/2 Đường 3/4, Đà Lạt, Lâm Đồng",
    is_online: false,
    online_link: null,
    image_url: "https://cdn.dalat.app/event-media/x.jpg",
    image_alt: "Poster for Anh Tú and LyLy in Đà Lạt",
    tribe_id: null,
    tribe_visibility: null,
    source_locale: "en",
    source_platform: "scout",
    updated_at: "2026-12-23T10:57:25Z",
  } as unknown as ReviewEventSnapshot;
}

describe("cross-language duplicate matching", () => {
  it("detects the Anh Tú & LyLy pair from Lululola Show and Ticketgo", () => {
    expect(crossLanguageDuplicateMatch(newEvent, oldEvent)).toBe("artist_tokens");
    expect(crossLanguageDuplicateMatch(oldEvent, newEvent)).toBe("artist_tokens");
  });

  it("strips diacritics, filler, dates and venue names", () => {
    expect(duplicateArtistTokens(newEvent.title, [newEvent, oldEvent])).toEqual([
      "anh", "tu", "lyly",
    ]);
    expect(duplicateArtistTokens(oldEvent.title, [newEvent, oldEvent])).toEqual([
      "anh", "tu", "lyly",
    ]);
  });

  it("matches the same venue under its Lululola names within 30 minutes", () => {
    expect(
      crossLanguageDuplicateMatch(
        {
          ...newEvent,
          location_name: "Lululola Show, Đà Lạt",
          starts_at: "2027-01-02T10:30:00Z",
        },
        oldEvent,
      ),
    ).toBe("artist_tokens");
    expect(
      crossLanguageDuplicateMatch(
        { ...newEvent, starts_at: "2027-01-02T10:31:00Z" },
        oldEvent,
      ),
    ).toBeNull();
    expect(
      crossLanguageDuplicateMatch(
        { ...newEvent, location_name: "Mây Lang Thang" },
        oldEvent,
      ),
    ).toBeNull();
  });

  it("matches equivalent source URLs even when titles have no common words", () => {
    expect(
      crossLanguageDuplicateMatch(
        {
          ...newEvent,
          title: "Đêm hội âm nhạc bất ngờ",
          external_chat_url:
            "https://ticketgo.vn/event/ve-anh-tu-lyly-lululola-da-lat-02-01-2027/?utm_source=scout",
          source_metadata: {},
        },
        { ...oldEvent, title: "Unrelated English wording" },
      ),
    ).toBe("source_url");
  });

  it("does not match different artists only because filler or venue words overlap", () => {
    expect(
      crossLanguageDuplicateMatch(
        { ...newEvent, title: "Hà Nhi Live Show in Da Lat | 02/01/2027" },
        oldEvent,
      ),
    ).toBeNull();
    expect(
      crossLanguageDuplicateMatch(
        { ...newEvent, title: "Live Show in Da Lat | 02/01/2027" },
        { ...oldEvent, title: "Concert at Lululola Show | 02/01/2027" },
      ),
    ).toBeNull();
  });

  it("does not match an event against itself", () => {
    expect(crossLanguageDuplicateMatch(oldEvent, oldEvent)).toBeNull();
  });
});

describe("cross-language duplicates in review and Scout ingest", () => {
  it("blocks the exact Scout draft in evaluate and points to the existing event", async () => {
    const db = database();
    const result = await evaluateReviewEvent(db.client, reviewDraft(), { now });
    expect(result.passed).toBe(false);
    expect(result.reasons).toContainEqual(
      expect.objectContaining({
        code: "duplicate_published",
        existing_event_id: oldEvent.id,
        message: expect.stringContaining(oldEvent.id),
      }),
    );
    expect(db.writes).toEqual([]);
  });

  it("uses private discovery sources when evaluating a source-only match", async () => {
    const hidden = {
      ...oldEvent,
      title: "Completely different wording",
      external_chat_url: "",
      source_metadata: {},
    };
    const db = database([hidden], [
      { event_id: hidden.id, source_ref: "https://lululolashow.com/show/2027-01-02-ns" },
    ]);
    const result = await evaluateReviewEvent(db.client, reviewDraft(), { now });
    expect(result.reasons).toContainEqual(
      expect.objectContaining({
        code: "duplicate_published",
        existing_event_id: oldEvent.id,
      }),
    );
  });

  it.each([
    ["different languages", newEvent.title, newEvent.external_chat_url],
    [
      "same source",
      "An entirely different heading",
      "https://www.ticketgo.vn/event/ve-anh-tu-lyly-lululola-da-lat-02-01-2027/?utm_source=scout",
    ],
  ])("stores and returns a duplicate flag from Scout ingest: %s", async (name, title, source) => {
    const db = database(
      name === "same source" ? [{ ...oldEvent, external_chat_url: "" }] : [oldEvent],
    );
    const input = scoutIngestSchema.parse({
      title,
      description:
        "Canonical facts from source: Anh Tú & LyLy live at Lululola Coffee+, Đà Lạt.",
      starts_at: newEvent.starts_at,
      ends_at: newEvent.ends_at,
      location_name: "Lululola Coffee+",
      source_url: source,
      source_image_urls: ["https://lululolashow.com/media/shows/cover.jpg"],
    });
    const result = await ingestScoutEvent(db.client, input, { now });
    const flag = expect.objectContaining({
      code: "duplicate_published",
      existing_event_id: oldEvent.id,
    });
    expect(result).toMatchObject({
      ok: true,
      status: "draft",
      created: true,
      duplicate: true,
      duplicate_flag: flag,
    });
    const insert = db.writes.find(
      (write) => write.table === "events" && write.operation === "insert",
    );
    expect(insert?.row.status).toBe("draft");
    expect(insert?.row.source_metadata).toEqual(
      expect.objectContaining({ needs_review: true, duplicate_flag: flag }),
    );
    const updates = db.writes
      .filter((write) => write.operation === "update")
      .map((write) => Object.keys(write.row));
    expect(updates.every((keys) => keys.join(",") === "has_promo_override")).toBe(true);
  });

  it("creates an unflagged Scout draft for a different artist", async () => {
    const db = database();
    const input = scoutIngestSchema.parse({
      title: "Hà Nhi Live Show in Da Lat | 02/01/2027",
      description: "Canonical facts from source: Hà Nhi at Lululola Coffee+, Đà Lạt.",
      starts_at: newEvent.starts_at,
      location_name: "Lululola Coffee+",
      source_url: "https://lululolashow.com/show/different",
      source_image_urls: ["https://lululolashow.com/media/shows/cover.jpg"],
    });
    const result = await ingestScoutEvent(db.client, input, { now });
    expect(result).toMatchObject({ ok: true, status: "draft", duplicate: false });
    expect(result.ok && result.duplicate_flag).toBeFalsy();
  });
});
