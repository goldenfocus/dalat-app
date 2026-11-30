"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DEFAULT_LANGUAGE_PREFERENCES, languagePreferencesSchema, type LanguagePreferences } from "@/lib/arrival/languages";
import { LanguageSetup } from "./language-setup";

/** Collect preferences before RSVP, without creating an arrival or an order. */
export function useRsvpLanguages(slug?: string) {
  const t = useTranslations("arrival");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [value, setValue] = useState<LanguagePreferences>(() => locale.split("-")[0] === "vi"
    ? { ...DEFAULT_LANGUAGE_PREFERENCES, learning: { language: "en", level: "new" } }
    : DEFAULT_LANGUAGE_PREFERENCES);
  const pending = useRef(false);
  const continuation = useRef<() => Promise<unknown>>(async () => {});
  const endpoint = "/api/arrival/languages";
  async function completeRsvp() {
    await continuation.current();
    // Plan through the same authenticated API the guest immediately reads.
    if (/^language-exchange-social-house-z8oc-\d{8}$/.test(slug!)) await fetch(`/api/events/${encodeURIComponent(slug!)}/practice`, { cache: "no-store" });
    window.dispatchEvent(new Event("dalat:rsvp-change"));
  }

  async function beforeRsvp(proceed: () => Promise<unknown>) {
    if (!slug) { await proceed(); return; }
    if (pending.current) return;
    pending.current = true;
    continuation.current = proceed;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) throw new Error("preferences_unavailable");
      const result = await response.json();
      const saved = languagePreferencesSchema.safeParse(result.preferences);
      if (saved.success) {
        setValue(saved.data);
        await completeRsvp();
      } else {
        setOpen(true);
      }
    } catch { setError(true); setOpen(true); }
    finally { setBusy(false); pending.current = false; }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current || !languagePreferencesSchema.safeParse(value).success) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(endpoint, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
      if (!response.ok) throw new Error("preferences_not_saved");
      setOpen(false);
      await completeRsvp();
    } catch { setError(true); setOpen(true); }
    finally { setBusy(false); pending.current = false; }
  }

  const languageSheet = slug ? <Sheet open={open} onOpenChange={next => { if (!busy) setOpen(next); }}>
    <SheetContent side="bottom" className="mx-auto flex max-h-[90dvh] max-w-lg flex-col gap-0 overflow-hidden rounded-t-xl p-0">
      <SheetHeader className="shrink-0 border-b px-5 py-4 text-left">
        <SheetTitle className="pr-7 text-xl">{t("languageTitle")}</SheetTitle>
      </SheetHeader>
      <form onSubmit={save} className="flex min-h-0 flex-col">
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          <LanguageSetup value={value} onChange={setValue} disabled={busy} />
        </div>
        <div className="shrink-0 space-y-2 border-t bg-background px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          {error && <p role="alert" className="text-sm text-destructive">{t("errorGeneric")}</p>}
          <Button type="submit" loading={busy} disabled={busy || !languagePreferencesSchema.safeParse(value).success} className="min-h-12 w-full">{t("confirmRsvp")}</Button>
        </div>
      </form>
    </SheetContent>
  </Sheet> : null;
  return { beforeRsvp, languageSheet, languagePending: busy };
}
