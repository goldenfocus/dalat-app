import { addMonths, format } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { generateOccurrences } from "./generate";

/** Future calendar dates to add to a series, excluding its existing first event. */
export function additionalOccurrenceDates(
  first: string,
  rrule: string,
  until: string | null,
  count: number | null,
  now = new Date(),
): string[] {
  const today = formatInTimeZone(now, "Asia/Ho_Chi_Minh", "yyyy-MM-dd");
  const from = new Date((first > today ? first : today) + "T00:00:00");
  return generateOccurrences({
    rrule,
    firstOccurrence: new Date(first + "T12:00:00"),
    generateFrom: from,
    generateUntil: addMonths(from, 6),
    rruleCount: count,
    rruleUntil: until ? new Date(until + "T23:59:59") : null,
  }).map(date => format(date, "yyyy-MM-dd")).filter(date => date > first);
}
