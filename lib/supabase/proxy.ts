import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { socialPreviewBots } from "../seo/html-limited-bots";
import { hasEnvVars } from "../utils";
import { authContinuation, eventCollectionSegments, eventCreationLoginPath, publicEventPath } from "../auth/continuation";
import { routing } from "../i18n/routing";
import { isRentalSlug, rentalListingPath } from "../rentals/urls";
import {
  normalizeLocale,
  resolvePreferredLocale,
} from "../i18n/locale-detection";

// Create next-intl middleware for locale handling
const intlMiddleware = createIntlMiddleware(routing);

// Pre-compiled regex patterns (avoid creating new RegExp per request)
const localePattern = routing.locales.join('|');
const localeAtUsernameRegex = new RegExp(`^\\/(${localePattern})\\/@([a-zA-Z0-9_]+)$`);
const authLoginPathRegex = new RegExp(`^/(?:(${localePattern})/)?auth/login$`);
const localeStripRegex = new RegExp(`^\\/(${localePattern})`);

const indexingCrawlerPattern = /Googlebot|bingbot|BingPreview|DuckDuckBot|YandexBot|Baiduspider|Slurp|Applebot|GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|Bravebot|cohere-ai|Bytespider|meta-externalagent|Amazonbot|FacebookBot/i;
const eventDetailPathRegex = new RegExp(
  `^(?:\/(${localePattern}))?\/events\/([a-zA-Z0-9_-]+)$`,
);
const rentalDetailPathRegex = new RegExp(`^(?:/(${localePattern}))?/rentals/listing/([^/]+)$`);
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

// Check if a string is a valid locale
function isLocale(segment: string): boolean {
  return routing.locales.includes(segment as typeof routing.locales[number]);
}

// Check if path looks like a username (3+ chars, alphanumeric + underscore)
function looksLikeUsername(segment: string): boolean {
  const username = segment.replace(/^@/, '');
  return username.length >= 3 && /^[a-zA-Z0-9_]+$/.test(username);
}

// Get locale from pathname
function getLocaleFromPath(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && isLocale(segments[0])) {
    return segments[0];
  }
  return null;
}

function hasSupabaseSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(({ name }) =>
    name.startsWith('sb-') && name.includes('-auth-token'),
  );
}

async function getProfileLocale(request: NextRequest): Promise<string | null> {
  if (!hasEnvVars || !hasSupabaseSessionCookie(request)) return null;

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          // Locale detection is read-only. Session refresh remains in the
          // protected-route auth flow below, where response cookies are merged.
          setAll() {},
        },
      },
    );

    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (!userId) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('locale')
      .eq('id', userId)
      .maybeSingle();

    return normalizeLocale(profile?.locale);
  } catch {
    // A stale session or transient profile read must not block navigation.
    return null;
  }
}

/**
 * Next's streamed `notFound()` responses carry `noindex` but can retain HTTP
 * 200 behind the locale rewrite. Search/answer crawlers need a real 404. A
 * small anon preflight is limited to leaf event URLs and fails open on any
 * infrastructure error so a transient database issue never hides a real page.
 */
async function resolvePublishedEventSlug(
  slug: string,
): Promise<string | null> {
  if (!hasEnvVars) return slug;

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return [];
          },
          setAll() {},
        },
      },
    );
    const { data, error } = await supabase
      .from('events')
      .select('slug')
      .or(`slug.eq.${slug},previous_slugs.cs.{${slug}}`)
      .eq('status', 'published');

    // Fail open on infrastructure errors so a transient database issue never
    // hides a real page. A null result is the only authoritative miss.
    if (error) return slug;
    // A retired slug can later be reused as a current slug. Match the event
    // page's exact-first resolution so historical aliases never shadow it.
    return data?.find((event) => event.slug === slug)?.slug
      ?? data?.[0]?.slug
      ?? null;
  } catch {
    return slug;
  }
}

async function resolvePublicRental(key: string, byId: boolean): Promise<{ id: string; slug: string } | null | undefined> {
  if (!hasEnvVars) return;
  try {
    const endpoint = new URL("/rest/v1/rental_listings", process.env.NEXT_PUBLIC_SUPABASE_URL!);
    endpoint.search = new URLSearchParams({
      select: "id,slug", status: "eq.published", limit: "1",
      [byId ? "id" : "slug"]: "eq." + key,
    }).toString();
    const res = await fetch(endpoint, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
      cache: "no-store",
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return;
    const [listing] = await res.json() as Array<{ id: string; slug: string | null }>;
    if (!listing) return null;
    if (listing.slug && isRentalSlug(listing.slug)) return { id: listing.id, slug: listing.slug };
  } catch {
    // Leave requests to the page's regular RLS-backed lookup on transient failure.
  }
}

export async function updateSession(request: NextRequest) {
  // Normalize pathname by removing trailing slash (except for root "/")
  // This prevents redirect loops with Next.js default trailingSlash: false
  const rawPathname = request.nextUrl.pathname;
  const pathname = rawPathname.length > 1 && rawPathname.endsWith('/')
    ? rawPathname.slice(0, -1)
    : rawPathname;

  // Pass through feed/data routes that live outside /[locale]/ and /api/
  if (
    pathname === '/blog/rss.xml' ||
    pathname === '/blog/feed.json' ||
    pathname === '/news/rss.xml' ||
    pathname === '/news/sitemap.xml'
  ) {
    return NextResponse.next({ request });
  }

  // Safari gets the login URL from Zalo, but the pending RSVP cookie stays in
  // Zalo. Send a real HTTP redirect before Next streams any of the login page.
  if ((request.method === 'GET' || request.method === 'HEAD') && authLoginPathRegex.test(pathname)) {
    const query = request.nextUrl.searchParams;
    const intent = query.get('intent');
    const event = publicEventPath(query.get('event'));
    if (intent && uuidPattern.test(intent) && event && !request.cookies.get(`dalat-intent-${intent}`)?.value) {
      return NextResponse.redirect(new URL(event, request.url), {
        status: 307,
        headers: { 'Cache-Control': 'private, no-store' },
      });
    }
    if ((intent || query.has('next') || query.has('redirect')) && hasEnvVars && hasSupabaseSessionCookie(request)) {
      const response = NextResponse.redirect(new URL(authContinuation(query), request.url), {
        status: 307,
        headers: { 'Cache-Control': 'private, no-store' },
      });
      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
          cookies: {
            getAll: () => request.cookies.getAll(),
            setAll: (updates) => {
              for (const { name, value, options } of updates) response.cookies.set(name, value, options);
            },
          },
        },
      );
      const { data: { user } } = await supabase.auth.getUser();
      if (user && !user.is_anonymous) return response;
    }
  }

  const userAgent = request.headers.get('user-agent') || '';
  const isSocialCrawler = socialPreviewBots.test(userAgent);
  const isIndexingCrawler = indexingCrawlerPattern.test(userAgent);

  // Leaf event URLs: 308 a previous_slugs alias for every agent (logged-out
  // browsers included). Next's streamed permanentRedirect can flush a 200
  // shell first and only meta-refresh to the canonical, which looks like a
  // dateless page. Indexing crawlers still get a true 404 for a miss.
  const eventMatch = pathname.match(eventDetailPathRegex);
  const eventSlug = eventMatch?.[2];
  if (eventSlug && !eventCollectionSegments.has(eventSlug)) {
    const canonicalSlug = await resolvePublishedEventSlug(eventSlug);
    if (canonicalSlug && canonicalSlug !== eventSlug) {
      const locale = eventMatch?.[1];
      const prefix = locale && locale !== routing.defaultLocale
        ? `/${locale}`
        : '';
      const canonicalUrl = request.nextUrl.clone();
      canonicalUrl.pathname = `${prefix}/events/${canonicalSlug}`;
      return NextResponse.redirect(canonicalUrl, { status: 308 });
    }
    if (isIndexingCrawler && canonicalSlug === null) {
      return new NextResponse(null, {
        status: 404,
        headers: {
          'Content-Language': eventMatch?.[1] || routing.defaultLocale,
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }
  }

  if (request.method === "GET" || request.method === "HEAD") {
    const match = pathname.match(rentalDetailPathRegex);
    if (match) {
      const locale = match[1] || routing.defaultLocale;
      let key = "";
      try { key = decodeURIComponent(match[2]); } catch { /* malformed paths reach normal routing */ }
      const byId = uuidPattern.test(key);
      const crawler = (isIndexingCrawler || isSocialCrawler) && !hasSupabaseSessionCookie(request);
      if (byId || (crawler && isRentalSlug(key))) {
        const listing = await resolvePublicRental(key, byId);
        if (byId && listing) {
          const canonical = request.nextUrl.clone();
          canonical.pathname = (locale === routing.defaultLocale ? "" : "/" + locale)
            + rentalListingPath({ ...listing, status: "published" });
          return NextResponse.redirect(canonical, { status: 308, headers: { "Cache-Control": "private, no-store" } });
        }
        if (crawler && listing === null) {
          return new NextResponse(null, {
            status: 404,
            headers: { "Content-Language": locale, "X-Robots-Tag": "noindex, nofollow" },
          });
        }
      }
    }
  }

  function withContentLanguage(response: NextResponse): NextResponse {
    // Keep the HTTP representation language aligned with the locale route.
    // The root layout stays statically renderable and updates <html lang> before
    // body parsing; Content-Language gives non-JavaScript parsers the same signal.
    response.headers.set(
      'Content-Language',
      getLocaleFromPath(pathname) || routing.defaultLocale,
    );

    return response;
  }

  // =========================================================================
  // REDIRECT LOOP DETECTION
  // =========================================================================
  // Track rapid redirects via a short-lived cookie. If a user hits 5+ redirects
  // within 10 seconds, bail out and show a friendly help page instead of looping.
  const redirectCount = parseInt(request.cookies.get('_rc')?.value || '0', 10);
  if (redirectCount >= 5) {
    const locale = getLocaleFromPath(pathname) || routing.defaultLocale;
    const helpUrl = new URL(`/${locale}/auth/redirect-help`, request.url);
    const response = NextResponse.redirect(helpUrl);
    response.cookies.delete('_rc');
    return response;
  }

  // Helper: increment redirect counter on redirect responses
  function trackRedirect(response: NextResponse): NextResponse {
    if (response.status >= 300 && response.status < 400) {
      response.cookies.set('_rc', String(redirectCount + 1), {
        maxAge: 10, path: '/', httpOnly: true, sameSite: 'lax',
      });
    } else {
      // Successful response — clear the counter
      if (redirectCount > 0) {
        response.cookies.delete('_rc');
      }
    }
    return response;
  }

  // =========================================================================
  // UNIFIED SLUG NAMESPACE: Legacy URL Redirects
  // =========================================================================
  // Redirect old /venues/[slug] and /organizers/[slug] URLs to unified /[slug]
  // These are permanent (301) redirects for SEO preservation.

  // Check for legacy venue URLs: /venues/[slug] or /{locale}/venues/[slug]
  // But NOT /venues/[slug]/events (venue event list) - that stays
  // Default locale redirects to the unprefixed vanity URL (localePrefix: 'as-needed'),
  // otherwise intlMiddleware bounces /en/[slug] a second time.
  const legacyVenueMatch = pathname.match(/^(?:\/([a-z]{2}))?\/venues\/([a-zA-Z0-9_-]+)$/);
  if (legacyVenueMatch && legacyVenueMatch[2] !== "manage") {
    const [, locale, venueSlug] = legacyVenueMatch;
    const prefix = locale && locale !== routing.defaultLocale ? `/${locale}` : '';
    const url = new URL(`${prefix}/${venueSlug}`, request.url);
    return NextResponse.redirect(url, { status: 301 });
  }

  // Check for legacy organizer URLs: /organizers/[slug] or /{locale}/organizers/[slug]
  const legacyOrganizerMatch = pathname.match(/^(?:\/([a-z]{2}))?\/organizers\/([a-zA-Z0-9_-]+)$/);
  if (legacyOrganizerMatch) {
    const [, locale, organizerSlug] = legacyOrganizerMatch;
    const prefix = locale && locale !== routing.defaultLocale ? `/${locale}` : '';
    const url = new URL(`${prefix}/${organizerSlug}`, request.url);
    return NextResponse.redirect(url, { status: 301 });
  }

  // =========================================================================

  // Password recovery links skip the "Confirm your email" interstitial and go
  // straight to the reset form. The token is only consumed on form submit, so
  // the form itself is the human gate against email security scanners.
  // (app/auth/verify/route.ts has the same branch but is bypassed since the
  // matcher stopped excluding auth/verify — this is where the request lands.)
  const verifyMatch = pathname.match(/^(?:\/([a-z]{2}))?\/auth\/verify$/);
  if (verifyMatch && request.nextUrl.searchParams.get('type') === 'recovery') {
    const tokenHash = request.nextUrl.searchParams.get('token_hash');
    if (tokenHash) {
      const localeParam = verifyMatch[1] || request.nextUrl.searchParams.get('locale') || '';
      const locale = isLocale(localeParam) ? localeParam : routing.defaultLocale;
      const url = new URL(`/${locale}/auth/reset-password`, request.url);
      url.searchParams.set('token_hash', tokenHash);
      return NextResponse.redirect(url);
    }
  }

  // Skip locale handling for API routes and static files
  const shouldSkipLocale =
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/auth/continue') ||
    pathname.startsWith('/auth/callback') ||
    pathname.startsWith('/auth/confirm') ||
    pathname.startsWith('/auth/verify') ||
    pathname.includes('.');

  if (!shouldSkipLocale) {
    // Handle locale routing
    const pathnameLocale = getLocaleFromPath(pathname);
    const defaultLocale = routing.defaultLocale;

    // Only resolve preferences for unprefixed pages. Explicit locale URLs remain
    // stable and avoid all cookie/profile/browser detection work.
    const needsCookieRead = !pathnameLocale;
    const cookieLocale = needsCookieRead
      ? request.cookies.get('NEXT_LOCALE')?.value
      : undefined;
    const profileLocale = needsCookieRead && !normalizeLocale(cookieLocale)
      ? await getProfileLocale(request)
      : null;
    const preferredLocale = resolvePreferredLocale({
      cookieLocale,
      profileLocale,
      acceptLanguage: request.headers.get('accept-language'),
      fallbackLocale: defaultLocale,
    });

    // Redirect guests before rendering the event form so a tap can reach sign-in
    // directly. The form still verifies sessions, including stale cookies.
    const localizedEventCreationPath = pathnameLocale
      ? '/' + pathnameLocale + '/events/new'
      : '/events/new';
    if (
      pathname === localizedEventCreationPath &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      !hasSupabaseSessionCookie(request)
    ) {
      const { searchParams } = request.nextUrl;
      const login = eventCreationLoginPath(
        pathnameLocale ?? preferredLocale,
        searchParams.get('copyFrom'),
        searchParams.get('tribe'),
      );
      return NextResponse.redirect(new URL(login, request.url), {
        headers: { 'Cache-Control': 'private, no-store' },
      });
    }

    // If no locale in path, handle based on localePrefix: 'as-needed' setting
    // Only redirect if user prefers non-default locale; default locale uses rewrite (no redirect)
    if (!pathnameLocale) {
      // Check if this is a short username URL: /yan or /@yan
      const rootSegmentMatch = pathname.match(/^\/(@?[a-zA-Z0-9_]+)$/);
      if (rootSegmentMatch) {
        const segment = rootSegmentMatch[1];
        const cleanSegment = segment.replace(/^@/, '');

        // If it looks like a username, handle with rewrite (default) or redirect (non-default)
        if (looksLikeUsername(segment)) {
          if (preferredLocale !== defaultLocale) {
            const url = new URL(`/${preferredLocale}/${cleanSegment}`, request.url);
            return NextResponse.redirect(url);
          }
          // For default locale, rewrite internally (no redirect penalty)
          const rewriteUrl = request.nextUrl.clone();
          rewriteUrl.pathname = `/${defaultLocale}/${cleanSegment}`;
          return withContentLanguage(NextResponse.rewrite(rewriteUrl));
        }
      }

      // For non-default locale preference, redirect to add locale prefix
      if (preferredLocale !== defaultLocale) {
        const targetPath = `/${preferredLocale}${pathname}`;
        const url = new URL(targetPath, request.url);
        url.search = request.nextUrl.search;
        return NextResponse.redirect(url);
      }

      // For default locale (English), rewrite internally without redirect
      // This eliminates the redirect chain penalty for ~80% of users
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = pathname === '/' ? `/${defaultLocale}` : `/${defaultLocale}${pathname}`;
      return withContentLanguage(NextResponse.rewrite(rewriteUrl));
    }

    // Handle /{locale}/@{username} -> /{locale}/{username} redirect (normalize @ prefix)
    const localeAtUsernameMatch = pathname.match(localeAtUsernameRegex);
    if (localeAtUsernameMatch) {
      const [, locale, username] = localeAtUsernameMatch;
      const url = new URL(`/${locale}/${username}`, request.url);
      return NextResponse.redirect(url);
    }

    // Handle homepage search redirect: /?q=search -> /search/search-slug
    // This is done in middleware to allow the homepage to be statically cached
    const searchQuery = request.nextUrl.searchParams.get('q');
    if (searchQuery && searchQuery.trim()) {
      const pathnameLocale = getLocaleFromPath(pathname);
      const isHomepage = pathname === '/' || pathname === `/${pathnameLocale}`;
      if (isHomepage) {
        const slug = searchQuery
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9-]/g, '');
        if (slug) {
          const locale = pathnameLocale || routing.defaultLocale;
          const url = new URL(`/${locale}/search/${slug}`, request.url);
          return NextResponse.redirect(url, { status: 308 }); // Permanent redirect
        }
      }
    }
  }

  // Determine public routes BEFORE any cookie/session handling
  // This is critical for ISR caching - avoid cookie operations on cacheable pages
  //
  // Auth gating is a PROTECTED-LIST, not a public allowlist: content pages
  // (events, venues, vanity slugs, category pages, news, search, ...) must stay
  // reachable logged-out and crawlable by Googlebot. The previous allowlist went
  // stale as routes were added, login-walling every locale-prefixed content URL
  // that wasn't on it (/vi/restaurants, /en/about, all venue vanity pages, ...).
  // Routes listed here also enforce auth server-side, except /activity which
  // relies on this middleware gate.
  const pathWithoutLocale = pathname.replace(localeStripRegex, '');
  const PROTECTED_PREFIXES = [
    "/protected",
    "/settings",
    "/admin",
    "/onboarding",
    "/organizer", // organizer dashboard — /organizers (public directory) won't match
    "/activity",
    "/loyalty",
  ];
  const isPublicRoute = !PROTECTED_PREFIXES.some(
    (prefix) =>
      pathWithoutLocale === prefix || pathWithoutLocale.startsWith(`${prefix}/`),
  );

  // API routes should pass through without any middleware processing
  // next-intl middleware expects locale prefixes which API routes don't have
  if (pathname.startsWith("/api")) {
    return NextResponse.next({ request });
  }

  // For public routes, use next-intl middleware to properly set locale context
  // This is critical for translations to work - skipping this breaks i18n
  if (isPublicRoute) {
    // Bypass intlMiddleware for locale-prefixed auth routes to prevent redirect loops.
    // Root-level /auth/* route handlers redirect to /{locale}/auth/* pages, but
    // intlMiddleware with localePrefix:'as-needed' strips the default locale prefix,
    // redirecting back to /auth/* and creating an infinite loop.
    if (pathWithoutLocale.startsWith('/auth/') && getLocaleFromPath(pathname)) {
      return withContentLanguage(NextResponse.next({ request }));
    }
    return trackRedirect(withContentLanguage(intlMiddleware(request)));
  }

  // If the env vars are not set, skip auth check
  if (!hasEnvVars) {
    return NextResponse.next({ request });
  }

  // Only run auth for protected routes
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) {
    const locale = getLocaleFromPath(pathname) || routing.defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/auth/login`;
    return trackRedirect(NextResponse.redirect(url));
  }

  // For authenticated routes, still need to run intl middleware for locale context
  // Merge the supabase response cookies with the intl middleware response
  const intlResponse = intlMiddleware(request);

  // Copy cookies from supabase response to intl response
  supabaseResponse.cookies.getAll().forEach(cookie => {
    intlResponse.cookies.set(cookie.name, cookie.value);
  });

  return trackRedirect(withContentLanguage(intlResponse));
}
