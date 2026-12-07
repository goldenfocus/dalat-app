import type { SupabaseClient } from "@supabase/supabase-js";
import { isDefaultImageUrl } from "@/lib/media-utils";

export function isGeneratedEventFallback(url?: string | null): boolean {
  return !!url?.startsWith("https://cdn.dalat.app/event-media/ai-fallback/");
}

export interface EventCoverFields {
  id: string;
  image_url: string | null;
  series_id?: string | null;
  linked_past_event_id?: string | null;
  cover_moment_id?: string | null;
  fallback_moment_id?: string | null;
  fallback_image_url?: string | null;
  fallback_photo_credit?: string | null;
}

type EventCover = { url: string; photoCredit?: string };

export async function resolveEventCover(
  db: SupabaseClient,
  event: EventCoverFields,
  seriesImage?: string | null,
): Promise<EventCover | null> {
  if (event.image_url && !isDefaultImageUrl(event.image_url)) {
    return {
      url: event.image_url,
      photoCredit: event.fallback_moment_id && event.fallback_image_url === event.image_url
        ? event.fallback_photo_credit ?? undefined : undefined,
    };
  }

  const ids = [event.cover_moment_id, event.fallback_moment_id].filter((id): id is string => !!id);
  if (ids.length) {
    // Resolve current source visibility before reusing a stored cross-event photo.
    const { data } = await db.from("moments")
      .select("id, event_id, media_url, events!moments_event_id_fkey!inner(status,series_id,tribe_id,tribe_visibility,has_private_details)")
      .in("id", ids).in("content_type", ["image", "photo"])
      .eq("status", "published").eq("events.status", "published")
      .not("media_url", "is", null);
    for (const id of ids) {
      const moment = data?.find((m) => m.id === id);
      if (!moment?.media_url) continue;
      const source = Array.isArray(moment.events) ? moment.events[0] : moment.events;
      if (!source) continue;
      if (moment.event_id !== event.id) {
        const related = moment.event_id === event.linked_past_event_id ||
          (!!event.series_id && source.series_id === event.series_id);
        if (!related || source.has_private_details || (source.tribe_id && source.tribe_visibility !== "public")) continue;
      }
      // A photographer notification identifies this particular moment. Show it
      // on its destination while it is still a publicly reusable photo.
      return { url: moment.media_url, photoCredit: id === event.fallback_moment_id
        ? event.fallback_photo_credit ?? undefined : undefined };
    }
  }
  if (seriesImage && !isDefaultImageUrl(seriesImage)) return { url: seriesImage };
  // Re-evaluate related posters, promo images and photos through the same
  // public-source lookup as the worker. Source removal takes effect on read.
  const { data: current } = await db.rpc("get_public_event_fallback", { p_event_id: event.id });
  const asset = current?.[0];
  if (asset?.url) return asset.credit ? { url: asset.url, photoCredit: asset.credit } : { url: asset.url };

  // The background job is service-only. Anonymous callers can use its public
  // CDN image after the worker has attached it to this published occurrence.
  if (event.fallback_image_url && isGeneratedEventFallback(event.fallback_image_url)) {
    return { url: event.fallback_image_url };
  }
  return null;
}

/** A series without its own artwork shares the cover of a public edition. */
export async function resolveSeriesCover(
  db: SupabaseClient,
  series: { id: string; image_url: string | null },
): Promise<EventCover | null> {
  if (series.image_url && !isDefaultImageUrl(series.image_url)) return { url: series.image_url };
  const editions = () => db.from("events")
    .select("id,image_url,series_id,linked_past_event_id,cover_moment_id,fallback_moment_id,fallback_image_url,fallback_photo_credit")
    .eq("series_id", series.id).eq("status", "published").eq("has_private_details", false)
    .or("tribe_id.is.null,tribe_visibility.eq.public");
  const now = new Date().toISOString();
  const { data: upcoming } = await editions().gte("starts_at", now)
    .order("starts_at", { ascending: true }).limit(1).maybeSingle();
  if (upcoming) {
    const cover = await resolveEventCover(db, upcoming);
    if (cover) return cover;
  }
  const { data: past } = await editions().lt("starts_at", now)
    .order("starts_at", { ascending: false }).limit(1).maybeSingle();
  return past ? resolveEventCover(db, past) : null;
}
