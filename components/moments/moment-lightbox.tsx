"use client";

import { TranslatedContent } from "@/components/ui/translated-content";
import { useVideoStatus } from "@/lib/hooks/use-video-status";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getPathname, type Locale } from "@/lib/i18n/routing";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Play,
  Share2,
  Check,
} from "lucide-react";
import { ReactionBar } from "@/components/reactions/reaction-bar";
import { CommentsButton } from "@/components/comments";
import { optimizedImageUrl, imagePresets } from "@/lib/image-cdn";
import { MomentVideoPlayer } from "@/components/moments/moment-video-player";
import { getCfStreamPlaybackUrl } from "@/lib/media-utils";
import {
  AudioPlayer,
  PDFPreview,
} from "@/components/shared/material-renderers";
import { useShare } from "@/lib/hooks/use-share";
import { MomentActionsMenu } from "@/components/moments/moment-actions-menu";
import { MomentDownloadButton } from "@/components/moments/moment-download-button";
import { MomentWatermark } from "./moment-watermark";
import { MomentCaptionOverlay } from "./moment-caption-overlay";
import type { MomentContentType, MomentVideoStatus } from "@/lib/types";

// Minimal moment data needed for lightbox display
export interface LightboxMoment {
  id: string;
  user_id?: string;
  content_type: MomentContentType;
  media_url: string | null;
  thumbnail_url?: string | null;
  text_content: string | null;
  // AI caption (used as alt text)
  ai_description?: string | null;
  // Video fields
  cf_video_uid?: string | null;
  cf_playback_url?: string | null;
  video_status?: MomentVideoStatus | null;
  // Material fields
  youtube_url?: string | null;
  youtube_video_id?: string | null;
  file_url?: string | null;
  original_filename?: string | null;
  title?: string | null;
  artist?: string | null;
  audio_thumbnail_url?: string | null;
  // Event info (for mixed-event lightboxes like search results)
  event_slug?: string | null;
  // User info (for watermark)
  display_name?: string | null;
  username?: string | null;
}

// Extract YouTube video ID from URL (fallback if youtube_video_id is null)
function extractYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s?]+)/,
    /youtube\.com\/shorts\/([^&\s?]+)/,
    /youtube\.com\/live\/([^&\s?]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

interface MomentLightboxProps {
  moments: LightboxMoment[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
  eventSlug?: string;
  /** Called when navigating to a different moment */
  onIndexChange?: (index: number) => void;
  /** Total count from database (may be higher than moments.length during pagination) */
  totalCount?: number;
  /** Called when a moment is deleted from the lightbox */
  onMomentDeleted?: (momentId: string) => void;
  /** Viewer's user id — gates reacting/commenting; absent means signed out */
  currentUserId?: string;
}

export function MomentLightbox({
  moments,
  initialIndex,
  isOpen,
  onClose,
  eventSlug,
  onIndexChange,
  totalCount,
  onMomentDeleted,
  currentUserId,
}: MomentLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isLandscape, setIsLandscape] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchDiff, setTouchDiff] = useState(0);
  const locale = useLocale() as Locale;
  const t = useTranslations("moments.lightbox");
  const videoText = useTranslations("moments");
  const { share: nativeShare, copied: shared } = useShare();
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const moment = useVideoStatus(moments[currentIndex]);
  const hasPrev = currentIndex > 0;

  // Mixed-event lightboxes (search results) carry the slug per moment; a single
  // event's gallery passes it once via props.
  const momentEventSlug = moment?.event_slug || eventSlug || "";
  const momentPermalink = moment
    ? momentEventSlug
      ? `/events/${momentEventSlug}/moments/${moment.id}`
      : `/moments/${moment.id}`
    : "/moments";
  const hasNext = currentIndex < moments.length - 1;

  // Reset index when modal opens with new initialIndex
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
    }
  }, [isOpen, initialIndex]);

  // Navigation handlers
  const goToPrev = useCallback(() => {
    if (hasPrev) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      onIndexChange?.(newIndex);
    }
  }, [currentIndex, hasPrev, onIndexChange]);

  const goToNext = useCallback(() => {
    if (hasNext) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      onIndexChange?.(newIndex);
    }
  }, [currentIndex, hasNext, onIndexChange]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "Escape":
          onClose();
          break;
        case "ArrowLeft":
          e.preventDefault();
          goToPrev();
          break;
        case "ArrowRight":
          e.preventDefault();
          goToNext();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose, goToPrev, goToNext]);

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
    setTouchDiff(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = e.touches[0].clientX - touchStart;
    setTouchDiff(diff);
  };

  const handleTouchEnd = () => {
    if (touchStart === null) return;

    // Swipe threshold of 50px
    if (touchDiff > 50 && hasPrev) {
      goToPrev();
    } else if (touchDiff < -50 && hasNext) {
      goToNext();
    }

    setTouchStart(null);
    setTouchDiff(0);
  };

  // Image aspect ratio detection
  const handleImageLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      if (img.naturalWidth && img.naturalHeight) {
        setIsLandscape(img.naturalWidth > img.naturalHeight);
      }
    },
    [],
  );

  // Open full page for SEO/sharing
  // Use moment's event_slug if available (for mixed-event search results),
  // otherwise fall back to provider's eventSlug
  const openFullPage = () => {
    const slug = moment.event_slug || eventSlug;
    const path = slug
      ? `/events/${slug}/moments/${moment.id}?from=lightbox`
      : `/moments/${moment.id}?from=lightbox`;
    router.push(path);
    onClose();
  };

  // Handle moment deletion from lightbox
  const handleMomentDeleted = useCallback(() => {
    if (onMomentDeleted) {
      onMomentDeleted(moment.id);
    }
    // If it was the last moment, close the lightbox
    if (moments.length <= 1) {
      onClose();
      return;
    }
    // If we're at the end, go back one
    if (currentIndex >= moments.length - 1) {
      setCurrentIndex(currentIndex - 1);
    }
  }, [moment?.id, moments.length, currentIndex, onMomentDeleted, onClose]);

  const handleShare = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const url = new URL(getPathname({ locale, href: momentPermalink }), window.location.origin);
      nativeShare({ title: moment?.text_content || undefined, url: url.href });
    },
    [moment?.text_content, momentPermalink, locale, nativeShare],
  );

  if (!isOpen || !moment) return null;

  // Get optimized image URL for photos
  const imageUrl =
    moment.content_type === "photo" && moment.media_url
      ? optimizedImageUrl(moment.media_url, imagePresets.momentFullscreen) ||
        moment.media_url
      : null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/95"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Blurred background for landscape photos */}
      {isLandscape && moment.content_type === "photo" && imageUrl && (
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-40"
        />
      )}

      {/* Top bar with close and full page buttons */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4">
        {/* Counter */}
        <div className="text-white/70 text-sm">
          {currentIndex + 1} / {totalCount ?? moments.length}
        </div>

        <div className="flex items-center gap-2">
          {/* Download — media only; text moments have nothing to save */}
          <MomentDownloadButton moment={moment} variant="dark" />

          {/* Share button */}
          <button
            onClick={handleShare}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all"
            aria-label={t("shareMoment")}
          >
            {shared ? (
              <Check className="w-5 h-5 text-green-400" />
            ) : (
              <Share2 className="w-5 h-5 text-white" />
            )}
          </button>

          {/* Moment actions (delete, set cover) */}
          {moment.user_id && (
            <MomentActionsMenu
              momentId={moment.id}
              momentUserId={moment.user_id}
              eventSlug={eventSlug || ""}
              variant="dark"
              onDeleted={handleMomentDeleted}
            />
          )}

          {/* Full page link */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              openFullPage();
            }}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            aria-label={t("openFullPage")}
            title={t("openFullPage")}
          >
            <ExternalLink className="w-5 h-5 text-white" />
          </button>

          {/* Close button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            aria-label={t("close")}
          >
            <X className="w-6 h-6 text-white" />
          </button>
        </div>
      </div>

      {/* Navigation arrows */}
      {hasPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            goToPrev();
          }}
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors"
          aria-label={t("previous")}
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
      )}

      {hasNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            goToNext();
          }}
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors"
          aria-label={t("next")}
        >
          <ChevronRight className="w-7 h-7" />
        </button>
      )}

      {/* Content area */}
      <div
        className="relative z-10 max-w-[95vw] max-h-[90vh] w-full h-full flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `translateX(${touchDiff * 0.3}px)`,
          transition: touchStart === null ? "transform 0.2s ease-out" : "none",
        }}
      >
        {/* Photo */}
        {moment.content_type === "photo" && imageUrl && (
          <div className="relative">
            <img
              src={imageUrl}
              alt={moment.ai_description || moment.text_content || "Photo"}
              onLoad={handleImageLoad}
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
            />
            {moment.text_content && (
              <MomentCaptionOverlay
                key={moment.id}
                variant="scrim"
                text={moment.text_content}
                contentId={moment.id}
                className="rounded-b-lg"
              />
            )}
            {/* z-30 keeps the watermark above the caption scrim */}
            <MomentWatermark
              displayName={moment.display_name || moment.username}
              className="z-30"
            />
          </div>
        )}

        {/* Video */}
        {moment.content_type === "video" && (
          <div className="w-full h-full max-h-[90vh] flex items-center justify-center">
            {(moment.video_status === "ready" || !moment.cf_video_uid) &&
            (moment.media_url || moment.cf_video_uid) ? (
              <MomentVideoPlayer
                src={moment.media_url || ""}
                hlsSrc={
                  moment.cf_playback_url ||
                  getCfStreamPlaybackUrl(moment.cf_video_uid) ||
                  undefined
                }
                poster={moment.thumbnail_url || undefined}
              />
            ) : moment.cf_video_uid ? (
              <div className="aspect-video flex items-center justify-center bg-muted/20 rounded-lg">
                <div className="text-white/70 text-center">
                  {moment.video_status !== "error" && (
                    <div className="w-12 h-12 border-2 border-white/50 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  )}
                  <p>
                    {videoText(
                      moment.video_status === "error"
                        ? "videoProcessingFailed"
                        : "videoProcessing",
                    )}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {moment.content_type === "youtube" && moment.media_url && <video src={moment.media_url} controls autoPlay playsInline onEnded={onClose} className="max-h-[80dvh] max-w-full" />}
        {/* YouTube - show thumbnail with direct link (embedding often blocked) */}
        {moment.content_type === "youtube" && !moment.media_url &&
          (() => {
            // Get video ID from stored field or extract from URL
            const videoId =
              moment.youtube_video_id ||
              extractYouTubeVideoId(moment.youtube_url);
            if (!videoId) return null;

            return (
              <div className="w-full max-w-4xl">
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block relative aspect-video rounded-lg overflow-hidden group"
                >
                  {/* Thumbnail */}
                  <img
                    src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
                    alt={moment.text_content || "YouTube video"}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                    }}
                  />
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex flex-col items-center justify-center gap-4">
                    {/* YouTube play button */}
                    <div className="w-20 h-14 rounded-2xl bg-red-600 group-hover:bg-red-700 flex items-center justify-center transition-colors shadow-lg">
                      <Play className="w-9 h-9 text-white fill-white ml-1" />
                    </div>
                    {/* Label */}
                    <span className="text-white font-medium text-lg">
                      Watch on YouTube
                    </span>
                  </div>
                </a>
              </div>
            );
          })()}

        {/* Audio */}
        {moment.content_type === "audio" && moment.file_url && (
          <div className="w-full max-w-md">
            <AudioPlayer
              url={moment.file_url}
              title={moment.title || moment.original_filename || undefined}
              artist={moment.artist || undefined}
              thumbnailUrl={moment.audio_thumbnail_url || undefined}
            />
          </div>
        )}

        {/* PDF */}
        {moment.content_type === "pdf" && moment.file_url && (
          <div className="w-full max-w-4xl max-h-[85vh] overflow-auto">
            <PDFPreview
              url={moment.file_url}
              filename={moment.original_filename || undefined}
            />
          </div>
        )}

        {/* Image material */}
        {moment.content_type === "image" && moment.file_url && (
          <div className="relative">
            <img
              src={moment.file_url}
              alt={
                moment.ai_description ||
                moment.text_content ||
                moment.title ||
                "Image"
              }
              onLoad={handleImageLoad}
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
            />
            {moment.text_content && (
              <MomentCaptionOverlay
                key={moment.id}
                variant="scrim"
                text={moment.text_content}
                contentId={moment.id}
                className="rounded-b-lg"
              />
            )}
            {/* z-30 keeps the watermark above the caption scrim */}
            <MomentWatermark
              displayName={moment.display_name || moment.username}
              className="z-30"
            />
          </div>
        )}

        {/* Text-only */}
        {moment.content_type === "text" && moment.text_content && (
          <div className="max-w-2xl p-8 bg-gradient-to-br from-primary/20 to-primary/5 rounded-xl">
            <p className="text-xl text-white text-center whitespace-pre-wrap">
              {
                <TranslatedContent
                  type="moment"
                  id={moment.id}
                  field="text_content"
                  original={moment.text_content}
                />
              }
            </p>
          </div>
        )}
      </div>

      {/* Caption + engagement */}
      <div className="absolute bottom-0 left-0 right-0 z-30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/85 via-black/50 to-transparent">
        {/* Photo/image captions render as an overlay on the media itself */}
        {moment.text_content &&
          !["text", "photo", "image"].includes(moment.content_type) && (
            <p className="text-white text-center max-w-2xl mx-auto line-clamp-3 mb-3">
              {
                <TranslatedContent
                  type="moment"
                  id={moment.id}
                  field="text_content"
                  original={moment.text_content}
                />
              }
            </p>
          )}

        <div className="flex items-center justify-center gap-2 flex-wrap">
          <ReactionBar
            targetType="moment"
            targetId={moment.id}
            isAuthenticated={!!currentUserId}
            variant="overlay"
            returnTo={momentPermalink}
          />

          {momentEventSlug && (
            <CommentsButton
              targetType="moment"
              targetId={moment.id}
              eventSlug={momentEventSlug}
              contentTitle={moment.text_content || moment.title || ""}
              contentOwnerId={moment.user_id || ""}
              currentUserId={currentUserId}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 min-h-[36px] text-sm bg-black/40 backdrop-blur-sm text-white hover:bg-black/55 active:scale-95 transition-all"
            />
          )}
        </div>

        {/* Swipe hint (mobile only) */}
        {moments.length > 1 && (
          <p className="mt-2 text-center text-white/40 text-xs sm:hidden">
            {t("swipeToNavigate")}
          </p>
        )}
      </div>
    </div>
  );
}
