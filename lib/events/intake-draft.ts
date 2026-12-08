export type IntakeDraft = {
  title: string;
  description: string;
  date: string;
  time: string;
  locationName: string;
  address: string;
  sourceUrl?: string;
  venue?: {
    id: string; name: string; address: string;
    latitude: number | null; longitude: number | null; googleMapsUrl: string;
  };
  existingEvent?: { id: string; slug: string; title: string; sameDate: boolean };
  previousEventId?: string;
};

export const emptyIntakeDraft: IntakeDraft = {
  title: "", description: "", date: "", time: "", locationName: "", address: "",
};

export const MAX_INTAKE_AUDIO_BYTES = 1_500_000;
export const MAX_INTAKE_TEXT = 8_000;

const months = "january february march april may june july august september october november december".split(" ");
const pad = (value: number) => String(value).padStart(2, "0");
const monthNumber = (text: string) =>
  months.findIndex((month) => month === text || month.slice(0, 3) === text) + 1;

function calendarDate(year: number, month: number, day: number): string {
  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return "";
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCDate() === day && date.getUTCMonth() === month - 1
    ? `${year}-${pad(month)}-${pad(day)}` : "";
}

// Require a stated year; don't guess relative dates or ambiguous numeric notation.
export function explicitIntakeDate(text: string): string {
  const source = text.trim().toLowerCase();
  let match = /^(20\d{2})-(\d{2})-(\d{2})$/.exec(source);
  if (match) return calendarDate(+match[1], +match[2], +match[3]);
  match = /^(ngày\s+)?(\d{1,2})\/(\d{1,2})\/(20\d{2})$/.exec(source);
  if (match) {
    const day = +match[2], month = +match[3];
    if (match[1] || day > 12 || day === month) return calendarDate(+match[4], month, day);
    if (month > 12) return calendarDate(+match[4], day, month);
    return "";
  }
  match = /^(?:ngày\s+)?(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(20\d{2})$/.exec(source);
  if (match) return calendarDate(+match[3], +match[2], +match[1]);
  match = /^(\d{1,2})\s+([a-z]+)\s+(20\d{2})$/.exec(source);
  if (match) return calendarDate(+match[3], monthNumber(match[2]), +match[1]);
  match = /^([a-z]+)\s+(\d{1,2}),?\s+(20\d{2})$/.exec(source);
  return match ? calendarDate(+match[3], monthNumber(match[1]), +match[2]) : "";
}

export function explicitIntakeTime(text: string): string {
  const source = text.trim().toLowerCase();
  let match = /^(\d{1,2})(?::([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?)$/.exec(source);
  if (match) {
    const hour = +match[1];
    return hour >= 1 && hour <= 12
      ? `${pad(hour % 12 + (match[3].startsWith("p") ? 12 : 0))}:${match[2] ?? "00"}` : "";
  }
  match = /^(\d{1,2})\s*(?:h|giờ)\s*([0-5]\d)?\s*(sáng|chiều|tối)$/.exec(source);
  if (match) {
    const hour = +match[1];
    return hour >= 1 && hour <= 12
      ? `${pad(hour % 12 + (match[3] === "sáng" ? 0 : 12))}:${match[2] ?? "00"}` : "";
  }
  match = /^(\d{1,2}):([0-5]\d)$/.exec(source)
    ?? /^(\d{1,2})\s*(?:h|giờ)\s*([0-5]\d)?$/.exec(source);
  // Single-digit hours with a bare colon may be AM or PM; leave them for review.
  if (!match || +match[1] >= 24 || (source.includes(":") && +match[1] < 12 && match[1].length === 1)) return "";
  return `${pad(+match[1])}:${match[2] ?? "00"}`;
}

export type DraftEvidence = Partial<{
  title: string; description: string; date: string; time: string; locationName: string; address: string;
}>;

/** Suggestions aren't evidence. Only a literal excerpt of supplied material can fill a field. */
export function buildIntakeDraft(
  source: string, evidence: DraftEvidence, fallbackDescription: string, sourceUrl?: string,
): IntakeDraft {
  const normalize = (str: string) => str.normalize("NFC").replace(/\s+/g, " ").trim();
  const grounded = (field: keyof DraftEvidence) => {
    const value = evidence[field]?.trim() ?? "";
    return value && normalize(source).includes(normalize(value)) ? value : "";
  };
  return {
    title: grounded("title").slice(0, 160),
    description: grounded("description").slice(0, MAX_INTAKE_TEXT) || fallbackDescription,
    date: explicitIntakeDate(grounded("date")),
    time: explicitIntakeTime(grounded("time")),
    locationName: grounded("locationName").slice(0, 180),
    address: grounded("address").slice(0, 250),
    ...(sourceUrl ? { sourceUrl } : {}),
  };
}
