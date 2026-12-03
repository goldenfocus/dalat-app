import { afterEach, describe, expect, it, vi } from "vitest";
import { createMusicOutput } from "./music-output";

const track = "https://cdn.dalat.app/event-media/track.mp3";

function simulateSystemVolume() {
  const direct = new Audio();
  Object.defineProperty(direct, "volume", { get: () => 1, set: () => {} });
  const gain = { gain: { value: 1 }, connect: vi.fn() };
  const resume = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("AudioContext", class {
    state = "suspended";
    destination = {};
    resume = resume;
    createGain = () => gain;
    createMediaElementSource = () => ({connect: () => gain});
  });
  vi.stubGlobal("navigator", { userActivation: { isActive: true, hasBeenActive: true } });
  return { direct, gain, resume };
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("music output", () => {
  it("uses native volume directly when the browser honors it", () => {
    const audio = new Audio();
    const output = createMusicOutput(audio);
    expect(output.select(track)).toBe(audio);
    output.setLevel(audio, 0.35);
    expect(audio.volume).toBe(0.35);
  });

  it("ducks and restores the gain without attenuating the mixed element twice", async () => {
    const { direct, gain, resume } = simulateSystemVolume();
    const output = createMusicOutput(direct);
    const mixed = output.select(track);
    expect(mixed).not.toBe(direct);
    expect(mixed.crossOrigin).toBe("anonymous");
    await output.resume(mixed);
    expect(resume).toHaveBeenCalledOnce();
    output.setLevel(mixed, 0.35);
    expect(gain.gain.value).toBe(0.35);
    expect(mixed.volume).toBe(1);
    output.setLevel(mixed, 0.7);
    expect(gain.gain.value).toBe(0.7);
  });

  it("keeps untrusted or CORS-failing tracks on a native element", () => {
    const { direct } = simulateSystemVolume();
    const output = createMusicOutput(direct);
    const mixed = output.select(track);
    expect(output.select("https://another-host.example/song.mp3")).toBe(direct);
    expect(output.fallBack(mixed, track)).toBe(true);
    expect(output.select(track)).toBe(direct);
    expect(output.fallBack(direct, track)).toBe(false);
    expect(output.select("https://cdn.dalat.app/next.mp3")).toBe(mixed);
  });

  it("keeps deep-link playback native before the first trusted gesture", () => {
    const { direct } = simulateSystemVolume();
    vi.stubGlobal("navigator", { userActivation: { isActive: false, hasBeenActive: false } });
    const output = createMusicOutput(direct);
    expect(output.select(track)).toBe(direct);
  });
});
