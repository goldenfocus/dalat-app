"use client";

import Image from "next/image";
import { Link } from "@/lib/i18n/routing";
import type { CalendarEvent } from "@/lib/calendar";
import { OriginalText } from "@/components/ui/original-text";
import { formatInDaLat } from "@/lib/timezone";
import { formatEventClockLabel, startTimeMode } from "@/lib/events/schedule-time-display";
import { cn, decodeUnicodeEscapes } from "@/lib/utils";
import { MapPin, Clock } from "lucide-react";
import { cloudflareLoader } from "@/lib/image-cdn";

interface EventCardFullProps {
  event: CalendarEvent;
  isPast?: boolean;
}

export function EventCardFull({ event, isPast }: EventCardFullProps) {
  const timeMode = startTimeMode(event.source_metadata, event.starts_at);
  const startTime = formatEventClockLabel(
    event.source_metadata,
    event.starts_at,
    formatInDaLat(event.starts_at, "h:mm a"),
  );
  const endTime =
    timeMode === "clock" && event.ends_at
      ? formatInDaLat(event.ends_at, "h:mm a")
      : null;

  return (
    <div>
    <Link
      href={`/events/${event.slug}`}
      className={cn(
        "block p-4 rounded-xl border bg-card hover:bg-muted/50 transition-all",
        "active:scale-[0.99]",
        isPast && "opacity-60"
      )}
    >
      <div className="flex gap-4">
        {/* Event image */}
        {event.image_url ? (
          <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted relative">
            <Image
              loader={cloudflareLoader}
              src={event.image_url}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="w-20 h-20 rounded-lg flex-shrink-0 bg-muted flex items-center justify-center">
            <Clock className="w-6 h-6 text-muted-foreground" />
          </div>
        )}

        {/* Event details */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h4 className="font-semibold text-base line-clamp-2 mb-2">
            {event.title}
          </h4>

          {/* Time */}
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {startTime}
              {endTime && ` - ${endTime}`}
            </span>
          </div>

          {/* Location */}
          {event.location_name && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="w-3.5 h-3.5" />
              <span className="truncate">{decodeUnicodeEscapes(event.location_name)}</span>
            </div>
          )}

          {/* Past event badge */}
          {isPast && (
            <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-pill bg-muted text-muted-foreground">
              Past event
            </span>
          )}
        </div>
      </div>
    </Link>
    {event.originalTitle && <OriginalText text={event.originalTitle} sourceLocale={event.source_locale ?? undefined} className="px-2" />}
    </div>
  );
}
