"use client";

import { useRef, useEffect, useState } from "react";
import { attachVideoSource } from "@/lib/cinema/attach-video-source";
import { Volume2, VolumeX } from "lucide-react";
import { useAudioPlayerStore } from "@/lib/stores/audio-player-store";

export interface MomentVideoPlayerProps {
  /** Original video URL (Supabase Storage) - fallback */
  src: string;
  /** Cloudflare Stream HLS URL - preferred for adaptive streaming */
  hlsSrc?: string | null;
  /** Thumbnail/poster image */
  poster?: string | null;
  /** Whether video should auto-play (overrides default behavior) */
  autoPlay?: boolean;
  /** Whether video should be muted */
  muted?: boolean;
  /** Whether video should loop */
  loop?: boolean;
  /** Additional CSS class for the container */
  className?: string;
  /** Callback when video ends */
  onEnded?: () => void;
  /** Hide the built-in mute button (for external control) */
  hideMuteButton?: boolean;
  /** Hide native browser video controls (for cinema mode) */
  hideControls?: boolean;
  /** Control when video data is loaded for click-to-play surfaces */
  preload?: "none" | "metadata" | "auto";
  label?: string;
  captions?: { src: string; locale: string; label: string };
  /** Ref to access the underlying video element */
  ref?: React.Ref<HTMLVideoElement>;
}

/**
 * Video player for moment detail pages with HLS support.
 *
 * Uses Cloudflare Stream's adaptive bitrate streaming when available:
 * - Safari: Native HLS support
 * - Chrome/Firefox: HLS.js for adaptive streaming
 * - Fallback: Direct MP4 from Supabase Storage
 */
export function MomentVideoPlayer({
  src,
  hlsSrc,
  poster,
  autoPlay: autoPlayProp,
  muted: mutedProp = true,
  loop = false,
  className,
  onEnded,
  hideMuteButton = false,
  hideControls = false,
  preload,
  label,
  captions,
  ref,
}: MomentVideoPlayerProps) {
  const internalRef = useRef<HTMLVideoElement>(null);
  const videoRef = (ref as React.RefObject<HTMLVideoElement | null>) || internalRef;
  const [useNativeHls, setUseNativeHls] = useState(false);
  const [isMuted, setIsMuted] = useState(mutedProp);

  const isHlsUrl = hlsSrc?.includes(".m3u8");

  // Toggle mute state
  const handleToggleMute = (e: React.MouseEvent) => {
    // Surfaces that wrap the player in tap targets (cinema play/pause,
    // lightbox close) must not react to the mute tap
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  // Sync muted state when video changes + duck the event playlist while the
  // video's real audio is audible (resume it when muted again or unmounted).
  // volumechange fires for every mute path: our button, native controls,
  // and external video.muted writes (cinema mode).
  const musicPausedByUsRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncMusic = () => {
      const audio = useAudioPlayerStore.getState();
      if (!video.muted && !video.paused) {
        if (audio.isPlaying) {
          audio.pause();
          musicPausedByUsRef.current = true;
        }
      } else if (musicPausedByUsRef.current) {
        audio.play();
        musicPausedByUsRef.current = false;
      }
    };

    const handleVolumeChange = () => {
      setIsMuted(video.muted);
      syncMusic();
    };

    video.addEventListener("volumechange", handleVolumeChange);
    video.addEventListener("play", syncMusic);
    video.addEventListener("pause", syncMusic);
    return () => {
      video.removeEventListener("volumechange", handleVolumeChange);
      video.removeEventListener("play", syncMusic);
      video.removeEventListener("pause", syncMusic);
      if (musicPausedByUsRef.current) {
        useAudioPlayerStore.getState().play();
        musicPausedByUsRef.current = false;
      }
    };
  }, [videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    return attachVideoSource(video, src, hlsSrc, (source) => {
      setUseNativeHls(source === "native-hls");
      if (source === "hls-js") {
        void video.play().catch(() => {
          if (!video.muted) {
            video.muted = true;
            void video.play().catch(() => {});
          }
        });
      }
    });
  }, [src, hlsSrc, videoRef]);

  // Determine autoPlay value - use prop if provided, otherwise default behavior
  const shouldAutoPlay = autoPlayProp ?? (!isHlsUrl || useNativeHls);

  return (
    <div className={className || "relative w-full h-full flex items-center justify-center bg-black"}>
      <video
        ref={videoRef}
        poster={poster || undefined}
        className="w-full h-full max-h-[90vh] object-contain"
        controls={!hideControls}
        muted={mutedProp}
        playsInline
        loop={loop}
        autoPlay={shouldAutoPlay}
        preload={preload}
        aria-label={label}
        onEnded={onEnded}
      >
        {captions && (
          <track default kind="captions" src={captions.src} srcLang={captions.locale} label={captions.label} />
        )}
      </video>
      {/* Prominent mute/unmute toggle — persistent so sound can be turned back off */}
      {!hideMuteButton && (
        <button
          type="button"
          onClick={handleToggleMute}
          className="absolute top-4 right-4 p-3 rounded-full bg-black/70 text-white hover:bg-black/90 active:scale-95 transition-all z-10"
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5" />
          ) : (
            <Volume2 className="w-5 h-5" />
          )}
        </button>
      )}
    </div>
  );
}
