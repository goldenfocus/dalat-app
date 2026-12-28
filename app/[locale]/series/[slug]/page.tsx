import { CuratorCredit } from "@/components/events/event-attribution";
import { attribution } from "@/lib/events/attribution";
import { isWhatsAppSourced } from "@/lib/events/whatsapp-source";
import { EventContactLinks } from "@/components/events/event-contact-links";
import { isGeneratedEventFallback, resolveSeriesCover } from "@/lib/events/event-cover";
import { eventImageAlt } from "@/lib/events/image-alt";
import { notFound } from "next/navigation";
import { Link } from "@/lib/i18n/routing";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Calendar,
  Users,
  Repeat,
  ExternalLink,
} from "lucide-react";
import { EventLocation } from "@/components/events/event-location";
import { LOCATION_VENUE_FIELDS, resolveEventLocation, type LocationVenue } from "@/lib/events/location";
import { AddToCalendar } from "@/components/events/add-to-calendar";
import { getTranslations, getLocale } from "next-intl/server";
import { createClient, createStaticClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatInDaLat, loadDateFnsLocale } from "@/lib/timezone";
import { describeRRule, getShortRRuleLabel } from "@/lib/recurrence";
import { PromoMediaSection } from "@/components/events/promo-media-section";
import { SponsorDisplay } from "@/components/events/sponsor-display";
import { JsonLd, generateEventSeriesSchema } from "@/lib/structured-data";
import { buildEventSeriesMetadata } from "@/lib/series/seo";
import { buildAlternates } from "@/lib/metadata";
import { activitySeriesDescriptionForLocale } from "@/lib/activity-graph/translations";
import { getSeriesTranslation, weeklyScheduleLabel } from "@/lib/series/translation";
import { OriginalText } from "@/components/ui/original-text";
import type {
  EventSeries,
  Event,
  Profile,
  Organizer,
  Locale,
  EventPromoMedia,
  EventSponsor,
  Sponsor,
} from "@/lib/types";

interface PageProps {
  params: Promise<{ slug: string; locale: string }>;
}

type SeriesWithRelations = EventSeries & {
  profiles: Profile;
  organizers: Organizer | null;
  venues: LocationVenue | null;
};

type EventInstance = Pick<
  Event,
  | "id"
  | "slug"
  | "starts_at"
  | "ends_at"
  | "series_instance_date"
  | "status"
  | "image_url"
>;

type SeriesSponsor = Pick<EventSponsor, "sponsor_id" | "sort_order"> & {
  sponsors: Sponsor;
};

interface SeriesData {
  series: SeriesWithRelations;
  upcomingEvents: EventInstance[];
  pastEvents: Pick<EventInstance, "id" | "slug" | "starts_at">[];
  subscriberCount: number;
  isSubscribed: boolean;
  isOwner: boolean;
  promo: EventPromoMedia[];
  sponsors: SeriesSponsor[];
}

// Generate dynamic OG metadata
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, locale } = await params;
  const supabase = createStaticClient();
  if (!supabase) return { title: "Series" };

  const { data: row } = await supabase
    .from("event_series")
    .select(
      `id, slug, title, description, image_url, location_name, address, google_maps_url, latitude, longitude, is_online, rrule, starts_at_time, duration_minutes, reservation_requirement, source_metadata, source_platform, organizers:organizer_id(name), venues(${LOCATION_VENUE_FIELDS})`,
    )
    .eq("slug", slug)
    .single();

  if (!row) {
    return { title: "Series not found" };
  }

  const series = resolveEventLocation(row, row.venues as unknown as LocationVenue | null);
  const [translation, cover] = await Promise.all([
    getSeriesTranslation(supabase, series, locale),
    resolveSeriesCover(supabase, series),
  ]);
  const recurrenceLabel = getShortRRuleLabel(series.rrule);
  const organizerRelation = series.organizers as
    | { name: string }
    | Array<{ name: string }>
    | null;
  const sourceName = Array.isArray(organizerRelation)
    ? organizerRelation[0]?.name
    : organizerRelation?.name;
  const localizedDescription = translation?.description ?? (
    series.source_platform === "activity-graph"
      ? activitySeriesDescriptionForLocale(
          locale,
          series,
          sourceName || series.location_name || series.title,
        )
      : series.description);
  const description = localizedDescription
    ? `${localizedDescription.slice(0, 150)}${localizedDescription.length > 150 ? "..." : ""}`
    : `${recurrenceLabel}${series.location_name ? ` · ${series.location_name}` : ""} · ĐàLạt.app`;
  const metadata = buildEventSeriesMetadata({
    series: { ...series, image_url: cover?.url ?? null, title: translation?.title || series.title },
    locale: locale as Locale,
    description,
  });
  return {
    ...metadata,
    // Keep this explicit at the route boundary so the canonical safety gate
    // can prove that dynamic series pages never inherit the homepage canonical.
    alternates: buildAlternates(locale as Locale, `/series/${slug}`),
  };
}

async function getSeriesData(slug: string): Promise<SeriesData | null> {
  const supabase = await createClient();

  // Get series
  const { data: series, error } = await supabase
    .from("event_series")
    .select(`*, profiles:created_by(*), organizers:organizer_id(*), venues(${LOCATION_VENUE_FIELDS})`)
    .eq("slug", slug)
    .single();

  if (error || !series) return null;

  const now = new Date().toISOString();
  const [{ data: upcomingEvents }, { data: pastEvents }] = await Promise.all([
    supabase.from("events")
      .select("id, slug, starts_at, ends_at, series_instance_date, status, image_url")
      .eq("series_id", series.id).eq("status", "published")
      .gt("starts_at", now).order("starts_at", { ascending: true }).limit(10),
    supabase.from("events").select("id, slug, starts_at")
      .eq("series_id", series.id).eq("status", "published")
      .eq("has_private_details", false).or("tribe_id.is.null,tribe_visibility.eq.public")
      .lt("starts_at", now).order("starts_at", { ascending: false }).limit(10),
  ]);

  // Get subscriber count
  const { count: subscriberCount } = await supabase
    .from("series_rsvps")
    .select("*", { count: "exact", head: true })
    .eq("series_id", series.id)
    .eq("auto_rsvp", true);

  // Check current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isSubscribed = false;
  if (user) {
    const { data: subscription } = await supabase
      .from("series_rsvps")
      .select("auto_rsvp")
      .eq("series_id", series.id)
      .eq("user_id", user.id)
      .single();
    isSubscribed = subscription?.auto_rsvp ?? false;
  }

  // Get public series media and sponsorships together.
  const [{ data: promo }, { data: sponsors }] = await Promise.all([
    supabase.rpc("get_series_promo_media", { p_series_id: series.id }),
    supabase
      .from("series_sponsors")
      .select("sponsor_id,sort_order,sponsors(*)")
      .eq("series_id", series.id)
      .lte("effective_from", new Date().toISOString())
      .order("sort_order"),
  ]);

  return {
    series: resolveEventLocation(series as SeriesWithRelations, series.venues as LocationVenue | null),
    upcomingEvents: (upcomingEvents || []) as EventInstance[],
    pastEvents: pastEvents ?? [],
    subscriberCount: subscriberCount || 0,
    isSubscribed,
    isOwner: user?.id === series.created_by,
    promo: (promo || []) as EventPromoMedia[],
    sponsors: (sponsors || []) as unknown as SeriesSponsor[],
  };
}

export default async function SeriesPage({ params }: PageProps) {
  const { slug } = await params;
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);

  // This server-rendered page formats occurrence labels synchronously below.
  // Warm the requested date-fns locale first so Vietnamese and the other
  // supported locales do not silently fall back to English.
  await loadDateFnsLocale(locale as Locale);

  const data = await getSeriesData(slug);

  if (!data) {
    notFound();
  }

  const {
    series,
    upcomingEvents,
    pastEvents,
    subscriberCount,
    isSubscribed: _isSubscribed,
    isOwner,
    promo,
    sponsors,
  } = data;

  const db = await createClient();
  const [translation, cover] = await Promise.all([
    getSeriesTranslation(db, series, locale),
    resolveSeriesCover(db, series),
  ]);
  const localizedTitle = translation?.title || series.title;

  const recurrenceDescription =
    series.source_platform === "activity-graph" &&
    series.rrule.split(";").includes("FREQ=DAILY")
      ? t("series.everyDay")
      : describeRRule(series.rrule);
  const recurrenceWithTime = weeklyScheduleLabel(series.rrule, series.starts_at_time, series.duration_minutes, locale) || (series.starts_at_time
    ? t("series.recurrenceAtTime", {
        pattern: recurrenceDescription,
        time: series.starts_at_time.slice(0, 5),
      })
    : recurrenceDescription);
  const localizedDescription = translation?.description ?? (
    series.source_platform === "activity-graph"
      ? activitySeriesDescriptionForLocale(
          locale,
          series,
          series.organizers?.name || series.location_name || series.title,
        )
      : series.description);
  const seriesSchema = generateEventSeriesSchema(
    { ...series, image_url: cover?.url ?? null, title: localizedTitle, description: localizedDescription },
    locale,
    upcomingEvents,
  );

  const coverImage = cover?.url;
  const nextEvent = upcomingEvents[0];
  const seriesSourceMetadata = series.source_metadata as Record<
    string,
    unknown
  > | null;
  const officialMediaCredit =
    seriesSourceMetadata && seriesSourceMetadata.activity_media_url === coverImage &&
    typeof seriesSourceMetadata.activity_media_attribution === "string"
      ? seriesSourceMetadata.activity_media_attribution
      : null;
  const officialMediaSourceUrl =
    officialMediaCredit &&
    typeof seriesSourceMetadata?.activity_media_source_url === "string"
      ? seriesSourceMetadata.activity_media_source_url
      : null;

  return (
    <main className="min-h-screen bg-background">
      <JsonLd data={seriesSchema} />

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Back Navigation */}
        <Link
          href="/"
          className="-ml-3 flex items-center gap-2 text-muted-foreground hover:text-foreground active:text-foreground active:scale-95 transition-all px-3 py-2 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("common.back")}</span>
        </Link>

        {/* Series Header Card */}
        <Card>
          <CardContent className="p-0">
            {/* Cover Image - series image or first event's image */}
            {coverImage ? (
              <div className="aspect-[2/1] relative">
                <img
                  src={coverImage}
                  alt={eventImageAlt(series, series.title)}
                  className="w-full h-full rounded-t-lg object-cover"
                />
                {(isGeneratedEventFallback(coverImage) || series.source_metadata?.activity_media_provenance === "ai_generated") && (
                  <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
                    {t("tribes.illustrativeCover")}
                  </span>
                )}
                {cover?.photoCredit && (
                  <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
                    © {cover.photoCredit}
                  </span>
                )}
                {officialMediaCredit && officialMediaSourceUrl && (
                  <a
                    href={officialMediaSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-2 right-2 rounded-pill bg-black/60 px-2 py-1 text-xs text-white backdrop-blur-sm hover:bg-black/75"
                  >
                    © {officialMediaCredit}
                  </a>
                )}
              </div>
            ) : (
              <div className="aspect-[2/1] bg-gradient-to-br from-primary/20 to-primary/5 rounded-t-lg flex items-center justify-center">
                <Repeat className="w-16 h-16 text-primary/40" />
              </div>
            )}

            <div className="p-6 space-y-4">
              {/* Badge */}
              <Badge variant="secondary" className="gap-1">
                <Repeat className="w-3 h-3" />
                {t("series.recurringSeries")}
              </Badge>

              {/* Title */}
              <h1 className="text-2xl font-bold">{localizedTitle}</h1>
              {localizedTitle !== series.title && (
                <OriginalText text={series.title} sourceLocale={translation?.sourceLocale || undefined} />
              )}

              {/* Recurrence Pattern */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span className="text-foreground font-medium">
                  {recurrenceWithTime}
                </span>
              </div>

              <EventLocation
                location={series}
                venue={!series.is_online ? series.venues : null}
                directionsLabel={t("venues.directionsGoogle")}
                mapLabel={t("events.viewOnMap")}
              />

              {/* Subscribers */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>
                  {t("series.subscribers", { count: subscriberCount })}
                </span>
              </div>

              {/* Description */}
              {localizedDescription && (
                <div>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {localizedDescription}
                  </p>
                  {series.description && localizedDescription !== series.description && (
                    <OriginalText text={series.description} sourceLocale={translation?.sourceLocale || undefined} />
                  )}
                </div>
              )}

              <EventContactLinks primary={series.external_chat_url} additional={series.additional_links} names={series.contact_link_names} images={series.contact_link_images}
                hidePrimary={isWhatsAppSourced(series.source_platform)} />
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <div className="flex-1">
            {nextEvent ? (
              <AddToCalendar
                title={localizedTitle}
                description={localizedDescription}
                locationName={series.location_name}
                address={series.address}
                googleMapsUrl={series.google_maps_url}
                latitude={series.latitude}
                longitude={series.longitude}
                startsAt={nextEvent.starts_at}
                endsAt={nextEvent.ends_at}
                url={`https://dalat.app/series/${series.slug}`}
                seriesSlug={series.slug}
              />
            ) : (
              <AddToCalendar
                title={localizedTitle}
                description={localizedDescription}
                locationName={series.location_name}
                address={series.address}
                googleMapsUrl={series.google_maps_url}
                latitude={series.latitude}
                longitude={series.longitude}
                startsAt={new Date().toISOString()}
                url={`https://dalat.app/series/${series.slug}`}
                seriesSlug={series.slug}
              />
            )}
          </div>

          {isOwner && (
            <Button asChild variant="outline">
              <Link href={`/series/${series.slug}/edit`}>
                {t("series.editSeries")}
              </Link>
            </Button>
          )}
        </div>

        {sponsors.length > 0 && <SponsorDisplay sponsors={sponsors} />}

        {/* Promo Media - promotional content for this series */}
        <PromoMediaSection
          promo={promo}
          isOwner={isOwner}
          promoSource="series"
        />

        {/* Upcoming Dates */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{t("series.upcomingDates")}</h2>

          {upcomingEvents.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground">
                <p>{t("series.noUpcomingDates")}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {upcomingEvents.map((event) => (
                <Link key={event.id} href={`/events/${event.slug}`}>
                  <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex flex-col items-center justify-center">
                          <span className="text-xs text-muted-foreground uppercase">
                            {formatInDaLat(
                              event.starts_at,
                              "EEE",
                              locale as Locale,
                            )}
                          </span>
                          <span className="text-lg font-bold text-primary">
                            {formatInDaLat(
                              event.starts_at,
                              "d",
                              locale as Locale,
                            )}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">
                            {formatInDaLat(
                              event.starts_at,
                              "PPPP",
                              locale as Locale,
                            )}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatInDaLat(
                              event.starts_at,
                              "p",
                              locale as Locale,
                            )}
                          </p>
                        </div>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          {upcomingEvents.length >= 10 && (
            <p className="text-sm text-muted-foreground text-center">
              {t("series.moreDates")}
            </p>
          )}
        </section>

        {pastEvents.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-lg font-semibold">{t("venues.pastEvents")}</h2>
            <ul>
              {pastEvents.map((pastEvent) => (
                <li key={pastEvent.id}>
                  <Link href={`/events/${pastEvent.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
                    {formatInDaLat(pastEvent.starts_at, "PPPP", locale as Locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Organizer Info */}
        {attribution(series) !== "curator" && series.organizers && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("series.organizedBy")}</h2>
            <Link href={`/organizers/${series.organizers.slug}`}>
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardContent className="p-4 flex items-center gap-3">
                  {series.organizers.logo_url ? (
                    <img
                      src={series.organizers.logo_url}
                      alt={series.organizers.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      <Users className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div>
                    <p className="font-medium">{series.organizers.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {t("series.viewProfile")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </section>
        )}

        {/* Creator Info (if no organizer) */}
        {attribution(series) === "curator" && <CuratorCredit />}
        {attribution(series) === "venue" && series.venues && <Link href={`/${series.venues.slug}`}>{series.venues.name}</Link>}
        {attribution(series) === "native" && !series.organizers && series.profiles && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("series.createdBy")}</h2>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                {series.profiles.avatar_url ? (
                  <img
                    src={series.profiles.avatar_url}
                    alt={series.profiles.display_name || "Creator"}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                    <Users className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div>
                  <p className="font-medium">
                    {series.profiles.display_name ||
                      series.profiles.username ||
                      "Anonymous"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </div>
    </main>
  );
}
