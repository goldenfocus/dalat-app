import type { VoiceName } from "@/lib/voice/voices";

export class PlaybackBusy extends Error {}

// Cache only the six samples and voices heard for the latest answer, in this
// tab's memory. A new context may have a different hardware sample rate.
export class VoiceClips {
  private previews = new Map<VoiceName, ArrayBuffer>();
  private answers = new Map<VoiceName, ArrayBuffer>();
  private lastTicket?: string;

  async load(context: AudioContext, voice: VoiceName, locale: string, ticket: string | null, signal: AbortSignal) {
    if (ticket !== null && ticket !== this.lastTicket) {
      this.lastTicket = ticket;
      this.answers.clear();
    }
    const cache = ticket === null ? this.previews : this.answers;
    let wav = cache.get(voice);
    if (!wav) {
      const response = await fetch("/api/search/voice/speak", {
        method: "POST", cache: "no-store", redirect: "error", signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ticket === null ? { voice, preview: true, locale } : { voice, ticket }),
      });
      if (response.status === 429) throw new PlaybackBusy();
      if (!response.ok || !/^audio\/wav(?:;|$)/i.test(response.headers.get("content-type") ?? "")) {
        throw new Error("Voice unavailable");
      }
      wav = await response.arrayBuffer();
      if (wav.byteLength <= 44 || wav.byteLength > 3_000_000) throw new Error("Invalid audio");
    }
    signal.throwIfAborted();
    // decodeAudioData consumes the input and resamples 24 kHz PCM to the native rate.
    const decoded = await context.decodeAudioData(wav.slice(0));
    signal.throwIfAborted();
    cache.set(voice, wav);
    return decoded;
  }
}
