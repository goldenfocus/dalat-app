"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { downloadBlob } from "@/lib/download-blob";
import { momentFilename } from "@/lib/moments/download";
import { detectInAppBrowser } from "@/lib/utils/in-app-browser";
import { isAllowedMediaDownloadUrl } from "@/lib/media-download-url";

const actionStyle = "inline-flex min-h-11 items-center gap-2 rounded-full bg-black/70 px-4 text-sm font-medium text-white hover:bg-black/90";

export function EventFlyerSave({ src }: { src: string }) {
  const t = useTranslations("common");
  const promo = useTranslations("promo");
  const [asset, setAsset] = useState<{ file: File; url: string } | null>(null);
  const [openOriginal, setOpenOriginal] = useState(false);
  const [downloadOnly, setDownloadOnly] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    async function prepare() {
      try {
        const blob = await downloadBlob(src, {
          signal: controller.signal,
          fallbackUrl: isAllowedMediaDownloadUrl(src) ? `/cdn-cgi/image/format=auto/${src}` : undefined,
          onProgress: () => {},
        });
        if (controller.signal.aborted) return;
        if (!blob.size || !blob.type.startsWith("image/")) throw new Error("Invalid flyer image");
        const name = momentFilename({ id: "flyer", media_url: src, content_type: "image", mime_type: blob.type });
        const file = new File([blob], name, { type: blob.type });
        objectUrl = URL.createObjectURL(file);
        setAsset({ file, url: objectUrl });
      } catch {
        if (!controller.signal.aborted) setOpenOriginal(true);
      }
    }
    void prepare();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  async function save(event: MouseEvent<HTMLAnchorElement>) {
    if (!asset || downloadOnly) return;
    const host = detectInAppBrowser();
    const mobile = host.isIOS || host.isAndroid || navigator.maxTouchPoints > 1;
    if (mobile && navigator.share && navigator.canShare?.({ files: [asset.file] })) {
      event.preventDefault();
      try {
        await navigator.share({ files: [asset.file] });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setDownloadOnly(true);
          setOpenOriginal(true);
        }
      }
    } else if (host.isInApp) {
      setOpenOriginal(true);
    }
  }

  return (
    <>
      {asset ? (
        <a className={actionStyle} href={asset.url} download={asset.file.name} onClick={save}>
          <Download size={18} aria-hidden />{t("save")}
        </a>
      ) : !openOriginal && (
        <button className={actionStyle} type="button" disabled aria-busy="true">
          <Loader2 size={18} className="animate-spin" aria-hidden />{t("loading")}
        </button>
      )}
      {openOriginal && (
        <a className={actionStyle} href={src} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={16} aria-hidden />{promo("openFile")}
        </a>
      )}
    </>
  );
}
