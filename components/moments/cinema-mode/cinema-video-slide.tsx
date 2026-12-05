"use client";
import { useTranslations } from "next-intl";
import { useVideoStatus } from "@/lib/hooks/use-video-status";

import { useRef, useEffect, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { attachVideoSource } from "@/lib/cinema/attach-video-source";
import { getCfStreamPlaybackUrl } from "@/lib/media-utils";
import { requestVideoPlayback } from "@/lib/cinema/video-playback";
import { useCinemaModeStore } from "@/lib/stores/cinema-mode-store";
import { MomentWatermark } from "@/components/moments/moment-watermark";
import { MomentCaptionOverlay } from "@/components/moments/moment-caption-overlay";
import type { MomentWithProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CinemaVideoSlideProps {
  video: HTMLVideoElement;
  moment: MomentWithProfile;
  isActive: boolean;
  isTransitioning: boolean;
  onSoundBlocked: (momentId: string | null) => void;
  onEnded: () => void;
  onTimeUpdate: (currentTime: number, duration: number) => void;
}

export function CinemaVideoSlide({
  video,
  moment: initialMoment,
  isActive,
  isTransitioning,
  onSoundBlocked,
  onEnded,
  onTimeUpdate,
}: CinemaVideoSlideProps) {
  const t = useTranslations("moments");
  const moment = useVideoStatus(initialMoment, isActive);
  const host = useRef<HTMLDivElement>(null);
  const [isBuffering, setIsBuffering] = useState(false);
  const hlsSrc = moment.cf_playback_url || getCfStreamPlaybackUrl(moment.cf_video_uid);
  const src = moment.media_url || "";

  useEffect(() => {
    const container = host.current;
    if (!container || !isActive || (!hlsSrc && !src)) return;

    video.className = "w-full h-full max-h-[90vh] object-contain";
    video.poster = moment.thumbnail_url || "";
    container.append(video);

    let ready = false;
    let disposed = false;
    let advanced = false;
    let attempt = 0;
    const syncPlayback = () => {
      if (disposed) return;
      const { playbackState, soundOn } = useCinemaModeStore.getState();
      const current = ++attempt;
      if (playbackState !== "playing") {
        video.pause();
        return;
      }
      if (!ready || advanced || useCinemaModeStore.getState().waitingForNextPage) return;
      void requestVideoPlayback(video, soundOn, true, () => !disposed && current === attempt)
        .then((started) => {
          if (!disposed && current === attempt) {
            onSoundBlocked(!started || (soundOn && video.muted) ? moment.id : null);
          }
        });
    };

    const finishVideo = () => {
      if (advanced || disposed || useCinemaModeStore.getState().playbackState !== "playing") return;
      advanced = true;
      onEnded();
    };
    const handleTimeUpdate = () => {
      onTimeUpdate(video.currentTime, video.duration || 0);
      if (video.ended || (Number.isFinite(video.duration) && video.duration > 0 &&
          video.currentTime >= video.duration - 0.05)) finishVideo();
    };
    const handleWaiting = () => setIsBuffering(true);
    const handlePlaying = () => setIsBuffering(false);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", finishVideo);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("playing", handlePlaying);

    setIsBuffering(true);
    const detach = attachVideoSource(video, src, hlsSrc, () => {
      ready = true;
      syncPlayback();
    });
    const unsubscribe = useCinemaModeStore.subscribe((state, prev) => {
      if (state.playbackState !== prev.playbackState || state.soundOn !== prev.soundOn) syncPlayback();
    });
    return () => {
      disposed = true;
      unsubscribe();
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", finishVideo);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("playing", handlePlaying);
      detach();
      video.remove();
    };
  }, [video, src, hlsSrc, moment.id, moment.video_status, moment.thumbnail_url, isActive, onTimeUpdate, onEnded, onSoundBlocked]);

  // Show video processing state
  if (
    moment.video_status === "processing" ||
    moment.video_status === "uploading" ||
    moment.video_status === "error"
  ) {
    const statusLabel =
      moment.video_status === "uploading"
        ? t("videoUploading")
        : moment.video_status === "error"
          ? t("videoProcessingFailed")
          : t("videoProcessing");

    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black">
        <div className="flex flex-col items-center gap-3">
          {moment.video_status === "error" ? (
            <AlertCircle className="w-8 h-8 text-white/50" />
          ) : (
            <Loader2 className="w-8 h-8 text-white/50 animate-spin" />
          )}
          <p className="text-white/50 text-sm">{statusLabel}</p>
        </div>
      </div>
    );
  }

  if (!src && !hlsSrc) return null;

  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center bg-black",
        isTransitioning && "animate-in fade-in zoom-in-95 duration-500",
      )}
    >
      <div ref={host} className="w-full h-full flex items-center justify-center" />

      {/* Watermark */}
      <MomentWatermark
        displayName={moment.display_name || moment.username}
        className="z-10"
      />

      {/* Buffering indicator */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20">
          <Loader2 className="w-8 h-8 text-white/70 animate-spin" />
        </div>
      )}

      {/* Caption — film-subtitle style */}
      {moment.text_content && (
        <MomentCaptionOverlay
          variant="subtitle"
          text={moment.text_content}
          contentId={moment.id}
        />
      )}
    </div>
  );
}
