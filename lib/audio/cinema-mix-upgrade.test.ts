import { afterEach, describe, expect, it, vi } from "vitest";
import { useAudioPlayerStore, type AudioTrack } from "@/lib/stores/audio-player-store";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("cinema audio gesture", () => {
  it("upgrades a playing native track on the first gesture without restarting it", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const activation = { isActive: false, hasBeenActive: false };
    vi.stubGlobal("navigator", { userActivation: activation });
    const gain = {gain: {value: 1}, connect: vi.fn()};
    const resume = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("AudioContext", class {
      state = "suspended";
      destination = {};
      resume = resume;
      close = vi.fn().mockResolvedValue(undefined);
      createGain = () => gain;
      createMediaElementSource = () => ({connect: () => gain});
    });

    const store = useAudioPlayerStore.getState;
    const direct = new Audio();
    Object.defineProperty(direct, "volume", {get: () => 1, set: () => {}});
    const track = {id: "one", file_url: "https://cdn.dalat.app/one.mp3"} as AudioTrack;
    store().setAudioElement(direct);
    store().setPlaylist([track], {eventSlug: "bonfire", eventTitle: "Bonfire", eventImageUrl: null});
    await vi.waitFor(() => expect(store().isPlaying).toBe(true));
    expect(store().audioElement).toBe(direct);
    direct.currentTime = 17;
    activation.isActive = true;
    store().prepareCinemaMix();

    expect(resume).toHaveBeenCalledOnce();
    expect(store().audioElement).not.toBe(direct);
    expect(store().audioElement?.src).toBe(track.file_url);
    expect(store().audioElement?.currentTime).toBe(17);
    store().setCinemaVolumeScale(0.5);
    expect(gain.gain.value).toBe(0.5);
    store().setAudioElement(null);
  });
});
