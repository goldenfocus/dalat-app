"use client";

import { useEffect } from "react";

import {
  isSameOriginLinkActivation,
  primeAudioForLaterPlayback,
} from "@/lib/audio/user-gesture-unlock";
import { useAudioPlayerStore } from "@/lib/stores/audio-player-store";

/**
 * Owns the one persistent HTMLAudioElement used across client-side routes and
 * primes it on the first same-site link activation. The visual player remains
 * deferred; this small session component loads eagerly so early navigation
 * gestures are not missed while that UI bundle is downloading.
 */
export function AudioSession() {
  const audioElement = useAudioPlayerStore((state) => state.audioElement);
  const setAudioElement = useAudioPlayerStore((state) => state.setAudioElement);

  useEffect(() => {
    if (!audioElement) {
      const audio = new Audio();
      audio.preload = "metadata";
      setAudioElement(audio);
      return;
    }

    // Only the current output drives the player. On iOS, a cross-origin
    // third-party track can switch back from the Web Audio mix to native.
    const controller = new AbortController();
    const listen = (type: string, handler: () => void) => {
      audioElement.addEventListener(type, () => {
        if (useAudioPlayerStore.getState().audioElement === audioElement) handler();
      }, { signal: controller.signal });
    };
    const setDuration = () => {
      const duration = audioElement.duration;
      if (duration > 0 && Number.isFinite(duration)) useAudioPlayerStore.getState().setDuration(duration);
    };
    listen("loadedmetadata", setDuration);
    listen("durationchange", setDuration);
    listen("timeupdate", () => useAudioPlayerStore.getState().setCurrentTime(audioElement.currentTime));
    listen("ended", () => {
      const player = useAudioPlayerStore.getState();
      if (player.repeatMode === "one") void player.play(true);
      else player.next();
    });
    listen("play", () => useAudioPlayerStore.getState().setIsPlaying(true));
    listen("pause", () => useAudioPlayerStore.getState().setIsPlaying(false));
    listen("error", () => {
      useAudioPlayerStore.getState().setIsPlaying(false);
      useAudioPlayerStore.getState().setIsLoading(false);
    });
    return () => controller.abort();
  }, [audioElement, setAudioElement]);

  useEffect(() => {
    if (!audioElement) return;

    let isPrimed = false;

    const removeUnlockListener = () => {
      document.removeEventListener("click", handleLinkActivation, true);
    };

    const handleLinkActivation = (event: MouseEvent) => {
      if (
        isPrimed ||
        !event.isTrusted ||
        !isSameOriginLinkActivation(event.target, window.location.origin)
      ) {
        return;
      }

      const player = useAudioPlayerStore.getState();

      // A direct visit to Moments may already have a blocked real track.
      if (player.autoplayBlocked && player.isVisible && player.tracks.length > 0) {
        void player.play().then(() => {
          if (useAudioPlayerStore.getState().isPlaying) {
            isPrimed = true;
            removeUnlockListener();
          }
        });
        return;
      }

      // Do not restart a real track that the listener did not block. This
      // preserves explicit pause, close, and mute choices.
      if (player.tracks.length > 0 || player.isPlaying) return;

      void primeAudioForLaterPlayback(audioElement).then((didPrime) => {
        if (didPrime) {
          isPrimed = true;
          removeUnlockListener();
        }
      });
    };

    document.addEventListener("click", handleLinkActivation, true);
    return removeUnlockListener;
  }, [audioElement]);

  return null;
}
