/**
 * Cheap, synchronous answers to "could this visitor be signed in?".
 *
 * The Supabase client is ~55KB gzipped. Most page views are signed-out, so
 * chrome that only matters to members (user menu, create button, heartbeat,
 * personal sections) asks here first and loads the client only when there is a
 * session to read. Nothing in this file may import the client at runtime.
 */
type BrowserClient = ReturnType<typeof import("./client").createClient>;

/** Supabase stores the browser session in `sb-<ref>-auth-token[.n]` cookies. */
const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]*-auth-token/;

/**
 * True when an auth cookie exists. A stale cookie can still be signed out, so
 * treat `true` as "worth asking Supabase" and `false` as "definitely a guest".
 */
export function hasSessionCookie(): boolean {
  return typeof document !== "undefined" && SESSION_COOKIE.test(document.cookie);
}

/**
 * Inline <head> script: marks the visitor on <html> before first paint so CSS
 * can show guests their header (sign-in button) without waiting for a bundle.
 */
export const visitorBootstrap = `document.documentElement.dataset.visitor=${SESSION_COOKIE}.test(document.cookie)?'member':'guest';`;

let client: BrowserClient | null = null;
const waiting = new Set<(client: BrowserClient) => void>();

/** Called by the client module the first time a browser client exists. */
export function announceBrowserClient(created: BrowserClient) {
  if (client === created) return;
  client = created;
  for (const listener of [...waiting]) listener(created);
  waiting.clear();
}

/**
 * Run `listener` with the browser client once any code has created it (now, if
 * it already exists). Lets guest-rendered chrome notice a sign-in that happens
 * later in the same document without loading the client itself.
 */
export function whenBrowserClient(
  listener: (client: BrowserClient) => void,
): () => void {
  if (client) {
    listener(client);
    return () => {};
  }
  waiting.add(listener);
  return () => {
    waiting.delete(listener);
  };
}

/** Load and create the browser client on demand. */
export function loadBrowserClient(): Promise<BrowserClient> {
  return import("./client").then((module) => module.createClient());
}
