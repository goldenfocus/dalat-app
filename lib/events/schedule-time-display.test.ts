import { describe, expect, it } from "vitest";
import {
  formatEventClockLabel,
  formatEventDateTimeLabel,
  hasDateOnlyStart,
  hasTbdStartTime,
  isIctEndOfDayAnchor,
  startTimeMode,
} from "./schedule-time-display";

const EOD = "2026-12-25T16:59:59+00:00";
const EIGHT_PM = "2026-12-20T13:00:00+00:00";

describe("schedule time display", () => {
  it("treats dates_known_time_tbd and time_precision tba as TBD, not only Lâm Viên policy", () => {
    expect(hasTbdStartTime({ schedule_policy: "dates_known_time_tbd" })).toBe(
      true,
    );
    expect(hasTbdStartTime({ time_precision: "tba" })).toBe(true);
    expect(
      hasTbdStartTime({ schedule_policy: "lam_vien_date_known_time_tbd" }),
    ).toBe(true);
    expect(hasTbdStartTime({ time_precision: "date_only" })).toBe(false);
    expect(hasTbdStartTime({ time_precision: "exact" })).toBe(false);
  });

  it("recognizes the 23:59:59 ICT date-only anchor", () => {
    expect(isIctEndOfDayAnchor(EOD)).toBe(true);
    expect(isIctEndOfDayAnchor("2026-12-25T23:59:00+07:00")).toBe(true);
    expect(isIctEndOfDayAnchor(EIGHT_PM)).toBe(false);
    expect(isIctEndOfDayAnchor("2026-12-20T00:00:00+07:00")).toBe(false);
  });

  it("does not invent 11:59 PM for a TBA 23:59 anchor", () => {
    expect(startTimeMode({ time_precision: "tba" }, EOD)).toBe("tbd");
    expect(
      startTimeMode({ schedule_policy: "dates_known_time_tbd" }, EOD),
    ).toBe("tbd");
    expect(
      formatEventClockLabel({ time_precision: "tba" }, EOD, "11:59 PM"),
    ).toBe("TBD");
    expect(
      formatEventDateTimeLabel(
        { schedule_policy: "dates_known_time_tbd" },
        EOD,
        "December 25",
        "11:59 PM",
      ),
    ).toBe("December 25 · TBD");
  });

  it("omits the clock for a date-only festival range without calling it TBD", () => {
    const meta = { time_precision: "date_only" };
    const start = "2026-12-19T17:00:00+00:00";
    expect(hasDateOnlyStart(meta, start)).toBe(true);
    expect(startTimeMode(meta, start)).toBe("date_only");
    expect(formatEventClockLabel(meta, start, "12:00 AM")).toBeNull();
    expect(
      formatEventDateTimeLabel(meta, start, "December 20", "12:00 AM"),
    ).toBe("December 20");
  });

  it("keeps an exact 23:59 clock if time_precision is exact", () => {
    expect(startTimeMode({ time_precision: "exact" }, EOD)).toBe("clock");
    expect(
      formatEventClockLabel({ time_precision: "exact" }, EOD, "11:59 PM"),
    ).toBe("11:59 PM");
  });
});
