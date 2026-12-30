import { flyerSource } from "@/lib/events/automatic-flyer";
import { EventContactLinks } from "@/components/events/event-contact-links";
import { hasEventProfile, publicEventName } from "@/lib/auth/event-profile";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { withVenueCredits } from "@/lib/moments/venue-credit";
import { canEditEvent } from "@/lib/events/editor-access";
import { eventParticipationVisibility } from "@/lib/events/participation-visibility";
import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";
import { CommunityRsvpProvider, CommunityActionNotice } from "@/components/events/community-rsvp";
import { ActivitySourceFooter } from "@/components/events/activity-source-footer";
import { EventAttribution } from "@/components/events/event-attribution";
import { attribution } from "@/lib/events/attribution";
import { isWhatsAppSourced } from "@/lib/events/whatsapp-source";
import { resolveEventCover, isGeneratedEventFallback, type EventCoverFields } from "@/lib/events/event-cover";
import { eventImageAlt } from "@/lib/events/image-alt";
import { resolveCanonicalEventSlug } from "@/lib/events/slug-resolution";
import { notFound, permanentRedirect } from "next/navigation";
import { Link } from "@/lib/i18n/routing";
import { Suspense, cache } from "react";
import type { Metadata } from "next";

// Increase serverless function timeout (Vercel Pro required for >10s)
export const maxDuration = 60;
import {
  Calendar,
  Users,
  ExternalLink,
  Link2,
  Repeat,
  Video,
  Music,
  Play,
  Lock,
  Ticket,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { shouldShowGoingCount } from "@/lib/events/social-proof";
import { createClient, createStaticClient } from "@/lib/supabase/server";
import {
  getTranslationsWithFallback,
  isValidContentLocale,
  getBlogTranslations,
} from "@/lib/translations";
import { getImageJobsAdmin } from "@/lib/ai/image-jobs";
import { hasEventEnded, isRecapEventPublic } from "@/lib/blog/enqueue-recap";
import { EventRecapCard } from "@/components/events/event-recap-card";
import { hasRoleLevel, type ContentLocale, type Locale } from "@/lib/types";
import {
  JsonLd,
  generateEventSchema,
  generateBreadcrumbSchema,
} from "@/lib/structured-data";
import {
  buildAlternates,
  localeUrl,
  resolveEventIndexableLocales,
} from "@/lib/metadata";
import { getEventIndexingReadiness } from "@/lib/translations-readiness";
import { buildSocialCardImageUrl } from "@/lib/events/share-preview";
import { TranslatedFrom } from "@/components/ui/translation-badge";
import { EventTranslationRefresh } from "@/components/events/event-translation-refresh";
import { Card, CardContent } from "@/components/ui/card";
import {
  RsvpButton,
  CelebrationProvider,
  RsvpCardObserver,
} from "@/components/events/rsvp-button";
import { FeedbackBadge } from "@/components/events/event-feedback";
import { EventActions } from "@/components/events/event-actions";
import { EventGamePlan } from "@/components/events/event-game-plan";
import { EventSettingsSheet } from "@/components/events/event-settings-sheet";
import { InviteModal } from "@/components/events/invite-modal";
import { EventShareButton } from "@/components/events/event-share-button";
import { AddToCalendar } from "@/components/events/add-to-calendar";
import { EventLocation } from "@/components/events/event-location";
import { LOCATION_VENUE_FIELDS, resolveEventLocation, type LocationVenue } from "@/lib/events/location";
import { ConfirmAttendanceHandler } from "@/components/events/confirm-attendance-handler";
import { AttendeeList } from "@/components/events/attendee-list";
import { ReconfirmationBadge } from "@/components/events/reconfirmation-badge";
import { EventMediaDisplay } from "@/components/events/event-media-display";
import { EventDefaultImage } from "@/components/events/event-default-image";
import { formatInDaLat } from "@/lib/timezone";
import { getEventDateDisplay } from "@/lib/events/event-date-range";
import { startTimeMode } from "@/lib/events/schedule-time-display";
import { MoreFromOrganizer } from "@/components/events/more-from-organizer";
import { TribeChip, type ChipTribe } from "@/components/tribes/tribe-chip";
import { MoreAtVenue } from "@/components/events/more-at-venue";
import { EventVenueLinks } from "@/components/events/event-venue-links";
import { EventPreorderCard } from "@/components/menu/event-preorder-card";
import { EventArrivalCard } from "@/components/arrival/event-arrival-card";
import { getDrinkSelection } from "@/lib/arrival/drink-selection";
import { StaffDeskEntry } from "@/components/arrival/staff-desk-entry";
import { EventPractice } from "@/components/practice/event-practice";
import { hasPracticeTables } from "@/lib/practice/events";
import { Linkify } from "@/lib/linkify";
import { ExpandableText } from "@/components/ui/expandable-text";
import { MomentsPreview, PastEventMomentsShowcase } from "@/components/moments";
import { SponsorDisplay } from "@/components/events/sponsor-display";
import { getEventQuestionnaireServer } from "@/lib/questionnaire-server";
import { ClickableTagList } from "@/components/events/clickable-tag-list";
import { EventMaterialsSummary } from "@/components/events/event-materials";
import { EventMaterialsStructuredData } from "@/components/events/event-materials-structured-data";
import { EventCommentsSection } from "@/components/comments";
import { PromoMediaSection } from "@/components/events/promo-media-section";
import { ActivityGraphQuickFacts } from "@/components/events/activity-graph-quick-facts";
import type {
  Event,
  EventCounts,
  EventPrivateDetails,
  Rsvp,
  Profile,
  Organizer,
  MomentWithProfile,
  MomentCounts,
  EventSettings,
  Sponsor,
  EventSponsor,
  UserRole,
  EventSeries,
  EventMaterial,
  EventPromoMedia,
  PromoSource,
} from "@/lib/types";

interface PageProps {
  params: Promise<{ slug: string; locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Generate dynamic OG metadata for social sharing
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, locale } = await params;
  // Use static client (no cookies) so metadata resolves before <head> flush.
  // This ensures OG tags are visible to all social media crawlers (Zalo, Line, etc.)
  const supabase = createStaticClient();
  if (!supabase) return { title: "Event" };

  // Resolve aliases first, and never use .single() on a miss: PostgREST 406
  // from .single() can abort this Server Component before the page redirects.
  const canonicalSlug = await resolveCanonicalEventSlug(supabase, slug);
  if (!canonicalSlug) {
    return {
      title: "Event not found",
    };
  }
  if (canonicalSlug !== slug) {
    const localePrefix = locale === "en" ? "" : `/${locale}`;
    permanentRedirect(`${localePrefix}/events/${canonicalSlug}`);
  }

  const { data: rows } = await supabase
    .from("events")
    .select(
      `id, title, description, location_name, address, google_maps_url, latitude, longitude, starts_at, source_locale, source_metadata, updated_at, ends_at, status, has_private_details, is_online, tribe_id, tribe_visibility, venue_id, venues(${LOCATION_VENUE_FIELDS}), event_series(venues(${LOCATION_VENUE_FIELDS}))`,
    )
    .eq("slug", canonicalSlug)
    .limit(1);
  const row = rows?.[0];

  if (!row) {
    return {
      title: "Event not found",
    };
  }

  // PostgREST returns these many-to-one relations as single records.
  const joined = row as unknown as { venues: LocationVenue | null; event_series: { venues: LocationVenue | null } | null };
  const event = resolveEventLocation(row, row.venue_id ? joined.venues : joined.event_series?.venues);

  // Mixed-language posts can have a translated title even in the description's
  // source language. Prefer stored field translations; originals remain fallback.
  const sourceLocale = event.source_locale;

  const translations =
    isValidContentLocale(locale)
      ? await getTranslationsWithFallback(
          "event",
          event.id,
          locale as ContentLocale,
          {
            title: event.title,
            description: event.description,
            text_content: null,
            bio: null,
            story_content: null,
            technical_content: null,
            meta_description: null,
          },
          undefined,
          sourceLocale,
        )
      : { title: event.title, description: event.description };

  const title = translations.title || event.title;
  const eventDescription = translations.description ?? event.description;

  // Only advertise locale variants whose source-backed title and description
  // are actually present. If the readiness query fails, keep the source locale
  // indexable and fail closed for fallback-language variants.
  let readinessLocales: ContentLocale[] = [];
  let readinessQueryFailed = false;
  try {
    const readiness = await getEventIndexingReadiness(supabase, event.id);
    readinessLocales = readiness?.readyLocales ?? [];
  } catch (error) {
    console.error("[event metadata] translation readiness failed", error);
    readinessQueryFailed = true;
  }
  const readyLocales = resolveEventIndexableLocales(
    readinessLocales,
    sourceLocale,
    readinessQueryFailed,
  );
  const localeIsReady =
    isValidContentLocale(locale) && readyLocales.includes(locale);

  const seoTimeMode = startTimeMode(event.source_metadata, event.starts_at);
  const eventDate =
    seoTimeMode === "tbd"
      ? `${formatInDaLat(event.starts_at, "EEE, MMM d")} · TBD`
      : seoTimeMode === "date_only"
        ? formatInDaLat(event.starts_at, "EEE, MMM d")
        : formatInDaLat(event.starts_at, "EEE, MMM d 'at' h:mm a");

  // Use keyword-enriched description that ensures Đà Lạt context
  const { buildSeoDescription } = await import("@/lib/seo/dalat-keywords");
  const publishedRecap =
    isRecapEventPublic(event) && hasEventEnded(event)
      ? await getEventRecap(event.id, locale)
      : null;
  const description =
    publishedRecap?.metaDescription ||
    buildSeoDescription(eventDescription, {
      contentType: "event",
      title,
      location_name: event.location_name,
      date: eventDate,
    });

  // Use absolute URL with locale for proper link previews on messaging apps
  // (en lives at the root — /en/... 307-redirects, which breaks canonicals)
  const canonicalUrl = localeUrl(locale as Locale, `/events/${slug}`);

  // Always share a correctly cropped 1200x630 card. Cloudflare converts the
  // generated PNG to a compact JPEG so chat crawlers never fetch a raw upload.
  const ogImageSourceUrl = `${localeUrl(locale as Locale, `/events/${slug}/og-image`)}?v=${Date.parse(event.updated_at) || 0}`;
  const ogImageUrl = buildSocialCardImageUrl(ogImageSourceUrl);

  // Generate keyword-enriched metadata
  const { getEventSeoKeywords } = await import("@/lib/seo/dalat-keywords");
  const keywords = getEventSeoKeywords(
    { title, location_name: event.location_name },
    locale,
  );

  return {
    title: `${title} | ĐàLạt.app`,
    description,
    keywords,
    // Without this, the page inherits the locale layout's homepage canonical
    alternates: buildAlternates(
      locale as Locale,
      `/events/${slug}`,
      readyLocales,
    ),
    robots: localeIsReady
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : {
          index: false,
          follow: true,
          googleBot: { index: false, follow: true },
        },
    openGraph: {
      title,
      description,
      type: "website",
      url: canonicalUrl,
      siteName: "ĐàLạt.app",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

type OrganizerWithOwner = Organizer & {
  owner: Pick<Profile, "avatar_url" | "display_name" | "username"> | null;
};

type VenueInfo = LocationVenue;

type EventWithJoins = Omit<Event, "venues"> & EventCoverFields & {
  profiles: Profile;
  organizers: OrganizerWithOwner | null;
  event_series: (Pick<EventSeries, "slug" | "title" | "rrule" | "venue_id" | "image_url"> & { venues: LocationVenue | null }) | null;
  venues: VenueInfo | null;
  tribes: (ChipTribe & { id: string }) | null;
};

type GetEventResult =
  | { type: "found"; event: EventWithJoins }
  | { type: "redirect"; newSlug: string }
  | { type: "not_found" };

async function getEvent(slug: string): Promise<GetEventResult> {
  // Resolve the alias before createClient()/cookies() so Next can still
  // send a 308. Touching cookies first starts a streamed document, and
  // permanentRedirect then becomes a 200 + meta refresh.
  const staticClient = createStaticClient();
  let canonicalSlug = staticClient ? await resolveCanonicalEventSlug(staticClient, slug) : null;
  let supabase: Awaited<ReturnType<typeof createClient>> | undefined;
  if (!canonicalSlug) {
    // Members-only events are resolved with the viewer's session and normal RLS.
    supabase = await createClient();
    canonicalSlug = await resolveCanonicalEventSlug(supabase, slug);
  }
  if (!canonicalSlug) {
    return { type: "not_found" };
  }
  if (canonicalSlug !== slug) {
    return { type: "redirect", newSlug: canonicalSlug };
  }

  supabase ??= await createClient();

  // Include organizer's owner profile for avatar fallback when organizer has no logo.
  // Use limit(1), not .single(): a 406 miss would skip the redirect path above.
  const { data: rows, error } = await supabase
    .from("events")
    .select(
      `*, profiles!events_created_by_fkey(*), organizers(*, owner:profiles!owner_id(avatar_url, display_name, username)), event_series(slug, title, rrule, venue_id, image_url, venues(${LOCATION_VENUE_FIELDS})), venues(${LOCATION_VENUE_FIELDS}), tribes(id, slug, name, cover_image_url, access_type, settings)`,
    )
    .eq("slug", slug)
    .limit(1);
  const event = rows?.[0];

  if (!error && event) {
    const joined = event as EventWithJoins;
    const venue = joined.venue_id ? joined.venues : joined.event_series?.venues;
    return { type: "found", event: { ...resolveEventLocation(joined, venue), venues: joined.has_private_details ? null : venue ?? null } };
  }

  return { type: "not_found" };
}

async function getOrganizerEvents(
  organizerId: string,
): Promise<
  Pick<
    Event,
    | "id"
    | "slug"
    | "title"
    | "image_url"
    | "starts_at"
    | "location_name"
    | "status"
  >[]
> {
  const supabase = await createClient();

  // Only fetch fields needed for MoreFromOrganizer component
  const { data } = await supabase
    .from("events")
    .select("id, slug, title, image_url, starts_at, location_name, status")
    .eq("organizer_id", organizerId)
    .eq("status", "published")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(10);

  return (data ?? []) as Pick<
    Event,
    | "id"
    | "slug"
    | "title"
    | "image_url"
    | "starts_at"
    | "location_name"
    | "status"
  >[];
}

async function getEventCounts(eventId: string): Promise<EventCounts | null> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("get_event_counts", {
    p_event_id: eventId,
  });

  return data as EventCounts | null;
}

interface FeedbackStats {
  total: number;
  positive_percentage: number | null;
  amazing: number;
  good: number;
  okay: number;
  not_great: number;
}

async function getFeedbackStats(
  eventId: string,
): Promise<FeedbackStats | null> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("get_event_feedback_stats", {
    p_event_id: eventId,
  });

  return data as FeedbackStats | null;
}

async function getPrivateDetails(
  eventId: string,
  hasPrivateDetails: boolean,
): Promise<EventPrivateDetails | null> {
  if (!hasPrivateDetails) return null;

  const supabase = await createClient();

  // RLS returns a row only for the host, admins, or guests who are going —
  // everyone else gets null and sees the lock hint instead.
  const { data } = await supabase
    .from("event_private_details")
    .select("*")
    .eq("event_id", eventId)
    .maybeSingle();

  return data as EventPrivateDetails | null;
}

async function getCurrentUserRsvp(eventId: string): Promise<Rsvp | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("rsvps")
    .select("*")
    .eq("event_id", eventId)
    .eq("user_id", user.id)
    .single();

  return data as Rsvp | null;
}

async function getWaitlistPosition(
  eventId: string,
  userId: string | null,
): Promise<number | null> {
  if (!userId) return null;

  const supabase = await createClient();

  // Get all waitlist entries ordered by created_at (FIFO)
  const { data } = await supabase
    .from("rsvps")
    .select("user_id")
    .eq("event_id", eventId)
    .eq("status", "waitlist")
    .order("created_at", { ascending: true });

  if (!data) return null;

  const position = data.findIndex((rsvp) => rsvp.user_id === userId);
  return position >= 0 ? position + 1 : null; // 1-indexed position
}

interface UserFeedback {
  rating?: string;
  comment?: string;
  marked_no_show?: boolean;
}

async function getUserFeedback(eventId: string): Promise<UserFeedback | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Check if user marked as no-show
  const { data: rsvp } = await supabase
    .from("rsvps")
    .select("marked_no_show")
    .eq("event_id", eventId)
    .eq("user_id", user.id)
    .single();

  if (rsvp?.marked_no_show) {
    return { marked_no_show: true };
  }

  // Check for actual feedback
  const { data: feedback } = await supabase
    .from("event_feedback")
    .select("rating, comment")
    .eq("event_id", eventId)
    .eq("user_id", user.id)
    .single();

  if (feedback) {
    return { rating: feedback.rating, comment: feedback.comment ?? undefined };
  }

  return null;
}

// Combined RSVP fetch - reduces 3 parallel queries to 1
interface AllRsvpsResult {
  attendees: (Rsvp & { profiles: Profile })[];
  waitlist: (Rsvp & { profiles: Profile })[];
  interested: (Rsvp & { profiles: Profile })[];
}

async function getAllRsvps(eventId: string): Promise<AllRsvpsResult> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("rsvps")
    .select("*, profiles(*)")
    .eq("event_id", eventId)
    .in("status", ["going", "waitlist", "interested"])
    .order("created_at", { ascending: true });

  const rsvps = (data ?? []) as (Rsvp & { profiles: Profile })[];

  return {
    attendees: rsvps.filter((r) => r.status === "going"),
    waitlist: rsvps.filter((r) => r.status === "waitlist"),
    interested: rsvps.filter((r) => r.status === "interested"),
  };
}

async function getCurrentUserId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user && !user.is_anonymous ? user.id : null;
}

/**
 * Is the viewer already in this event's hosting tribe? Drives whether the tribe
 * chip offers a join button. Skipped entirely for signed-out visitors.
 */
async function isInTribe(
  tribeId: string | null,
  userId: string | null,
): Promise<boolean> {
  if (!tribeId || !userId) return false;
  const supabase = await createClient();
  const { data } = await supabase
    .from("tribe_members")
    .select("id")
    .eq("tribe_id", tribeId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  return !!data;
}

async function getCurrentUserProfile(userId: string | null) {
  if (!userId) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("role, display_name, username")
    .eq("id", userId)
    .single();
  return data;
}

async function getMomentsPreview(
  eventId: string,
): Promise<MomentWithProfile[]> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("get_event_moments", {
    p_event_id: eventId,
    p_limit: 4,
    p_offset: 0,
  });

  return withVenueCredits(supabase, (data ?? []) as MomentWithProfile[]);
}

type EventRecap = {
  blogPostId: string;
  story: string;
  originalStory: string;
  recapPublishedAt: string | null;
  metaDescription: string | null;
  updatedAt: string;
  language: string;
};

/**
 * Recap posts are storage-only drafts (status='draft'), invisible through
 * RLS to everyone but admins — so this read uses the service-role client.
 * Visibility is enforced in render: public sees the card only when
 * recap_published_at is set automatically after evidence validation.
 */
const getEventRecap = cache(async function getEventRecap(
  eventId: string,
  locale: string,
): Promise<EventRecap | null> {
  try {
    const admin = getImageJobsAdmin();
    const { data: post } = await admin
      .from("blog_posts")
      .select(
        "id, title, story_content, meta_description, source_locale, recap_published_at, updated_at",
      )
      .eq("event_id", eventId)
      .maybeSingle();
    if (!post?.story_content || !post.recap_published_at) return null;

    let story = post.story_content as string;
    let language = post.source_locale || "en";
    let metaDescription = post.meta_description as string | null;
    if (isValidContentLocale(locale)) {
      const translated = await getBlogTranslations(post.id, locale, {
        title: post.title,
        story_content: post.story_content,
        technical_content: "",
        meta_description: post.meta_description,
        source_locale: post.source_locale,
        fresh_after: post.updated_at,
      });
      if (translated.translated_story_content !== post.story_content)
        language = locale;
      story = translated.translated_story_content || story;
      metaDescription =
        translated.translated_meta_description || metaDescription;
    }
    return {
      blogPostId: post.id,
      story,
      originalStory: post.story_content,
      recapPublishedAt: post.recap_published_at,
      metaDescription,
      updatedAt: post.updated_at,
      language,
    };
  } catch {
    return null;
  }
});

async function getMomentCounts(eventId: string): Promise<MomentCounts | null> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("get_moment_counts", {
    p_event_id: eventId,
  });

  return data as MomentCounts | null;
}

async function getEventSettings(
  eventId: string,
): Promise<EventSettings | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("event_settings")
    .select("*")
    .eq("event_id", eventId)
    .single();

  return data as EventSettings | null;
}

async function getEventSponsors(
  eventId: string,
): Promise<(EventSponsor & { sponsors: Sponsor })[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("event_sponsors")
    .select("*, sponsors(*)")
    .eq("event_id", eventId)
    .order("sort_order");

  return (data ?? []) as (EventSponsor & { sponsors: Sponsor })[];
}

async function getEventMaterials(eventId: string): Promise<EventMaterial[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("event_materials")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order");

  return (data ?? []) as EventMaterial[];
}

interface PlaylistSummary {
  trackCount: number;
  previewTracks: { id: string; title: string }[];
}

async function getEventPlaylistSummary(
  eventId: string,
): Promise<PlaylistSummary | null> {
  const supabase = await createClient();

  // Check if event has a playlist with tracks
  const { data: playlist } = await supabase
    .from("event_playlists")
    .select("id")
    .eq("event_id", eventId)
    .single();

  if (!playlist) return null;

  // Get track count and total duration
  const { data: tracks } = await supabase
    .from("playlist_tracks")
    .select("id,title")
    .eq("playlist_id", playlist.id)
    .order("sort_order");

  if (!tracks || tracks.length === 0) return null;

  return {
    trackCount: tracks.length,
    previewTracks: tracks.slice(0, 3).flatMap((track) =>
      track.title ? [{ id: track.id, title: track.title }] : [],
    ),
  };
}

interface EventPromoResult {
  promo: EventPromoMedia[];
  promoSource: PromoSource | undefined;
  hasOverride: boolean;
}

type PastMoment = {
  id: string;
  media_url: string;
  thumbnail_url: string | null;
  event_slug: string;
  event_title: string;
  event_date: string;
};

async function getPastMoments(
  seriesId: string | null | undefined,
  currentEventId: string,
  startsAt: string,
  pinnedIds?: string[] | null,
  linkedPastEventId?: string | null,
): Promise<PastMoment[]> {
  try {
    const supabase = await createClient();

    const before = new Date(Math.min(Date.now(), Date.parse(startsAt))).toISOString();
    // If org has pinned specific moments, fetch exactly those
    if (pinnedIds?.length) {
      const { data: moments } = await supabase
        .from("moments")
        .select(
          "id, media_url, thumbnail_url, event_id, events!moments_event_id_fkey!inner(slug, title, starts_at)",
        )
        .in("id", pinnedIds)
        .eq("events.status", "published")
        .or("content_type.in.(photo,image),and(content_type.in.(video,youtube),thumbnail_url.not.is.null)")
        .eq("events.has_private_details", false)
        .or("tribe_id.is.null,tribe_visibility.eq.public", { referencedTable: "events" })
        .lt("events.starts_at", before)
        .eq("status", "published")
        .not("media_url", "is", null);

      if (!moments?.length) return [];
      // Preserve pinned order
      const ordered = pinnedIds
        .map((id) => moments.find((m) => m.id === id))
        .filter(Boolean) as typeof moments;
      return ordered.map((m) => {
        const ev = Array.isArray(m.events) ? m.events[0] : m.events;
        return {
          id: m.id,
          media_url: m.media_url as string,
          thumbnail_url: m.thumbnail_url,
          event_slug: (ev as { slug: string })?.slug ?? "",
          event_title: (ev as { title: string })?.title ?? "",
          event_date: (ev as { starts_at: string })?.starts_at ?? "",
        };
      });
    }

    let pastEventIds: string[] = [];
    const eventMap = new Map<
      string,
      { slug: string; title: string; starts_at: string }
    >();

    // Admin-linked past event takes priority over series/creator heuristics
    if (linkedPastEventId) {
      const { data: linkedEvent } = await supabase
        .from("events")
        .select("id, slug, title, starts_at")
        .eq("id", linkedPastEventId)
        .eq("has_private_details", false)
        .or("tribe_id.is.null,tribe_visibility.eq.public")
        .lt("starts_at", before)
        .eq("status", "published")
        .single();
      if (linkedEvent) {
        pastEventIds = [linkedEvent.id];
        eventMap.set(linkedEvent.id, linkedEvent);
      }
    }

    if (pastEventIds.length === 0 && seriesId) {
      const { data: pastEvents } = await supabase
        .from("events")
        .select("id, slug, title, starts_at, moments!moments_event_id_fkey!inner(id)")
        .eq("status", "published")
        .eq("has_private_details", false)
        .or("tribe_id.is.null,tribe_visibility.eq.public")
        .eq("moments.status", "published")
        .or("content_type.in.(photo,image),and(content_type.in.(video,youtube),thumbnail_url.not.is.null)", { referencedTable: "moments" })
        .not("moments.media_url", "is", null)
        .limit(1, { referencedTable: "moments" })
        .eq("series_id", seriesId)
        .neq("id", currentEventId)
        .lt("starts_at", before)
        .order("starts_at", { ascending: false })
        .limit(3);
      if (pastEvents?.length) {
        pastEventIds = pastEvents.map((e) => e.id);
        pastEvents.forEach((e) => eventMap.set(e.id, e));
      }
    }

    // No "same creator" fallback on purpose: an unrelated past event by the
    // same host (a poker night under a cycling tour) reads as part of this
    // event. Showing a previous edition is opt-in — pin moments, link a past
    // event, or share a series.
    if (pastEventIds.length === 0) return [];

    const { data: moments } = await supabase
      .from("moments")
      .select("id, media_url, thumbnail_url, event_id")
      .in("event_id", pastEventIds)
      .eq("status", "published")
      .or("content_type.in.(photo,image),and(content_type.in.(video,youtube),thumbnail_url.not.is.null)")
      .not("media_url", "is", null)
      .order("created_at", { ascending: false })
      .limit(9);

    if (!moments?.length) return [];
    return moments
      .filter((m) => eventMap.has(m.event_id))
      .map((m) => {
        const ev = eventMap.get(m.event_id)!;
        return {
          id: m.id,
          media_url: m.media_url as string,
          thumbnail_url: m.thumbnail_url,
          event_slug: ev.slug,
          event_title: ev.title,
          event_date: ev.starts_at,
        };
      });
  } catch {
    return [];
  }
}

async function getEventPromo(eventId: string): Promise<EventPromoResult> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_event_promo_media", {
    p_event_id: eventId,
  });

  if (error || !data) {
    return { promo: [], promoSource: undefined, hasOverride: false };
  }

  const promo = data as EventPromoMedia[];

  // Determine source from first item (all items have same source)
  const promoSource = promo.length > 0 ? promo[0].promo_source : undefined;

  // Check if event has override
  const { data: event } = await supabase
    .from("events")
    .select("has_promo_override")
    .eq("id", eventId)
    .single();

  return {
    promo,
    promoSource,
    hasOverride: event?.has_promo_override ?? false,
  };
}

async function canUserPostMoment(
  eventId: string,
  userId: string | null,
  creatorId: string,
): Promise<boolean> {
  if (!userId) return false;

  // Creator can always post
  if (userId === creatorId) return true;

  const supabase = await createClient();
  const settings = await getEventSettings(eventId);

  // If settings exist and moments_enabled is explicitly false, only creator can post
  if (settings && !settings.moments_enabled) return false;

  // Default to 'anyone' if no settings exist (moments enabled by default)
  const whoCanPost = settings?.moments_who_can_post ?? "anyone";

  switch (whoCanPost) {
    case "anyone":
      return true;
    case "rsvp":
      const { data: rsvp } = await supabase
        .from("rsvps")
        .select("status")
        .eq("event_id", eventId)
        .eq("user_id", userId)
        .single();
      return (
        rsvp?.status &&
        ["going", "waitlist", "interested"].includes(rsvp.status)
      );
    case "confirmed":
      const { data: confirmedRsvp } = await supabase
        .from("rsvps")
        .select("status")
        .eq("event_id", eventId)
        .eq("user_id", userId)
        .single();
      return confirmedRsvp?.status === "going";
    default:
      return false;
  }
}

interface EventTranslations {
  title: string;
  description: string | null;
  imageAlt: string | null;
  imageDescription: string | null;
  originalTitle: string;
  originalDescription: string | null;
  isTranslated: boolean;
  sourceLocale: ContentLocale | null;
}

async function getEventTranslations(
  eventId: string,
  originalTitle: string,
  originalDescription: string | null,
  originalImageAlt: string | null,
  originalImageDescription: string | null,
  sourceLocale: string | null,
  locale: string,
): Promise<EventTranslations> {
  // Validate locale
  if (!isValidContentLocale(locale)) {
    return {
      title: originalTitle,
      description: originalDescription,
      imageAlt: originalImageAlt,
      imageDescription: originalImageDescription,
      originalTitle,
      originalDescription,
      isTranslated: false,
      sourceLocale: null,
    };
  }

  const validSourceLocale =
    sourceLocale && isValidContentLocale(sourceLocale)
      ? (sourceLocale as ContentLocale)
      : null;

  const translations = await getTranslationsWithFallback(
    "event",
    eventId,
    locale as ContentLocale,
    {
      title: originalTitle,
      description: originalDescription,
      text_content: null,
      bio: null,
      story_content: null,
      technical_content: null,
      meta_description: null,
      image_alt: originalImageAlt,
      image_description: originalImageDescription,
    },
    undefined,
    validSourceLocale,
  );

  const translatedTitle = translations.title || originalTitle;
  const translatedDescription = translations.description ?? originalDescription;
  const translatedImageAlt = translations.image_alt ?? originalImageAlt;
  const translatedImageDescription =
    translations.image_description ?? originalImageDescription;

  return {
    title: translatedTitle,
    description: translatedDescription,
    imageAlt: translatedImageAlt,
    imageDescription: translatedImageDescription,
    originalTitle,
    originalDescription,
    isTranslated:
      translatedTitle !== originalTitle ||
      translatedDescription !== originalDescription,
    sourceLocale: validSourceLocale,
  };
}

export default async function EventPage({ params, searchParams }: PageProps) {
  const { slug, locale } = await params;
  const result = await getEvent(slug);

  if (result.type === "not_found") {
    notFound();
  }

  if (result.type === "redirect") {
    // Preserve any query params (like ?confirm=yes from notifications)
    const queryParams = await searchParams;
    const preservedQuery = new URLSearchParams();
    for (const [key, value] of Object.entries(queryParams)) {
      if (Array.isArray(value)) {
        value.forEach((item) => preservedQuery.append(key, item));
      } else if (value !== undefined) {
        preservedQuery.set(key, value);
      }
    }
    const localePrefix = locale === "en" ? "" : `/${locale}`;
    const queryString = preservedQuery.toString();
    permanentRedirect(
      `${localePrefix}/events/${result.newSlug}${queryString ? `?${queryString}` : ""}`,
    );
  }

  const event = result.event;
  const activityMediaMetadata = event.source_metadata as Record<
    string,
    unknown
  > | null;
  const activityMediaCredit =
    event.source_platform === "activity-graph" &&
    activityMediaMetadata?.activity_media_url === event.image_url &&
    typeof activityMediaMetadata.activity_media_attribution === "string"
      ? activityMediaMetadata.activity_media_attribution
      : undefined;
  const activityMediaCreditUrl =
    activityMediaCredit &&
    typeof activityMediaMetadata?.activity_media_source_url === "string"
      ? activityMediaMetadata.activity_media_source_url
      : undefined;
  const [t, tPlaylist, tTribes, tNavigation, tVenues, tPromo] = await Promise.all([
    getTranslations("events"),
    getTranslations("playlist"),
    getTranslations("tribes"),
    getTranslations("nav"),
    getTranslations("venues"),
    getTranslations("promo"),
  ]);

  const tRecap = await getTranslations("recap");
  const currentUserId = await getCurrentUserId();
  const currentUserProfile = await getCurrentUserProfile(currentUserId);
  const currentUserRole = currentUserProfile?.role as UserRole | undefined;
  const credit = attribution(event);
  const hostVenue = credit === "venue" ? event.venues : null;
  const organizerName = credit === "curator" ? null : hostVenue?.name ??
    publicEventName(event.organizers?.name) ??
    publicEventName(event.organizers?.owner?.display_name) ??
    (credit === "creator" || (credit === "native" && (!event.source_platform || event.source_platform === "manual"))
      ? publicEventName(event.profiles?.display_name) ?? publicEventName(event.profiles?.username)
      : null);

  // Optimized: Combined RSVP fetch (3 queries -> 1), plus other parallel fetches
  const [
    counts,
    currentRsvp,
    allRsvps,
    waitlistPosition,
    userFeedback,
    feedbackStats,
    organizerEvents,
    momentsPreview,
    momentCounts,
    canPostMoment,
    sponsors,
    eventTranslations,
    eventSettings,
    materials,
    playlistSummary,
    promoResult,
    questionnaire,
    privateDetails,
    recap,
    drinkSelection,
    cover,
  ] = await Promise.all([
    getEventCounts(event.id),
    getCurrentUserRsvp(event.id),
    getAllRsvps(event.id), // Combined fetch for attendees, waitlist, interested
    getWaitlistPosition(event.id, currentUserId),
    getUserFeedback(event.id),
    getFeedbackStats(event.id),
    event.organizer_id
      ? getOrganizerEvents(event.organizer_id)
      : Promise.resolve([]),
    getMomentsPreview(event.id),
    getMomentCounts(event.id),
    canUserPostMoment(event.id, currentUserId, event.created_by),
    getEventSponsors(event.id),
    getEventTranslations(
      event.id,
      event.title,
      event.description,
      (event as { image_alt?: string }).image_alt ?? null,
      (event as { image_description?: string }).image_description ??
        null,
      event.source_locale,
      locale,
    ),
    getEventSettings(event.id),
    getEventMaterials(event.id),
    getEventPlaylistSummary(event.id),
    getEventPromo(event.id),
    getEventQuestionnaireServer(event.id),
    getPrivateDetails(event.id, event.has_private_details),
    getEventRecap(event.id, locale),
    event.arrival_enabled ? getDrinkSelection(event.id, currentUserId) : Promise.resolve(null),
    createClient().then((db) => resolveEventCover(db, event, event.event_series?.image_url)),
  ]);

  // Show previous-edition moments alongside promotional material.
  // If org has pinned specific moments via vibe_moment_ids, those take priority
  const vibeMomentIds =
    (event as { vibe_moment_ids?: string[] | null }).vibe_moment_ids ?? null;
  // Admin-linked past event only feeds the strip until this event has its own moments
  const linkedPastEventId =
    momentsPreview.length === 0 ? event.linked_past_event_id : null;
  const pastMoments = await getPastMoments(event.series_id, event.id, event.starts_at, vibeMomentIds, linkedPastEventId);

  const viewerInTribe = await isInTribe(event.tribe_id ?? null, currentUserId);
  const requestedCommunityNotice = (await searchParams).communityStatus;
  let communityNotice: string | undefined = requestedCommunityNotice === 'joined' && viewerInTribe ? 'joined' : undefined;
  if (requestedCommunityNotice === 'requested' && event.tribe_id && currentUserId) {
    const db = await createClient();
    const { data } = await db.from('tribe_requests').select('id').eq('tribe_id',event.tribe_id).eq('user_id',currentUserId).eq('status','pending').maybeSingle();
    if (data) communityNotice='requested';
  }
  if (requestedCommunityNotice === 'failed' && ['going','waitlist'].includes(currentRsvp?.status || '')) communityNotice='failed';

  // Destructure combined RSVP result
  const { attendees, waitlist, interested } = allRsvps;

  const isLoggedIn = !!currentUserId;
  // "Quiet" layout preview (docs/design/event-page/decisions.md, D-14): poster first,
  // going count visible to strangers, price as a fact. Default since 2026-12-05 on the
  // owner's go-ahead; ?layout=classic shows the previous order until it is deleted.
  const quietLayout = (await searchParams).layout !== "classic";
  const tTags = quietLayout ? await getTranslations("eventTags") : null;
  const isCreator = currentUserId === event.created_by;
  const isAdmin = currentUserRole
    ? hasRoleLevel(currentUserRole, "admin")
    : false;
  const canManageEvent = isCreator || isAdmin || (!!currentUserId && await canEditEvent(await createClient(), event.id));
  const isSponsored = (event.sponsor_tier ?? 0) > 0;

  const spotsText = event.capacity
    ? `${counts?.going_spots ?? 0}/${event.capacity}`
    : `${counts?.going_spots ?? 0}`;

  // Check if event is past (same logic as rsvp-button)
  const isPast = (() => {
    const now = new Date();
    if (event.ends_at) {
      return new Date(event.ends_at) < now;
    }
    const startDate = new Date(event.starts_at);
    const defaultEnd = new Date(startDate.getTime() + 4 * 60 * 60 * 1000);
    return defaultEnd < now;
  })();

  // Generate structured data for SEO and AEO (with translated image metadata)
  const eventSchema = generateEventSchema(
    { ...event, venues: undefined, hostVenue },
    locale,
    counts?.going_spots,
    {
      alt: eventTranslations.imageAlt,
      description: eventTranslations.imageDescription,
    },
    {
      title: eventTranslations.title,
      description: eventTranslations.description,
    },
  );
  const breadcrumbSchema = generateBreadcrumbSchema(
    [
      { name: "ĐàLạt.app", url: "/" },
      { name: tNavigation("events"), url: "/events/upcoming" },
      { name: eventTranslations.title, url: `/events/${event.slug}` },
    ],
    locale,
  );

  // Pre-compute localized date strings (async to ensure correct locale loading)
  const {
    spansMultipleDays,
    startDate: formattedStartDate,
    startTime: formattedStartTime,
    endDate: formattedEndDate,
    endTime: formattedEndTime,
  } = await getEventDateDisplay(
    event.starts_at,
    event.ends_at,
    locale as Locale,
  );
  const timeMode = startTimeMode(event.source_metadata, event.starts_at);
  const hideClock = timeMode !== "clock";
  const timeTbd = timeMode === "tbd";

  const playlistHref = `/events/${event.slug}/playlist`;
  const playlistPreview = playlistSummary && (
    <div className="mb-4 rounded-xl border bg-card">
      <Link
        href={playlistHref}
        className="group flex min-h-11 items-center gap-3 rounded-t-xl px-4 py-3 hover:bg-accent"
      >
        <Music className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{tPlaylist("listenAsPlaylist")}</span>
          <span className="block text-sm text-muted-foreground">
            {tPlaylist("tracks", { count: playlistSummary.trackCount })}
          </span>
        </span>
        <Play className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
      </Link>
      {playlistSummary.previewTracks.length > 0 && (
        <ul className="border-t px-4 py-1">
          {playlistSummary.previewTracks.map((track) => (
            <li key={track.id}>
              <Link
                href={`${playlistHref}?track=${track.id}`}
                prefetch={false}
                className="flex min-h-11 items-center rounded-md px-2 text-sm hover:bg-accent"
              >
                {track.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const locationSummary = (
    <EventLocation
      location={{
        ...event,
        address: event.address ?? privateDetails?.address ?? null,
        google_maps_url: event.google_maps_url ?? privateDetails?.google_maps_url ?? null,
      }}
      venue={!event.has_private_details && !event.is_online ? event.venues : null}
      directionsLabel={tVenues("directionsGoogle")}
      mapLabel={t("viewOnMap")}
    >
      {/* Secret address: guests-only extras or the lock hint */}
      {privateDetails?.arrival_notes && (
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
          <Linkify text={privateDetails.arrival_notes} />
        </p>
      )}
      {event.has_private_details && privateDetails && (
        <p className="text-xs text-muted-foreground">
          {t("secretAddressRevealedHint")}
        </p>
      )}
      {event.has_private_details && !privateDetails && (
        <p className="text-sm text-muted-foreground flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          {t("secretAddressLockHint")}
        </p>
      )}
    </EventLocation>
  );

  const participation = eventParticipationVisibility({
    isLoggedIn, isPast, rsvpStatus: currentRsvp?.status, canManageEvent,
  });

  // Same window the arrival flow enforces: six hours before the start until two hours after the end.
  const arrivalStart = new Date(event.starts_at).getTime();
  const arrivalEnd = event.ends_at ? new Date(event.ends_at).getTime() : arrivalStart + 6 * 3600_000;
  const arrivalOpen = Date.now() >= arrivalStart - 6 * 3600_000 && Date.now() <= arrivalEnd + 2 * 3600_000;

  const showPublicGoingCount = quietLayout && !isPast && shouldShowGoingCount(counts?.going_spots);

  const illustrativeCover = isGeneratedEventFallback(cover?.url);
  const coverAlt = illustrativeCover ? tTribes("illustrativeCover")
    : cover?.url === event.image_url ? eventImageAlt(event, eventTranslations.imageAlt || eventTranslations.title)
    : eventTranslations.title;
  const coverCredit = cover?.photoCredit || activityMediaCredit;
  const eventHeroMedia = cover ? (
    <div
      className={
        isSponsored
          ? "rounded-xl ring-2 ring-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.25)] overflow-hidden"
          : undefined
      }
    >
      <EventMediaDisplay
        src={flyerSource(cover.url, event.slug, locale)!}
        alt={coverAlt}
        priority
        credit={coverCredit}
        creditUrl={activityMediaCreditUrl}
        disclosure={illustrativeCover ? tTribes("illustrativeCover") : undefined}
      />
    </div>
  ) : event.source_platform !== "activity-graph" ? (
    <EventDefaultImage
      title={eventTranslations.title}
      priority
    />
  ) : null;

  const attendanceCard = (
    <Card className="event-join-card">
      <CardContent className="p-4 space-y-4">
        {/* Date/time */}
        <div className="flex items-start gap-3">
          <Calendar className="w-5 h-5 text-muted-foreground mt-0.5" />
          <div className="space-y-2">
            <div>
              {spansMultipleDays && (
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("starts")}
                </p>
              )}
              <time
                dateTime={event.starts_at}
                className="font-medium"
              >
                {formattedStartDate}
              </time>
              {(timeTbd || (!hideClock && formattedStartTime)) && (
              <p className="text-sm text-muted-foreground">
                {timeTbd ? "TBD" : formattedStartTime}
                {!hideClock &&
                  !spansMultipleDays &&
                  formattedEndTime &&
                  ` - ${formattedEndTime}`}
              </p>
              )}
            </div>
            {spansMultipleDays &&
              event.ends_at &&
              formattedEndDate && (
                <div className="border-l-2 border-border pl-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("ends")}
                  </p>
                  <time
                    dateTime={event.ends_at}
                    className="font-medium"
                  >
                    {formattedEndDate}
                  </time>
                  {!hideClock && formattedEndTime && (
                    <p className="text-sm text-muted-foreground">
                      {formattedEndTime}
                    </p>
                  )}
                </div>
              )}
          </div>
        </div>

        {/* Online event indicator */}
        {event.is_online && (
          <div className="flex items-start gap-3">
            <Video className="w-5 h-5 text-muted-foreground mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">{t("onlineEvent")}</p>
              {/* Only show meeting link to RSVPed users */}
              {event.online_link &&
              currentRsvp?.status === "going" ? (
                <a
                  href={event.online_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline flex items-center gap-1"
                >
                  {t("joinMeeting")}
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : event.online_link ? (
                <p className="text-sm text-muted-foreground">
                  {t("rsvpToSeeMeetingLink")}
                </p>
              ) : null}
            </div>
          </div>
        )}

        {quietLayout && event.price_type === "free" && tTags && (
          <div className="flex items-center gap-3">
            <Ticket className="w-5 h-5 text-muted-foreground" />
            <p className="font-medium">{tTags("free")}</p>
          </div>
        )}

        {/* Spots: members always; strangers in the quiet layout once 3 or more are going
            (counts are public by policy, identities are not). */}
        {isLoggedIn || showPublicGoingCount ? (
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-muted-foreground" />
            <div>
              <a
                href="#attendees"
                className="block font-medium hover:underline underline-offset-2"
              >
                {spotsText} {isPast ? t("went") : t("going")}
                {(counts?.interested_count ?? 0) > 0 && (
                  <span className="text-muted-foreground font-normal">
                    {" "}
                    · {counts?.interested_count} {t("interested")}
                  </span>
                )}
              </a>
              {(counts?.waitlist_count ?? 0) > 0 && (
                <p className="text-sm text-muted-foreground">
                  {counts?.waitlist_count} {t("onWaitlist")}
                </p>
              )}
            </div>
          </div>
        ) : null}

        <EventContactLinks primary={event.external_chat_url} additional={event.additional_links} names={event.contact_link_names} images={event.contact_link_images}
          hidePrimary={isWhatsAppSourced(event.source_platform)} />

        <hr />

        {/* RSVP remains available in the page instead of a second floating bar. */}
        <CommunityActionNotice status={communityNotice} />
        <RsvpCardObserver>
          <RsvpButton
            arrivalEnabled={event.arrival_enabled}
            drinkSelection={drinkSelection}
            eventId={event.id}
            eventSlug={event.slug}
            eventTitle={event.title}
            eventDescription={event.description}
            eventImageUrl={cover?.url ?? null}
            locationName={event.location_name}
            address={event.address ?? privateDetails?.address ?? null}
            googleMapsUrl={
              event.google_maps_url ??
              privateDetails?.google_maps_url ??
              null
            }
            capacity={event.capacity}
            goingSpots={counts?.going_spots ?? 0}
            currentRsvp={currentRsvp}
            isLoggedIn={isLoggedIn}
            needsEventProfile={!hasEventProfile(currentUserProfile)}
            waitlistPosition={waitlistPosition}
            startsAt={event.starts_at}
            endsAt={event.ends_at}
            existingFeedback={userFeedback}
            questionnaire={questionnaire}
            prepareRegistration={!!event.arrival_enabled}
          />
        </RsvpCardObserver>

        {event.status === "published" && (
          <EventGamePlan slug={event.slug} modes={event.planned_game_modes} />
        )}

        {/* Check-in is the one thing to do on the night: show it here, only while arrival is open. */}
        {event.arrival_enabled && participation.arrival && arrivalOpen && <Suspense fallback={null}>
          <EventArrivalCard slug={event.slug} />
        </Suspense>}

        {/* Feedback stats for past events */}
        {feedbackStats && feedbackStats.total > 0 && (
          <div className="flex justify-center">
            <FeedbackBadge
              positivePercentage={feedbackStats.positive_percentage}
              totalFeedback={feedbackStats.total}
            />
          </div>
        )}

        {/* Add to calendar - only for upcoming events */}
        {!isPast && isLoggedIn && (
          <AddToCalendar
            title={event.title}
            description={event.description}
            locationName={event.location_name}
            address={event.address ?? privateDetails?.address ?? null}
            googleMapsUrl={
              event.google_maps_url ??
              privateDetails?.google_maps_url ??
              null
            }
            latitude={event.latitude}
            longitude={event.longitude}
            startsAt={event.starts_at}
            endsAt={event.ends_at}
            url={`https://dalat.app/events/${event.slug}`}
          />
        )}
      </CardContent>
    </Card>
  );

  return (
    <CommunityRsvpProvider eventSlug={event.slug} alreadyMember={viewerInTribe}
      community={event.tribes && ["public","request"].includes(event.tribes.access_type) ? { slug: event.tribes.slug, name: event.tribes.name } : null}
      initiallyJoin={(await searchParams).fromCommunity === event.tribes?.slug}>
    <CelebrationProvider>
      <main className="min-h-screen">
        <EventTranslationRefresh
          eventId={event.id}
          locale={locale}
          title={eventTranslations.title}
          description={eventTranslations.description}
        />
        {/* JSON-LD Structured Data for SEO/AEO */}
        <JsonLd
          data={[
            eventSchema,
            breadcrumbSchema,
            ...(isPast && isRecapEventPublic(event) && recap?.recapPublishedAt
              ? [
                  {
                    "@context": "https://schema.org",
                    "@type": "Article",
                    "@id": `${localeUrl(locale as Locale, `/events/${event.slug}`)}#recap`,
                    headline: `${eventTranslations.title} — ${locale === "en" ? "Event recap" : tRecap("howItWent")}`,
                    description: recap.metaDescription,
                    articleBody: recap.story.replace(/[#*_`]/g, ""),
                    datePublished: recap.recapPublishedAt,
                    dateModified: recap.updatedAt,
                    inLanguage: recap.language,
                    mainEntityOfPage: localeUrl(
                      locale as Locale,
                      `/events/${event.slug}`,
                    ),
                    about: {
                      "@type": "Event",
                      name: eventTranslations.title,
                      url: localeUrl(locale as Locale, `/events/${event.slug}`),
                    },
                    author: {
                      "@type": "Organization",
                      name: "ĐàLạt.app",
                      url: "https://dalat.app",
                    },
                    publisher: {
                      "@type": "Organization",
                      name: "ĐàLạt.app",
                      url: "https://dalat.app",
                    },
                  },
                ]
              : []),
          ]}
        />

        {/* Structured data for event materials (audio, video, etc.) */}
        <EventMaterialsStructuredData
          materials={materials}
          eventName={eventTranslations.title}
          eventUrl={localeUrl(locale as Locale, `/events/${event.slug}`)}
        />

        <Suspense fallback={null}>
          <ConfirmAttendanceHandler eventId={event.id} />
        </Suspense>

        <div className="container max-w-4xl mx-auto px-4 py-8">
          <div className="mb-4 -mt-2 flex flex-wrap items-center justify-between gap-x-2">
            <Breadcrumbs
              parents={[{ label: tNavigation("events"), href: "/events/upcoming" }]}
              current={eventTranslations.title}
              className="min-w-0 flex-1"
            />
            <div className="ml-auto flex items-center justify-end gap-1">
              <EventShareButton
                eventSlug={event.slug}
                eventTitle={event.title}
                eventDescription={event.description}
                startsAt={event.starts_at}
              />
              {canManageEvent && (
                <>
                  <InviteModal
                    eventSlug={event.slug}
                    eventTitle={event.title}
                    eventDescription={event.description}
                    startsAt={event.starts_at}
                    isAdmin={isAdmin}
                    isPast={isPast}
                  />
                  <EventSettingsSheet
                    eventId={event.id}
                    eventSlug={event.slug}
                    eventTitle={event.title}
                    eventDescription={event.description}
                    startsAt={event.starts_at}
                    endsAt={event.ends_at}
                    initialSettings={eventSettings}
                    pendingCount={momentCounts?.pending_count ?? 0}
                  />
                  <EventActions
                    eventId={event.id}
                    eventSlug={event.slug}
                    seriesSlug={event.event_series?.slug}
                  />
                </>
              )}
            </div>
          </div>
          {event.arrival_enabled && <StaffDeskEntry slug={event.slug} />}
          {event.arrival_enabled && hasPracticeTables(event.slug) && <EventPractice slug={event.slug} />}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Main content */}
            <div className="min-w-0 lg:col-span-2 space-y-6">
              {/* Past events: Moments first as hero content */}
              {isPast && momentsPreview.length > 0 ? (
                <>
                  {/* Title first so users know what event this is */}
                  <div>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-3">
                      {eventTranslations.title}
                    </h1>
                    {eventTranslations.title !== eventTranslations.originalTitle && (
                      <p lang={eventTranslations.sourceLocale ?? undefined} className="mb-3 text-base leading-relaxed text-muted-foreground">
                        {eventTranslations.originalTitle}
                      </p>
                    )}
                    {/* Series context */}
                    {event.event_series && (
                      <Link
                        href={`/series/${event.event_series.slug}`}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground mb-2"
                        aria-label={t("partOfSeries", { seriesName: event.event_series.title })}
                        title={t("partOfSeries", { seriesName: event.event_series.title })}
                      >
                        <Repeat className="w-3.5 h-3.5" />

                      </Link>
                    )}
                    {playlistPreview}
                    {locationSummary}
                    {/* Translation indicator */}
                    {eventTranslations.isTranslated && (
                      <TranslatedFrom
                        sourceLocale={eventTranslations.sourceLocale}
                        originalText={[eventTranslations.originalTitle, eventTranslations.originalDescription].filter(Boolean).join("\n\n")}
                        className="mb-4"
                      />
                    )}
                  </div>

                  {/* Moments Gallery - HERO position for past events */}
                  <PastEventMomentsShowcase
                    eventSlug={event.slug}
                    moments={momentsPreview}
                    counts={momentCounts}
                    canPost={canPostMoment}
                  />

                  {/* "How it went" — AI recap card (secret-address events never get one) */}
                  {isRecapEventPublic(event) && (
                    <EventRecapCard
                      eventSlug={event.slug}
                      story={recap?.story ?? null}
                      storyLanguage={recap?.language ?? "en"}
                      originalStory={recap?.originalStory}
                      wentCount={counts?.going_spots ?? 0}
                      momentsCount={momentCounts?.published_count ?? 0}
                      positivePercent={
                        feedbackStats &&
                        feedbackStats.total >= 10 &&
                        feedbackStats.positive_percentage !== null
                          ? Math.round(feedbackStats.positive_percentage)
                          : null
                      }
                    />
                  )}

                  {/* Event flyer - shown after moments for past events */}
                  {cover && (
                    <div
                      className={
                        isSponsored
                          ? "rounded-xl ring-2 ring-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.25)] overflow-hidden"
                          : undefined
                      }
                    >
                      <EventMediaDisplay
                        src={flyerSource(cover.url, event.slug, locale)!}
                        alt={coverAlt}
                        credit={coverCredit}
                        creditUrl={activityMediaCreditUrl}
                        disclosure={illustrativeCover ? tTribes("illustrativeCover") : undefined}
                      />
                    </div>
                  )}

                  {/* Description */}
                  {eventTranslations.description && (
                    <ExpandableText
                      text={eventTranslations.description}
                      maxLines={event.source_platform === "activity-graph" ? 8 : 3}
                    />
                  )}

                  {/* Tags */}
                  {event.ai_tags && event.ai_tags.length > 0 && (
                    <ClickableTagList tags={event.ai_tags} />
                  )}
                </>
              ) : (
                <>
                  {/* Quiet layout: the poster is first and whole */}
                  {quietLayout && eventHeroMedia}
                  {/* Title and description */}
                  <div>
                    <div className="flex items-start gap-3">
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-3 flex-1">
                      {eventTranslations.title}
                    </h1>
                    {/* Series context - show if this event is part of a recurring series */}
                    {event.event_series && (
                      <Link
                        href={`/series/${event.event_series.slug}`}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground mb-2"
                        aria-label={t("partOfSeries", { seriesName: event.event_series.title })}
                        title={t("partOfSeries", { seriesName: event.event_series.title })}
                      >
                        <Repeat className="w-3.5 h-3.5" />

                      </Link>
                    )}
                    </div>
                    {eventTranslations.title !== eventTranslations.originalTitle && (
                      <p lang={eventTranslations.sourceLocale ?? undefined} className="mb-3 text-base leading-relaxed text-muted-foreground">
                        {eventTranslations.originalTitle}
                      </p>
                    )}
                    {playlistPreview}
                    {locationSummary}
                    {!isPast && <div className="mb-5">{attendanceCard}</div>}
                    {/* Show translation indicator with original */}
                    {eventTranslations.isTranslated && (
                      <TranslatedFrom
                        sourceLocale={eventTranslations.sourceLocale}
                        originalText={[eventTranslations.originalTitle, eventTranslations.originalDescription].filter(Boolean).join("\n\n")}
                        className="mb-4"
                      />
                    )}
                    {eventTranslations.description && (
                      <ExpandableText
                        text={eventTranslations.description}
                        maxLines={event.source_platform === "activity-graph" ? 8 : 3}
                      />
                    )}

                    {/* Clickable tags for category discovery */}
                    {event.ai_tags && event.ai_tags.length > 0 && (
                      <div className="mt-4">
                        <ClickableTagList tags={event.ai_tags} />
                      </div>
                    )}
                  </div>

                  {/* Upcoming events or past events without moments: Original layout */}
                  {!quietLayout && eventHeroMedia}

                  {/* Moments for past events without moments yet (empty state) */}
                  {isPast && (
                    <PastEventMomentsShowcase
                      eventSlug={event.slug}
                      moments={momentsPreview}
                      counts={momentCounts}
                      canPost={canPostMoment}
                    />
                  )}

                  {/* "How it went" — AI recap card (secret-address events never get one) */}
                  {isPast && isRecapEventPublic(event) && (
                    <EventRecapCard
                      eventSlug={event.slug}
                      story={recap?.story ?? null}
                      storyLanguage={recap?.language ?? "en"}
                      originalStory={recap?.originalStory}
                      wentCount={counts?.going_spots ?? 0}
                      momentsCount={momentCounts?.published_count ?? 0}
                      positivePercent={
                        feedbackStats &&
                        feedbackStats.total >= 10 &&
                        feedbackStats.positive_percentage !== null
                          ? Math.round(feedbackStats.positive_percentage)
                          : null
                      }
                    />
                  )}

                </>
              )}

              {event.source_platform === "activity-graph" && (
                <ActivityGraphQuickFacts
                  showAttribution={false}
                  locale={locale as Locale}
                  startsAt={event.starts_at}
                  endsAt={event.ends_at}
                  timeZone={event.timezone}
                  locationName={event.location_name}
                  address={event.address}
                  reservationRequirement={event.reservation_requirement ?? null}
                  publicAccess={event.public_access ?? null}
                  priceType={event.price_type ?? null}
                  lastConfirmedAt={event.last_confirmed_at ?? null}
                  sourceMetadata={event.source_metadata ?? null}
                />
              )}

              {/* Sponsors */}
              {sponsors.length > 0 && <SponsorDisplay sponsors={sponsors} />}

              {/* Promo Media - promotional content for this event */}
              <PromoMediaSection
                promo={promoResult.promo}
                isOwner={canManageEvent}
                promoSource={promoResult.promoSource}
                eventId={event.id}
                eventSlug={event.slug}
                seriesId={event.series_id}
                isSeriesEvent={!!event.series_id}
                pastMoments={pastMoments}
                pastMomentsLabel={tPromo("pastMomentsTitle")}
                vibeMomentIds={vibeMomentIds}
              />

              {/* Materials (PDFs, videos, etc.) */}
              {materials.length > 0 && (
                <EventMaterialsSummary materials={materials} />
              )}

              {/* Reconfirmation badge for organizers */}
              {canManageEvent && !isPast && (
                <ReconfirmationBadge
                  eventId={event.id}
                  eventSlug={event.slug}
                  totalGoing={counts?.going_spots ?? 0}
                />
              )}

              {/* Attendees */}
              {!isLoggedIn && <div id="attendees" className="scroll-mt-20"><Link className="inline-flex min-h-11 items-center underline" href={`/auth/login?next=${encodeURIComponent(`/events/${event.slug}#attendees`)}`}>{t("signInToSeeAttendees")}</Link></div>}
              {isLoggedIn && <AttendeeList
                attendees={attendees}
                waitlist={waitlist}
                interested={interested}
                isPast={isPast}
              />}

              {event.source_platform === "activity-graph" && (
                <ActivitySourceFooter
                  locale={locale}
                  sourceMetadata={event.source_metadata ?? null}
                  lastConfirmedAt={event.last_confirmed_at ?? null}
                />
              )}

              {credit !== "native" && event.status === "published" && (
                <EventAttribution eventId={event.id} slug={event.slug}
                  curated={credit === "curator"} signedIn={isLoggedIn} />
              )}

              {/* Comments Section */}
              {(isLoggedIn || isPast) && <EventCommentsSection
                eventId={event.id}
                eventSlug={event.slug}
                contentOwnerId={event.created_by}
                currentUserId={currentUserId ?? undefined}
                rsvpStatus={currentRsvp?.status}
                canManageEvent={canManageEvent}
              />}
            </div>

            {/* Sidebar */}
            <div className="min-w-0 space-y-4">
              {isPast && attendanceCard}

              {/* Organizer */}
              {organizerName && <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    {t(credit === "creator" ? "createdByPerson" : "organizedBy")}
                  </p>
                  <Link
                    href={
                      hostVenue ? `/${hostVenue.slug}` : event.organizers?.slug
                        ? `/organizers/${event.organizers.slug}`
                        : event.organizers?.owner?.username
                          ? `/${event.organizers.owner.username}`
                          : `/${event.profiles?.username || event.created_by}`
                    }
                    className="flex items-center gap-3 hover:bg-muted p-2 -m-2 rounded-lg transition-colors"
                  >
                    {hostVenue ? (
                      <span className="grid size-10 place-items-center rounded-full bg-muted">{hostVenue.name.slice(0, 1)}</span>
                    ) : event.organizers ? (
                      event.organizers.logo_url ? (
                        <img
                          src={event.organizers.logo_url}
                          alt=""
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : event.organizers.owner?.avatar_url ? (
                        <img
                          src={event.organizers.owner.avatar_url}
                          alt=""
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                          {event.organizers.name?.charAt(0).toUpperCase() ||
                            "O"}
                        </div>
                      )
                    ) : event.profiles?.avatar_url ? (
                      <img
                        src={event.profiles.avatar_url}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary/20" />
                    )}
                    <span className="font-medium">{organizerName}</span>
                  </Link>
                </CardContent>
              </Card>}

              {/* Hosting tribe — the read side of events.tribe_id. Safe to show
                whenever set: members_only events are already hidden from
                non-members by RLS. */}
              {event.tribes && (
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground mb-2">
                      {tTribes("hostedByTribe")}
                    </p>
                    <TribeChip
                      tribe={event.tribes}
                      showJoin={isLoggedIn && !viewerInTribe}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Moments preview - Only show in sidebar for upcoming events */}
              {!isPast && (
                <MomentsPreview
                  eventSlug={event.slug}
                  moments={momentsPreview}
                  counts={momentCounts}
                  canPost={canPostMoment}
                />
              )}

              {/* More from organizer */}
              {event.organizers && organizerEvents.length > 1 && (
                <MoreFromOrganizer
                  organizer={event.organizers}
                  events={organizerEvents}
                  currentEventId={event.id}
                  locale={locale as Locale}
                />
              )}

              {/* Preorder from the venue's menu (only renders when the venue enables it) */}
              {!event.has_private_details && (event.venues || event.organizers) && <Suspense fallback={null}><EventVenueLinks venueId={event.venues?.id} organizerId={event.organizers?.id} /></Suspense>}
              {event.venues && participation.preorder && !(event.arrival_enabled && isGaneyaLaunchOffer(event.slug)) && (
                <Suspense fallback={null}>
                  <EventPreorderCard
                    eventId={event.id}
                    eventSlug={event.slug}
                    venue={event.venues}
                    startsAt={event.starts_at}
                    endsAt={event.ends_at}
                    locale={locale}
                  />
                </Suspense>
              )}

              {/* Avoid repeating the organizer recommendations for the same event. */}
              {event.venues && (!event.organizers || organizerEvents.length <= 1) && (
                <Suspense fallback={null}>
                  <MoreAtVenue
                    venueId={event.venues.id}
                    venueName={event.venues.name}
                    venueSlug={event.venues.slug}
                    currentEventId={event.id}
                    locale={locale as Locale}
                  />
                </Suspense>
              )}
            </div>
          </div>
        </div>

      </main>
    </CelebrationProvider>
    </CommunityRsvpProvider>
  );
}
