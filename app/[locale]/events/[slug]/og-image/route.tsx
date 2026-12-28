import { translatedFields } from "@/lib/translations/public-content";
/* eslint-disable @next/next/no-img-element -- ImageResponse requires raw image elements. */
import { resolveEventCover, type EventCoverFields } from "@/lib/events/event-cover";
import { ImageResponse } from "next/og";
import { createStaticClient } from "@/lib/supabase/server";
import { formatInDaLat } from "@/lib/timezone";
import { formatEventDateTimeLabel } from "@/lib/events/schedule-time-display";
import {
  buildCollageSourceUrl,
  selectEventPreviewImages,
  type SocialPreviewMoment,
} from "@/lib/events/share-preview";
import { resolveCanonicalEventSlug } from "@/lib/events/slug-resolution";

// Use Node.js runtime for image processing
export const runtime = "nodejs";

// Force dynamic to ensure we can set cache headers
export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ slug: string; locale: string }>;
}

const size = { width: 1200, height: 630 };

export async function GET(_request: Request, { params }: RouteParams) {
  const { slug, locale } = await params;
  const supabase = createStaticClient();

  type ShareEvent = EventCoverFields & {
    event_series: { image_url: string | null } | null;
    id: string;
    title: string;
    image_url: string | null;
    cover_moment_id: string | null;
    location_name: string | null;
    starts_at: string;
    source_metadata: Record<string, unknown> | null;
  };
  let event: ShareEvent | null = null;

  if (supabase) {
    const canonicalSlug = await resolveCanonicalEventSlug(supabase, slug);
    const effectiveSlug = canonicalSlug || slug;

    const { data } = await supabase
      .from("events")
      .select("id, title, image_url, series_id, linked_past_event_id, cover_moment_id, fallback_moment_id, fallback_image_url, event_series(image_url), location_name, starts_at, source_metadata")
      .eq("slug", effectiveSlug)
      .single();
    event = data as unknown as ShareEvent | null;
  }

  const localized = event ? await translatedFields("event", event.id, locale) : null;
  const title = localized?.get("title") || event?.title || "ĐàLạt.app";
  const eventDate = event
    ? formatEventDateTimeLabel(
        event.source_metadata,
        event.starts_at,
        formatInDaLat(event.starts_at, "EEE, MMM d"),
        formatInDaLat(event.starts_at, "h:mm a"),
      )
    : "";
  let heroImageUrl = event && supabase
    ? (await resolveEventCover(supabase, event, event.event_series?.image_url))?.url ?? null
    : null;

  if (event && !heroImageUrl && supabase) {
    const { data: galleryMoments } = await supabase.rpc("get_event_moments", {
      p_event_id: event.id,
      p_limit: 20,
      p_offset: 0,
    });

    let moments = (galleryMoments ?? []) as SocialPreviewMoment[];
    if (event.cover_moment_id && !moments.some(({ id }) => id === event.cover_moment_id)) {
      const { data: coverMoment } = await supabase.from("moments")
        .select("id, content_type, media_url, thumbnail_url, cf_video_uid, cf_playback_url")
        .eq("event_id", event.id).eq("id", event.cover_moment_id)
        .eq("status", "published").maybeSingle();
      if (coverMoment) moments = [coverMoment, ...moments] as SocialPreviewMoment[];
    }

    heroImageUrl = selectEventPreviewImages(
      null,
      event.cover_moment_id,
      moments,
      1
    )[0] ?? null;
  }

  let imageResponse: ImageResponse;

  // Use the event artwork, or its manually selected moment when artwork is absent.
  if (event && heroImageUrl) {
    imageResponse = new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            position: "relative",
          }}
        >
          <img
            src={buildCollageSourceUrl(heroImageUrl, size.width, size.height)}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "50%",
              background: "linear-gradient(to top, rgba(0,0,0,0.8), transparent)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              padding: "48px",
            }}
          >
            <div
              style={{
                fontSize: 48,
                fontWeight: 700,
                color: "white",
                lineHeight: 1.2,
                marginBottom: 16,
                textShadow: "0 2px 4px rgba(0,0,0,0.3)",
              }}
            >
              {title.length > 60 ? title.slice(0, 57) + "..." : title}
            </div>
            <div
              style={{
                fontSize: 24,
                color: "rgba(255,255,255,0.9)",
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <span>{eventDate}</span>
              {event.location_name && (
                <>
                  <span style={{ opacity: 0.6 }}>·</span>
                  <span>{event.location_name}</span>
                </>
              )}
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              top: 24,
              right: 24,
              background: "rgba(0,0,0,0.6)",
              padding: "8px 16px",
              borderRadius: 8,
              fontSize: 20,
              color: "white",
              fontWeight: 600,
            }}
          >
            ĐàLạt.app
          </div>
        </div>
      ),
      { ...size }
    );
  } else {
    // Fallback for events without images
    const location = event?.location_name || "Đà Lạt";

    imageResponse = new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
            padding: 48,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage: `radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.15) 0%, transparent 50%),
                                radial-gradient(circle at 80% 20%, rgba(255, 107, 107, 0.1) 0%, transparent 50%)`,
              display: "flex",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              height: "100%",
              position: "relative",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 24,
                  fontWeight: 700,
                  color: "white",
                }}
              >
                d
              </div>
              <span style={{ fontSize: 28, fontWeight: 600, color: "white" }}>
                ĐàLạt.app
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 700,
                  color: "white",
                  lineHeight: 1.1,
                  maxWidth: "90%",
                }}
              >
                {title.length > 50 ? title.slice(0, 47) + "..." : title}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div
                  style={{
                    fontSize: 28,
                    color: "rgba(255,255,255,0.8)",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  {eventDate}
                </div>
                <div
                  style={{
                    fontSize: 28,
                    color: "rgba(255,255,255,0.8)",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {location}
                </div>
              </div>
            </div>
            <div style={{ display: "flex" }} />
          </div>
        </div>
      ),
      { ...size }
    );
  }

  // Create new response with cache headers
  // Cache for 1 hour on CDN, stale-while-revalidate for 1 day
  const response = new Response(imageResponse.body, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });

  return response;
}
