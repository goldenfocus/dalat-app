export const VENUE_RATING_THRESHOLDS = [5, 4.5, 4, 3] as const;

export type VenueRatingSummary = {
  venue_id: string;
  average: number;
  rating_count: number;
};

export function venueDisplayRating(venue: {
  community_rating?: VenueRatingSummary | null;
  google_rating?: number | null;
}) {
  if (venue.community_rating) {
    return { average: venue.community_rating.average, source: "Dalat.app" };
  }

  return venue.google_rating == null
    ? null
    : { average: venue.google_rating, source: "Google" };
}

export function venueRatingThreshold(value: string | null | undefined) {
  return VENUE_RATING_THRESHOLDS.find((threshold) => String(threshold) === value) ?? null;
}
