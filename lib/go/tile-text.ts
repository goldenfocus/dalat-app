import { formatEventDateTimeLabel } from "@/lib/events/schedule-time-display";
import { formatInDaLatAsync } from "@/lib/timezone";
import { isLive, minPrice } from "@/lib/go/catalog";
import type { TileText } from "@/components/go/event-tile";
import type { Locale } from "@/lib/i18n/routing";
import type { EventWithSeriesData } from "@/lib/types";

export interface TileStrings {
  join: string;
  free: string;
  live: string;
}

export async function tileText(
  event: EventWithSeriesData,
  locale: Locale,
  strings: TileStrings,
): Promise<TileText> {
  const [date, clock] = await Promise.all([
    formatInDaLatAsync(event.starts_at, "EEE d/M", locale),
    formatInDaLatAsync(event.starts_at, "HH:mm", locale),
  ]);
  const paid = minPrice(event);
  const price =
    event.price_type === "free"
      ? strings.free
      : paid
        ? new Intl.NumberFormat(locale, { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(paid)
        : null;
  return {
    title: event.title,
    when: formatEventDateTimeLabel(event.source_metadata, event.starts_at, date, clock),
    price,
    join: strings.join,
    live: isLive(event) ? strings.live : undefined,
  };
}
