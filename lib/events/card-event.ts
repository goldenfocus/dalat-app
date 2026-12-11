import { automaticCover } from "./automatic-flyer";
import { isDefaultImageUrl } from "@/lib/media-utils";
import type { CardEvent } from "@/lib/types";

/**
 * The only `source_metadata` keys a card reads: the clock label
 * (schedule-time-display) and the image alt (image-alt).
 *
 * Everything else in that column is ingest bookkeeping — source chats and
 * their ids, who shared a post, review state, extraction notes. Card props are
 * serialized into public HTML, so none of it may ride along.
 */
const CARD_METADATA_KEYS = [
  "schedule_policy",
  "time_precision",
  "activity_media_url",
  "activity_media_alt",
  "activity_media_provenance",
] as const;

export function cardSourceMetadata(
  metadata: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!metadata) return null;
  const kept: Record<string, unknown> = {};
  for (const key of CARD_METADATA_KEYS) {
    if (metadata[key] != null) kept[key] = metadata[key];
  }
  return Object.keys(kept).length > 0 ? kept : null;
}

/**
 * Strip a full row down to the fields cards actually render. Call it on the
 * server, wherever an event is handed to a client component.
 */
export function toCardEvent(event: CardEvent & { fallback_image_url?: string | null }): CardEvent {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    image_url: (!event.image_url || isDefaultImageUrl(event.image_url)) && automaticCover(event.fallback_image_url)
      ? event.fallback_image_url! : event.image_url,
    image_fit: event.image_fit,
    focal_point: event.focal_point,
    location_name: event.location_name,
    starts_at: event.starts_at,
    ends_at: event.ends_at,
    capacity: event.capacity,
    sponsor_tier: event.sponsor_tier,
    source_locale: event.source_locale,
    source_metadata: cardSourceMetadata(event.source_metadata),
    source_platform: event.source_platform,
  };
}
