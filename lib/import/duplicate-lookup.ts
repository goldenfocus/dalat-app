import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DUPLICATE_START_TOLERANCE_MS,
  duplicateFlag,
  crossLanguageDuplicateMatch,
  type CrossLanguageDuplicateCandidate,
  type DuplicateFlag,
} from "./duplicate-key";

/** Attach private source evidence for internal comparison only. Never return it. */
export async function withDiscoverySources<T extends CrossLanguageDuplicateCandidate>(
  supabase: SupabaseClient,
  events: T[],
): Promise<T[]> {
  const output: T[] = [];
  const sources = new Map<string, string>();
  for (let index = 0; index < events.length; index += 100) {
    const ids = events.slice(index, index + 100).map((event) => event.id);
    const { data, error } = await supabase
      .from("event_discovery")
      .select("event_id, source_ref")
      .in("event_id", ids);
    if (error) {
      throw new Error(`Duplicate source lookup failed: ${error.message}`);
    }
    if (Array.isArray(data)) {
      for (const row of data as Array<{ event_id: string; source_ref: string | null }>) {
        if (row.source_ref) sources.set(row.event_id, row.source_ref);
      }
    }
  }
  for (const event of events) {
    output.push({
      ...event,
      discovery_source_ref: sources.get(event.id) ?? null,
    });
  }
  return output;
}

/** Find a published event or another active draft duplicating a Scout submission. */
export async function findScoutDuplicate(
  supabase: SupabaseClient,
  event: CrossLanguageDuplicateCandidate,
  existingCreatedAt?: string | null,
): Promise<DuplicateFlag | null> {
  if (!event.starts_at) return null;
  const start = Date.parse(event.starts_at);
  if (!Number.isFinite(start)) return null;
  const rows: Array<CrossLanguageDuplicateCandidate & Record<string, unknown>> = [];
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("events")
      .select(
        "id, title, starts_at, ends_at, series_id, venue_id, location_name, status, created_at, external_chat_url, source_metadata, venue:venues(name)",
      )
      .in("status", ["published", "draft"])
      .gte("starts_at", new Date(start - DUPLICATE_START_TOLERANCE_MS).toISOString())
      .lte("starts_at", new Date(start + DUPLICATE_START_TOLERANCE_MS).toISOString())
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Duplicate lookup failed: ${error.message}`);
    if (!Array.isArray(data)) break;
    for (const raw of data) {
      const row = raw as unknown as CrossLanguageDuplicateCandidate &
        Record<string, unknown> & { venue?: { name?: string | null } | null };
      if (row.id === event.id) continue;
      if (row.status === "draft") {
        const meta = row.source_metadata ?? {};
        if (meta.review_result === "rejected" || meta.removal_approved === true) continue;
        // A reposted older draft should not be flagged as a copy of a newer one.
        if (
          existingCreatedAt &&
          row.created_at &&
          Date.parse(row.created_at) > Date.parse(existingCreatedAt)
        ) continue;
      }
      rows.push({ ...row, venue_name: row.venue?.name ?? null });
    }
    if (data.length < pageSize) break;
  }
  if (!rows.length) return null;
  let subject = event;
  if (event.id !== "new-scout-draft" && /^[0-9a-f-]{36}$/i.test(event.id)) {
    [subject] = await withDiscoverySources(supabase, [event]);
  }
  const candidates = await withDiscoverySources(supabase, rows);
  candidates.sort((a, b) => Number(b.status === "published") - Number(a.status === "published"));
  for (const other of candidates) {
    const match = crossLanguageDuplicateMatch(subject, other);
    if (match) return duplicateFlag(other, match);
  }
  return null;
}
