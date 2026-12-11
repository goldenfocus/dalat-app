import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { searchHtmlLimitedBots } from "./lib/seo/html-limited-bots";

const withNextIntl = createNextIntlPlugin("./lib/i18n/request.ts");

const nextConfig: NextConfig = {
  htmlLimitedBots: searchHtmlLimitedBots,
  // Meet People rollout: apply its migration before shipping this release.
  // An explicit false at build time keeps the release switch available.
  env: {
    NEXT_PUBLIC_PEOPLE_ENABLED: process.env.NEXT_PUBLIC_PEOPLE_ENABLED ?? "true",
  },
  outputFileTracingIncludes: {
    "/*/communities/*/og-image": ["./public/images/communities/**/*"],
  },
  // Provider secrets are read by server routes at runtime, never exposed through Next env.

  // Configure Next.js Image optimization for external domains
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "cdn.dalat.app",
      },
      {
        protocol: "https",
        hostname: "customer-9g4uycudmu3mklbc.cloudflarestream.com",
        pathname: "/*/thumbnails/**",
      },
      {
        protocol: "https",
        hostname: "dalat.app",
        pathname: "/activity-art/**",
      },
    ],
    // Enable modern image formats for better compression
    formats: ["image/avif", "image/webp"],
    // Responsive breakpoints for srcset generation
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Minimize image quality for faster loading (still good quality)
    minimumCacheTTL: 31536000, // Cache images for 1 year
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Optimize production builds
  compiler: {
    // Remove console.log in production (except errors)
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },

  // Enable experimental features for better performance
  experimental: {
    // Optimize package imports for tree-shaking
    optimizePackageImports: [
      "lucide-react",
      "date-fns",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-select",
      "@radix-ui/react-alert-dialog",
      "recharts",
      "react-hook-form",
    ],
    // optimizeCss (critters inlining) removes .next/static/css, which the
    // OpenNext Cloudflare bundler expects — keep it off on Workers.
    optimizeCss: false,
    // Enable faster builds with granular chunking
    webpackBuildWorker: true,
  },

  // Production-only optimizations
  ...(process.env.NODE_ENV === "production" && {
    compress: true, // Enable gzip compression
    poweredByHeader: false, // Remove X-Powered-By header
    generateEtags: true, // Generate ETags for caching
  }),

  // Redirects for legacy or simplified URLs
  async redirects() {
    return [
      { source: "/buon-ko-lang/qr", destination: "/experience-media/buon-ko-lang/index.html", permanent: false },
      {
        source: "/social-house-dalat/:path*",
        destination: "/socialhouse-dalat/:path*",
        permanent: true,
      },
      {
        source: "/:locale(en|vi|ko|zh|ru|fr|ja|ms|th|de|es|id)/social-house-dalat/:path*",
        destination: "/:locale/socialhouse-dalat/:path*",
        permanent: true,
      },
      {
        source: "/venues/social-house-dalat/:path*",
        destination: "/venues/socialhouse-dalat/:path*",
        permanent: true,
      },
      {
        source: "/:locale(en|vi|ko|zh|ru|fr|ja|ms|th|de|es|id)/venues/social-house-dalat/:path*",
        destination: "/:locale/venues/socialhouse-dalat/:path*",
        permanent: true,
      },
      {
        // The Flower Festival editorial article historically linked this short,
        // non-existent event URL. Preserve that accumulated signal by sending it
        // to the authoritative 2026 edition instead of serving a soft 404.
        source: "/events/festival-hoa-da-lat",
        destination: "/festivals/da-lat-flower-festival/2026",
        permanent: true,
      },
      {
        source: "/en/events/festival-hoa-da-lat",
        destination: "/festivals/da-lat-flower-festival/2026",
        permanent: true,
      },
      {
        source: "/:locale(vi|ko|zh|ru|fr|ja|ms|th|de|es|id)/events/festival-hoa-da-lat",
        destination: "/:locale/festivals/da-lat-flower-festival/2026",
        permanent: true,
      },
      {
        // /create → /events/new (CTA from blog posts)
        source: "/create",
        destination: "/events/new",
        permanent: false, // Use 307 so we can change later if needed
      },
      {
        // Handle locale-prefixed version: /en/create → /en/events/new
        source: "/:locale(en|vi|ko|zh|ru|fr|ja|ms|th|de|es|id)/create",
        destination: "/:locale/events/new",
        permanent: false,
      },
      {
        // /events → /events/upcoming (instant 307; the app/[locale]/events page
        // fallback prerenders as a 1s meta-refresh, too slow for a hot path)
        source: "/events",
        destination: "/events/upcoming",
        permanent: false,
      },
      {
        source: "/:locale(en|vi|ko|zh|ru|fr|ja|ms|th|de|es|id)/events",
        destination: "/:locale/events/upcoming",
        permanent: false,
      },
      {
        // Design ritual gallery — prototypes live on R2, served via the CDN.
        // Config redirects run before middleware, so i18n rewrites never see these.
        source: "/designs",
        destination: "https://cdn.dalat.app/designs/index.html",
        permanent: false,
      },
      {
        source: "/designs/:slug",
        destination: "https://cdn.dalat.app/designs/:slug",
        permanent: false,
      },
    ];
  },

  // HTTP headers for caching static assets
  async headers() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "phuong.dalat.app" }],
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/:locale(en|vi|ko|zh|ru|fr|ja|ms|th|de|es|id)?/collaborate/phuong",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        // Static assets - cache for 1 year (immutable)
        source: "/:all*(svg|jpg|jpeg|png|gif|ico|webp|avif|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // These extension-bearing PNGs are rendered from live Activity Graph
        // facts. Keep them crawlable without incorrectly marking them immutable.
        // This specific rule follows the broad asset rule so its cache policy wins.
        source: "/activity-art/:kind/:file.png",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        // JS/CSS bundles - cache with revalidation
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Manifest and service worker - short cache for updates
        source: "/(manifest.json|sw.js)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
