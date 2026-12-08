import type { SupabaseClient } from "@supabase/supabase-js";
import { googleMapsSearchUrl } from "@/lib/geo/location-form-values";
import { getDateTimeInDaLat } from "@/lib/timezone";
import { getVenueSearchDirectory } from "@/lib/venues/directory-search";
import { normalizeVenueSearchText, normalizeVenueStreet } from "@/lib/venues/search";
import type { IntakeDraft } from "./intake-draft";

export async function matchIntakeDraft(db: SupabaseClient, userId: string, draft: IntakeDraft) {
  const place = normalizeVenueSearchText(draft.locationName);
  const address = normalizeVenueStreet(draft.address);
  const now = new Date().toISOString();
  const history = () => db.from("events").select("id,title,slug,starts_at,venue_id")
    .eq("created_by", userId)
    .eq("status", "published")
    .or("tribe_id.is.null,tribe_visibility.eq.public")
    .not("has_private_details", "is", true);
  // Bound the history scan to this host, including upcoming events and recent editions.
  const [directory, upcoming, past] = await Promise.all([
    place.length >= 4 || /^\d/.test(address) ? getVenueSearchDirectory().catch(() => []) : [],
    draft.title && draft.date ? history().order("starts_at").gte("starts_at", now).limit(100) : null,
    draft.title ? history().order("starts_at", { ascending: false }).lt("starts_at", now).limit(100) : null,
  ]);

  const candidates = directory.filter((venue) => {
    const matchingName = place.length >= 4 && [venue.name, venue.slug ?? ""]
      .some((name) => normalizeVenueSearchText(name) === place);
    const matchingStreet = /^\d/.test(address) && normalizeVenueStreet(venue.address) === address;
    return place ? matchingName && (!/^\d/.test(address) || matchingStreet) : matchingStreet;
  });
  const canonical = candidates.length === 1 ? candidates[0] : undefined;
  const venue = canonical ? {
    id: canonical.id, name: canonical.name, address: canonical.address || draft.address,
    latitude: canonical.geocode_source === "osm_street" ? null : canonical.latitude,
    longitude: canonical.geocode_source === "osm_street" ? null : canonical.longitude,
    googleMapsUrl: canonical.google_maps_url || googleMapsSearchUrl([canonical.name, canonical.address].filter(Boolean).join(", ")),
  } : undefined;

  const title = normalizeVenueSearchText(draft.title);
  const sameTitle = (event: { title: string }) => title.length >= 4 && normalizeVenueSearchText(event.title) === title;
  const onRequestedDate = (upcoming?.data ?? []).find((event) => {
    const { date, time } = getDateTimeInDaLat(event.starts_at);
    return sameTitle(event) && date === draft.date && (!draft.time || draft.time === time) &&
      (!venue || event.venue_id === venue.id);
  });
  const previous = (past?.data ?? []).find((event) => sameTitle(event) && (!venue || event.venue_id === venue.id));
  const match = onRequestedDate ?? previous;
  return {
    ...draft,
    ...(venue && { venue }),
    ...(match && { existingEvent: { id: match.id, slug: match.slug, title: match.title, sameDate: !!onRequestedDate } }),
    ...(previous && venue && { previousEventId: previous.id }),
  };
}
