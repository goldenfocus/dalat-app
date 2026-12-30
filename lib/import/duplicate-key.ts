/**
 * Duplicate detection for the review gate. Scout can ingest the same show
 * from several ticketing sources (maylangthang.com.vn, nextix.nexpando.vn…)
 * whose titles differ only by a date suffix and whose venue strings differ
 * in detail, so exact title matching misses them.
 */

export type DuplicateCandidate = {
  id: string;
  title: string | null;
  starts_at: string | null;
  venue_id: string | null;
  location_name: string | null;
};

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

// "| 13/11/2026", " - 13/11", "(13.11)", "[13-11-26]", "· 13/11", trailing "13/11/2026".
const DATE_SUFFIX =
  /\s*(?:[|\-–—·:,]\s*)?[([]?\s*\d{1,2}\s*[./-]\s*\d{1,2}(?:\s*[./-]\s*\d{2,4})?\s*[)\]]?\s*$/u;

export function normalizeDuplicateTitle(
  title: string | null | undefined,
): string {
  let t = (title ?? "").trim();
  for (let i = 0; i < 3; i++) {
    const next = t.replace(DATE_SUFFIX, "").trim();
    if (next === t) break;
    t = next;
  }
  return fold(t)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function tokens(s: string): Set<string> {
  return new Set(s.split(" ").filter(Boolean));
}

export function titlesSimilar(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  const na = normalizeDuplicateTitle(a);
  const nb = normalizeDuplicateTitle(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const shorter = na.length <= nb.length ? na : nb;
  const longer = shorter === na ? nb : na;
  if (shorter.length >= 6 && longer.includes(shorter)) return true;
  const ta = tokens(na);
  const tb = tokens(nb);
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared++;
  const union = ta.size + tb.size - shared;
  return union > 0 && shared / union >= 0.6;
}

/** Venue name before any " - address" / ", address" detail, folded. */
export function venueKey(location: string | null | undefined): string {
  const head = (location ?? "").split(/\s+[-–—|]\s+|,/u)[0] ?? "";
  return normalizeDuplicateTitle(head);
}

export function sameVenue(
  a: Pick<DuplicateCandidate, "venue_id" | "location_name">,
  b: Pick<DuplicateCandidate, "venue_id" | "location_name">,
): boolean {
  if (a.venue_id && b.venue_id) return a.venue_id === b.venue_id;
  const ka = venueKey(a.location_name);
  const kb = venueKey(b.location_name);
  if (!ka || !kb) return false;
  return ka === kb || ka.startsWith(kb) || kb.startsWith(ka);
}

function sameInstant(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  return Number.isFinite(ta) && ta === tb;
}

/**
 * Duplicate when, regardless of source:
 * - same start instant + same venue + similar normalized title, or
 * - same day + identical normalized title (date suffixes stripped).
 * Callers pre-filter candidates to the same day.
 */
export function isDuplicateOf(
  event: DuplicateCandidate,
  other: DuplicateCandidate,
): boolean {
  if (event.id === other.id) return false;
  if (
    sameInstant(event.starts_at, other.starts_at) &&
    sameVenue(event, other) &&
    titlesSimilar(event.title, other.title)
  ) {
    return true;
  }
  const na = normalizeDuplicateTitle(event.title);
  return na.length >= 3 && na === normalizeDuplicateTitle(other.title);
}

export type SeriesInstanceCandidate = DuplicateCandidate & {
  ends_at?: string | null;
  series_id?: string | null;
  venue_name?: string | null;
};

const SERIES_SLOT_TOLERANCE_MS = 60 * 60_000;
const DEFAULT_WINDOW_MS = 2 * 60 * 60_000;
const GENERIC_VENUE_WORDS = new Set([
  "coffee",
  "cafe",
  "caphe",
  "ca",
  "phe",
  "quan",
  "the",
  "dalat",
  "da",
  "lat",
  "bar",
  "restaurant",
  "tea",
  "studio",
  "vietnam",
  "lam",
  "dong",
]);

/** Distinctive venue letters: "Socialhouse Coffee" and "Social House Dalat" -> "socialhouse". */
export function seriesVenueKey(name: string | null | undefined): string {
  return normalizeDuplicateTitle(venueKey(name))
    .split(" ")
    .filter((word) => word && !GENERIC_VENUE_WORDS.has(word))
    .join("");
}

function sameSeriesVenueKey(a: string, b: string): boolean {
  if (a.length < 4 || b.length < 4) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 6 && long.includes(short);
}

function localDay(value: string): string {
  return new Date(Date.parse(value)).toLocaleDateString("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

/**
 * A draft repeats a published recurring-series instance when both fall on
 * the same Đà Lạt date, at the same venue, in the same slot (start within an
 * hour, or overlapping windows). Titles are ignored: chat posts such as
 * "Event at Socialhouse Coffee" rarely repeat the series title.
 */
export function isSeriesInstanceDuplicate(
  event: SeriesInstanceCandidate,
  instance: SeriesInstanceCandidate,
): boolean {
  if (event.id === instance.id || !instance.series_id) return false;
  if (!event.starts_at || !instance.starts_at) return false;
  const start = Date.parse(event.starts_at);
  const otherStart = Date.parse(instance.starts_at);
  if (!Number.isFinite(start) || !Number.isFinite(otherStart)) return false;
  if (localDay(event.starts_at) !== localDay(instance.starts_at)) return false;
  const end = event.ends_at ? Date.parse(event.ends_at) : NaN;
  const otherEnd = instance.ends_at ? Date.parse(instance.ends_at) : NaN;
  const eventEnd =
    Number.isFinite(end) && end > start ? end : start + DEFAULT_WINDOW_MS;
  const instanceEnd =
    Number.isFinite(otherEnd) && otherEnd > otherStart
      ? otherEnd
      : otherStart + DEFAULT_WINDOW_MS;
  const overlap = start < instanceEnd && otherStart < eventEnd;
  if (Math.abs(start - otherStart) > SERIES_SLOT_TOLERANCE_MS && !overlap) {
    return false;
  }
  if (event.venue_id && instance.venue_id) {
    return event.venue_id === instance.venue_id;
  }
  const key = seriesVenueKey(event.location_name);
  if (!key) return false;
  return [instance.location_name, instance.venue_name].some((name) =>
    sameSeriesVenueKey(key, seriesVenueKey(name)),
  );
}

export const DUPLICATE_START_TOLERANCE_MS = 30 * 60_000;

export type CrossLanguageDuplicateCandidate = SeriesInstanceCandidate & {
  status?: string | null;
  created_at?: string | null;
  external_chat_url?: string | null;
  source_metadata?: Record<string, unknown> | null;
  discovery_source_ref?: string | null;
};

export type CrossLanguageDuplicateReason = "artist_tokens" | "source_url";

export interface DuplicateFlag {
  code: "duplicate_published" | "duplicate_draft";
  existing_event_id: string;
  message: string;
  match?: CrossLanguageDuplicateReason | "existing_rule";
}

const TITLE_FILLER = new Set(
  (
    "live liveshow liveshows show shows minishow mini concert concerts showcase " +
    "performance performing performs music musical event events night sessions session " +
    "in at on of the a an and or with featuring ft feat x featuring " +
    "tai da lat dalat vietnam viet lam dong thanh pho tp " +
    "dem nhac ca si ca sy chuong trinh bieu dien nghe thuat buoi " +
    "va voi cung khach moi ngay thang nam gio luc ict gmt utc am pm " +
    "jan january feb february mar march apr april may jun june jul july aug august " +
    "sep sept september oct october nov november dec december " +
    "monday tuesday wednesday thursday friday saturday sunday " +
    "mon tue wed thu fri sat sun " +
    "th st nd rd"
  ).split(" "),
);

function words(text: string | null | undefined): string {
  return fold(text ?? "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function removePhrase(text: string, phrase: string): string {
  if (!phrase) return text;
  let padded = ` ${text} `;
  while (padded.includes(` ${phrase} `)) {
    padded = padded.split(` ${phrase} `).join(" ");
  }
  return padded.replace(/\s+/g, " ").trim();
}

function venueNames(...events: Array<DuplicateCandidate & { venue_name?: string | null }>): string[] {
  const names = new Set<string>();
  for (const event of events) {
    for (const name of [event.location_name, event.venue_name]) {
      if (!name) continue;
      const full = words(name);
      const head = words(venueKey(name));
      if (full) names.add(full);
      if (head) names.add(head);
      const distinctive = seriesVenueKey(name);
      if (distinctive.length >= 4) {
        names.add(distinctive);
        if (head.includes(distinctive)) names.add(`${distinctive} show`);
      }
      // Multi-word venue names without the city suffix.
      const withoutCity = removePhrase(removePhrase(head, "da lat"), "dalat");
      if (withoutCity) names.add(withoutCity);
    }
  }
  return [...names].sort((a, b) => b.length - a.length);
}

/** Distinctive title/performer tokens, independent of language and event decoration. */
export function duplicateArtistTokens(
  title: string | null | undefined,
  places: Array<DuplicateCandidate & { venue_name?: string | null }> = [],
): string[] {
  let text = fold(title ?? "")
    .replace(/\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/g, " ")
    .replace(/\b\d{1,2}\s*[-/.]\s*\d{1,2}(?:\s*[-/.]\s*\d{2,4})?\b/g, " ")
    .replace(/\b\d{1,2}(?::\s*\d{2}|h(?:\d{2})?|g(?:\d{2})?)\b/g, " ")
    .replace(/\b\d{1,2}(?:st|nd|rd|th)\b/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  // Remove venue phrases before dropping generic venue words such as "show".
  for (const name of venueNames(...places)) text = removePhrase(text, name);
  for (const place of places) {
    for (const name of [place.location_name, place.venue_name]) {
      const distinctive = seriesVenueKey(name);
      if (!distinctive) continue;
      // Match a distinctive multi-word venue portion, e.g. "Mây Lang Thang".
      const parts = words(venueKey(name))
        .split(" ")
        .filter((word) => word && !GENERIC_VENUE_WORDS.has(word));
      if (parts.length) text = removePhrase(text, parts.join(" "));
    }
  }
  text = text.replace(/\bthu (?:hai|ba|tu|nam|sau|bay|[2-7])\b/g, " ");
  text = removePhrase(text, "chu nhat");
  return [
    ...new Set(
      text
        .split(" ")
        .filter(
          (token) =>
            token &&
            !TITLE_FILLER.has(token) &&
            !/^\d+$/.test(token),
        ),
    ),
  ];
}

function performerMetadata(metadata: Record<string, unknown> | null | undefined): string[] {
  const result: string[] = [];
  if (!metadata) return result;
  for (const key of ["artist", "artists", "performer", "performers"]) {
    const value = metadata[key];
    const entries = Array.isArray(value) ? value : [value];
    for (const entry of entries) {
      if (typeof entry === "string" && entry.trim()) result.push(entry);
      else if (
        entry &&
        typeof entry === "object" &&
        typeof (entry as { name?: unknown }).name === "string"
      ) {
        result.push((entry as { name: string }).name);
      }
    }
  }
  return result;
}

function tokensOverlap(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return false;
  const right = new Set(b);
  if (a.some((token) => right.has(token))) return true;
  // "LyLy" and "Ly Ly" refer to the same performer.
  const joined = (tokens: string[]) =>
    tokens.slice(0, -1).map((token, index) => token + tokens[index + 1]);
  const left = new Set(a);
  return (
    joined(a).some((token) => token.length >= 4 && right.has(token)) ||
    joined(b).some((token) => token.length >= 4 && left.has(token))
  );
}

function duplicateSourceKey(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const text = value.trim();
  if (text.startsWith("whatsapp:")) return text;
  try {
    const url = new URL(text);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const path = url.pathname.replace(/\/+$/, "");
    if ((!path || /^\/(?:vi|vn|en)$/i.test(path)) && !url.search) return null;
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    url.searchParams.sort();
    const query = url.searchParams.toString();
    return `${host}${path}${query ? `?${query}` : ""}`;
  } catch {
    return null;
  }
}

function duplicateSources(event: CrossLanguageDuplicateCandidate): Set<string> {
  const metadata = event.source_metadata ?? {};
  const values: unknown[] = [
    metadata.source_url,
    event.external_chat_url,
    event.discovery_source_ref,
  ];
  if (Array.isArray(metadata.source_urls)) values.push(...metadata.source_urls);
  const keys = new Set<string>();
  for (const value of values) {
    const key = duplicateSourceKey(value);
    if (key) keys.add(key);
  }
  return keys;
}

function crossLanguageSameVenue(
  a: CrossLanguageDuplicateCandidate,
  b: CrossLanguageDuplicateCandidate,
): boolean {
  if (sameVenue(a, b)) return true;
  // Both identifiers take precedence when they explicitly identify different venues.
  if (a.venue_id && b.venue_id) return false;
  const left = [a.location_name, a.venue_name].filter((v): v is string => Boolean(v?.trim()));
  const right = [b.location_name, b.venue_name].filter((v): v is string => Boolean(v?.trim()));
  for (const x of left) {
    for (const y of right) {
      if (sameVenue(
        { venue_id: null, location_name: words(venueKey(x)) },
        { venue_id: null, location_name: words(venueKey(y)) },
      )) return true;
      const kx = seriesVenueKey(x);
      const ky = seriesVenueKey(y);
      if (kx.length >= 4 && kx === ky) return true;
      const lx = words(venueKey(x));
      const ly = words(venueKey(y));
      if (/^lululola(?: |$)/.test(lx) && /^lululola(?: |$)/.test(ly)) return true;
    }
  }
  return false;
}

/**
 * Venue + start within 30 minutes, and either overlapping performer/title
 * tokens or the same source URL. Independent of the language of either title.
 */
export function crossLanguageDuplicateMatch(
  event: CrossLanguageDuplicateCandidate,
  other: CrossLanguageDuplicateCandidate,
): CrossLanguageDuplicateReason | null {
  if (event.id && event.id === other.id) return null;
  if (!event.starts_at || !other.starts_at) return null;
  const start = Date.parse(event.starts_at);
  const otherStart = Date.parse(other.starts_at);
  if (!Number.isFinite(start) || !Number.isFinite(otherStart)) return null;
  if (Math.abs(start - otherStart) > DUPLICATE_START_TOLERANCE_MS) return null;
  if (!crossLanguageSameVenue(event, other)) return null;

  const sources = duplicateSources(event);
  for (const source of duplicateSources(other)) {
    if (sources.has(source)) return "source_url";
  }

  const places = [event, other];
  const left = duplicateArtistTokens(
    [event.title ?? "", ...performerMetadata(event.source_metadata)].join(" "),
    places,
  );
  const right = duplicateArtistTokens(
    [other.title ?? "", ...performerMetadata(other.source_metadata)].join(" "),
    places,
  );
  if (tokensOverlap(left, right)) return "artist_tokens";

  // Identical generic titles (for example two "Live Show" entries) are still
  // the same listing when both occur at the same venue and time.
  const generic = (title: string | null) =>
    words(title)
      .split(" ")
      .filter((token) => token && !/^\d+$/.test(token))
      .join(" ");
  if (!left.length && !right.length) {
    const a = generic(event.title);
    if (a && a === generic(other.title)) return "artist_tokens";
  }
  return null;
}

export function duplicateFlag(
  other: Pick<CrossLanguageDuplicateCandidate, "id" | "status">,
  match: DuplicateFlag["match"],
): DuplicateFlag {
  const draft = other.status === "draft";
  return {
    code: draft ? "duplicate_draft" : "duplicate_published",
    existing_event_id: other.id,
    message: `Duplicate of existing ${draft ? "draft" : "published"} event ${other.id}`,
    match,
  };
}
