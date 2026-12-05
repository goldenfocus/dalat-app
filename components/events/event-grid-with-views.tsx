"use client";

import { useEffect, useState } from "react";
import type { MoreAtVenueHomeLinkData } from "./more-at-venue-home-link";
import { useEventViewPreferences } from "@/lib/hooks/use-local-storage";
import type { CardEvent, EventCounts, EventSocial } from "@/lib/types";

type EventGridComponent = typeof import("./event-grid").EventGrid;

interface EventGridWithViewsProps {
  /** Server-rendered default (grid + default density) — zero card hydration */
  children: React.ReactNode;
  events: CardEvent[];
  counts: Record<string, EventCounts | undefined>;
  eventTranslations: Record<string, { title?: string } | undefined>;
  seriesRrules?: Record<string, string>;
  social?: Record<string, EventSocial | undefined>;
  moreAtVenue?: Record<string, MoreAtVenueHomeLinkData>;
}

/**
 * Progressive enhancement over server-first event cards.
 *
 * Default path (majority of users): show RSC children, no card JS.
 * Non-default view prefs (list / immersive / compact): client EventGrid.
 */
export function EventGridWithViews({
  children,
  events,
  counts,
  eventTranslations,
  seriesRrules = {},
  social = {},
  moreAtVenue,
}: EventGridWithViewsProps) {
  const { mode, density } = useEventViewPreferences();
  const isDefault = mode === "grid" && density === "default";

  // The client cards are downloaded only by visitors who chose list /
  // immersive / compact. Loading them in an effect also keeps hydration on
  // the server markup (localStorage prefs apply after mount), and the server
  // grid stays on screen until the replacement is ready to render.
  const [EventGrid, setEventGrid] = useState<EventGridComponent | null>(null);
  useEffect(() => {
    if (isDefault || EventGrid) return;
    let cancelled = false;
    void import("./event-grid").then((mod) => {
      if (!cancelled) setEventGrid(() => mod.EventGrid);
    });
    return () => {
      cancelled = true;
    };
  }, [isDefault, EventGrid]);

  if (isDefault || !EventGrid) {
    return <>{children}</>;
  }

  // Client EventGrid expects a Map; rebuild from the serializable record.
  const translationMap = new Map<string, { title?: string }>();
  for (const [id, value] of Object.entries(eventTranslations)) {
    if (value) translationMap.set(id, value);
  }

  return (
    <EventGrid
      events={events}
      counts={counts}
      social={social}
      eventTranslations={translationMap}
      seriesRrules={seriesRrules}
      moreAtVenue={moreAtVenue}
    />
  );
}
