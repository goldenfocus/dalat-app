export const CURATOR = {
  id: "dalat-app-ai",
  name: "Dalat.app AI",
  avatar: "/dalat-ai.svg",
} as const;

export type Attribution = "native" | "organizer" | "creator" | "venue" | "curator";

type Listing = {
  attribution_kind?: Attribution | null;
  source_platform?: string | null;
  curator_id?: string | null;
  event_creator_id?: string | null;
  created_by?: string;
  has_private_details?: boolean;
};

/** Also safe during a rolling deployment or an incomplete select. */
export function attribution(listing: Listing): Attribution {
  if (listing.curator_id === CURATOR.id) return "curator";
  if (listing.attribution_kind === "organizer") return "organizer";
  if (listing.attribution_kind === "creator" && listing.event_creator_id &&
      listing.event_creator_id === listing.created_by) return "creator";
  if (listing.attribution_kind === "venue" && !listing.has_private_details) return "venue";
  return listing.attribution_kind === "curator" ||
    (listing.source_platform && !["manual", "manual-editorial", "user-submitted"].includes(listing.source_platform))
    ? "curator" : "native";
}
