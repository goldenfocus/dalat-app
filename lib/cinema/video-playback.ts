import { isMediaAutoplayBlocked, primeAudioForLaterPlayback } from "@/lib/audio/user-gesture-unlock";

const primedVideos = new WeakSet<HTMLVideoElement>();

export async function primeCinemaVideo(video: HTMLVideoElement) {
  if (primedVideos.has(video)) return;
  primedVideos.add(video);
  if (!(await primeAudioForLaterPlayback(video))) primedVideos.delete(video);
}

export async function requestVideoPlayback(
  video: HTMLVideoElement,
  soundOn: boolean,
  allowMutedFallback = false,
  isCurrent = () => true,
): Promise<boolean> {
  video.muted = !soundOn;

  try {
    await video.play();
    return true;
  } catch (error) {
    // Only retry silently when the browser specifically rejects audible autoplay.
    if (!isCurrent() || !soundOn || !allowMutedFallback || !isMediaAutoplayBlocked(error)) {
      return false;
    }

    video.muted = true;
    try {
      await video.play();
      return true;
    } catch {
      return false;
    }
  }
}
