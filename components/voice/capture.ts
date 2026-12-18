export function canCaptureVoice() {
  return typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof window.AudioContext === "function" && typeof window.AudioWorkletNode === "function";
}

export async function captureVoice(signal: AbortSignal): Promise<ArrayBuffer> {
  signal.throwIfAborted();
  const context = new AudioContext();
  let stream: MediaStream | undefined;
  let node: AudioWorkletNode | undefined;
  let closed = false;
  const release = (media: MediaStream) => media.getTracks().forEach(track => track.stop());
  try {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      Promise.all([
        context.resume(),
        context.audioWorklet.addModule("/vendor/voice-pcm.js"),
        navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        }).then(media => {
          // The permission dialog can resolve after stop, navigation or a worklet failure.
          if (closed) release(media);
          else stream = media;
          return media;
        }),
      ]).then(([, , media]) => {
        if (signal.aborted) return;
        node = new AudioWorkletNode(context, "voice-pcm", { channelCount: 1, channelCountMode: "explicit" });
        node.port.onmessage = event => resolve(event.data);
        node.onprocessorerror = () => reject(new Error("Audio processor failed"));
        for (const track of media.getTracks()) track.onended = () => reject(new Error("Microphone disconnected"));
        context.createMediaStreamSource(media).connect(node).connect(context.destination);
      }).catch(reject);
    });
  } finally {
    closed = true;
    if (stream) release(stream);
    node?.port.close();
    node?.disconnect();
    void context.close().catch(() => {});
  }
}

export class TranscriptionBusy extends Error {}

export async function transcribeVoice(body: ArrayBuffer, locale: string, signal: AbortSignal): Promise<string> {
  const response = await fetch("/api/search/voice/transcribe?locale=" + encodeURIComponent(locale), {
    method: "POST", body, signal, cache: "no-store", redirect: "error",
    headers: { "Content-Type": "application/octet-stream" },
  });
  if (response.status === 429) throw new TranscriptionBusy();
  if (!response.ok) throw new Error("Transcription failed");
  const { text } = await response.json();
  return text.trim();
}
