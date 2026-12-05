"use client";
import type { AuthChangeEvent } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { APP } from '@/lib/deovia/app';
import { origins } from '@/lib/deovia/policy';
import { hasSessionCookie, loadBrowserClient, whenBrowserClient } from '@/lib/supabase/session-hint';
import { isPracticeEvent } from '@/lib/practice/events';
import { publicEventPath } from '@/lib/auth/continuation';

const peerOrigin = origins[APP === 'dalat' ? 'ezviet' : 'dalat'];
/** Set once this browser has held a connected account; survives sign-out. */
export const KNOWN_PEER_KEY = 'deovia-known';

/**
 * Discovering a peer session is a full-page round trip (here → peer → here)
 * that replaces the page the visitor just opened. A guest only pays for it
 * when a peer session is likely: they arrived from the peer app, or this
 * browser has used a connected account before. Everyone else keeps the page
 * they loaded and can connect from the sign-in screen.
 */
function peerSessionLikely() {
  try { if (localStorage.getItem(KNOWN_PEER_KEY)) return true; } catch { /* Storage can be blocked. */ }
  try { return new URL(document.referrer).origin === peerOrigin; } catch { return false; }
}

export function AccountBridge() {
  const pathname = usePathname();
  useEffect(() => {
    if (/^\/(?:[a-z]{2}\/)?(?:auth|login|onboarding)(?:[/?]|$)/.test(location.pathname)) return;
    // Event entry must stay in DaLat, including fresh guest and staff sessions.
    const eventSlug = location.pathname.match(/^\/(?:[a-z]{2}\/)?events\/([^/]+)/)?.[1];
    if (/^\/(?:[a-z]{2}\/)?practice\/rehearsal(?:\/|$)/.test(location.pathname) || (eventSlug && isPracticeEvent(eventSlug))) return;
    let stopped = false;
    let interrupted = false;
    const initialPath = location.pathname + location.search;
    const interrupt = () => { interrupted = true; };
    document.addEventListener('pointerdown', interrupt, { once: true, capture: true });
    document.addEventListener('keydown', interrupt, { once: true, capture: true });
    window.addEventListener('pagehide', interrupt);
    window.addEventListener('beforeunload', interrupt);
    const check = async () => {
      try {
        // Guests never load the Supabase client here: no cookie, no session.
        if (hasSessionCookie()) {
          const client = await loadBrowserClient();
          const { data: { user } } = await client.auth.getUser();
          if (stopped) return;
          if (user) {
            const key = `deovia-sync:${user.id}`;
            if (sessionStorage.getItem(key)) return;
            const response = await fetch('/api/deovia/sync', { method: 'POST' });
            if (!response.ok) return;
            sessionStorage.setItem(key, '1');
            const result = await response.json().catch(() => null);
            if (result?.connected) try { localStorage.setItem(KNOWN_PEER_KEY, '1'); } catch { /* Storage can be blocked. */ }
            return;
          }
        }
        // A guest opening an event or scanning its QR must be able to act on
        // that page immediately. Peer sign-in is still available on request.
        const eventPath = location.pathname.replace(/\/(?:arrive|prepare)\/?$/, '').replace(/\/$/, '');
        if (publicEventPath(eventPath)) return;
        if (document.cookie.split('; ').some(c => c === 'deovia_signed_out=1') || sessionStorage.getItem('deovia-probe')) return;
        if (!peerSessionLikely()) return;
        sessionStorage.setItem('deovia-probe', '1');
        const response = await fetch('/api/deovia/status', { cache: 'no-store' });
        const status = await response.json();
        if (!response.ok || stopped || interrupted || initialPath !== location.pathname + location.search || !status.enabled) return;
        location.replace(`/auth/deovia/start?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`);
      } catch { /* Network failure never gates the local application. */ }
    };
    void check();
    // Attach when a client exists, including one created later by a sign-in form.
    let unsubscribe = () => {};
    const cancel = whenBrowserClient(client => {
      if (stopped) return;
      const { data: { subscription } } = client.auth.onAuthStateChange((event: AuthChangeEvent) => {
        if (event === 'SIGNED_OUT') document.cookie = 'deovia_signed_out=1; Path=/; Max-Age=31536000; SameSite=Lax; Secure';
        if (event === 'SIGNED_IN') { document.cookie = 'deovia_signed_out=; Path=/; Max-Age=0; SameSite=Lax; Secure'; }
        if (event === 'SIGNED_IN') setTimeout(() => { if (!stopped) void check(); }, 0);
      });
      unsubscribe = () => subscription.unsubscribe();
    });
    return () => {
      stopped = true; cancel(); unsubscribe();
      document.removeEventListener('pointerdown', interrupt, true);
      document.removeEventListener('keydown', interrupt, true);
      window.removeEventListener('pagehide', interrupt);
      window.removeEventListener('beforeunload', interrupt);
    };
  }, [pathname]);
  return null;
}
