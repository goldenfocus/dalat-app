import { createClient } from "@/lib/supabase/server";
import type { VenueRatingSummary } from "@/lib/venues/ratings";
import { VenueRating } from "./venue-rating";

export async function VenueRatingSection({ venueId, slug }: { venueId: string; slug: string }) {
  const db = await createClient();
  const [summaries, session] = await Promise.all([
    db.rpc("get_venue_rating_summaries", { p_venue_ids: [venueId] }),
    db.auth.getClaims(),
  ]);

  if (summaries.error) return null;

  const claims = session.data?.claims;
  const userId = claims?.sub && !claims.is_anonymous ? claims.sub : null;
  const ownRating = userId
    ? await db.from("venue_ratings").select("stars").eq("venue_id", venueId).eq("user_id", userId).maybeSingle()
    : null;

  return (
    <VenueRating
      key={`${venueId}:${userId ?? ""}`}
      venueId={venueId}
      slug={slug}
      userId={userId}
      initialStars={ownRating?.data?.stars ?? null}
      summary={(summaries.data?.[0] as VenueRatingSummary | undefined) ?? null}
    />
  );
}
