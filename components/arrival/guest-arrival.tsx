"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";
import { safeReturnPath } from "@/lib/auth/continuation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ArrivalContext, ArrivalReceipt } from "@/lib/arrival/types";
import { ArrivalMenu, cartLines, type ArrivalQuantities } from "./arrival-menu";
import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";
import { ArrivalOrderView, ArrivalReceiptView } from "./arrival-receipt";
import { SaveAccountCard } from "./save-account-card";
import { StaffDeskEntry } from "./staff-desk-entry";
import { EventPractice } from "@/components/practice/event-practice";
import { hasPracticeTables } from "@/lib/practice/events";
import { QuickLanguage, quickLanguageChoices, type QuickSpeaks } from "./quick-language";
import { completeLanguageChoices, emptyLanguageChoices, type LanguageChoices } from "@/lib/arrival/legacy-languages";

import { LanguageSetup } from "./language-setup";
import { DEFAULT_LANGUAGE_PREFERENCES, languagePreferencesSchema, type LanguagePreferences } from "@/lib/arrival/languages";
import { legacyLanguageChoices } from "@/lib/arrival/language-compat";
import { SponsoredCart, sponsoredItemId } from "./sponsored-cart";
import { DrinkMenuSheet, canChooseFreeDrink, reservationQuantities } from "./drink-menu-sheet";
import { readSelection } from "@/lib/menu/options";
import { ExistingDrinkOffer } from "./existing-drink-offer";

/** The door QR adds a key that proves the guest is at the venue. Never read it during render. */
function doorKeyFromUrl() {
  const value = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("door");
  return value && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : null;
}

export function GuestArrival({ slug }: { slug: string }) {
  const t = useTranslations("arrival");
  const locale = useLocale();
  const ganeya = isGaneyaLaunchOffer(slug);
  const endpoint = `/api/events/${encodeURIComponent(slug)}/arrival?locale=${encodeURIComponent(locale)}`;
  const [context, setContext] = useState<ArrivalContext | null>(null);
  const [receipt, setReceipt] = useState<ArrivalReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [stale, setStale] = useState(false);
  const [step, setStep] = useState(0);
  const [preferences, setPreferences] = useState<LanguagePreferences>(DEFAULT_LANGUAGE_PREFERENCES);
  const [showDrinkMenu, setShowDrinkMenu] = useState(true);
  const [selectedSponsored, setSelectedSponsored] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [languages, setLanguages] = useState<LanguageChoices>(emptyLanguageChoices);
  const [speaks, setSpeaks] = useState<QuickSpeaks | null>(null);
  const initialized = useRef(false);
  const [quantities, setQuantities] = useState<ArrivalQuantities>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<{ body: string; id: string } | null>(null);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasReceipt = receipt !== null;
  const receiptRevision = useRef(0);
  const savedReceipt = useRef<ArrivalReceipt | null>(null);
  const receiptIdentity = useRef<string | null | undefined>(undefined);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const revision = receiptRevision.current;
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal });
      if (!response.ok) throw new Error("arrival_unavailable");
      const data: ArrivalContext = await response.json();
      if (signal?.aborted || revision !== receiptRevision.current) return;
      setContext(data);
      // A stale/missing lookup must never send someone back through check-in.
      if (receiptIdentity.current !== data.viewerId) {
        savedReceipt.current = null; initialized.current = false;
        setNickname(data.profile?.name || ""); setStep(0);
        setPreferences(DEFAULT_LANGUAGE_PREFERENCES); setLanguages(emptyLanguageChoices); setSpeaks(null);
      }
      receiptIdentity.current = data.viewerId;
      if (data.receipt) savedReceipt.current = data.receipt;
      setReceipt(savedReceipt.current);
      setNickname(current => current || data.profile?.name || "");
      if (!initialized.current) {
        initialized.current = true;
        // Someone who registered earlier and now scans the door QR confirms they
        // are present. Best effort: the receipt stays usable if this fails.
        const doorKey = data.receipt ? doorKeyFromUrl() : null;
        if (doorKey) void fetch(`/api/events/${encodeURIComponent(slug)}/arrival/door`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ doorKey }),
        }).catch(() => undefined);
        if (data.preferences) {
          setLanguages(data.preferences);
          if (data.profile?.name?.trim()) setStep(1);
        }
        if (data.profile) {
          const savedResponse = await fetch("/api/arrival/languages", { cache: "no-store", signal });
          if (savedResponse.ok) {
            const saved: { preferences: LanguagePreferences | null } = await savedResponse.json();
            if (signal?.aborted) return;
            if (saved.preferences) {
              setPreferences(saved.preferences);
              setLanguages(legacyLanguageChoices(saved.preferences));
              if (data.profile.name?.trim()) setStep(1);
            }
          }
        }
      }
      setLoadError(false);
      setStale(!data.receipt && savedReceipt.current !== null);
      return data;
    } catch {
      if (signal?.aborted) return;
      setLoadError(true);
      setStale(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [endpoint, slug]);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (!hasReceipt) return;
    const controller = new AbortController();
    const resume = () => { if (!document.hidden) void refresh(controller.signal); };
    const timer = window.setInterval(resume, 10000);
    window.addEventListener("focus", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => { window.clearInterval(timer); controller.abort(); window.removeEventListener("focus", resume); window.removeEventListener("pageshow", resume); window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", resume); };
  }, [hasReceipt, refresh]);

  useEffect(() => { if (!loading) heading.current?.focus(); }, [step, loading]);

  const submit = async (withOrder: boolean, fromDrinkSheet = false) => {
    // A walk-in answers one question; an account reuses its saved language profile.
    const choices = context?.profile ? languages : speaks ? quickLanguageChoices(speaks) : emptyLanguageChoices;
    if (submitting.current || !context || !nickname.trim() || !completeLanguageChoices(choices)) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    const orderQuantities = fromDrinkSheet && context.sponsorEligibility?.eligible ? reservationQuantities(quantities, selectedSponsored) : quantities;
    const doorKey = doorKeyFromUrl();
    const body = JSON.stringify({
      nickname: nickname.trim(), ...choices, ...(doorKey ? { doorKey } : {}),
      sponsoredItemId: withOrder && context.profile && context.rsvpStatus === "going" && context.sponsorEligibility?.eligible === true ? sponsoredItemId(context.menu, orderQuantities, context.event.sponsorship?.eligibleItemIds || [], selectedSponsored) || undefined : undefined,
      items: withOrder ? cartLines(context.menu, orderQuantities) : [], note: withOrder ? note.trim() : "",
    });
    if (request.current?.body !== body) request.current = { body, id: crypto.randomUUID() };
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...JSON.parse(body), requestId: request.current.id }),
      });
      if (!response.ok) {
        const failure: { error?: string; code?: string } = await response.json().catch(() => ({}));
        const code = failure.code || failure.error || "";
        if (/sold.?out|item_unavailable|invalid_items/.test(code)) {
          setError("errorSoldOut");
          await refresh();
        } else if (/existing_order/.test(code)) {
          const updated = await refresh();
          setError(updated?.priorOrder || updated?.receipt ? null : "errorGeneric");
        } else if (/event_not_open|preorder_disabled/.test(code)) setError("errorClosed");
        else setError("errorGeneric");
        return;
      }
      const result: ArrivalReceipt = await response.json();
      receiptRevision.current++;
      savedReceipt.current = result;
      receiptIdentity.current = context.viewerId;
      setReceipt(result);
      window.dispatchEvent(new Event("dalat:arrival-change"));
      setStale(false);
    } catch {
      // Keep the same request ID and choices: a lost response must not duplicate an order.
      setError("errorGeneric");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  // Ganeya door recovery is a separate transaction: a failed order cannot undo check-in.
  const reserveAfterArrival = async () => {
    if (!context || !receipt || submitting.current) return;
    submitting.current = true; setBusy(true); setError(null);
    const freeDrink = canChooseFreeDrink(context) && !receipt.order?.sponsor_item_id ? selectedSponsored : null;
    const payload = {
      items: cartLines(context.menu, reservationQuantities(quantities, freeDrink)),
      note: note.trim(),
      sponsoredItemId: freeDrink ? readSelection(freeDrink).item_id : undefined,
      addItems: receipt.order && ["pending", "confirmed"].includes(receipt.order.status) ? true : undefined,
    };
    const body = JSON.stringify(payload);
    if (request.current?.body !== body) request.current = { body, id: crypto.randomUUID() };
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(slug)}/arrival/reserve`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, requestId: request.current.id }),
      });
      if (!response.ok) throw new Error("reserve");
      const result = await response.json();
      if (!result.order) throw new Error("reserve");
      receiptRevision.current++;
      const updated = { ...receipt, order: result.order };
      savedReceipt.current = updated; setReceipt(updated);
      if (result.order.sponsor_item_id && context.sponsorEligibility)
        setContext({ ...context, sponsorEligibility: { ...context.sponsorEligibility, eligible: false, claimed: true } });
      setShowDrinkMenu(false); setQuantities({}); setSelectedSponsored(null); setNote("");
      request.current = null;
      window.dispatchEvent(new Event("dalat:arrival-change"));
    } catch { setError("errorGeneric"); }
    finally { submitting.current = false; setBusy(false); }
  };
  const menu = context?.event.orderingEnabled ? context.menu : [];
  const needsDoorOrder = ganeya && context?.rsvpStatus === "going" && !!context.viewerId
    && !!receipt && menu.length > 0 && (!receipt.order ||
      (["pending", "confirmed"].includes(receipt.order.status) && !receipt.order.paid_at
        && !receipt.order.sponsor_item_id && canChooseFreeDrink(context)));

  const selectedItems = context?.priorOrder ? [] : cartLines(menu, quantities);
  // The printed door QR includes a presence key. Return to the exact scan
  // after authentication so the existing RSVP can confirm arrival.
  const returnTo = typeof window === "undefined"
    ? `/events/${slug}/arrive`
    : safeReturnPath(window.location.pathname + window.location.search + window.location.hash);

  const advance = async (event: FormEvent) => {
    event.preventDefault();
    if (!context?.profile) { void submit(selectedItems.length > 0); return; }
    if (!nickname.trim() || !languagePreferencesSchema.safeParse(preferences).success) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/arrival/languages", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(preferences),
      });
      if (!response.ok) throw new Error("preferences_failed");
      setLanguages(legacyLanguageChoices(preferences));
    } catch { setError("errorGeneric"); return; }
    finally { setBusy(false); }
    setStep(1);
  };

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-24 pt-3 text-foreground">
      <Link href={`/events/${slug}`} className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("backToEvent")}</Link>
      {context && <StaffDeskEntry slug={slug} />}
      {receipt && hasPracticeTables(slug) && <EventPractice slug={slug} />}
      {loading ? <p className="py-16 text-muted-foreground" role="status">{t("loading")}</p> : !context ? (
        <div className="space-y-4 py-12"><p role="alert">{t("loadError")}</p><Button className="scroll-mb-28 min-h-12" onClick={() => void refresh()}>{t("retry")}</Button></div>
      ) : receipt ? <><ArrivalReceiptView ganeya={isGaneyaLaunchOffer(slug)} receipt={receipt} stale={stale} onRefresh={() => void refresh()} />
        {needsDoorOrder && <>
          <Button className="min-h-12 w-full" onClick={() => { setError(null); setShowDrinkMenu(true); }}>{t("registration.chooseFromMenu")}</Button>
          <DrinkMenuSheet context={context} open={showDrinkMenu} onLater={() => { setShowDrinkMenu(false); setError(null); }}
            busy={busy} failed={!!error} quantities={quantities} onChange={setQuantities}
            selected={selectedSponsored} onSelect={setSelectedSponsored} note={note} onNoteChange={setNote}
            onReserve={() => void reserveAfterArrival()} addingToOrder={!!receipt.order} confirmLabel={t("registration.reserve")} />
        </>}{!receipt.participant.user_id && <SaveAccountCard next={returnTo} />}</> : !context.event.isOpen ? (
        <div className="space-y-4 py-12"><h1 className="text-2xl font-semibold">{context.event.title}</h1><time dateTime={context.event.startsAt} className="block text-foreground">{new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(context.event.startsAt))}</time><p role="status" className="text-muted-foreground">{t("errorClosed")}</p><Button variant="outline" className="scroll-mb-28 min-h-12" onClick={() => void refresh()}>{t("refresh")}</Button></div>
      ) : (
        <>
          <header className="mb-5 mt-3">
            <p className="text-sm text-muted-foreground">{context.event.title}</p>
          </header>
          <h1 ref={heading} tabIndex={-1} className="mb-5 text-2xl font-semibold tracking-tight outline-none">{t(context.profile && step === 0 ? "languageTitle" : "checkIn")}</h1>
          {!context.profile && (
            <form onSubmit={advance} className="space-y-5">
              <Button asChild variant="outline" className="min-h-12 w-full whitespace-normal text-base">
                <Link href={`/auth/login?next=${encodeURIComponent(returnTo)}`}>{t("signInForRsvp")}</Link>
              </Button>
              <label className="block space-y-2"><span className="text-sm font-medium">{t("nickname")}</span><Input required maxLength={80} autoComplete="nickname" enterKeyHint="done" value={nickname} onChange={event => setNickname(event.target.value)} className="min-h-12 text-base md:text-base" /></label>
              <QuickLanguage value={speaks} onChange={setSpeaks} disabled={busy} />
              {/* Ordering is optional and never stands between a guest and their check-in. */}
              {menu.length > 0 && <details className="rounded-lg border border-border p-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium">{t("registration.chooseFromMenu")}</summary>
                <p className="mb-4 mt-2 text-sm text-muted-foreground">{t("menuHint")}</p>
                <ArrivalMenu sections={menu} quantities={quantities} onChange={setQuantities} note={note} onNoteChange={setNote} disabled={busy} />
              </details>}
              {error && <p className="text-sm text-destructive" role="alert">{t(error)}</p>}
              <Button type="submit" loading={busy} disabled={busy || !nickname.trim() || !speaks} className="event-join-action scroll-mb-28 min-h-12 w-full whitespace-normal text-base">{t(busy ? "submitting" : selectedItems.length > 0 ? "checkInAndOrder" : "checkIn")}</Button>
            </form>
          )}
          {context.profile && step === 0 && (
            <form onSubmit={advance} className="space-y-5">
              {!context.profile.name && <label className="block space-y-2"><span className="text-sm font-medium">{t("nickname")}</span><Input required maxLength={80} autoComplete="nickname" value={nickname} onChange={event => setNickname(event.target.value)} className="min-h-12 text-base" /></label>}
              <LanguageSetup value={preferences} onChange={setPreferences} disabled={busy} />
              {error && <p className="text-sm text-destructive" role="alert">{t(error)}</p>}
              <Button type="submit" loading={busy} disabled={busy || !nickname.trim() || !languagePreferencesSchema.safeParse(preferences).success} className="min-h-12 w-full text-base">{t("continue")}</Button>
            </form>
          )}
          {context.profile && step === 1 && (
            <div className="space-y-6">
              {context.profile && !ganeya && context.rsvpStatus === "going" && !context.priorOrder && menu.length > 0 && <DrinkMenuSheet context={context} open={showDrinkMenu} onLater={() => setShowDrinkMenu(false)} busy={busy} failed={!!error} quantities={quantities} onChange={setQuantities} selected={selectedSponsored} onSelect={setSelectedSponsored} note={note} onNoteChange={setNote} onReserve={() => void submit(true, true)} confirmLabel={t("checkInAndOrder")} />}
              {context.priorOrder ? <><ArrivalOrderView ganeya={isGaneyaLaunchOffer(slug)} order={context.priorOrder} />{!ganeya && context.rsvpStatus === "going" && <ExistingDrinkOffer eligible={context.sponsorEligibility?.eligible} event={context.event} order={context.priorOrder} onClaimed={order => setContext({ ...context, priorOrder: order })} />}</> : !(ganeya && context.rsvpStatus === "going") && menu.length > 0 && <details className="rounded-lg border border-border p-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium">{t(context.sponsorEligibility?.eligible ? "registration.chooseFreeDrink" : "registration.chooseFromMenu")}</summary>
                <p className="mb-4 mt-2 text-sm text-muted-foreground">{t("menuHint")}</p>
                <ArrivalMenu sections={menu} quantities={quantities} onChange={setQuantities} note={note} onNoteChange={setNote} disabled={busy} />
                {context.event.sponsorship && context.profile && context.rsvpStatus === "going" && context.sponsorEligibility?.eligible === true && <SponsoredCart sections={menu} quantities={quantities} eligible={context.event.sponsorship.eligibleItemIds} selected={selectedSponsored} onSelect={setSelectedSponsored} />}
              </details>}
              {error && <p className="text-sm text-destructive" role="alert">{t(error)}</p>}
              <Button type="button" loading={busy} disabled={busy} className="event-join-action scroll-mb-28 min-h-12 w-full whitespace-normal text-base" onClick={() => void submit(!(ganeya && context.rsvpStatus === "going") && selectedItems.length > 0)}>{t(busy ? "submitting" : selectedItems.length > 0 ? "checkInAndOrder" : "checkIn")}</Button>
              {!(ganeya && context.rsvpStatus === "going") && !context.priorOrder && menu.length > 0 && <Button type="button" variant="ghost" disabled={busy} className="scroll-mb-28 min-h-12 w-full" onClick={() => void submit(false)}>{t("orderWithStaff")}</Button>}
            </div>
          )}
          {context.profile && step > 0 && <Button type="button" variant="ghost" disabled={busy} className="mt-5 min-h-11" onClick={() => { setStep(current => current - 1); setError(null); }}><ArrowLeft aria-hidden="true" />{t("editLanguages")}</Button>}
          {loadError && <p className="mt-4 text-sm text-muted-foreground" role="status">{t("refreshFailed")}</p>}
        </>
      )}
    </div>
  );
}
