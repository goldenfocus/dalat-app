import type { SupabaseClient } from "@supabase/supabase-js";
import { isDefaultImageUrl } from "@/lib/media-utils";

export function isGeneratedEventFallback(url?: string | null): boolean {
  return !!url?.startsWith("https://cdn.dalat.app/event-media/ai-fallback/");
}

export interface EventCoverFields {
  id: string;
  image_url: string | null;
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
      .select("id, event_id, media_url, events!moments_event_id_fkey!inner(status,tribe_id,tribe_visibility,has_private_details)")
      .in("id", ids).in("content_type", ["image", "photo"])
      .eq("status", "published").eq("events.status", "published")
      .not("media_url", "is", null);
    for (const id of ids) {
      const moment = data?.find((m) => m.id === id);
      if (!moment?.media_url) continue;
      const source = Array.isArray(moment.events) ? moment.events[0] : moment.events;
      if (!source || (moment.event_id !== event.id &&
          (source.has_private_details || (source.tribe_id && source.tribe_visibility !== "public")))) continue;
      // A photographer notification identifies this particular moment. Show it
      // on its destination while it is still a publicly reusable photo.
      return { url: moment.media_url, photoCredit: id === event.fallback_moment_id
        ? event.fallback_photo_credit ?? undefined : undefined };
    }
  }
  if (seriesImage && !isDefaultImageUrl(seriesImage)) return { url: seriesImage };
  if (event.fallback_image_url && isGeneratedEventFallback(event.fallback_image_url)) {
    return { url: event.fallback_image_url };
  }
  return null;
}
