import { generateSrcSet, optimizedImageUrl } from "@/lib/image-cdn";

/**
 * Responsive sources for the homepage featured photo.
 *
 * The card and the page-level LCP preload both call this, so the browser
 * preloads exactly the candidate the <img> then requests. Keep it the only
 * place these widths, sizes and quality are written down.
 */
export const HERO_IMAGE_WIDTHS = [480, 640, 828, 1080, 1440, 1920];
// The card fills the 72rem home column minus its 1rem gutters. The gutters
// count below 72rem too: at 100vw a 412px phone at 2.625x asks for 1081px and
// skips the 1080 candidate for 1440, a third more bytes on the LCP photo.
export const HERO_IMAGE_SIZES = "(max-width: 1152px) calc(100vw - 2rem), 1120px";
const HERO_IMAGE_QUALITY = 70;
const HERO_IMAGE_FALLBACK_WIDTH = 1080;

export interface HeroImageSources {
  src: string;
  /** Absent for URLs the CDN cannot resize (one candidate only). */
  srcSet?: string;
  sizes?: string;
}

/**
 * Covers hosted by an organizer go through the edge too. Hotlinked, the LCP
 * photo needs its own DNS + TLS handshake to a host we do not control and
 * arrives at whatever size and format that host serves. The card keeps the
 * original as its fallback for hosts the edge cannot fetch.
 */
export function heroImageSources(coverUrl: string): HeroImageSources {
  const src =
    optimizedImageUrl(coverUrl, {
      width: HERO_IMAGE_FALLBACK_WIDTH,
      quality: HERO_IMAGE_QUALITY,
      anyOrigin: true,
    }) || coverUrl;

  if (src === coverUrl) return { src };

  return {
    src,
    srcSet: generateSrcSet(coverUrl, HERO_IMAGE_WIDTHS, {
      quality: HERO_IMAGE_QUALITY,
      anyOrigin: true,
    }),
    sizes: HERO_IMAGE_SIZES,
  };
}
