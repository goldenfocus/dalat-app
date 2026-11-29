/**
 * Cloudflare Image CDN utilities.
 *
 * Routes storage images through Cloudflare's Image Resizing
 * for automatic WebP/AVIF conversion and global edge caching.
 *
 * Supports both:
 * - Supabase Storage URLs (legacy, being migrated)
 * - Cloudflare R2 URLs via cdn.dalat.app (faster, same-network)
 *
 * Requirements:
 * - Domain must be proxied through Cloudflare (orange cloud)
 * - Image Resizing must be enabled (Pro+ plan feature)
 */

export interface ImageOptions {
  /** Target width in pixels */
  width?: number;
  /** Target height in pixels */
  height?: number;
  /** Quality 1-100 (default: 80) */
  quality?: number;
  /** Output format: auto (best), webp, avif, or original */
  format?: "auto" | "webp" | "avif" | "original";
  /** Fit mode */
  fit?: "scale-down" | "contain" | "cover" | "crop" | "pad";
  /** Gravity for crop/cover (default: auto) */
  gravity?: "auto" | "center" | "top" | "bottom" | "left" | "right";
  /** DPR for retina displays (1-3) */
  dpr?: number;
  /**
   * Also resize images outside our storage: covers hosted by organizers and
   * this site's own files (`/media/…`, `/api/…`). Opt-in per call site, which
   * must keep the original as a fallback for hosts the edge cannot fetch.
   */
  anyOrigin?: boolean;
}

const SUPABASE_STORAGE_PATTERN = /supabase\.co\/storage/;
const R2_STORAGE_PATTERN = /cdn\.dalat\.app/;
const CLOUDFLARE_STREAM_PATTERN = /cloudflarestream\.com/;

/**
 * Check if a URL is from our storage (Supabase or R2)
 */
function isStorageUrl(src: string): boolean {
  return SUPABASE_STORAGE_PATTERN.test(src) || R2_STORAGE_PATTERN.test(src);
}

/**
 * Check if a URL is a Cloudflare Stream thumbnail
 */
function isCloudflareStreamUrl(src: string): boolean {
  return CLOUDFLARE_STREAM_PATTERN.test(src);
}

const SAME_SITE_URL_PATTERN = /^https:\/\/(?:www\.)?dalat\.app\//;

/** A path on this site, so the edge fetches it without leaving the zone. */
function isSameSiteImage(src: string): boolean {
  return (src.startsWith("/") && !src.startsWith("//")) || SAME_SITE_URL_PATTERN.test(src);
}

/**
 * A public image the edge can fetch for itself. Stream thumbnails keep their
 * own sizing API; `data:` and `blob:` sources never leave the browser.
 */
function isEdgeFetchable(src: string): boolean {
  return isSameSiteImage(src) || (/^https?:\/\//i.test(src) && !isCloudflareStreamUrl(src));
}

/**
 * Creates an optimized image URL through Cloudflare's Image Resizing.
 *
 * @example
 * ```tsx
 * // Basic usage
 * <img src={optimizedImageUrl(imageUrl, { width: 400 })} />
 *
 * // With quality and format
 * <img src={optimizedImageUrl(imageUrl, { width: 800, quality: 85, format: 'webp' })} />
 *
 * // For thumbnails
 * <img src={optimizedImageUrl(imageUrl, { width: 100, height: 100, fit: 'cover' })} />
 * ```
 */
export function optimizedImageUrl(
  src: string | null | undefined,
  options: ImageOptions = {}
): string | null {
  if (!src) return null;

  // Already optimized — don't double-wrap into a nested URL
  if (src.includes("/cdn-cgi/image/")) {
    return src;
  }

  const {
    width,
    height,
    quality = 80,
    format = "auto",
    fit = "scale-down",
    gravity = "auto",
    dpr,
    anyOrigin = false,
  } = options;

  // Storage URLs (Supabase or R2) always; anything else only on request
  if (!isStorageUrl(src) && !(anyOrigin && isEdgeFetchable(src))) {
    return src;
  }

  // Build Cloudflare Image Resizing options
  const cfOptions: string[] = [];

  if (width) cfOptions.push(`width=${width}`);
  if (height) cfOptions.push(`height=${height}`);
  if (quality !== 80) cfOptions.push(`quality=${quality}`);
  // The URL API does not default to automatic format negotiation. Omitting
  // this was serving much larger PNG/JPEG variants to mobile browsers.
  if (format !== "original") cfOptions.push(`format=${format}`);
  if (fit !== "scale-down") cfOptions.push(`fit=${fit}`);
  if (gravity !== "auto") cfOptions.push(`gravity=${gravity}`);
  if (dpr && dpr > 1) cfOptions.push(`dpr=${dpr}`);

  // Always strip metadata for smaller files
  cfOptions.push("metadata=none");

  // Same-zone originals can recover at the edge, before JavaScript loads.
  // Cloudflare cannot redirect to the legacy cross-zone Supabase origin, nor
  // to another site's host.
  if (R2_STORAGE_PATTERN.test(src) || (anyOrigin && isSameSiteImage(src))) {
    cfOptions.push("onerror=redirect");
  }

  // If no options specified, return original URL
  if (cfOptions.length === 1) {
    return src;
  }

  // Cloudflare Image Resizing URL format:
  // https://dalat.app/cdn-cgi/image/OPTIONS/ORIGINAL_URL
  // A path on this site follows the options directly: /cdn-cgi/image/OPTIONS/media/a.webp
  const source = src.startsWith("/") ? src.slice(1) : src;
  return `/cdn-cgi/image/${cfOptions.join(",")}/${source}`;
}

/**
 * Preset configurations for common use cases.
 */
export const imagePresets = {
  /** Thumbnail for cards and lists */
  thumbnail: { width: 200, height: 200, fit: "cover" as const, quality: 75 },

  /** Small thumbnail for moment previews (64x64) */
  momentThumbnail: { width: 128, height: 128, fit: "cover" as const, quality: 70 },

  /** Event card image */
  eventCard: { width: 400, fit: "cover" as const },

  /** Event detail hero image - quality 70 for better LCP on slow networks */
  eventHero: { width: 1200, quality: 70 },

  /** Avatar/profile picture (192px covers 96px display @2x) */
  avatar: { width: 192, height: 192, fit: "cover" as const },

  /** Large avatar for profile page */
  avatarLarge: { width: 256, height: 256, fit: "cover" as const },

  /** Moment in feed */
  momentFeed: { width: 600, quality: 85 },

  /** Full-screen moment */
  momentFullscreen: { width: 1080, quality: 90 },

  /** Blog cover image */
  blogCover: { width: 1200, height: 630, fit: "cover" as const, quality: 85 },

  /** OG image */
  ogImage: { width: 1200, height: 630, fit: "cover" as const },
} as const;

/**
 * Get optimized URL with a preset configuration.
 *
 * @example
 * ```tsx
 * <img src={getOptimizedUrl(imageUrl, 'eventCard')} />
 * ```
 */
export function getOptimizedUrl(
  src: string | null | undefined,
  preset: keyof typeof imagePresets
): string | null {
  return optimizedImageUrl(src, imagePresets[preset]);
}

/**
 * Generate srcset for responsive images.
 *
 * @example
 * ```tsx
 * <img
 *   src={optimizedImageUrl(src, { width: 400 })}
 *   srcSet={generateSrcSet(src, [200, 400, 800])}
 *   sizes="(max-width: 640px) 100vw, 400px"
 * />
 * ```
 */
export function generateSrcSet(
  src: string | null | undefined,
  widths: number[],
  options: Omit<ImageOptions, "width"> = {}
): string {
  if (!src) return "";

  return widths
    .map((width) => {
      const url = optimizedImageUrl(src, { ...options, width });
      return url ? `${url} ${width}w` : null;
    })
    .filter(Boolean)
    .join(", ");
}

/**
 * Custom Next.js Image loader that uses Cloudflare Image Resizing.
 *
 * Use this with Next.js Image component for Supabase images:
 *
 * @example
 * ```tsx
 * import Image from "next/image";
 * import { cloudflareLoader } from "@/lib/image-cdn";
 *
 * <Image
 *   loader={cloudflareLoader}
 *   src={imageUrl}
 *   alt="Description"
 *   width={400}
 *   height={300}
 * />
 * ```
 */
export function cloudflareLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  // Handle Cloudflare Stream thumbnails (different API)
  // Stream supports ?width=X&height=Y query params
  if (isCloudflareStreamUrl(src)) {
    const url = new URL(src);
    url.searchParams.set("width", width.toString());
    return url.toString();
  }

  // Only apply Cloudflare Image Resizing to storage URLs (Supabase or R2)
  if (!isStorageUrl(src)) {
    return src;
  }

  // Default quality 70 for optimal LCP on slow networks
  // Balances file size with visual quality for better perceived performance
  const cfOptions = [
    `width=${width}`,
    `quality=${quality || 70}`,
    "format=auto",
    "fit=scale-down",
    "metadata=none",
    ...(R2_STORAGE_PATTERN.test(src) ? ["onerror=redirect"] : []),
  ].join(",");

  return `/cdn-cgi/image/${cfOptions}/${src}`;
}
