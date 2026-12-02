import { mountGuest } from './guest.js';
import { mountHost } from './host.js';

const url = new URL(location.href);
const native = url.searchParams.get('mode') === 'native';
const vi = url.searchParams.get('lang') === 'vi';
const language = vi ? 'vi' : 'en';
const requestedHost = url.searchParams.get('view') === 'host';
const app = document.querySelector('#event-app');
const endpoint = native ? '/api/speed-dating' : '/api/rehearsal';
const nativePage = (lang) => `${lang === 'vi' ? '/vi' : ''}/dating/one-more-conversation`;
const listeners = new Set();
let snapshot;
let activeHost = requestedHost;
let mutationPending = false;
let generation = 0;
let stateRequest;

document.documentElement.lang = language;

function withOptions(options) {
  const next = new URL(url);
  for (const [key, value] of Object.entries(options)) {
    if (value) next.searchParams.set(key, value);
    else next.searchParams.delete(key);
  }
  next.hash = '';
  return next;
}

async function send(action, payload = {}) {
  const api = new URL(endpoint, location.origin);
  const room = url.searchParams.get('room');
  if (room && !native) api.searchParams.set('room', room);
  if (activeHost) api.searchParams.set('view', 'host');
  const options = { cache: 'no-store', credentials: 'same-origin' };
  if (action !== 'state') {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify({ action, payload });
  }
  const response = await fetch(api, options);
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || `Request failed (${response.status})`), { code: data.code });
  return data;
}

function publish(data) {
  snapshot = data;
  for (const listener of listeners) listener(data);
  return data;
}

const client = {
  preview: !native,
  language,
  hero: new URL('./hero.webp', location.href).pathname,
  get guestUrl() { return native ? new URL(nativePage(language), location.origin).href : withOptions({ view: null }).href; },
  get signedIn() { return Boolean(snapshot?.signedIn); },
  signIn() {
    const returnTo = nativePage(language);
    window.top.location.assign(`${vi ? '/vi' : ''}/auth/login?next=${encodeURIComponent(returnTo)}`);
  },
  async request(action, payload) {
    if (action === 'state') {
      if (mutationPending) return snapshot;
      if (!stateRequest) {
        const requestGeneration = generation;
        stateRequest = send(action).then((data) => {
          return generation === requestGeneration ? publish(data) : snapshot;
        }).finally(() => { stateRequest = undefined; });
      }
      return stateRequest;
    }
    mutationPending = true;
    generation += 1;
    try {
      return publish(await send(action, payload));
    } finally {
      mutationPending = false;
    }
  },
  subscribe(listener) {
    listeners.add(listener);
    if (snapshot) listener(snapshot);
    return () => listeners.delete(listener);
  },
};

function localizeHeader() {
  const label = document.querySelector('[data-rehearsal]');
  const link = document.querySelector('[data-view-link]');
  const langLink = document.querySelector('[data-language]');
  const brand = document.querySelector('[data-brand]');
  const reset = document.querySelector('[data-new-rehearsal]');
  document.querySelector('.app-controls').setAttribute('aria-label', vi ? 'Điều khiển sự kiện' : 'Event controls');
  label.textContent = vi ? 'Buổi thử nghiệm riêng' : 'Private rehearsal';
  label.hidden = native;
  link.hidden = !snapshot?.hostAccess;
  if (native) {
    link.href = `${nativePage(language)}${activeHost ? '' : '?view=host'}`;
    link.target = '_top';
  } else {
    link.href = withOptions({ view: activeHost ? null : 'host' });
  }
  link.textContent = activeHost ? (vi ? 'Dành cho khách' : 'Guest view') : (vi ? 'Tổ chức' : 'Host view');
  langLink.href = native ? `${nativePage(vi ? 'en' : 'vi')}${activeHost ? '?view=host' : ''}` : withOptions({ lang: vi ? null : 'vi' });
  if (native) langLink.target = '_top';
  langLink.textContent = vi ? 'EN' : 'VI';
  langLink.lang = vi ? 'en' : 'vi';
  langLink.setAttribute('aria-label', vi ? 'English' : 'Tiếng Việt');
  brand.href = native ? (vi ? '/vi' : '/') : withOptions({ view: null });
  if (native) brand.target = '_top';
  reset.hidden = native || !snapshot?.hostAccess;
  reset.textContent = vi ? 'Buổi thử mới' : 'New rehearsal';
  reset.onclick = () => location.assign(withOptions({ room: null, view: null }));
}

async function start() {
  try {
    if (!native && !url.searchParams.has('room')) {
      const { room } = await send('newRoom');
      url.searchParams.set('room', room);
      history.replaceState(null, '', url);
    }
    await client.request('state');
    if (activeHost && !snapshot?.hostAccess) {
      activeHost = false;
      await client.request('state');
    }
    localizeHeader();
    if (activeHost) mountHost(app, client);
    else mountGuest(app, client);
    const refresh = () => { if (!document.hidden) void client.request('state').catch(() => {}); };
    window.setInterval(refresh, 1750);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('focus', refresh);
  } catch {
    const notice = document.createElement('p');
    notice.className = 'shell-status';
    notice.setAttribute('role', 'status');
    notice.textContent = vi ? 'Không thể mở sự kiện.' : 'The event could not be opened.';
    const retry = document.createElement('button');
    retry.textContent = vi ? 'Thử lại' : 'Try again';
    retry.addEventListener('click', start, { once: true });
    notice.append(retry);
    app.replaceChildren(notice);
  }
}

void start();
