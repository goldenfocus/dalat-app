/** iOS Safari keeps media-element volume at the hardware level. Route music
 * through a gain node there, keeping an ordinary element for third-party URLs
 * that may play fine natively but cannot be read by Web Audio under CORS. */
export function createMusicOutput(direct: HTMLAudioElement) {
  const saved = direct.volume;
  direct.volume = 0.5;
  const nativeVolume = Math.abs(direct.volume - 0.5) < 0.001;
  direct.volume = saved;

  let graph: { audio: HTMLAudioElement; context: AudioContext; gain: GainNode } | null = null;
  const nativeOnly = new Set<string>();

  function canMix(url: string) {
    if (nativeVolume || nativeOnly.has(url) || typeof AudioContext === "undefined") return false;
    try {
      const origin = new URL(url, location.href).origin;
      return origin === location.origin || origin === "https://cdn.dalat.app";
    } catch {
      return false;
    }
  }

  return {
    select(url: string) {
      if (!canMix(url)) return direct;
      // No gesture on a deep link: use native policy (and its honest
      // NotAllowedError) instead of waiting on a suspended context forever.
      if (graph?.context.state !== "running" && navigator.userActivation?.isActive !== true) {
        return direct;
      }
      if (graph) return graph.audio;
      let context: AudioContext | undefined;
      try {
        context = new AudioContext();
        const audio = new Audio();
        audio.crossOrigin = "anonymous";
        audio.preload = "metadata";
        const gain = context.createGain();
        context.createMediaElementSource(audio).connect(gain).connect(context.destination);
        graph = { audio, context, gain };
        return audio;
      } catch {
        if (context) void context.close().catch(() => {});
        return direct;
      }
    },
    resume(element: HTMLAudioElement) {
      if (graph?.audio === element && graph.context.state !== "running") {
        return graph.context.resume();
      }
      return Promise.resolve();
    },
    setLevel(element: HTMLAudioElement, level: number) {
      if (graph?.audio === element) {
        graph.gain.gain.value = level;
      } else {
        element.volume = level;
        if (!nativeVolume) element.muted = level === 0;
      }
    },
    fallBack(element: HTMLAudioElement, url: string) {
      if (graph?.audio !== element || nativeOnly.has(url)) return false;
      nativeOnly.add(url);
      return true;
    },
    dispose() {
      if (graph) {
        graph.audio.pause();
        void graph.context.close().catch(() => {});
      }
    },
  };
}
