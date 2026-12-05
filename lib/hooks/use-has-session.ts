"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  hasSessionCookie,
  loadBrowserClient,
  whenBrowserClient,
} from "@/lib/supabase/session-hint";

// One answer shared by every member-only island on the page.
let signedIn: boolean | null = null;
let started = false;
const listeners = new Set<() => void>();

function publish(next: boolean) {
  if (signedIn === next) return;
  signedIn = next;
  listeners.forEach((listener) => listener());
}

function start() {
  if (started) return;
  started = true;
  const mayBeSignedIn = hasSessionCookie();
  // Guests are answered from the cookie alone, without the Supabase client.
  if (!mayBeSignedIn) publish(false);
  // Follow the client once it exists: created below for a returning member,
  // or later by a sign-in form. A new subscriber is replayed the current
  // session, so no separate read is needed.
  whenBrowserClient((client) => {
    client.auth.onAuthStateChange((_event: unknown, session: Session | null) => {
      publish(!!session?.user);
    });
  });
  if (mayBeSignedIn) void loadBrowserClient().catch(() => publish(false));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Whether the visitor has a session: `null` until known, then live.
 *
 * Member-only chrome renders behind this so a signed-out page view neither
 * downloads that chrome nor the Supabase client it needs.
 */
export function useHasSession(): boolean | null {
  const value = useSyncExternalStore(
    subscribe,
    () => signedIn,
    () => null,
  );
  useEffect(start, []);
  return value;
}
