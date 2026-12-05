"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { EmailInput } from "@/components/ui/email-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authContinuation, callbackUrl } from "@/lib/auth/continuation";
import { createClient } from "@/lib/supabase/client";

const pendingKey = "dalat-pending-email-code";
const resendDelayMs = 60_000;

// Returning from Mail can reload the webview. Remember the address for this
// tab and login journey, never the code or Supabase session.
function rememberPendingEmail(email: string | null, sentAt = Date.now()) {
  try {
    if (email) {
      sessionStorage.setItem(pendingKey, JSON.stringify({ email, path: location.pathname + location.search, sentAt }));
    } else {
      sessionStorage.removeItem(pendingKey);
    }
  } catch { /* Storage is optional in an embedded browser. */ }
}

export function EmailCodeForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState<{ email: string; until: number } | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(pendingKey) ?? "null");
      if (saved?.path === location.pathname + location.search &&
          typeof saved.email === "string" && Date.now() - saved.sentAt < 3_600_000) {
        if (Date.now() < saved.sentAt + resendDelayMs) {
          setCooldown({ email: saved.email, until: saved.sentAt + resendDelayMs });
        }
        setSentTo(saved.email);
        setEmail(saved.email);
      }
    } catch { /* A fresh form also works when storage is unavailable. */ }
  }, []);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(null), Math.max(0, cooldown.until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    const address = email.trim().toLowerCase();
    if (cooldown?.email === address && Date.now() < cooldown.until) {
      setSentTo(address);
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email: address,
        options: {
          data: { locale },
          emailRedirectTo: callbackUrl(window.location.origin, new URLSearchParams(window.location.search)),
        },
      });
      if (error) {
        setError(t(error.status === 429 ? "inAppBrowser.rateLimit" : "somethingWentWrong"));
        return;
      }
      setCode("");
      setSentTo(address);
      const sentAt = Date.now();
      setCooldown({ email: address, until: sentAt + resendDelayMs });
      rememberPendingEmail(address, sentAt);
      if (sentTo) setMessage(t("emailResent"));
    } catch {
      setError(t("somethingWentWrong"));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data, error } = await createClient().auth.verifyOtp({ email: sentTo, token: code.trim(), type: "email" });
      if (error || !data.session) {
        setError(t(error?.status === 429 ? "inAppBrowser.rateLimit" : "inAppBrowser.invalidCode"));
        return;
      }
      rememberPendingEmail(null);
      window.location.assign(authContinuation(new URLSearchParams(window.location.search)));
    } catch {
      setError(t("somethingWentWrong"));
    } finally {
      setBusy(false);
    }
  }

  function changeEmail() {
    setSentTo("");
    setCode("");
    setError("");
    setMessage("");
  }

  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault();
      if (!busy) void (sentTo ? verifyCode() : sendCode());
    }}>
      {sentTo ? (
        <div className="space-y-2">
          <p className="break-words text-sm" role="status">{t("inAppBrowser.enterCode", { email: sentTo })}</p>
          <Label htmlFor="embedded-email-code">{t("inAppBrowser.codeLabel")}</Label>
          <Input id="embedded-email-code" autoComplete="one-time-code" inputMode="numeric" type="text"
            pattern="[0-9]{6,10}" maxLength={10} required value={code} disabled={busy} className="h-12"
            onChange={(event) => setCode(event.target.value.replace(/\s/g, ""))} />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="embedded-email">{t("email")}</Label>
          <EmailInput id="embedded-email" className="h-12" autoComplete="email" autoCapitalize="none"
            required disabled={busy} value={email} placeholder={t("emailPlaceholder")}
            onChange={(event) => setEmail(event.target.value)} onBlur={(event) => setEmail(event.target.value)} />
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="text-sm">{message}</p>}
      <Button type="submit" disabled={busy} className="min-h-12 w-full text-base">
        {busy ? t("loading") : t(sentTo ? "inAppBrowser.verifyCode" : "inAppBrowser.sendCode")}
      </Button>
      {sentTo && (
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" variant="ghost" disabled={busy} onClick={changeEmail}>{t("inAppBrowser.changeEmail")}</Button>
          <Button type="button" variant="ghost" disabled={busy || cooldown?.email === sentTo} onClick={() => void sendCode()}>{t("inAppBrowser.sendAgain")}</Button>
        </div>
      )}
    </form>
  );
}
