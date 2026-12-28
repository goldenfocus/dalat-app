import { translatedFields } from "@/lib/translations/public-content";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient, createStaticClient } from "@/lib/supabase/server";
import { ProfileContent } from "./profile-content";
import { OrganizerContent } from "./organizer-content";
import { VenueContent } from "./venue-content";
import {
  generateProfileMetadata,
  generateOrganizerMetadata,
  generateVenueMetadata,
} from "@/lib/metadata";
import type { Profile, Organizer, Locale } from "@/lib/types";
import { isUnroutableUnifiedSlug, isUuid } from "@/lib/slug-guard";
import {
  fetchVenueSearchTranslations,
  venueSearchLocales,
} from "@/lib/venues/search-indexing";
import { getTranslations } from "next-intl/server";

interface PageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
  params: Promise<{ slug: string; locale: string }>;
}

interface SlugResolution {
  found: boolean;
  entity_type?: "venue" | "organizer" | "profile" | "community";
  entity_id?: string;
  is_redirect?: boolean;
  canonical_slug?: string;
}

async function resolveSlug(slug: string): Promise<SlugResolution> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("resolve_unified_slug", {
    p_slug: slug,
  });

  if (error) {
    console.error("Error resolving slug:", error);
    return { found: false };
  }

  return data as SlugResolution;
}

// Fallback resolution for when unified_slugs table doesn't have the entry yet
// This handles the transition period before data migration is complete
async function fallbackResolveSlug(slug: string): Promise<SlugResolution> {
  const supabase = await createClient();

  // Try profile by username first
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("username", slug)
    .single();

  if (profile) {
    return {
      found: true,
      entity_type: "profile",
      entity_id: profile.id,
      is_redirect: false,
      canonical_slug: slug,
    };
  }

  // Try profile by ID (for profiles without username). Only real UUIDs:
  // anything else is a guaranteed Postgres "invalid input syntax for type uuid".
  const { data: profileById } = isUuid(slug)
    ? await supabase.from("profiles").select("id").eq("id", slug).single()
    : { data: null };

  if (profileById) {
    return {
      found: true,
      entity_type: "profile",
      entity_id: profileById.id,
      is_redirect: false,
      canonical_slug: slug,
    };
  }

  // Try venue
  const { data: venue } = await supabase
    .from("venues")
    .select("id, slug")
    .eq("slug", slug)
    .single();

  if (venue) {
    return {
      found: true,
      entity_type: "venue",
      entity_id: venue.id,
      is_redirect: false,
      canonical_slug: venue.slug,
    };
  }

  // Try organizer
  const { data: organizer } = await supabase
    .from("organizers")
    .select("id, slug").is("archived_at", null)
    .eq("slug", slug)
    .single();

  if (organizer) {
    return {
      found: true,
      entity_type: "organizer",
      entity_id: organizer.id,
      is_redirect: false,
      canonical_slug: organizer.slug,
    };
  }

  return { found: false };
}

// Metadata generation
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: rawSlug, locale } = await params;
  const slug = decodeURIComponent(rawSlug).replace(/^@/, "").toLowerCase();
  if (isUnroutableUnifiedSlug(locale, slug)) return { title: "Not found" };

  // Use static client for metadata (no cookies) so OG tags appear in initial <head>
  const supabase = createStaticClient();
  if (!supabase) return { title: "Not found" };

  // Try unified resolution first, fall back to direct lookup
  const { data: rpcResult } = await supabase.rpc("resolve_unified_slug", {
    p_slug: slug,
  });
  let resolution = (rpcResult as SlugResolution) || { found: false };
  if (!resolution.found) {
    // Fallback: try profile, then organizer, then venue
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", slug)
      .single();
    if (profile) {
      resolution = {
        found: true,
        entity_type: "profile",
        entity_id: profile.id,
      };
    } else {
      const { data: org } = await supabase
        .from("organizers")
        .select("id").is("archived_at", null)
        .eq("slug", slug)
        .single();
      if (org) {
        resolution = {
          found: true,
          entity_type: "organizer",
          entity_id: org.id,
        };
      } else {
        const { data: venue } = await supabase
          .from("venues")
          .select("id")
          .eq("slug", slug)
          .single();
        if (venue) {
          resolution = {
            found: true,
            entity_type: "venue",
            entity_id: venue.id,
          };
        }
      }
    }
  }

  if (!resolution.found || !resolution.entity_type || !resolution.entity_id) {
    return { title: "Not found" };
  }

  switch (resolution.entity_type) {
    case "community": {
      const { data: community } = await supabase
        .from("tribes")
        .select("slug")
        .eq("id", resolution.entity_id)
        .maybeSingle();
      if (!community) return { title: "Community not found" };
      const { generateMetadata } = await import("../tribes/[slug]/page");
      return generateMetadata({
        params: Promise.resolve({ slug: community.slug, locale }),
        searchParams: Promise.resolve({}),
      });
    }
    case "profile": {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", resolution.entity_id)
        .single();

      if (!profile) return { title: "Profile not found" };
      if (profile.is_private)
        return {
          title: "Private profile | DaLat.app",
          description: "This profile is private.",
          robots: { index: false, follow: false },
          openGraph: {
            title: "Private profile",
            description: "This profile is private.",
            images: [],
          },
          twitter: {
            card: "summary",
            title: "Private profile",
            description: "This profile is private.",
            images: [],
          },
        };

      const { data: events } = await supabase
        .from("events")
        .select("id")
        .eq("created_by", profile.id)
        .eq("status", "published");

      return generateProfileMetadata(
        profile as Profile,
        locale as Locale,
        events?.length ?? 0,
      );
    }

    case "organizer": {
      const { data: organizer } = await supabase
        .from("organizers")
        .select("*").is("archived_at", null)
        .eq("id", resolution.entity_id)
        .single();

      if (!organizer) return { title: "Organizer not found" };

      const { data: events } = await supabase
        .from("events")
        .select("id")
        .eq("organizer_id", organizer.id)
        .eq("status", "published");

      const translated = await translatedFields(
        "organizer",
        organizer.id,
        locale,
      );
      return generateOrganizerMetadata(
        {
          ...organizer,
          description: translated.get("description") || organizer.description,
        } as Organizer,
        locale as Locale,
        events?.length ?? 0,
      );
    }

    case "venue": {
      const { data: venue } = await supabase
        .from("venues")
        .select("*")
        .eq("id", resolution.entity_id)
        .single();

      if (!venue) return { title: "Venue not found" };

      // Translate descriptive copy only; venue names remain canonical.
      const [venueTranslations, tVenue] = await Promise.all([
        fetchVenueSearchTranslations(supabase, [venue.id]),
        getTranslations({ locale, namespace: "venues" }),
      ]);
      const availableLocales = venueSearchLocales(venue, venueTranslations);
      const description =
        venueTranslations.find((row) => row.target_locale === locale)
          ?.translated_text || venue.description;

      const { data: events } = await supabase
        .from("events")
        .select("id")
        .eq("venue_id", venue.id)
        .eq("status", "published")
        .gte("starts_at", new Date().toISOString());

      return generateVenueMetadata(
        {
          ...venue,
          description,
        },
        locale as Locale,
        events?.length ?? 0,
        {
          availableLocales,
          title: `${venue.name} · ${venue.venue_type ? tVenue(`types.${venue.venue_type}`) : tVenue("title")} · Đà Lạt`,
        },
      );
    }

    default:
      return { title: "Not found" };
  }
}

export default async function UnifiedSlugPage({
  params,
  searchParams,
}: PageProps) {
  const { slug: rawSlug, locale } = await params;
  // Handle @ prefix (for profile URLs like /@username)
  const slug = decodeURIComponent(rawSlug).replace(/^@/, "").toLowerCase();
  // /api/inngest, /zh/manifest.json, scanner paths: never query Supabase.
  if (isUnroutableUnifiedSlug(locale, slug)) notFound();

  // Try unified resolution first, fall back to direct lookup
  let resolution = await resolveSlug(slug);
  if (!resolution.found) {
    resolution = await fallbackResolveSlug(slug);
  }

  if (!resolution.found || !resolution.entity_type || !resolution.entity_id) {
    notFound();
  }

  if (resolution.entity_type === "community") {
    const db = await createClient();
    const { data: community } = await db
      .from("tribes")
      .select("slug")
      .eq("id", resolution.entity_id)
      .maybeSingle();
    if (!community) notFound();
    const incoming = await searchParams;
    const tags = new URLSearchParams();
    for (const key of ["utm_source", "utm_campaign"])
      if (typeof incoming?.[key] === "string") tags.set(key, incoming[key]);
    redirect(
      `/${locale}/communities/${community.slug}${tags.size ? `?${tags}` : ""}`,
    );
  }

  // Handle redirects (non-primary slugs that should redirect to canonical)
  if (
    resolution.is_redirect &&
    resolution.canonical_slug &&
    resolution.canonical_slug !== slug
  ) {
    redirect(`/${locale}/${resolution.canonical_slug}`);
  }

  // Render appropriate content based on entity type
  switch (resolution.entity_type) {
    case "profile":
      return (
        <ProfileContent profileId={resolution.entity_id} locale={locale} />
      );

    case "organizer":
      return (
        <main className="min-h-screen">
          <OrganizerContent
            organizerId={resolution.entity_id}
            locale={locale}
          />
        </main>
      );

    case "venue":
      return (
        <main className="min-h-screen pb-8">
          <VenueContent venueId={resolution.entity_id} locale={locale} />
        </main>
      );

    default:
      notFound();
  }
}
