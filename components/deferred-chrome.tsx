"use client";

/**
 * Non-critical chrome that lives on every page.
 * Loaded client-side only so the initial hydration graph stays lean:
 * audio player, push prompts, PWA install, SW updates, heartbeat, etc.
 *
 * Two gates keep it off the first-load path as well:
 * - `whenIdle`: nothing here is visible on arrival, so its chunks wait until
 *   the page has loaded (or the visitor starts using it) instead of competing
 *   with the hero photo for a phone's bandwidth.
 * - `membersOnly`: chrome that does nothing for a guest is never downloaded
 *   by one, and neither is the Supabase client it would pull in.
 *
 * Note: next/dynamic requires options as an object literal (not a shared const).
 */
import dynamic from "next/dynamic";
import { useEffect, useSyncExternalStore, type ComponentType } from "react";
import { useHasSession } from "@/lib/hooks/use-has-session";

/** Longest the idle chrome waits when a slow third-party image holds up `load`. */
const IDLE_FALLBACK_MS = 8000;

let idle = false;
let armed = false;
const idleListeners = new Set<() => void>();

function armIdle() {
  if (armed) return;
  armed = true;
  const fire = () => {
    if (idle) return;
    idle = true;
    idleListeners.forEach((listener) => listener());
  };
  const afterLoad = () => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(fire, { timeout: 2000 });
    } else {
      window.setTimeout(fire, 200);
    }
  };
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });
  // A tap or key press means the visitor is already using the page.
  window.addEventListener("pointerdown", fire, { once: true, capture: true, passive: true });
  window.addEventListener("keydown", fire, { once: true, capture: true, passive: true });
  window.setTimeout(fire, IDLE_FALLBACK_MS);
}

function subscribeIdle(listener: () => void) {
  idleListeners.add(listener);
  return () => {
    idleListeners.delete(listener);
  };
}

function useIdle(): boolean {
  const ready = useSyncExternalStore(
    subscribeIdle,
    () => idle,
    () => false,
  );
  useEffect(armIdle, []);
  return ready;
}

function whenIdle<P extends object>(Component: ComponentType<P>) {
  return function IdleChrome(props: P) {
    return useIdle() ? <Component {...props} /> : null;
  };
}

function membersOnly<P extends object>(Component: ComponentType<P>) {
  return function MemberChrome(props: P) {
    return useHasSession() ? <Component {...props} /> : null;
  };
}

export const DeferredMiniPlayer = whenIdle(
  dynamic(
    () => import("@/components/audio/mini-player").then((m) => m.MiniPlayer),
    { ssr: false }
  )
);

export const DeferredUploadFAB = membersOnly(
  dynamic(
    () => import("@/components/moments/upload-fab").then((m) => m.UploadFAB),
    { ssr: false }
  )
);

export const DeferredUploadNotifications = membersOnly(
  dynamic(
    () => import("@/components/moments/upload-notifications").then((m) => m.UploadNotifications),
    { ssr: false }
  )
);

// For every visitor, not members only: besides prompting members, its push
// hook is what registers the service worker (asset cache, installability).
export const DeferredNotificationPrompt = whenIdle(
  dynamic(
    () =>
      import("@/components/notification-prompt").then((m) => m.NotificationPrompt),
    { ssr: false }
  )
);

export const DeferredSwUpdateHandler = whenIdle(
  dynamic(
    () => import("@/components/sw-update-handler").then((m) => m.SwUpdateHandler),
    { ssr: false }
  )
);

export const DeferredAppFreshnessHandler = whenIdle(
  dynamic(
    () =>
      import("@/components/app-freshness-handler").then(
        (m) => m.AppFreshnessHandler
      ),
    { ssr: false }
  )
);

// Not idle-gated: Chrome announces installability once per page load, and the
// banner's hook has to be listening when it does.
export const DeferredInstallAppBanner = dynamic(
  () => import("@/components/pwa").then((m) => m.InstallAppBanner),
  { ssr: false }
);

export const DeferredHeartbeat = membersOnly(
  dynamic(
    () => import("@/components/heartbeat").then((m) => m.Heartbeat),
    { ssr: false }
  )
);

const PerformanceMonitor = dynamic(
  () =>
    import("@/components/performance-monitor").then((m) => m.PerformanceMonitor),
  { ssr: false }
);

/** Console-only (see logMetric), so production never downloads web-vitals for it. */
export function DeferredPerformanceMonitor() {
  return process.env.NODE_ENV === "development" ? <PerformanceMonitor /> : null;
}

export const DeferredBadgeClearer = whenIdle(
  dynamic(
    () => import("@/components/badge-clearer").then((m) => m.BadgeClearer),
    { ssr: false }
  )
);

export const DeferredLocaleMismatchBanner = whenIdle(
  dynamic(
    () =>
      import("@/components/locale-mismatch-banner").then(
        (m) => m.LocaleMismatchBanner
      ),
    { ssr: false }
  )
);

export const DeferredIosViewportAnchor = dynamic(
  () =>
    import("@/components/ios-viewport-anchor").then((m) => m.IosViewportAnchor),
  { ssr: false }
);

export const DeferredGodModeIndicator = membersOnly(
  dynamic(
    () =>
      import("@/components/god-mode-indicator").then(
        (m) => m.GodModeIndicatorWrapper
      ),
    { ssr: false }
  )
);
