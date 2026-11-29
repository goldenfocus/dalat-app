import { hasLamVienTbdSchedule } from "@/lib/activity-graph/lam-vien-tbd";

const TBD_SCHEDULE_POLICIES = new Set([
  "lam_vien_date_known_time_tbd",
  "dates_known_time_tbd",
]);

type SourceMetadata = Record<string, unknown> | null | undefined;

export type StartTimeMode = "tbd" | "date_only" | "clock";

/**
 * End-of-day 23:59 in Asia/Ho_Chi_Minh is the stored date-only / time-TBA
 * anchor. It is not a real start clock and must not render as 11:59 PM.
 */
export function isIctEndOfDayAnchor(
  startsAt: string | null | undefined,
): boolean {
  if (!startsAt) return false;
  const ms = Date.parse(startsAt);
  if (!Number.isFinite(ms)) return false;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const hour = parts.find((part) => part.type === "hour")?.value;
  const minute = parts.find((part) => part.type === "minute")?.value;
  return hour === "23" && minute === "59";
}

/** Dates are known, public clock time is not. Show TBD rather than 23:59. */
export function hasTbdStartTime(metadata: SourceMetadata): boolean {
  if (hasLamVienTbdSchedule(metadata)) return true;
  if (!metadata) return false;
  const policy = metadata.schedule_policy;
  if (typeof policy === "string" && TBD_SCHEDULE_POLICIES.has(policy)) {
    return true;
  }
  return metadata.time_precision === "tba";
}

/** Omit a clock in UI/JSON-LD: TBD, date_only precision, or the 23:59 ICT anchor. */
export function hasDateOnlyStart(
  metadata: SourceMetadata,
  startsAt?: string | null,
): boolean {
  if (hasTbdStartTime(metadata)) return true;
  if (metadata?.time_precision === "date_only") return true;
  if (
    startsAt &&
    metadata?.time_precision !== "exact" &&
    isIctEndOfDayAnchor(startsAt)
  ) {
    return true;
  }
  return false;
}

export function startTimeMode(
  metadata: SourceMetadata,
  startsAt?: string | null,
): StartTimeMode {
  if (hasTbdStartTime(metadata)) return "tbd";
  if (
    startsAt &&
    metadata?.time_precision !== "exact" &&
    isIctEndOfDayAnchor(startsAt)
  ) {
    return "tbd";
  }
  if (metadata?.time_precision === "date_only") return "date_only";
  return "clock";
}

/** Clock label, "TBD", or null when only the calendar date should show. */
export function formatEventClockLabel(
  metadata: SourceMetadata,
  startsAt: string | null | undefined,
  clockLabel: string,
): string | null {
  const mode = startTimeMode(metadata, startsAt);
  if (mode === "tbd") return "TBD";
  if (mode === "date_only") return null;
  return clockLabel;
}

/** "EEE, MMM d · 7:00 PM", "EEE, MMM d · TBD", or just the date. */
export function formatEventDateTimeLabel(
  metadata: SourceMetadata,
  startsAt: string | null | undefined,
  dateLabel: string,
  clockLabel: string,
): string {
  const clock = formatEventClockLabel(metadata, startsAt, clockLabel);
  return clock ? `${dateLabel} · ${clock}` : dateLabel;
}
