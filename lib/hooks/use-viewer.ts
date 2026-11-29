"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type { AuthChangeEvent } from "@supabase/supabase-js";
import {
  hasSessionCookie,
  loadBrowserClient,
  whenBrowserClient,
} from "@/lib/supabase/session-hint";
import type { Profile } from "@/lib/types";

type Viewer = { profile: Profile | null; isGodMode: boolean };
/** Not yet known: the header reserves space instead of showing a state. */
const empty: Viewer = { profile: null, isGodMode: false };
/** Known guest. A distinct object, so `isLoading` is false. */
const guest: Viewer = { profile: null, isGodMode: false };
let viewer = empty;
let adminProfile: Profile | null = null;
let revision = 0;
let loading: Promise<void> | null = null;
let exiting: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: Viewer) {
  revision++;
  viewer = next;
  listeners.forEach((listener) => listener());
}

export function enterGodMode(profile: Profile) {
  if (!viewer.isGodMode) adminProfile = viewer.profile;
  publish({ profile, isGodMode: true });
}

export function exitGodMode() {
  // Both exit controls share one restore request: refresh tokens are single-use.
  if (!exiting) {
    exiting = (async () => {
      const response = await fetch("/api/admin/exit-impersonation", {
        method: "POST", signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error("Failed to restore admin session");
      const data = await response.json();
      publish({ profile: data.restored === false ? null : (data.profile ?? adminProfile), isGodMode: false });
      adminProfile = null;
      // Do not delay the redirect/banner removal for another request.
      void refreshViewer();
    })().finally(() => { exiting = null; });
  }
  return exiting;
}

export async function refreshViewer() {
  const started = ++revision;
  try {
    const response = await fetch("/api/admin/god-mode-state", { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!response.ok) return;
    const data = await response.json();
    // Ignore requests that started before a successful identity switch.
    if (started !== revision) return;
    publish({ profile: data.profile ?? data.targetProfile ?? null, isGodMode: data.isActive });
  } catch {
    // Keep the last confirmed identity on transient network failures.
  }
}

export function useViewer() {
  const pathname = usePathname();
  const state = useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => viewer,
    () => empty,
  );
  useEffect(() => {
    // A guest is known from the cookie alone: no identity request and no
    // Supabase client on a signed-out page view.
    const mayBeSignedIn = hasSessionCookie();
    if (!mayBeSignedIn) {
      // Also covers a session that ended in another tab.
      if (viewer === empty || viewer.profile) publish(guest);
    } else if (!loading) {
      loading = refreshViewer().finally(() => { loading = null; });
    }
    // Attach when a client exists, including one a sign-in form creates later.
    let unsubscribe = () => {};
    const cancel = whenBrowserClient((supabase) => {
      // While a new client restores the stored session it announces SIGNED_IN
      // for the member the request above is already reading.
      let restoring = true;
      void supabase.auth.initialize().finally(() => { restoring = false; });
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event: AuthChangeEvent) => {
        // Every new subscriber is replayed the current session; the request
        // above already covers it, so this would only repeat it per component.
        if (event === "INITIAL_SESSION" || (restoring && event === "SIGNED_IN")) return;
        // Do not call Supabase methods inside its auth callback/lock.
        setTimeout(() => { void refreshViewer(); }, 0);
      });
      unsubscribe = () => subscription.unsubscribe();
    });
    if (mayBeSignedIn) void loadBrowserClient().catch(() => {});
    // Only a possible member has an identity worth re-reading on focus.
    const onFocus = () => { if (hasSessionCookie() || viewer.profile) void refreshViewer(); };
    window.addEventListener("focus", onFocus);
    return () => {
      cancel();
      unsubscribe();
      window.removeEventListener("focus", onFocus);
    };
  }, [pathname]);
  return { ...state, isLoading: state === empty };
}
