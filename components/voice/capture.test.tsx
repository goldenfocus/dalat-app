import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useVoiceSession } from "./use-voice-session";

const worklet = readFileSync("public/vendor/voice-pcm.js", "utf8");
function simulate(sampleRate: number, seconds: number, sample: (second: number) => number) {
  const clips: ArrayBuffer[] = [];
  runInNewContext(worklet, {
    sampleRate,
    AudioWorkletProcessor: class { port = { postMessage: (clip: ArrayBuffer) => clips.push(clip) }; },
    registerProcessor(_name: string, Recorder: new () => { process: (blocks: Float32Array[][]) => boolean }) {
      const recorder = new Recorder();
      for (let i = 0; i < seconds * sampleRate; i += 128) {
        const frame = Float32Array.from({ length: 128 }, (_, j) => sample((i + j) / sampleRate));
        if (!recorder.process([[frame]])) break;
      }
    },
  });
  expect(clips).toHaveLength(1);
  return clips[0];
}

describe("voice PCM worklet", () => {
  it.each([16_000, 44_100, 48_000])("resamples %i Hz, retains pre-roll and ends after 900 ms of quiet", rate => {
    const pcm = simulate(rate, 3, t => t < 0.5 || t >= 1.5 ? 0 : t < 1 ? 0.5 : -0.5);
    expect(pcm.byteLength).toBe((300 + 1000 + 900) * 16 * 2);
    expect(new DataView(pcm).getInt16(400 * 16 * 2, true)).toBe(16384);
    expect(new DataView(pcm).getInt16(1000 * 16 * 2, true)).toBe(-16384);
  });

  it("caps continuous capture at 15 seconds and drops silence and clicks", () => {
    expect(simulate(16_000, 16, () => 0.2).byteLength).toBe(15 * 16_000 * 2);
    expect(simulate(16_000, 16, t => t < 0.04 ? 0.2 : 0).byteLength).toBe(0);
  });
});

function browser() {
  const track = { stop: vi.fn(), onended: null };
  const media = { getTracks: () => [track] };
  const getUserMedia = vi.fn().mockResolvedValue(media);
  const port = { onmessage: null as null | ((e: { data: ArrayBuffer }) => void), close: vi.fn() };
  const close = vi.fn(async () => {});
  const recognize = vi.fn();
  const post = vi.fn();
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.stubGlobal("SpeechRecognition", recognize);
  vi.stubGlobal("fetch", post);
  vi.stubGlobal("AudioContext", class {
    audioWorklet = { addModule: vi.fn(async () => {}) };
    resume = async () => {};
    // The tap also opens a playback context. Count only capture shutdowns.
    private playback = false;
    createBufferSource() {
      this.playback = true;
      return { connect: vi.fn(), start: vi.fn(), disconnect: vi.fn() };
    }
    createBuffer = vi.fn();
    close = async () => { if (!this.playback) await close(); };
    createMediaStreamSource = () => ({ connect: (node: unknown) => node });
  });
  vi.stubGlobal("AudioWorkletNode", class {
    port = port;
    connect = vi.fn();
    disconnect = vi.fn();
  });
  const ask = vi.fn(async () => "");
  const { result } = renderHook(() => useVoiceSession("vi", ask));
  const emit = (bytes: number) => port.onmessage!({ data: new ArrayBuffer(bytes) });
  return { track, media, getUserMedia, close, recognize, post, ask, result, emit };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("voice capture", () => {
  it("closes the mic before uploading, then asks the transcribed question only once", async () => {
    const { track, close, recognize, post, ask, result, emit } = browser();
    let resolve!: (response: Response) => void;
    post.mockImplementation(() => {
      expect(track.stop).toHaveBeenCalledOnce();
      expect(close).toHaveBeenCalledOnce();
      return new Promise<Response>(done => { resolve = done; });
    });
    await act(async () => result.current.start());
    expect(result.current.phase).toBe("listening");
    await act(async () => emit(32_000));
    expect(recognize).not.toHaveBeenCalled();
    expect(result.current.phase).toBe("thinking");
    expect(post).toHaveBeenCalledWith("/api/search/voice/transcribe?locale=vi", expect.objectContaining({
      method: "POST", body: expect.any(ArrayBuffer), headers: { "Content-Type": "application/octet-stream" },
    }));
    await act(async () => resolve(Response.json({ text: " Tối nay? " })));
    expect(ask).toHaveBeenCalledWith("Tối nay?", expect.any(AbortSignal));
    expect(ask).toHaveBeenCalledOnce();
  });

  it("releases a late permission grant after stop without uploading or opening a second mic", async () => {
    const { track, media, getUserMedia, close, post, recognize, result } = browser();
    let grant!: (value: unknown) => void;
    getUserMedia.mockReturnValue(new Promise(done => { grant = done; }));
    act(() => result.current.start());
    await act(async () => result.current.stop());
    expect(close).toHaveBeenCalledOnce();
    await act(async () => grant(media));
    expect(track.stop).toHaveBeenCalledOnce();
    expect(post).not.toHaveBeenCalled();
    expect(recognize).not.toHaveBeenCalled();
  });

  it("stops active tracks on pagehide and never retries denied access via Web Speech", async () => {
    const { track, getUserMedia, post, recognize, result } = browser();
    await act(async () => result.current.start());
    await act(async () => { window.dispatchEvent(new Event("pagehide")); });
    expect(track.stop).toHaveBeenCalledOnce();
    getUserMedia.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    await act(async () => result.current.start());
    expect(result.current.error).toBe("denied");
    expect(recognize).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });

  it("reports a busy transcriber without retrying or opening the mic", async () => {
    const { post, ask, result, emit } = browser();
    post.mockResolvedValue(new Response(null, { status: 429 }));
    await act(async () => result.current.start());
    await act(async () => emit(32_000));
    expect(result.current.phase).toBe("idle");
    expect(result.current.error).toBe("busy");
    expect(ask).not.toHaveBeenCalled();
  });

  it("drops silence, and treats empty Whisper output as no speech", async () => {
    const { post, ask, result, emit } = browser();
    await act(async () => result.current.start());
    await act(async () => emit(0));
    expect(result.current.error).toBe("noSpeech");
    expect(post).not.toHaveBeenCalled();
    post.mockResolvedValue(Response.json({ text: "" }));
    await act(async () => result.current.start());
    await act(async () => emit(32_000));
    expect(result.current.error).toBe("noSpeech");
    expect(ask).not.toHaveBeenCalled();
  });

  it("ignores a late transcript when stopped during upload", async () => {
    const { post, ask, result, emit } = browser();
    let resolve!: (response: Response) => void;
    post.mockReturnValue(new Promise<Response>(done => { resolve = done; }));
    await act(async () => result.current.start());
    await act(async () => emit(32_000));
    act(() => result.current.stop());
    expect(post.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () => resolve(Response.json({ text: "Late reply" })));
    expect(ask).not.toHaveBeenCalled();
    expect(result.current.phase).toBe("idle");
  });
});
