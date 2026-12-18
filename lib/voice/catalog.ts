import "server-only";

import { evaluateDalatLocality } from "@/lib/activity-graph/scoring";
import { activeEventListingFilter, eventListingLifecycle } from "@/lib/events/listing";
import { LOCATION_VENUE_FIELDS, resolveEventLocation, type LocationVenue } from "@/lib/events/location";
import { hasDateOnlyStart } from "@/lib/events/schedule-time-display";
import { createStaticClient } from "@/lib/supabase/server";
import type { Event, EventSeries } from "@/lib/types";

export type VoiceEvent = {
  id: string;
  slug: string;
  title: string;
  originalTitle: string;
  startsAt: string;
  endsAt: string | null;
  venue: string | null;
  category: string | null;
};

type CatalogRow = Pick<Event,
  "id" | "slug" | "title" | "source_locale" | "starts_at" | "ends_at" | "activity_kind" |
  "location_name" | "address" | "latitude" | "longitude" | "google_maps_url" | "venue_id" | "series_id"
> & {
  time_precision: string | null;
  time_inferred: string | null;
  schedule_policy: string | null;
  discovery_duplicate_of: string | null;
  venues: LocationVenue | null;
  event_series: (Pick<EventSeries, "status" | "activity_admin_suppressed_at" | "public_access"> &
    { venues: LocationVenue | null }) | null;
};

function publicListing(row: CatalogRow, now: Date): VoiceEvent | null {
  const series = row.event_series;
  if (row.series_id && (!series || series.status !== "active" || series.activity_admin_suppressed_at ||
    (series.public_access != null && series.public_access !== "confirmed"))) return null;
  if (!row.title?.trim() || !/^[\p{L}\p{N}_-]+$/u.test(row.slug ?? "")) return null;
  if (row.ends_at && !(Date.parse(row.ends_at) > Date.parse(row.starts_at))) return null;
  const metadata = {
    time_precision: row.time_precision,
    schedule_policy: row.schedule_policy,
    discovery_duplicate_of: row.discovery_duplicate_of,
  };
  if (row.time_inferred === "true" || row.time_precision === "approximate" || hasDateOnlyStart(metadata, row.starts_at) ||
    !eventListingLifecycle({ ...row, source_metadata: metadata }, now)) return null;

  // Follow the public event page's meeting-pin and occurrence/series venue precedence.
  const place = resolveEventLocation(row, row.venue_id ? row.venues : series?.venues);
  const locality = evaluateDalatLocality({ ...place, locationName: place.location_name });
  if (locality.status !== "confirmed") return null;

  // Only this projection can leave the server. Never pass through a database row.
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    originalTitle: row.title,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    venue: place.location_name?.trim() || null,
    category: row.activity_kind ?? null,
  };
}

/** Cookie-free even when an organizer or admin is speaking. */
export async function loadVoiceCatalog(locale: string, now: Date): Promise<VoiceEvent[]> {
  const db = createStaticClient();
  if (!db) throw new Error("voice_catalog_unavailable");
  const until = new Date(now.getTime() + 7 * 86_400_000);
  const { data, error } = await db.from("events")
    .select(`id,slug,title,source_locale,starts_at,ends_at,activity_kind,
      location_name,address,latitude,longitude,google_maps_url,venue_id,series_id,
      time_precision:source_metadata->>time_precision,
      time_inferred:source_metadata->>time_inferred,
      schedule_policy:source_metadata->>schedule_policy,
      discovery_duplicate_of:source_metadata->>discovery_duplicate_of,
      venues(${LOCATION_VENUE_FIELDS}),
      event_series(status,activity_admin_suppressed_at,public_access,venues(${LOCATION_VENUE_FIELDS}))`)
    .eq("status", "published")
    .eq("has_private_details", false)
    .eq("is_online", false)
    .is("activity_admin_suppressed_at", null)
    .or("tribe_id.is.null,tribe_visibility.eq.public")
    .or("public_access.is.null,public_access.eq.confirmed")
    .or("exception_type.is.null,exception_type.neq.cancelled")
    .or(activeEventListingFilter(now))
    .lt("starts_at", until.toISOString())
    .order("starts_at")
    .limit(120)
    .abortSignal(AbortSignal.timeout(4000))
    .overrideTypes<CatalogRow[], { merge: false }>();
  if (error || !data) throw new Error("voice_catalog_unavailable");

  const events: VoiceEvent[] = [];
  const toTranslate = new Map<string, VoiceEvent>();
  for (const row of data) {
    const event = publicListing(row, now);
    if (!event) continue;
    events.push(event);
    if (row.source_locale !== locale) toTranslate.set(event.id, event);
  }
  if (!toTranslate.size) return events;

  // Same visibility and review policy as search_dalat_content. Originals remain
  // available if titles haven't been reviewed yet or the lookup times out.
  const { data: titles } = await db.from("content_translations")
    .select("content_id,translated_text")
    .eq("content_type", "event")
    .eq("field_name", "title")
    .eq("target_locale", locale)
    .eq("is_stale", false)
    .or("ai_reviewed_at.not.is.null,translation_status.eq.human")
    .in("content_id", [...toTranslate.keys()])
    .abortSignal(AbortSignal.timeout(2000));
  for (const { content_id, translated_text } of titles ?? []) {
    const event = toTranslate.get(content_id);
    if (event && translated_text?.trim()) event.title = translated_text;
  }
  return events;
}
