"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { safeReturnPath } from "@/lib/auth/continuation";
import { BROWSER_DISPLAY_NAMES, type InAppBrowserType } from "@/lib/hooks/use-in-app-browser";

export function BrowserHandoff({ browserType, isIOS, handoffPath }: {
  browserType: InAppBrowserType;
  isIOS: boolean;
  handoffPath?: string;
}) {
  const t = useTranslations("auth.inAppBrowser");
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");
  const appName = browserType && browserType !== "webview" ? BROWSER_DISPLAY_NAMES[browserType] : t("thisApp");

  async function copyLink() {
    const url = handoffPath
      ? new URL(safeReturnPath(handoffPath), window.location.origin).href
      : window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setManualLink("");
    } catch {
      setCopied(false);
      setManualLink(url);
    }
  }

  return (
    <details className="border-t pt-3 text-sm">
      <summary className="min-h-11 cursor-pointer py-3">{t("browserChoice")}</summary>
      <p className="text-muted-foreground">{t(isIOS ? "iosHint" : "androidHint", { appName })}</p>
      <Button type="button" variant="outline" className="mt-3 min-h-11" onClick={copyLink}>
        <span aria-live="polite">{t(copied ? "linkCopied" : "copyLink")}</span>
      </Button>
      {manualLink && (
        <label className="mt-3 block space-y-2">
          <span>{t("manualCopy")}</span>
          <Input readOnly value={manualLink} onFocus={(event) => event.target.select()} />
        </label>
      )}
    </details>
  );
}
