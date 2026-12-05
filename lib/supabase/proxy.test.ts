import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { updateSession } from './proxy';

vi.mock('next-intl/middleware', () => ({
  default: () => () => new Response(null, { status: 200 }),
}));

vi.mock('../i18n/routing', () => ({
  routing: {
    locales: ['en', 'vi', 'ko', 'zh', 'ru', 'fr', 'ja', 'ms', 'th', 'de', 'es', 'id'],
    defaultLocale: 'en',
  },
}));

vi.mock('../utils', () => ({ hasEnvVars: true }));
vi.mock('@supabase/ssr', () => ({ createServerClient: vi.fn() }));

function request(
  path: string,
  {
    acceptLanguage,
    cookie,
    userAgent,
  }: { acceptLanguage?: string; cookie?: string; userAgent?: string } = {},
) {
  return new NextRequest(`https://dalat.app${path}`, {
    headers: {
      ...(acceptLanguage ? { 'accept-language': acceptLanguage } : {}),
      ...(cookie ? { cookie } : {}),
      ...(userAgent ? { 'user-agent': userAgent } : {}),
    },
  });
}

describe('locale routing', () => {
  it('leaves auth continuation at its root handler for every browser language', async () => {
    const response = await updateSession(request('/auth/continue?intent=abc', { acceptLanguage: 'fr-FR' }));
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });
  beforeEach(() => {
    vi.mocked(createServerClient).mockReset();
  });

  describe('opening an RSVP login in a different browser', () => {
    const intent = '71000000-0000-4000-8000-000000000001';
    const query = new URLSearchParams({ intent, event: '/vi/events/yoga-lily' });

    it.each([['/auth/login', 'GET'], ['/en/auth/login', 'HEAD'], ['/vi/auth/login', 'GET'], ['/ja/auth/login', 'GET']])(
      'redirects %s (%s) to the public event before rendering', async (login, method) => {
        const req = new NextRequest('https://dalat.app' + login + '?' + query, { method });
        const response = await updateSession(req);
        expect(response.status).toBe(307);
        expect(response.headers.get('location')).toBe('https://dalat.app/vi/events/yoga-lily');
        expect(response.headers.get('cache-control')).toBe('private, no-store');
        expect(createServerClient).not.toHaveBeenCalled();
      },
    );

    it('leaves the original browser binding for the sign-in flow to verify', async () => {
      const response = await updateSession(request('/vi/auth/login?' + query, { cookie: `dalat-intent-${intent}=binding` }));
      expect(response.headers.get('location')).toBeNull();
    });

    it.each([
      ['malformed', '/vi/events/yoga-lily'],
      [intent, '/vi/events/new'],
      [intent, '/events/yoga-lily/host'],
      [intent, 'https://example.com/events/yoga-lily'],
    ])('leaves invalid intent or event on the login flow (%s, %s)', async (intent, event) => {
      const response = await updateSession(request('/vi/auth/login?' + new URLSearchParams({ intent, event })));
      expect(response.headers.get('location')).toBeNull();
    });

    it('does not redirect a form submission', async () => {
      const response = await updateSession(new NextRequest('https://dalat.app/vi/auth/login?' + query, { method: 'POST' }));
      expect(response.headers.get('location')).toBeNull();
    });
  });

  describe('opening login with a saved account session', () => {
    const cookie = 'sb-test-auth-token=session';
    const next = '/vi/events/yoga-lily/arrive?door=fixture';
    const query = new URLSearchParams({ next });

    it('verifies the account, propagates a refreshed cookie, and resumes the exact door URL', async () => {
      const getUser = vi.fn().mockResolvedValue({ data: { user: { id: 'existing', is_anonymous: false } } });
      vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
        const cookies = options.cookies as { setAll: (updates: { name: string; value: string; options: { path: string } }[]) => void };
        cookies.setAll([{ name: 'sb-test-auth-token', value: 'refreshed', options: { path: '/' } }]);
        return { auth: { getUser } } as never;
      });
      const response = await updateSession(request('/vi/auth/login?' + query, { cookie }));
      expect(getUser).toHaveBeenCalledOnce();
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe('https://dalat.app/auth/continue?next=' + encodeURIComponent(next));
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(response.cookies.get('sb-test-auth-token')?.value).toBe('refreshed');
    });

    it.each([null, { id: 'guest', is_anonymous: true }])('renders login when no registered user is verified (%s)', async (user) => {
      const getUser = vi.fn().mockResolvedValue({ data: { user } });
      vi.mocked(createServerClient).mockReturnValue({ auth: { getUser } } as never);
      const response = await updateSession(request('/vi/auth/login?' + query, { cookie }));
      expect(getUser).toHaveBeenCalledOnce();
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
    });

    it('keeps bare login available', async () => {
      const response = await updateSession(request('/vi/auth/login', { cookie }));
      expect(response.headers.get('location')).toBeNull();
      expect(createServerClient).not.toHaveBeenCalled();
    });
  });

  it('sends guests straight to sign-in with the event form as the return destination', async () => {
    const response = await updateSession(request('/events/new'));
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://dalat.app/auth/login?next=%2Fevents%2Fnew');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it('preserves the event creation locale and context through sign-in', async () => {
    const response = await updateSession(request('/vi/events/new?tribe=makers&copyFrom=source-event', {
      acceptLanguage: 'en-US',
    }));
    const login = new URL(response.headers.get('location')!);
    const next = new URL(login.searchParams.get('next')!, login.origin);
    expect(login.pathname).toBe('/vi/auth/login');
    expect(next.pathname).toBe('/vi/events/new');
    expect(next.searchParams.get('tribe')).toBe('makers');
    expect(next.searchParams.get('copyFrom')).toBe('source-event');
  });

  it('lets the event form verify an existing session', async () => {
    const response = await updateSession(request('/events/new', {
      cookie: 'NEXT_LOCALE=en; sb-test-auth-token=session',
    }));
    expect(response.status).toBe(200);
    expect(response.headers.get('x-middleware-rewrite')).toBe('https://dalat.app/en/events/new');
  });

  it.each(['/events/firepit-gathering', '/vi/events/firepit-gathering', '/events/new'])(
    'preserves the user session for a Zalo in-app browser at %s',
    async (path) => {
      const response = await updateSession(request(path, {
        userAgent: 'Mozilla/5.0 (iPhone) Mobile Safari Zalo',
        cookie: 'NEXT_LOCALE=en; sb-test-auth-token.0=session-fragment',
      }));
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('x-middleware-request-user-agent')).toBeNull();
      const overrides = response.headers.get('x-middleware-override-headers');
      expect(!overrides || overrides.split(',').includes('cookie')).toBe(true);
    },
  );

  it.each([
    ['/vi/auth/login?intent=example', 'dalat-intent-example=binding', 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile Zalo'],
    ['/events/yoga/arrive', 'dalat_arrival_example=guest', 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 Chrome/131 Mobile Zalo'],
    ['/vi/auth/login?intent=example', 'dalat-intent-example=binding', 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile Line/14.0'],
    ['/vi/auth/login?intent=example', 'dalat-intent-example=binding', 'Zalo'],
  ])('passes guest cookies and navigation headers through %s (%s, %s)', async (path, cookie, userAgent) => {
    const req = request(path, { cookie, userAgent, acceptLanguage: 'en-US' });
    const response = await updateSession(req);
    expect(response.status).toBe(200);
    const overrides = response.headers.get('x-middleware-override-headers');
    for (const header of ['cookie', 'accept-language', 'user-agent']) {
      if (overrides !== null) {
        expect(overrides.split(',')).toContain(header);
        expect(response.headers.get('x-middleware-request-' + header)).toBe(req.headers.get(header));
      }
    }
  });

  it('keeps venue management out of legacy public venue redirects', async () => {
    for (const path of ['/venues/manage', '/en/venues/manage', '/vi/venues/manage', '/fr/venues/manage']) {
      const response = await updateSession(request(path));
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
    }
    const venue = await updateSession(request('/venues/social-house-dalat'));
    expect(venue.status).toBe(301);
    expect(venue.headers.get('location')).toBe('https://dalat.app/social-house-dalat');
  });

  it('redirects the homepage to Spanish for a Spanish browser', async () => {
    const response = await updateSession(request('/', {
      acceptLanguage: 'es-ES,es;q=0.9,en;q=0.8',
    }));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://dalat.app/es/');
  });

  it('prefers a language the visitor previously selected', async () => {
    const response = await updateSession(request('/', {
      acceptLanguage: 'es-ES,es;q=0.9',
      cookie: 'NEXT_LOCALE=fr',
    }));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://dalat.app/fr/');
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it('uses the connected member profile when there is no locale cookie', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { locale: 'fr' } });
    const eq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    vi.mocked(createServerClient).mockReturnValue({
      auth: {
        getClaims: vi.fn().mockResolvedValue({ data: { claims: { sub: 'member-1' } } }),
      },
      from: vi.fn(() => ({ select })),
    } as never);

    const response = await updateSession(request('/', {
      acceptLanguage: 'es-ES,es;q=0.9',
      cookie: 'sb-test-auth-token=session',
    }));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://dalat.app/fr/');
    expect(createServerClient).toHaveBeenCalledOnce();
  });

  it('rewrites unsupported browser languages to the English homepage', async () => {
    const response = await updateSession(request('/', {
      acceptLanguage: 'pt-BR,pt;q=0.9',
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get('x-middleware-rewrite')).toBe('https://dalat.app/en');
    expect(response.headers.get('content-language')).toBe('en');
  });

  it('declares the explicit route locale for non-JavaScript parsers', async () => {
    const response = await updateSession(request('/fr/events/festival'));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-language')).toBe('fr');
  });

  it('returns a true localized 404 to indexing crawlers for a missing event leaf', async () => {
    const eq = vi.fn().mockResolvedValue({ data: [], error: null });
    const or = vi.fn(() => ({ eq }));
    const select = vi.fn(() => ({ or }));
    vi.mocked(createServerClient).mockReturnValue({
      from: vi.fn(() => ({ select })),
    } as never);

    const response = await updateSession(request('/vi/events/not-a-real-event', {
      userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)',
    }));

    expect(response.status).toBe(404);
    expect(response.headers.get('content-language')).toBe('vi');
    expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(or).toHaveBeenCalledWith(
      'slug.eq.not-a-real-event,previous_slugs.cs.{not-a-real-event}',
    );
  });

  it('fails open for a real event and never preflights collection routes', async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ slug: 'real-event' }],
      error: null,
    });
    const or = vi.fn(() => ({ eq }));
    const select = vi.fn(() => ({ or }));
    const from = vi.fn(() => ({ select }));
    vi.mocked(createServerClient).mockReturnValue({ from } as never);

    const realEvent = await updateSession(request('/events/real-event', {
      userAgent: 'OAI-SearchBot/1.0',
    }));
    expect(realEvent.status).toBe(200);
    expect(realEvent.headers.get('x-middleware-rewrite')).toBe(
      'https://dalat.app/en/events/real-event',
    );
    expect(from).toHaveBeenCalledOnce();

    vi.mocked(createServerClient).mockClear();
    const collection = await updateSession(request('/events/upcoming', {
      userAgent: 'Googlebot/2.1',
    }));
    expect(collection.status).toBe(200);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it('gives indexing crawlers a permanent locale-preserving redirect for a previous slug', async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ slug: 'canonical-event' }],
      error: null,
    });
    const or = vi.fn(() => ({ eq }));
    const select = vi.fn(() => ({ or }));
    vi.mocked(createServerClient).mockReturnValue({
      from: vi.fn(() => ({ select })),
    } as never);

    const locales = ['en', 'vi', 'ko', 'zh', 'ru', 'fr', 'ja', 'ms', 'th', 'de', 'es', 'id'];
    for (const locale of locales) {
      const response = await updateSession(request(
        `/${locale}/events/old-event?utm_source=legacy`,
        { userAgent: locale === 'en' ? 'OAI-SearchBot/1.0' : 'Googlebot/2.1' },
      ));
      const prefix = locale === 'en' ? '' : `/${locale}`;
      expect(response.status).toBe(308);
      expect(response.headers.get('location')).toBe(
        `https://dalat.app${prefix}/events/canonical-event?utm_source=legacy`,
      );
    }

    const unprefixed = await updateSession(request(
      '/events/old-event?utm_source=legacy',
      { userAgent: 'OAI-SearchBot/1.0' },
    ));
    expect(unprefixed.status).toBe(308);
    expect(unprefixed.headers.get('location')).toBe(
      'https://dalat.app/events/canonical-event?utm_source=legacy',
    );
  });

  it('prefers an exact current slug over a matching historical alias', async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ slug: 'historical-owner' }, { slug: 'reused-slug' }],
      error: null,
    });
    const or = vi.fn(() => ({ eq }));
    const select = vi.fn(() => ({ or }));
    vi.mocked(createServerClient).mockReturnValue({
      from: vi.fn(() => ({ select })),
    } as never);

    const response = await updateSession(request('/events/reused-slug', {
      userAgent: 'Googlebot/2.1',
    }));
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
  });

  it('fails open on slug lookup errors for crawlers and browsers', async () => {
    const eq = vi.fn().mockResolvedValue({ data: null, error: new Error('offline') });
    const or = vi.fn(() => ({ eq }));
    const select = vi.fn(() => ({ or }));
    const from = vi.fn(() => ({ select }));
    vi.mocked(createServerClient).mockReturnValue({ from } as never);

    const crawler = await updateSession(request('/events/old-event', {
      userAgent: 'Googlebot/2.1',
    }));
    expect(crawler.status).toBe(200);
    expect(crawler.headers.get('location')).toBeNull();

    vi.mocked(createServerClient).mockClear();
    vi.mocked(createServerClient).mockReturnValue({ from } as never);
    const browser = await updateSession(request('/events/old-event', {
      userAgent: 'Mozilla/5.0',
    }));
    expect(browser.status).toBe(200);
    expect(browser.headers.get('location')).toBeNull();
    expect(createServerClient).toHaveBeenCalled();
  });

  it('gives logged-out browsers a permanent redirect for a previous slug', async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ slug: 'canonical-event' }],
      error: null,
    });
    const or = vi.fn(() => ({ eq }));
    const select = vi.fn(() => ({ or }));
    vi.mocked(createServerClient).mockReturnValue({
      from: vi.fn(() => ({ select })),
    } as never);

    const response = await updateSession(request(
      '/events/old-event?utm_source=legacy',
      { userAgent: 'Mozilla/5.0' },
    ));
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(
      'https://dalat.app/events/canonical-event?utm_source=legacy',
    );
  });
});
