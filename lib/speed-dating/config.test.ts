import { afterEach, describe, expect, it, vi } from "vitest";
import { eventSchedule, speedDatingEventSlug } from "./config";

afterEach(() => vi.unstubAllEnvs());

describe("native speed dating configuration", () => {
  it("requires an explicit flag and event slug outside live Dalat.app", () => {
    vi.stubEnv("SPEED_DATING_ENABLED", undefined);
    vi.stubEnv("SPEED_DATING_EVENT_SLUG", "one-more-conversation");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(speedDatingEventSlug("dalat-preview.vercel.app")).toBeNull();

    vi.stubEnv("SPEED_DATING_ENABLED", "1");
    expect(speedDatingEventSlug("dalat-preview.vercel.app")).toBe("one-more-conversation");
    expect(speedDatingEventSlug("dalat.app")).toBeNull();
    expect(speedDatingEventSlug("WWW.DALAT.APP:443")).toBeNull();

    vi.stubEnv("VERCEL_ENV", "production");
    expect(speedDatingEventSlug("dalat-preview.vercel.app")).toBeNull();
  });

  it("closes voting at 9:30 a.m. and opens results at 10 a.m. the next local day", () => {
    const startsAt = "2026-12-31T18:00:00.000Z";
    expect(eventSchedule(startsAt)).toEqual({
      startsAt: Date.parse(startsAt),
      voteClosesAt: Date.parse("2027-01-02T02:30:00.000Z"),
      revealAt: Date.parse("2027-01-02T03:00:00.000Z"),
    });
  });
});
