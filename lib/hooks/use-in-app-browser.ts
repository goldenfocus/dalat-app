"use client";

import { useSyncExternalStore } from "react";

export type InAppBrowserType =
  | "facebook"
  | "messenger"
  | "instagram"
  | "zalo"
  | "line"
  | "tiktok"
  | "twitter"
  | "snapchat"
  | "linkedin"
  | "pinterest"
  | "wechat"
  | "webview"
  | null;

interface UseInAppBrowserReturn {
  isInAppBrowser: boolean;
  browserType: InAppBrowserType;
  isIOS: boolean;
  ready: boolean;
}

// User-agent patterns for in-app browsers
// Order matters - more specific patterns should come first
const IN_APP_BROWSER_PATTERNS: Array<{
  pattern: RegExp;
  type: InAppBrowserType;
}> = [
  // Facebook family (most common for this use case)
  { pattern: /FBAN|FBAV|FB_IAB|FB4A|FBIOS/i, type: "facebook" },
  { pattern: /\[FB/i, type: "facebook" },
  { pattern: /Messenger/i, type: "messenger" },
  { pattern: /Instagram/i, type: "instagram" },

  // Asian messaging apps (popular in Vietnam)
  { pattern: /Zalo/i, type: "zalo" },
  { pattern: /Line\//i, type: "line" },
  { pattern: /MicroMessenger|WeChat/i, type: "wechat" },

  // Other social apps
  { pattern: /Twitter/i, type: "twitter" },
  { pattern: /BytedanceWebview|TikTok/i, type: "tiktok" },
  { pattern: /Snapchat/i, type: "snapchat" },
  { pattern: /LinkedIn/i, type: "linkedin" },
  { pattern: /Pinterest/i, type: "pinterest" },

  // Generic WebView detection (Android) - check last
  { pattern: /; wv\)/i, type: "webview" },
  // iOS WebView: has AppleWebKit and Mobile but NOT Safari
  { pattern: /AppleWebKit.*Mobile(?!.*Safari)/i, type: "webview" },
];

function detectInAppBrowser(userAgent: string): InAppBrowserType {
  for (const { pattern, type } of IN_APP_BROWSER_PATTERNS) {
    if (pattern.test(userAgent)) {
      return type;
    }
  }

  return null;
}

// The host browser is fixed for the lifetime of this document. Wait for
// hydration before showing a provider that might be blocked in its webview.
const subscribe = () => () => {};
export function useInAppBrowser(): UseInAppBrowserReturn {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  if (!ready) return { ready, browserType: null, isInAppBrowser: false, isIOS: false };

  const installed = (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.("(display-mode: standalone)")?.matches;
  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const browserType = installed ? null : detectInAppBrowser(navigator.userAgent);
  return { ready, browserType, isIOS, isInAppBrowser: browserType !== null };
}

// Export app names for UI display
export const BROWSER_DISPLAY_NAMES: Record<
  NonNullable<InAppBrowserType>,
  string
> = {
  facebook: "Facebook",
  messenger: "Messenger",
  instagram: "Instagram",
  zalo: "Zalo",
  line: "LINE",
  tiktok: "TikTok",
  twitter: "Twitter",
  snapchat: "Snapchat",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  wechat: "WeChat",
  webview: "app",
};
