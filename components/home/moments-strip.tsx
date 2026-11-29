"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Play, Images, Camera, Video, Music } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { useTranslations } from "next-intl";
import { formatDistanceToNow, format } from "date-fns";
import { cloudflareLoader } from "@/lib/image-cdn";
import { cn } from "@/lib/utils";
import { loadBrowserClient } from "@/lib/supabase/session-hint";
import type { MomentStripItem, MomentStripSort } from "@/lib/types";

const SORT_STORAGE_KEY = 'moments-strip-sort';

interface MomentsStripProps {
  /** Initial moments from server */
  initialMoments?: MomentStripItem[];
  /** Title for the section */
  title?: string;
  className?: string;
}

/**
 * Recent moments strip with responsive design.
 * Mobile: Compact horizontal scroll with rounded thumbnails.
 * Desktop: Elegant card-based layout with hover effects.
 */
export function MomentsStrip({ initialMoments = [], title, className }: MomentsStripProps) {
  const t = useTranslations("moments");
  const router = useRouter();
  const [moments, setMoments] = useState(initialMoments);
  const [sort, setSort] = useState<MomentStripSort>('event_date');
  const [isLoading, setIsLoading] = useState(false);
  // Track which images failed to load so we can show fallback UI
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());

  // Load saved preference on mount
  useEffect(() => {
    const saved = localStorage.getItem(SORT_STORAGE_KEY) as MomentStripSort | null;
    if (saved && (saved === 'event_date' || saved === 'recent')) {
      if (saved !== 'event_date') {
        // Only refetch if different from server default
        setSort(saved);
        fetchMoments(saved);
      }
    }
  }, []);

  const fetchMoments = async (sortBy: MomentStripSort) => {
    setIsLoading(true);
    try {
      // Only a saved non-default sort re-reads; the default comes from the server.
      const supabase = await loadBrowserClient();
      const { data } = await supabase.rpc('get_homepage_moments_strip', {
        p_user_id: null,
        p_limit: 6,
        p_sort: sortBy,
      });
      if (data) setMoments(data);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSortChange = (newSort: MomentStripSort) => {
    if (newSort === sort) return;
    setSort(newSort);
    localStorage.setItem(SORT_STORAGE_KEY, newSort);
    fetchMoments(newSort);
  };

  const handleImageError = useCallback((momentId: string) => {
    setBrokenImages(prev => new Set(prev).add(momentId));
  }, []);

  // Get displayable thumbnail URL - videos can only use thumbnail_url, not media_url
  const getThumbnailUrl = (moment: MomentStripItem): string | null => {
    if (moment.thumbnail_url) return moment.thumbnail_url;
    // Only fall back to media_url for photos/images (not videos)
    if (moment.content_type !== 'video' && moment.media_url) return moment.media_url;
    // For videos without thumbnails, use the event's cover image as fallback
    if (moment.content_type === 'video' && moment.event_image_url) return moment.event_image_url;
    return null;
  };

  if (moments.length === 0) {
    return null;
  }

  const handleMomentClick = (moment: MomentStripItem) => {
    router.push(`/events/${moment.event_slug}/moments`);
  };

  return (
    <section className={cn("py-4 lg:py-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 lg:container lg:max-w-6xl lg:mx-auto mb-3 lg:mb-4">
        <div className="flex items-center gap-2">
          <Images className="w-4 h-4 text-muted-foreground hidden lg:block" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            {title || t("strip.title")}
          </h2>
          {/* Subtle sort toggle */}
          <span className="text-muted-foreground/50 hidden sm:inline">·</span>
          <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
            <button
              onClick={() => handleSortChange('event_date')}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg px-2 transition-all hover:text-foreground active:scale-95",
                sort === 'event_date' ? "text-foreground font-medium" : "text-muted-foreground/70"
              )}
              disabled={isLoading}
            >
              {t("strip.byEvent")}
            </button>
            <span className="text-muted-foreground/30">/</span>
            <button
              onClick={() => handleSortChange('recent')}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg px-2 transition-all hover:text-foreground active:scale-95",
                sort === 'recent' ? "text-foreground font-medium" : "text-muted-foreground/70"
              )}
              disabled={isLoading}
            >
              {t("strip.recent")}
            </button>
          </div>
        </div>
        <Link
          href="/moments"
          className="-mr-2 flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-xs text-muted-foreground transition-all hover:text-foreground active:scale-95 lg:text-sm"
        >
          {t("strip.seeAll")}
          <ChevronRight className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
        </Link>
      </div>

      {/* Mobile: Compact horizontal scroll with framed cards */}
      <div className="max-w-full overflow-hidden lg:hidden">
        <div className="flex max-w-full gap-2.5 overflow-x-auto px-4 pb-2 scrollbar-hide">
          {moments.map((moment) => (
            <button
              key={moment.id}
              onClick={() => handleMomentClick(moment)}
              className="flex-shrink-0 group w-[120px] rounded-lg overflow-hidden bg-card border border-border/50 active:scale-[0.98] transition-transform"
            >
              {/* Clean image */}
              <div className="relative aspect-square overflow-hidden">
                {getThumbnailUrl(moment) && !brokenImages.has(moment.id) ? (
                  <img
                    src={cloudflareLoader({
                      src: getThumbnailUrl(moment)!,
                      width: 200,
                      quality: 65,
                    })}
                    alt={moment.event_title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                    onError={() => handleImageError(moment.id)}
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    {moment.content_type === 'video' ? (
                      <Video className="w-6 h-6 text-muted-foreground/50" />
                    ) : (
                      <Images className="w-6 h-6 text-muted-foreground/50" />
                    )}
                  </div>
                )}

                {/* Play icon for videos */}
                {moment.content_type === "video" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                    </div>
                  </div>
                )}
              </div>

              {/* Info panel below */}
              <div className="p-2 space-y-1">
                <p className="text-[11px] font-medium leading-tight line-clamp-2 min-h-[1.75rem]">
                  {moment.event_title}
                </p>
                {/* suppressHydrationWarning: "x ago" is clock-derived and the
                    edge-cached server HTML is minutes stale */}
                <p className="text-[10px] text-muted-foreground" suppressHydrationWarning>
                  {sort === 'event_date' && moment.event_starts_at
                    ? format(new Date(moment.event_starts_at), 'MMM d')
                    : formatDistanceToNow(new Date(moment.created_at), { addSuffix: true })}
                </p>
                {(moment.event_photo_count > 0 || moment.event_video_count > 0 || moment.event_audio_count > 0) && (
                  <div className="flex items-center gap-1">
                    {moment.event_photo_count > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-muted text-[9px] text-muted-foreground">
                        <Camera className="w-2.5 h-2.5" />
                        {moment.event_photo_count}
                      </span>
                    )}
                    {moment.event_video_count > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-muted text-[9px] text-muted-foreground">
                        <Video className="w-2.5 h-2.5" />
                        {moment.event_video_count}
                      </span>
                    )}
                    {moment.event_audio_count > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-muted text-[9px] text-muted-foreground">
                        <Music className="w-2.5 h-2.5" />
                        {moment.event_audio_count}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop: Framed card layout - clean image with info below */}
      <div className="hidden lg:block container max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-6 gap-3">
          {moments.slice(0, 6).map((moment) => (
            <button
              key={moment.id}
              onClick={() => handleMomentClick(moment)}
              className={cn(
                "group text-left rounded-xl overflow-hidden bg-card border border-border/50",
                "hover:border-foreground/20 hover:shadow-lg transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              )}
            >
              {/* Clean image - no overlays except play button */}
              <div className="relative aspect-[4/5] overflow-hidden">
                {getThumbnailUrl(moment) && !brokenImages.has(moment.id) ? (
                  <img
                    src={cloudflareLoader({
                      src: getThumbnailUrl(moment)!,
                      width: 320,
                      quality: 65,
                    })}
                    alt={moment.event_title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                    decoding="async"
                    onError={() => handleImageError(moment.id)}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
                    {moment.content_type === 'video' ? (
                      <Video className="w-8 h-8 text-muted-foreground/30" />
                    ) : (
                      <Images className="w-8 h-8 text-muted-foreground/30" />
                    )}
                  </div>
                )}

                {/* Play icon for videos - only overlay */}
                {moment.content_type === "video" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
                      <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                    </div>
                  </div>
                )}
              </div>

              {/* Info panel below image */}
              <div className="p-3 space-y-1.5">
                <p className="text-sm font-semibold leading-tight line-clamp-2 min-h-[2.5rem]">
                  {moment.event_title}
                </p>
                {/* suppressHydrationWarning: "x ago" is clock-derived and the
                    edge-cached server HTML is minutes stale */}
                <p className="text-xs text-muted-foreground" suppressHydrationWarning>
                  {sort === 'event_date' && moment.event_starts_at
                    ? format(new Date(moment.event_starts_at), 'MMM d')
                    : formatDistanceToNow(new Date(moment.created_at), { addSuffix: true })}
                </p>
                {(moment.event_photo_count > 0 || moment.event_video_count > 0 || moment.event_audio_count > 0) && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {moment.event_photo_count > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-pill bg-muted/80 text-[11px] font-medium text-muted-foreground">
                        <Camera className="w-3 h-3" />
                        {moment.event_photo_count}
                      </span>
                    )}
                    {moment.event_video_count > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-pill bg-muted/80 text-[11px] font-medium text-muted-foreground">
                        <Video className="w-3 h-3" />
                        {moment.event_video_count}
                      </span>
                    )}
                    {moment.event_audio_count > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-pill bg-muted/80 text-[11px] font-medium text-muted-foreground">
                        <Music className="w-3 h-3" />
                        {moment.event_audio_count}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
