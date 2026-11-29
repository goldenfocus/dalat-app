import { toCardEvent } from "@/lib/events/card-event";
import { EventCardClient, type EventCardProps } from "./event-card-client";

/**
 * The event card for server pages. They hold whole database rows; only the
 * fields a card renders may cross into the browser, so the row is projected
 * here, before React serializes the client component's props into the page.
 */
export function EventCard({ event, ...props }: EventCardProps) {
  return <EventCardClient event={toCardEvent(event)} {...props} />;
}
