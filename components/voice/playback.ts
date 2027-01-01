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
    const preview = ticket === null;
    const cache = preview ? this.previews : this.answers;
    let bytes = cache.get(voice);
    if (!bytes) {
      const response = preview
        ? await fetch(`/sounds/voice/v1/${locale}/${voice}.mp3`, {
            method: "GET", mode: "same-origin", cache: "default", redirect: "error", signal,
          })
        : await fetch("/api/search/voice/speak", {
            method: "POST", cache: "no-store", redirect: "error", signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ voice, ticket }),
          });
      if (response.status === 429) throw new PlaybackBusy();
      const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
      if (!response.ok || type !== (preview ? "audio/mpeg" : "audio/wav")) {
        throw new Error("Voice unavailable");
      }
      bytes = await response.arrayBuffer();
      if (bytes.byteLength <= 44 || bytes.byteLength > 3_000_000) throw new Error("Invalid audio");
    }
    signal.throwIfAborted();
    // decodeAudioData consumes its input and resamples to the native rate.
    const decoded = await context.decodeAudioData(bytes.slice(0));
    signal.throwIfAborted();
    cache.set(voice, bytes);
    return decoded;
  }
}
