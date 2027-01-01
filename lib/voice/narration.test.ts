// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VoiceEvent } from "./catalog";
import { issueNarration, readNarration } from "./narration";

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale }: { locale: string }) =>
    (key: string, values: Record<string, string> = {}) =>
      [locale, key, ...Object.values(values)].join(" "),
}));

const now = new Date("2027-01-01T08:00:00Z");
const event: VoiceEvent = {
  id: "private-id", slug: "internal-slug", title: "Đêm   nhạc | 01/01/2027",
  originalTitle: "Original title", venue: "Mây Lang Thang", category: "performance",
  startsAt: "2027-01-01T12:30:00Z", endsAt: "2027-01-01T14:00:00Z",
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  vi.stubEnv("DALAT_VOICE_TOKEN", "test".repeat(12));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("signed voice narration", () => {
  it("includes only the localized public script and expiry, with the date suffix removed and time in Đà Lạt", async () => {
    const ticket = await issueNarration("en", event, "list", false, now);
    expect(readNarration(ticket!)).toEqual({
      text: "en recommend Đêm nhạc Friday 7:30 PM", locale: "en", expires: +now + 900_000,
    });
  });

  it("answers a time follow-up with just the clock time and a place follow-up with just the venue", async () => {
    const time = await issueNarration("en", event, "time", false, now);
    const place = await issueNarration("vi", event, "place", false, now);
    expect(readNarration(time!)?.text).toBe("en time 7:30 PM");
    expect(readNarration(place!)?.text).toBe("vi place Mây Lang Thang");
  });

  it("avoids repeating a venue already in an ongoing event title", async () => {
    const live = { ...event, startsAt: now.toISOString() };
    const regular = await issueNarration("vi", live, "list", false, now);
    const titled = await issueNarration("vi", { ...live, title: "Đêm nhạc MÂY LANG THANG" }, "list", false, now);
    expect(readNarration(regular!)?.text).toBe("vi ongoingAt Đêm nhạc Mây Lang Thang");
    expect(readNarration(titled!)?.text).toBe("vi ongoing Đêm nhạc MÂY LANG THANG");
  });

  it("distinguishes an empty catalog response from asking the guest to clarify", async () => {
    for (const clarify of [false, true]) {
      const ticket = await issueNarration("vi", undefined, undefined, clarify, now);
      expect(readNarration(ticket!)?.text).toBe(clarify ? "vi clarify" : "vi empty");
    }
  });

  it("rejects tampering, malformed tokens, key rotation and expired tickets", async () => {
    const ticket = (await issueNarration("en", event, "list", false, now))!;
    const [data, mac] = ticket.split(".");
    const modified = Buffer.from(JSON.stringify({ ...readNarration(ticket), text: "User supplied speech" })).toString("base64url");
    for (const invalid of ["", data, data + ".x", modified + "." + mac, ticket + ".", "x".repeat(2049)]) {
      expect(readNarration(invalid)).toBeNull();
    }
    vi.setSystemTime(+now + 899_999);
    expect(readNarration(ticket)).not.toBeNull();
    vi.setSystemTime(+now + 900_000);
    expect(readNarration(ticket)).toBeNull();
    vi.setSystemTime(now);
    vi.stubEnv("DALAT_VOICE_TOKEN", "rotated".repeat(6));
    expect(readNarration(ticket)).toBeNull();
  });

  it("never signs an unbounded script or issues tickets with missing or short secrets", async () => {
    const huge = { ...event, title: "a".repeat(321) };
    expect(await issueNarration("vi", huge, "list", false, now)).toBeUndefined();
    const ticket = (await issueNarration("vi", event, "list", false, now))!;
    for (const value of ["", "a".repeat(31)]) {
      vi.stubEnv("DALAT_VOICE_TOKEN", value);
      expect(await issueNarration("vi", event, "list", false, now)).toBeUndefined();
      expect(readNarration(ticket)).toBeNull();
    }
  });
});
