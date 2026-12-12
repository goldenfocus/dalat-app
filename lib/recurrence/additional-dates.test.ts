import { describe, expect, it } from "vitest";
import { additionalOccurrenceDates } from "./additional-dates";

describe("converting a standalone event", () => {
  const now = new Date("2026-12-12T01:00:00Z");
  it("retains the existing Wednesday and creates only upcoming Wednesdays", () => {
    expect(additionalOccurrenceDates("2026-12-02", "FREQ=WEEKLY;BYDAY=WE", null, null, now)
      .slice(0, 3)).toEqual(["2026-12-16", "2026-12-23", "2026-12-30"]);
  });
  it("counts the anchor and respects an inclusive local end date", () => {
    const first = "2026-12-16";
    expect(additionalOccurrenceDates(first, "FREQ=WEEKLY;COUNT=2", null, 2, now)).toEqual(["2026-12-23"]);
    expect(additionalOccurrenceDates(first, "FREQ=WEEKLY", "2026-12-30", null, now)).toEqual(["2026-12-23", "2026-12-30"]);
  });
  it("does not backfill past dates or shift early morning events across local midnight", () => {
    const localSaturday = new Date("2026-12-11T17:05:00Z");
    expect(additionalOccurrenceDates("2026-12-03", "FREQ=DAILY", null, null, localSaturday)[0]).toBe("2026-12-12");
  });
});
