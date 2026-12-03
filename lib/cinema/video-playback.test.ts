import { describe, expect, it, vi } from "vitest";

import { primeCinemaVideo, requestVideoPlayback } from "./video-playback";

describe("primeCinemaVideo", () => {
  it("can retry a denied deep-link prime but leaves an unlocked element alone", async () => {
    const element = {
      src: "",
      play: vi.fn().mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError")).mockResolvedValue(undefined),
      pause: vi.fn(),
      removeAttribute: () => { element.src = ""; },
      load: vi.fn(),
    };
    const video = element as unknown as HTMLVideoElement;
    await primeCinemaVideo(video);
    await primeCinemaVideo(video);
    await primeCinemaVideo(video);
    expect(element.play).toHaveBeenCalledTimes(2);
  });
});

describe("requestVideoPlayback", () => {
  it("plays with the requested sound state", async () => {
    const video = {
      muted: true,
      play: vi.fn().mockResolvedValue(undefined),
    } as unknown as HTMLVideoElement;

    await expect(requestVideoPlayback(video, true)).resolves.toBe(true);
    expect(video.muted).toBe(false);
    expect(video.play).toHaveBeenCalledTimes(1);
  });

  it("keeps video sound requested when a browser blocks autoplay", async () => {
    const video = {
      muted: false,
      play: vi.fn().mockRejectedValue(new DOMException("Blocked", "NotAllowedError")),
    } as unknown as HTMLVideoElement;

    await expect(requestVideoPlayback(video, true)).resolves.toBe(false);
    expect(video.muted).toBe(false);
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("keeps the slide moving silently after audible autoplay is blocked", async () => {
    const video = {
      muted: false,
      play: vi.fn()
        .mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError"))
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined),
    } as unknown as HTMLVideoElement;

    await expect(requestVideoPlayback(video, true, true)).resolves.toBe(true);
    expect(video.muted).toBe(true);
    expect(video.play).toHaveBeenCalledTimes(2);

    await expect(requestVideoPlayback(video, true, true)).resolves.toBe(true);
    expect(video.muted).toBe(false);
  });

  it("does not mute a later slide when an earlier play request is rejected", async () => {
    const video = {
      muted: false,
      play: vi.fn().mockRejectedValue(new DOMException("Blocked", "NotAllowedError")),
    } as unknown as HTMLVideoElement;

    await expect(requestVideoPlayback(video, true, true, () => false)).resolves.toBe(false);
    expect(video.muted).toBe(false);
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("does not hide a broken media source behind muted autoplay", async () => {
    const video = {
      muted: false,
      play: vi.fn().mockRejectedValue(new DOMException("Unavailable", "NotSupportedError")),
    } as unknown as HTMLVideoElement;

    await expect(requestVideoPlayback(video, true, true)).resolves.toBe(false);
    expect(video.muted).toBe(false);
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("keeps the retry control visible when playback still fails", async () => {
    const video = {
      muted: true,
      play: vi.fn().mockRejectedValue(new DOMException("Unavailable", "NotSupportedError")),
    } as unknown as HTMLVideoElement;

    await expect(requestVideoPlayback(video, false)).resolves.toBe(false);
    expect(video.play).toHaveBeenCalledOnce();
  });
});
