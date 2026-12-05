/**
 * Attach one source and notify the transport after native playback or MSE is
 * configured. Calling play before HLS.js attaches its MediaSource can leave
 * the old request pending even after another clip becomes playable.
 */
export function attachVideoSource(
  video: HTMLVideoElement,
  src: string,
  hlsSrc: string | null | undefined,
  onReady: (source: "file" | "native-hls" | "hls-js") => void,
) {
  let disposed = false;
  let hls: InstanceType<typeof import("hls.js").default> | undefined;
  const loadFile = () => {
    if (src) {
      video.src = src;
      onReady("file");
    }
  };

  if (!hlsSrc?.includes(".m3u8")) {
    loadFile();
  } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = hlsSrc;
    onReady("native-hls");
  } else {
    void import("hls.js").then(({ default: Hls }) => {
      if (disposed) return;
      if (!Hls.isSupported()) {
        loadFile();
        return;
      }
      const player = new Hls({ lowLatencyMode: false, startLevel: -1, backBufferLength: 60 });
      hls = player;
      player.on(Hls.Events.MEDIA_ATTACHED, () => player.loadSource(hlsSrc));
      player.on(Hls.Events.MANIFEST_PARSED, () => onReady("hls-js"));
      player.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal || disposed) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) player.startLoad();
        else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) player.recoverMediaError();
        else {
          player.destroy();
          hls = undefined;
          loadFile();
        }
      });
      player.attachMedia(video);
    }).catch(() => { if (!disposed) loadFile(); });
  }

  return () => {
    disposed = true;
    hls?.destroy();
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
}
