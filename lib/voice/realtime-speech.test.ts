// @vitest-environment node
import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { renderSpeech } from "./realtime-speech";
import { VOICES } from "./voices";

vi.mock("ws", () => ({ default: vi.fn() }));

const line = { text: "How about Hội An? It starts Friday 5:00 PM.", locale: "en", voice: "marin", preview: false } as const;
const socket = Object.assign(new EventEmitter(), { send: vi.fn(), terminate: vi.fn() });
const chunk = Buffer.alloc(9600, 1).toString("base64");
const emit = (event: object) => socket.emit("message", Buffer.from(JSON.stringify(event)));
const updated = (voice: string, rate = 24000) => emit({
  type: "session-updated", raw: { session: { audio: { output: { voice, format: { type: "audio/pcm", rate } } } } },
});
const complete = (delta: string) => {
  emit({ type: "audio-delta", delta: chunk });
  emit({ type: "audio-transcript-delta", delta });
  emit({ type: "response-done", status: "completed" });
};

beforeEach(() => {
  vi.stubEnv("DALAT_SPEECH_GATEWAY_KEY", "test");
  vi.mocked(WebSocket).mockImplementation(function () { return socket as unknown as WebSocket; });
});
afterEach(() => {
  socket.removeAllListeners();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("OpenAI narration", () => {
  it.each(VOICES)("waits for the requested %s voice and emits a single playable WAV", async voice => {
    const pending = renderSpeech({ ...line, voice }, new AbortController().signal);
    socket.emit("open");
    expect(JSON.parse(socket.send.mock.calls[0][0])).toMatchObject({ type: "session-update", config: { voice } });
    expect(socket.send).toHaveBeenCalledTimes(1);
    updated(voice);
    updated(voice);
    expect(socket.send).toHaveBeenCalledTimes(3);
    expect(JSON.parse(socket.send.mock.calls[1][0]).item.text).toContain(line.text);
    expect(JSON.parse(socket.send.mock.calls[2][0]).type).toBe("response-create");
    complete("How about Hội An? It starts Friday 5 pm.");
    const wav = Buffer.from(await pending);
    expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
    expect(wav.readUInt32LE(24)).toBe(24000);
    expect(wav.readUInt32LE(40)).toBe(wav.length - 44);
    expect(socket.terminate).toHaveBeenCalledOnce();
  });

  it.each(["Sure! " + line.text, line.text.replace("5", "7"), ""])("rejects a changed or missing transcript", async spoken => {
    const pending = renderSpeech(line, new AbortController().signal);
    updated(line.voice);
    complete(spoken);
    await expect(pending).rejects.toThrow("speech_mismatch");
    expect(socket.terminate).toHaveBeenCalledOnce();
  });

  it("never uses a substitute voice or output format", async () => {
    for (const [voice, rate] of [["cedar", 24000], ["marin", 8000]] as const) {
      const pending = renderSpeech(line, new AbortController().signal);
      updated(voice, rate);
      await expect(pending).rejects.toThrow("speech_format");
      socket.removeAllListeners();
    }
    expect(socket.send).not.toHaveBeenCalled();
  });

  it("bounds the audio, aborts on stop and never retries a reservation", async () => {
    const pending = renderSpeech({ ...line, preview: true }, new AbortController().signal);
    updated(line.voice);
    emit({ type: "audio-delta", delta: Buffer.alloc(12 * 48000).toString("base64") });
    await expect(pending).rejects.toThrow("speech_length");
    socket.removeAllListeners();
    const controller = new AbortController();
    const second = renderSpeech(line, controller.signal);
    controller.abort();
    await expect(second).rejects.toThrow("speech_interrupted");
    expect(socket.terminate).toHaveBeenCalledTimes(2);
    expect(WebSocket).toHaveBeenCalledTimes(2);
  });
});
