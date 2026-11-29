"use client";

import { useState } from "react";
import { Link } from "@/lib/i18n/routing";
import { BadgeCheck, Calendar, Star } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getVenueTypeConfig } from "@/lib/constants/venue-types";
import { triggerHaptic } from "@/lib/haptics";
import { venueDisplayRating } from "@/lib/venues/ratings";
import type { VenueListItem } from "@/lib/types";

interface VenueCardProps {
  venue: VenueListItem;
  className?: string;
}

export function VenueCard({ venue, className }: VenueCardProps) {
  const t = useTranslations("venues");
  const format = useFormatter();
  const rating = venueDisplayRating(venue);
  const typeConfig = getVenueTypeConfig(venue.venue_type);
  const TypeIcon = typeConfig.icon;
  const [imageError, setImageError] = useState(false);

  return (
    <Link href={`/venues/${venue.slug}`} onClick={() => triggerHaptic("selection")}>
      <Card
        className={cn(
          "overflow-hidden hover:border-primary/50 transition-all active:scale-[0.98]",
          className
        )}
      >
        {/* Cover image with subtle overlay for text readability */}
        {venue.cover_photo_url && !imageError ? (
          <div className="relative aspect-[2/1]">
            <img
              src={venue.cover_photo_url}
              alt=""
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
            />
            {/* Subtle gradient for logo visibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

            {/* Logo overlay on cover - bottom left */}
            {venue.logo_url && (
              <div className="absolute bottom-3 left-3">
                <img
                  src={venue.logo_url}
                  alt=""
                  className="w-10 h-10 rounded-lg object-cover ring-2 ring-white/20 shadow-lg"
                />
              </div>
            )}

            {/* Event indicator - subtle dot in corner if has events */}
            {(venue.has_happening_now || venue.upcoming_event_count > 0) && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {venue.has_happening_now ? (
                  <span className="w-2 h-2 bg-white rounded-full shadow-lg animate-pulse" />
                ) : venue.upcoming_event_count > 0 ? (
                  <span className="flex items-center gap-1 text-xs text-white/90 bg-black/30 backdrop-blur-sm px-2 py-0.5 rounded-pill">
                    <Calendar className="w-3 h-3" />
                    {venue.upcoming_event_count}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        ) : (
          /* No cover or failed to load - clean minimal placeholder with logo */
          <div className="aspect-[2/1] bg-muted/50 flex items-center justify-center relative">
            <TypeIcon className="w-8 h-8 text-muted-foreground/50" />
            {/* Show logo in placeholder if available */}
            {venue.logo_url && (
              <div className="absolute bottom-3 left-3">
                <img
                  src={venue.logo_url}
                  alt=""
                  className="w-10 h-10 rounded-lg object-cover ring-2 ring-background/20 shadow-lg"
                />
              </div>
            )}
            {/* Event indicator in placeholder too */}
            {(venue.has_happening_now || venue.upcoming_event_count > 0) && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {venue.has_happening_now ? (
                  <span className="w-2 h-2 bg-foreground/60 rounded-full shadow-lg animate-pulse" />
                ) : venue.upcoming_event_count > 0 ? (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground bg-background/50 backdrop-blur-sm px-2 py-0.5 rounded-pill">
                    <Calendar className="w-3 h-3" />
                    {venue.upcoming_event_count}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        )}

        <CardContent className="p-4">
          {/* Name and verified badge */}
          <h3 className="font-semibold truncate flex items-center gap-1.5">
            {venue.name}
            {venue.is_verified && (
              <BadgeCheck className="w-4 h-4 text-primary flex-shrink-0" />
            )}
          </h3>

          {/* Type - subtle, muted text only */}
          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted-foreground">
            <span>{t(`types.${venue.venue_type ?? "other"}`)}</span>
            {rating && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span className="font-medium text-foreground">{format.number(rating.average, { minimumFractionDigits: 1 })}</span>
                <span>{rating.source}</span>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
