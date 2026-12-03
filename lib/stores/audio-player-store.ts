import { createMusicOutput } from "@/lib/audio/music-output";
import { isMediaAutoplayBlocked } from "@/lib/audio/user-gesture-unlock";
import { create } from "zustand";

import type { Locale } from "@/lib/types";
import type { KaraokeLevel } from "@/lib/types/karaoke";
import { DEFAULT_LYRICS_OFFSET, DEFAULT_KARAOKE_LEVEL } from "@/lib/types/karaoke";

export interface AudioTrack {
  id: string;
  file_url: string;
  title: string | null;
  artist: string | null;
  album: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  // Karaoke data (optional)
  lyrics_lrc?: string | null;
  // User-locale lyrics translation, one plain line per LRC line ("\n"-joined)
  lyrics_translated?: string | null;
  timing_offset?: number | null;  // Saved timing offset in ms (admin-set baseline)
}

export interface PlaylistInfo {
  eventSlug: string;
  eventTitle: string;
  eventImageUrl: string | null;
  eventId?: string;
  /** True when the tracks are the house soundtrack, not the event's own music. */
  isHouse?: boolean;
}

export type RepeatMode = "none" | "one" | "all";

interface AudioPlayerState {
  // Playlist
  tracks: AudioTrack[];
  playlist: PlaylistInfo | null;
  currentIndex: number;

  // Audio element (singleton, stored in state)
  audioElement: HTMLAudioElement | null;

  // Playback state
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;

  // Playback modes
  repeatMode: RepeatMode;
  shuffle: boolean;
  shuffledIndices: number[];

  // UI state
  isVisible: boolean;
  autoplayBlocked: boolean; // True when browser blocks autoplay

  // Volume state
  cinemaVolumeScale: number;
  setCinemaVolumeScale: (scale: number) => void;
  prepareCinemaMix: () => void;
  volume: number; // 0.0 to 1.0
  isMuted: boolean;

  // Karaoke state
  karaokeLevel: KaraokeLevel;
  karaokeEnabled: boolean;
  lyricsOffset: number;
  showTranslation: boolean;
  translationLocale: Locale;

  // Actions
  setAudioElement: (element: HTMLAudioElement | null) => void;
  setPlaylist: (tracks: AudioTrack[], playlist: PlaylistInfo, startIndex?: number) => void;
  playTrack: (index: number) => void;
  play: (restart?: boolean) => Promise<void>;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  close: () => void;
  show: () => void;

  // Volume actions
  setVolume: (volume: number) => void;
  toggleMute: () => void;

  // Karaoke actions
  setKaraokeLevel: (level: KaraokeLevel) => void;
  toggleKaraoke: () => void;
  setLyricsOffset: (offset: number) => void;
  adjustLyricsOffset: (delta: number) => void;
  toggleTranslation: () => void;
  setTranslationLocale: (locale: Locale) => void;
  clearAutoplayBlocked: () => void;
}

// Fisher-Yates shuffle to create random order
function createShuffledIndices(length: number, startIndex: number): number[] {
  const indices = Array.from({ length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const startPos = indices.indexOf(startIndex);
  if (startPos > 0) {
    [indices[0], indices[startPos]] = [indices[startPos], indices[0]];
  }
  return indices;
}

// Safe localStorage access for SSR
function getStoredVolume(): number {
  if (typeof window === "undefined") return 1;
  try {
    return parseFloat(localStorage.getItem("audio-player-volume") ?? "1");
  } catch {
    return 1;
  }
}

function getStoredMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem("audio-player-muted") === "true";
  } catch {
    return false;
  }
}

let playAttempt = 0;
let musicOutput: ReturnType<typeof createMusicOutput> | null = null;

export const useAudioPlayerStore = create<AudioPlayerState>((set, get) => ({
  // Initial state
  tracks: [],
  playlist: null,
  currentIndex: 0,
  audioElement: null,
  isPlaying: false,
  isLoading: false,
  currentTime: 0,
  duration: 0,
  repeatMode: "all",
  shuffle: false,
  shuffledIndices: [],
  isVisible: false,
  autoplayBlocked: false,

  // Volume initial state (load from localStorage if available)
  cinemaVolumeScale: 1,
  volume: getStoredVolume(),
  isMuted: getStoredMuted(),

  // Karaoke initial state
  karaokeLevel: DEFAULT_KARAOKE_LEVEL,
  karaokeEnabled: true,
  lyricsOffset: DEFAULT_LYRICS_OFFSET,
  showTranslation: true,
  translationLocale: "en" as Locale,

  // Store the audio element reference
  setAudioElement: (element) => {
    musicOutput?.dispose();
    musicOutput = element ? createMusicOutput(element) : null;
    if (element) {
      const { volume, isMuted, cinemaVolumeScale } = get();
      musicOutput?.setLevel(element, isMuted ? 0 : volume * cinemaVolumeScale);
    }
    set({ audioElement: element });
    if (element && get().isVisible) void get().play();
  },

  // Set a new playlist and optionally start playing
  setPlaylist: (tracks, playlist, startIndex = 0) => {
    const track = tracks[startIndex];

    // Use saved timing_offset from track, or fall back to default
    const savedOffset = track?.timing_offset ?? DEFAULT_LYRICS_OFFSET;

    set({
      tracks,
      playlist,
      currentIndex: startIndex,
      currentTime: 0,
      duration: 0,
      isVisible: true,
      autoplayBlocked: false,
      shuffledIndices: createShuffledIndices(tracks.length, startIndex),
      lyricsOffset: savedOffset,  // Load saved timing offset for this track
    });

    if (get().audioElement && track) void get().play(true);
  },

  // Play a specific track by index
  playTrack: (index) => {
    const { tracks } = get();
    if (index < 0 || index >= tracks.length) return;

    const track = tracks[index];

    // Use saved timing_offset from track, or fall back to default
    const savedOffset = track?.timing_offset ?? DEFAULT_LYRICS_OFFSET;

    set({
      currentIndex: index,
      currentTime: 0,
      duration: 0,
      lyricsOffset: savedOffset,  // Load saved timing offset for this track
    });

    void get().play(true);
  },

  // Play — calls audioElement.play() immediately to preserve iOS user gesture context.
  // Previous version awaited canplaythrough first, which broke the gesture chain.
  play: async (restart = false) => {
    const { audioElement: previous, tracks, currentIndex, volume, cinemaVolumeScale, isMuted } = get();
    const track = tracks[currentIndex];
    if (!previous || !track || !musicOutput) return;

    const audioElement = musicOutput.select(track.file_url);
    const source = new URL(track.file_url, document.baseURI).href;
    const position = !restart && previous.src === source ? previous.currentTime : 0;
    if (audioElement !== previous) {
      // Change the active element first, so stale pause/error events cannot
      // change the transport for the next source.
      set({ audioElement });
      previous.pause();
    }
    musicOutput.setLevel(audioElement, isMuted ? 0 : volume * cinemaVolumeScale);
    const attempt = ++playAttempt;
    try {
      set({ isLoading: true });
      if (attempt !== playAttempt) return;
      if (restart || audioElement.src !== source || audioElement.error) audioElement.src = source;
      if (audioElement !== previous) audioElement.currentTime = position;

      // Initiate both operations synchronously while the trusted click is active.
      await Promise.all([musicOutput.resume(audioElement), audioElement.play()]);
      if (attempt !== playAttempt) return;
      set({ isPlaying: true, isLoading: false, autoplayBlocked: false });
    } catch (error) {
      if (attempt !== playAttempt) return;
      const blocked = isMediaAutoplayBlocked(error);
      if (!blocked && musicOutput.fallBack(audioElement, track.file_url)) {
        // A playable file can still fail an anonymous CORS request.
        return get().play(restart);
      }
      console.warn('[AudioPlayer] Playback failed:', (error as Error).name);
      set({ isPlaying: false, isLoading: false, autoplayBlocked: blocked });
    }
  },

  // Pause
  pause: () => {
    playAttempt++;
    get().audioElement?.pause();
    set({ isPlaying: false, isLoading: false, autoplayBlocked: false });
  },

  // Toggle play/pause
  togglePlay: () => {
    const { isPlaying, play, pause } = get();
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  },

  // Next track
  next: () => {
    const { currentIndex, tracks, shuffle, shuffledIndices, repeatMode, playTrack } = get();

    let nextIndex: number;

    if (shuffle) {
      const currentShufflePos = shuffledIndices.indexOf(currentIndex);
      if (currentShufflePos < shuffledIndices.length - 1) {
        nextIndex = shuffledIndices[currentShufflePos + 1];
      } else if (repeatMode === "all") {
        nextIndex = shuffledIndices[0];
      } else {
        return; // No more tracks
      }
    } else if (currentIndex < tracks.length - 1) {
      nextIndex = currentIndex + 1;
    } else if (repeatMode === "all") {
      nextIndex = 0;
    } else {
      return; // No more tracks
    }

    playTrack(nextIndex);
  },

  // Previous track
  previous: () => {
    const { currentIndex, currentTime, shuffle, shuffledIndices, playTrack, audioElement } = get();

    // If more than 3 seconds in, restart current track
    if (currentTime > 3) {
      if (audioElement) {
        audioElement.currentTime = 0;
      }
      set({ currentTime: 0 });
      return;
    }

    let prevIndex: number;

    if (shuffle) {
      const currentShufflePos = shuffledIndices.indexOf(currentIndex);
      if (currentShufflePos > 0) {
        prevIndex = shuffledIndices[currentShufflePos - 1];
      } else {
        prevIndex = currentIndex; // Stay on current
      }
    } else if (currentIndex > 0) {
      prevIndex = currentIndex - 1;
    } else {
      prevIndex = 0;
    }

    playTrack(prevIndex);
  },

  // Seek to time
  seek: (time) => {
    const { audioElement, duration } = get();
    if (!audioElement || !duration || duration <= 0) return;

    if (time >= 0 && time <= duration) {
      audioElement.currentTime = time;
      set({ currentTime: time });
    }
  },

  setCurrentTime: (time) => set({ currentTime: time }),
  setDuration: (duration) => set({ duration }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setIsLoading: (loading) => set({ isLoading: loading }),

  // Toggle repeat mode
  toggleRepeat: () => {
    const { repeatMode } = get();
    const modes: RepeatMode[] = ["none", "all", "one"];
    const nextMode = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
    set({ repeatMode: nextMode });
  },

  // Toggle shuffle
  toggleShuffle: () => {
    const { shuffle, tracks, currentIndex } = get();
    if (!shuffle) {
      set({
        shuffle: true,
        shuffledIndices: createShuffledIndices(tracks.length, currentIndex),
      });
    } else {
      set({ shuffle: false });
    }
  },

  // A deep link may have started the current track natively before a gesture
  // was available to unlock Web Audio. Upgrade it on the first cinema tap.
  prepareCinemaMix: () => {
    const { audioElement, tracks, currentIndex, isPlaying, isLoading } = get();
    const track = tracks[currentIndex];
    if (!audioElement || !track || (!isPlaying && !isLoading) || !musicOutput) return;
    if (musicOutput.select(track.file_url) !== audioElement) void get().play();
  },

  // Cinema mixing is temporary and never changes the saved listening volume.
  setCinemaVolumeScale: (scale) => {
    const cinemaVolumeScale = Math.max(0, Math.min(1, scale));
    const { audioElement, isMuted, volume } = get();
    if (audioElement) musicOutput?.setLevel(audioElement, isMuted ? 0 : volume * cinemaVolumeScale);
    set({ cinemaVolumeScale });
  },

  // Volume controls
  setVolume: (volume) => {
    const { audioElement, isMuted, cinemaVolumeScale } = get();
    const clampedVolume = Math.max(0, Math.min(1, volume));

    if (audioElement) {
      musicOutput?.setLevel(audioElement, isMuted ? 0 : clampedVolume * cinemaVolumeScale);
    }

    // Persist to localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem("audio-player-volume", clampedVolume.toString());
    }

    set({ volume: clampedVolume });
  },

  toggleMute: () => {
    const { audioElement, isMuted, volume, cinemaVolumeScale } = get();
    const newMuted = !isMuted;

    if (audioElement) {
      musicOutput?.setLevel(audioElement, newMuted ? 0 : volume * cinemaVolumeScale);
    }

    // Persist to localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem("audio-player-muted", newMuted.toString());
    }

    set({ isMuted: newMuted });
  },

  // Close player (hides but keeps playlist for reopening)
  close: () => {
    get().pause();
    set({ isVisible: false });
  },

  // Show player (reopen hidden player)
  show: () => {
    const { tracks } = get();
    if (tracks.length > 0) {
      set({ isVisible: true });
    }
  },

  // Karaoke actions
  setKaraokeLevel: (level) => set({ karaokeLevel: level }),

  toggleKaraoke: () => {
    const { karaokeEnabled, karaokeLevel: _karaokeLevel } = get();
    if (karaokeEnabled) {
      // Disable: set level to 0 (closed)
      set({ karaokeEnabled: false, karaokeLevel: 0 });
    } else {
      // Enable: restore to default level
      set({ karaokeEnabled: true, karaokeLevel: DEFAULT_KARAOKE_LEVEL });
    }
  },

  setLyricsOffset: (offset) => set({ lyricsOffset: offset }),

  adjustLyricsOffset: (delta) => {
    const { lyricsOffset } = get();
    // Clamp offset between -2000ms and +2000ms
    const newOffset = Math.max(-2000, Math.min(2000, lyricsOffset + delta));
    set({ lyricsOffset: newOffset });
  },

  toggleTranslation: () => {
    const { showTranslation } = get();
    set({ showTranslation: !showTranslation });
  },

  setTranslationLocale: (locale) => set({ translationLocale: locale }),

  clearAutoplayBlocked: () => set({ autoplayBlocked: false }),
}));

// Selector hooks
export const useCurrentTrack = () =>
  useAudioPlayerStore((state) =>
    state.tracks.length > 0 ? state.tracks[state.currentIndex] : null
  );

export const useIsPlayerVisible = () =>
  useAudioPlayerStore((state) => state.isVisible);

export const useIsPlaying = () =>
  useAudioPlayerStore((state) => state.isPlaying);

// Karaoke selector hooks
export const useKaraokeLevel = () =>
  useAudioPlayerStore((state) => state.karaokeLevel);

export const useKaraokeEnabled = () =>
  useAudioPlayerStore((state) => state.karaokeEnabled);

export const useLyricsOffset = () =>
  useAudioPlayerStore((state) => state.lyricsOffset);

export const useShowTranslation = () =>
  useAudioPlayerStore((state) => state.showTranslation);

export const useCurrentTrackLyrics = () =>
  useAudioPlayerStore((state) => {
    const track = state.tracks.length > 0 ? state.tracks[state.currentIndex] : null;
    return track?.lyrics_lrc ?? null;
  });

export const useCurrentTrackTranslatedLyrics = () =>
  useAudioPlayerStore((state) => {
    const track = state.tracks.length > 0 ? state.tracks[state.currentIndex] : null;
    return track?.lyrics_translated ?? null;
  });

export const useAutoplayBlocked = () =>
  useAudioPlayerStore((state) => state.autoplayBlocked);

export const useVolume = () =>
  useAudioPlayerStore((state) => state.volume);

export const useIsMuted = () =>
  useAudioPlayerStore((state) => state.isMuted);

export const useHasHiddenPlaylist = () =>
  useAudioPlayerStore((state) => state.tracks.length > 0 && !state.isVisible);
