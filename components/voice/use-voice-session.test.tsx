import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { locales } from "@/lib/i18n/locales";
import { useAudioPlayerStore } from "@/lib/stores/audio-player-store";
import { VOICES, type VoiceName } from "@/lib/voice/voices";
import { useVoiceSession } from "./use-voice-session";

class Microphone {
  lang = "";
  continuous = true;
  interimResults = false;
  onresult: ((e: {results: { 0: { transcript: string }; isFinal: boolean }[]}) => void) | null = null;
  onerror: ((e: {error: string}) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn(() => { microphones.push(this); });
  abort = vi.fn();
  result(transcript: string, isFinal = true) {
    this.onresult?.({ results: [{ 0: { transcript }, isFinal }] });
  }
}

class Source {
  onended: (() => void) | null = null;
  buffer: { length: number } | null = null;
  connect = vi.fn();
  disconnect = vi.fn();
  stop = vi.fn();
  start = vi.fn(() => {
    if (this.buffer?.length === 1) this.onended?.();
    else playback.push(this);
  });
}

class Output {
  state = "running";
  sampleRate = 48000;
  destination = {};
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });
  createBufferSource = vi.fn(() => new Source());
  createBuffer = vi.fn((_channels: number, length: number) => ({ length }));
  decodeAudioData = vi.fn(async (bytes: ArrayBuffer) => ({ length: bytes.byteLength }));
  constructor() { outputs.push(this); }
}

const microphones: Microphone[] = [];
const outputs: Output[] = [];
const playback: Source[] = [];
const wav = () => new Response(new Uint8Array(3200), { headers: { "Content-Type": "audio/wav" } });
const mp3 = () => new Response(new Uint8Array(3200), { headers: { "Content-Type": "audio/mpeg" } });
const network = vi.fn<typeof fetch>();
const body = (i = 0) => JSON.parse(String(network.mock.calls[i][1]?.body));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("SpeechRecognition", Microphone);
  vi.stubGlobal("AudioContext", Output);
  network.mockReset().mockImplementation(async url => String(url).endsWith(".mp3") ? mp3() : wav());
  vi.stubGlobal("fetch", network);
  vi.spyOn(useAudioPlayerStore.getState(), "pause").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  microphones.length = 0;
  playback.length = 0;
  outputs.length = 0;
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useVoiceSession", () => {
  it("requires a tap, uses the current question handler and keeps the mic shut until speech ends", async () => {
    vi.stubGlobal("SpeechRecognition", undefined);
    vi.stubGlobal("webkitSpeechRecognition", Microphone);
    const first = vi.fn(async () => "ticket-1");
    const next = vi.fn(async () => "ticket-2");
    const { result, rerender } = renderHook(ask => useVoiceSession("vi", ask), { initialProps: first });
    expect(microphones).toHaveLength(0);
    expect(outputs).toHaveLength(0);
    act(() => result.current.start());
    expect(outputs[0].resume).toHaveBeenCalledOnce();
    expect(outputs[0].createBuffer).toHaveBeenCalledWith(1, 1, 48000);
    expect(network).not.toHaveBeenCalled();
    const mic = microphones[0];
    expect(mic).toMatchObject({ lang: "vi-VN", continuous: false, interimResults: true });
    expect(useAudioPlayerStore.getState().pause).toHaveBeenCalled();
    act(() => mic.result("Tối", false));
    expect(result.current).toMatchObject({ phase: "listening", interim: "Tối" });
    expect(first).not.toHaveBeenCalled();
    const late = mic.onend!;
    await act(async () => { mic.result(" Tối nay? "); late(); });
    expect(first).toHaveBeenCalledWith("Tối nay?", expect.any(AbortSignal));
    expect(mic.abort).toHaveBeenCalledOnce();
    expect(result.current).toMatchObject({ phase: "speaking", interim: "" });
    expect(network).toHaveBeenCalledWith("/api/search/voice/speak", expect.objectContaining({
      method: "POST", signal: expect.any(AbortSignal), cache: "no-store", redirect: "error",
    }));
    expect(body()).toEqual({ voice: "marin", ticket: "ticket-1" });
    expect(outputs[0].decodeAudioData).toHaveBeenCalledOnce();
    expect(playback[0].connect).toHaveBeenCalledWith(outputs[0].destination);
    expect(playback[0].start).toHaveBeenCalledOnce();
    rerender(next);
    act(() => vi.advanceTimersByTime(2_000));
    expect(microphones).toHaveLength(1);
    act(() => playback[0].onended!());
    expect(microphones).toHaveLength(1);
    act(() => vi.advanceTimersByTime(500));
    expect(microphones).toHaveLength(2);
    await act(async () => microphones[1].result("Còn ngày mai?"));
    expect(next).toHaveBeenCalledOnce();
    expect(body(1)).toEqual({ voice: "marin", ticket: "ticket-2" });
    expect(outputs).toHaveLength(1);
    act(() => result.current.stop());
    expect(result.current.phase).toBe("idle");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ignores stale results and cancels the waiting request on interruption", async () => {
    let resolve!: (answer: string) => void;
    const ask = vi.fn((_text: string, _signal: AbortSignal) => new Promise<string>(done => { resolve = done; }));
    const { result } = renderHook(() => useVoiceSession("en", ask));
    act(() => result.current.start());
    const oldResult = microphones[0].onresult!;
    act(() => microphones[0].result("Tonight?"));
    expect(result.current.phase).toBe("thinking");
    act(() => result.current.start());
    expect(ask.mock.calls[0][1].aborted).toBe(true);
    await act(async () => {
      oldResult({ results: [{ 0: { transcript: "stale" }, isFinal: true }] });
      resolve("Late answer");
    });
    expect(ask).toHaveBeenCalledOnce();
    expect(playback).toHaveLength(0);
    expect(result.current.phase).toBe("listening");
    act(() => result.current.stop());
    expect(microphones[1].abort).toHaveBeenCalledOnce();
  });

  it("does not activate speech for typed questions or listen after replay", async () => {
    const ask = vi.fn(async () => "Show");
    const { result } = renderHook(() => useVoiceSession("fr", ask));
    await act(async () => result.current.submit("  Ce soir ? "));
    expect(ask).toHaveBeenCalledWith("Ce soir ?", expect.any(AbortSignal));
    expect(result.current.phase).toBe("idle");
    expect(playback).toHaveLength(0);
    expect(outputs).toHaveLength(0);
    expect(network).not.toHaveBeenCalled();
    await act(async () => result.current.replay("Show"));
    expect(body()).toEqual({ ticket: "Show", voice: "marin" });
    act(() => playback[0].onended!());
    act(() => vi.advanceTimersByTime(500));
    expect(microphones).toHaveLength(0);
    expect(result.current.phase).toBe("idle");
  });

  it("stops on visibility changes, pagehide and unmount even mid-follow-up", async () => {
    const ask = vi.fn(async () => "Show");
    const { result, unmount } = renderHook(() => useVoiceSession("en", ask));
    act(() => result.current.start());
    await act(async () => microphones[0].result("Tonight?"));
    act(() => playback[0].onended!());
    act(() => { window.dispatchEvent(new Event("pagehide")); });
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current.phase).toBe("idle");
    expect(microphones).toHaveLength(1);
    act(() => result.current.start());
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(microphones[1].abort).toHaveBeenCalledOnce();
    hidden.mockReturnValue(false);
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(result.current.phase).toBe("idle");
    act(() => result.current.start());
    unmount();
    expect(microphones[2].abort).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels active speech and ignores a queued onend after stop", async () => {
    const { result } = renderHook(() => useVoiceSession("en", async () => "Show"));
    act(() => result.current.start());
    await act(async () => microphones[0].result("Tonight?"));
    const late = playback[0].onended!;
    act(() => result.current.stop());
    expect(playback[0].stop).toHaveBeenCalledOnce();
    expect(playback[0].disconnect).toHaveBeenCalledOnce();
    expect(outputs[0].close).toHaveBeenCalledOnce();
    act(() => { late(); vi.advanceTimersByTime(1_000); });
    expect(microphones).toHaveLength(1);
    expect(result.current.phase).toBe("idle");
  });

  it.each([
    ["not-allowed", "denied"],
    ["service-not-allowed", "denied"],
    ["language-not-supported", "unsupported"],
    ["no-speech", "noSpeech"],
    ["network", "failed"],
  ])("does not restart on %s", (error, expected) => {
    const { result } = renderHook(() => useVoiceSession("en", vi.fn()));
    act(() => result.current.start());
    act(() => microphones[0].onerror!({ error }));
    act(() => vi.advanceTimersByTime(120_000));
    expect(result.current).toMatchObject({ phase: "idle", error: expected });
    expect(microphones).toHaveLength(1);
  });

  it("keeps typing available without Web Speech or after an API failure", async () => {
    vi.stubGlobal("SpeechRecognition", undefined);
    const ask = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue("Show");
    const { result } = renderHook(() => useVoiceSession("en", ask));
    act(() => result.current.start());
    expect(result.current.error).toBe("unsupported");
    await act(async () => result.current.submit("Tonight?"));
    expect(result.current).toMatchObject({ phase: "idle", error: "failed" });
    await act(async () => result.current.submit("Tomorrow?"));
    expect(result.current).toMatchObject({ phase: "idle", error: null });
  });

  it("bounds listening, requests and playback when native events or replies never arrive", async () => {
    const ask = vi.fn((_text: string, _signal: AbortSignal) => new Promise<string>(() => {}));
    const { result } = renderHook(() => useVoiceSession("en", ask));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(20_000));
    expect(microphones[0].abort).toHaveBeenCalledOnce();
    expect(result.current.error).toBe("noSpeech");
    act(() => result.current.submit("Tomorrow?"));
    act(() => vi.advanceTimersByTime(60_000));
    expect(ask.mock.calls[0][1].aborted).toBe(true);
    expect(result.current.error).toBe("failed");
    await act(async () => result.current.replay("Show"));
    act(() => vi.advanceTimersByTime(60_000));
    expect(playback[0].stop).toHaveBeenCalledOnce();
    expect(result.current.error).toBe("playback");
  });

  it("replays each answer in the selected voice without paying twice for the same clip", async () => {
    const { result, rerender } = renderHook((voice: VoiceName) => useVoiceSession("en", vi.fn(), voice), {
      initialProps: "cedar" as VoiceName,
    });
    await act(async () => result.current.replay("ticket"));
    expect(body()).toEqual({ ticket: "ticket", voice: "cedar" });
    rerender("ash");
    await act(async () => result.current.replay("ticket"));
    expect(body(1)).toEqual({ ticket: "ticket", voice: "ash" });
    expect(playback[0].stop).toHaveBeenCalledOnce();
    rerender("cedar");
    await act(async () => result.current.replay("ticket"));
    expect(network).toHaveBeenCalledTimes(2);
    expect(playback).toHaveLength(3);
    await act(async () => result.current.replay("new-ticket"));
    await act(async () => result.current.replay("ticket"));
    expect(network).toHaveBeenCalledTimes(4);
    expect(microphones).toHaveLength(0);
  });

  it("plays each sample without listening, supports stop and clears samples on locale change", async () => {
    const { result, rerender } = renderHook(locale => useVoiceSession(locale, vi.fn()), { initialProps: "vi" });
    for (const [i, name] of VOICES.entries()) {
      await act(async () => result.current.preview(name));
      expect(result.current).toMatchObject({ phase: "idle", previewing: name });
      expect(network.mock.calls[i]).toEqual([
        `/sounds/voice/v1/vi/${name}.mp3`,
        { method: "GET", mode: "same-origin", cache: "default", redirect: "error", signal: expect.any(AbortSignal) },
      ]);
      act(() => playback[i].onended!());
      expect(result.current.previewing).toBeNull();
    }
    await act(async () => result.current.preview("coral"));
    expect(network).toHaveBeenCalledTimes(6);
    act(() => result.current.preview("coral"));
    expect(playback.at(-1)?.stop).toHaveBeenCalledOnce();
    expect(result.current.previewing).toBeNull();
    rerender("en");
    await act(async () => result.current.preview("coral"));
    expect(network.mock.calls[6][0]).toBe("/sounds/voice/v1/en/coral.mp3");
    expect(microphones).toHaveLength(0);
  });

  it.each([
    [404, "audio/mpeg"], [200, "text/html"], [200, "audio/wav"],
  ] as const)("never synthesizes a missing or invalid preview (%i %s)", async (status, type) => {
    network.mockResolvedValueOnce(new Response(new Uint8Array(3200), { status, headers: { "Content-Type": type } }));
    const { result } = renderHook(() => useVoiceSession("fr", vi.fn()));
    await act(async () => result.current.preview("cedar"));
    expect(result.current).toMatchObject({ phase: "idle", previewing: null, error: "playback" });
    expect(network).toHaveBeenCalledOnce();
    expect(outputs[0].decodeAudioData).not.toHaveBeenCalled();
    expect(playback).toHaveLength(0);
    await act(async () => result.current.preview("cedar"));
    expect(network.mock.calls.map(([url]) => url)).toEqual(Array(2).fill("/sounds/voice/v1/fr/cedar.mp3"));
    expect(playback).toHaveLength(1);
    expect(microphones).toHaveLength(0);
  });

  it("cancels a pending sample on replacement and ignores a late decode after leaving", async () => {
    let resolve!: (response: Response) => void;
    network.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    const { result, unmount } = renderHook(() => useVoiceSession("en", vi.fn()));
    act(() => result.current.preview("marin"));
    const signal = network.mock.calls[0][1]!.signal!;
    let decoded!: (audio: { length: number }) => void;
    await act(async () => {
      result.current.preview("echo");
      outputs[1].decodeAudioData.mockImplementationOnce(() => new Promise(done => { decoded = done; }));
    });
    expect(signal.aborted).toBe(true);
    await act(async () => resolve(mp3()));
    expect(outputs[0].decodeAudioData).not.toHaveBeenCalled();
    expect(result.current.previewing).toBe("echo");
    unmount();
    await act(async () => decoded({ length: 48000 }));
    expect(playback).toHaveLength(0);
    expect(outputs[1].close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    [429, "busy"], [503, "playback"], [200, "playback"],
  ] as const)("stays silent on unavailable or malformed audio (%i)", async (status, error) => {
    network.mockResolvedValueOnce(Response.json({}, { status }));
    const { result } = renderHook(() => useVoiceSession("en", async () => "ticket"));
    act(() => result.current.start());
    await act(async () => microphones[0].result("Tonight?"));
    expect(result.current).toMatchObject({ phase: "idle", error });
    expect(network).toHaveBeenCalledOnce();
    expect(playback).toHaveLength(0);
    expect(microphones).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not auto-listen after failure to decode a reply", async () => {
    const { result } = renderHook(() => useVoiceSession("en", async () => "ticket"));
    act(() => result.current.start());
    outputs[0].decodeAudioData.mockRejectedValueOnce(new Error("Malformed audio"));
    await act(async () => microphones[0].result("Tonight?"));
    expect(result.current).toMatchObject({ phase: "idle", error: "playback" });
    expect(microphones).toHaveLength(1);
    expect(playback).toHaveLength(0);
  });

  it("handles blocked microphone startup and missing Web Audio", () => {
    vi.stubGlobal("SpeechRecognition", class extends Microphone {
      start = vi.fn(() => { throw new DOMException("Blocked", "NotAllowedError"); });
    });
    const { result } = renderHook(() => useVoiceSession("en", vi.fn()));
    act(() => result.current.start());
    expect(result.current).toMatchObject({ phase: "idle", error: "denied" });
    vi.stubGlobal("AudioContext", undefined);
    act(() => result.current.replay("Show"));
    expect(result.current).toMatchObject({ phase: "idle", error: "playback" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("scopes each mic to the selected app language", () => {
    const { result, rerender } = renderHook(locale => useVoiceSession(locale, vi.fn()), { initialProps: "en" });
    for (const locale of locales) {
      rerender(locale);
      act(() => result.current.start());
      expect(microphones.at(-1)?.lang).toMatch(new RegExp("^" + locale + "-[A-Z]{2}$"));
    }
  });
});
