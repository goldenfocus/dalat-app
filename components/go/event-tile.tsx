import { Link } from "@/lib/i18n/routing";
import { ResilientImage } from "@/components/ui/resilient-image";
import { eventImageAlt } from "@/lib/events/image-alt";
import { getCardCoverUrl } from "@/lib/events/social-proof";
import { optimizedImageUrl } from "@/lib/image-cdn";
import { isVideoUrl } from "@/lib/media-utils";
import { decodeUnicodeEscapes } from "@/lib/utils";
import type { EventWithSeriesData } from "@/lib/types";

export interface TileText {
  when: string;
  price: string | null;
  join: string;
  live?: string;
  title: string;
}

export function EventTile({
  event,
  text,
  big = false,
}: {
  event: EventWithSeriesData;
  text: TileText;
  big?: boolean;
}) {
  const cover = getCardCoverUrl(event.image_url, undefined);
  const photo = cover && !isVideoUrl(cover) ? cover : null;
  const src = photo
    ? optimizedImageUrl(photo, { width: big ? 640 : 360, quality: 70 }) || photo
    : null;

  return (
    <Link
      href={`/events/${event.slug}`}
      prefetch={false}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm active:scale-[0.98]"
    >
      <div className="relative aspect-square w-full bg-neutral-100">
        {photo && src ? (
          <ResilientImage
            src={src}
            fallbackSrc={photo}
            alt={eventImageAlt(event, text.title)}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        {text.live && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#d71920] px-2 py-0.5 text-[11px] font-bold text-white">
            <span className="size-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
            {text.live}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-[14px] font-medium leading-5 text-neutral-800">
          {decodeUnicodeEscapes(text.title)}
        </h3>
        <p className="line-clamp-1 text-[12px] text-neutral-500">
          {event.location_name ? `${event.location_name} · ` : ""}
          {text.when}
        </p>
        {text.price && <p className="text-[15px] font-bold text-[#d71920]">{text.price}</p>}
        <span className="mt-auto inline-flex h-9 items-center justify-center rounded-full bg-[#d71920] text-[13px] font-semibold text-white group-active:bg-[#b5151b]">
          {text.join}
        </span>
      </div>
    </Link>
  );
}
