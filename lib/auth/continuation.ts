import { locales } from '@/lib/i18n/locales';

export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return '/';
  try {
    const url = new URL(value, 'https://dalat.app');
    return url.origin === 'https://dalat.app' ? url.pathname + url.search + url.hash : '/';
  } catch { return '/'; }
}
export function localizedPath(path: string, locale: string): string {
  const safe = safeReturnPath(path);
  if (/^\/auth\/(continue|callback|deovia)(?:[/?]|$)/.test(safe)) return safe;
  const first = safe.split('/')[1]?.split('?')[0];
  if (locales.includes(first as typeof locales[number])) return safe;
  return locale === 'en' ? safe : `/${locale}${safe}`;
}

export const eventCollectionSegments = new Set([
  'new',
  'suggest',
  'upcoming',
  'this-week',
  'this-month',
  'archive',
  'tags',
]);

// A new browser can reopen a public event. Only the originating browser can
// complete its pending RSVP with the intent cookie.
export function publicEventPath(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const match = /^\/(?:(\w+)\/)?events\/([a-zA-Z0-9_-]+)$/.exec(value);
  if (!match || eventCollectionSegments.has(match[2]) || (match[1] && !locales.some(locale => locale === match[1]))) return undefined;
  return value;
}
export function eventCreationPath(locale: string, copyFrom?: string | null, tribe?: string | null): string {
  const eventPath = localizedPath('/events/new', locale);
  const query = new URLSearchParams();
  if (copyFrom) query.set('copyFrom', copyFrom);
  if (tribe) query.set('tribe', tribe);
  return query.size ? eventPath + '?' + query : eventPath;
}
export function eventCreationLoginPath(locale: string, copyFrom?: string | null, tribe?: string | null): string {
  return localizedPath('/auth/login?' + new URLSearchParams({ next: eventCreationPath(locale, copyFrom, tribe) }), locale);
}
export function eventProfilePath(locale: string, next: string): string {
  return localizedPath('/onboarding/event-profile?' + new URLSearchParams({ next: safeReturnPath(next) }), locale);
}
export function authContinuation(search: URLSearchParams): string {
  const intent = search.get('intent');
  if (intent && /^[0-9a-f-]{36}$/i.test(intent)) {
    const params = new URLSearchParams({ intent });
    const event = publicEventPath(search.get('event'));
    if (event) params.set('event', event);
    return '/auth/continue?' + params;
  }
  return `/auth/continue?next=${encodeURIComponent(safeReturnPath(search.get('next') || search.get('redirect')))}`;
}
export function callbackUrl(origin: string, search: URLSearchParams): string {
  const url = new URL('/auth/callback', origin);
  url.searchParams.set('next', authContinuation(search));
  return url.toString();
}
