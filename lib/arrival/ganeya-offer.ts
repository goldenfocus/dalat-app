import type { ArrivalContext } from "./types";

const GANEYA_FREE_SET_RSVP_LIMIT = 20;
export const GANEYA_LAUNCH_EVENT_SLUG = "sushi-language-exchange-ganeya-2026-12-03";

export function isGaneyaLaunchOffer(slug: string) {
  return slug === GANEYA_LAUNCH_EVENT_SLUG;
}

export function hasGaneyaFreeSet(context: ArrivalContext) {
  const position = context.sponsorEligibility?.position;
  return isGaneyaLaunchOffer(context.event.slug) && !context.event.sponsorship
    && context.rsvpStatus === "going" && position != null && position <= GANEYA_FREE_SET_RSVP_LIMIT;
}
