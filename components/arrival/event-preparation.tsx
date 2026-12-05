"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { ArrowLeft, Check } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { useViewer } from "@/lib/hooks/use-viewer";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { LanguageSetup } from "./language-setup";
import { DEFAULT_LANGUAGE_PREFERENCES, languagePreferencesSchema, type LanguagePreferences } from "@/lib/arrival/languages";
import type { ArrivalContext, ArrivalOrder } from "@/lib/arrival/types";
import { readSelection } from "@/lib/menu/options";
import { cartLines, type ArrivalQuantities } from "./arrival-menu";
import { ArrivalOrderView } from "./arrival-receipt";
import { DrinkMenuSheet, canChooseFreeDrink, reservationQuantities } from "./drink-menu-sheet";
import { EventPractice } from "@/components/practice/event-practice";
import { ExistingDrinkOffer } from "./existing-drink-offer";
import { formatVnd } from "@/lib/menu/format";
import { hasGaneyaFreeSet, isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";
import { GaneyaOfferNotice } from "./ganeya-offer-notice";

type PreparationContext = ArrivalContext & { rsvpStatus?: string | null };
export function EventPreparation({ slug }: { slug: string }) {
  const t = useTranslations("arrival.registration");
  const common = useTranslations("arrival");
  const locale = useLocale();
  const ganeya = isGaneyaLaunchOffer(slug);
  const { profile } = useViewer();
  const [context, setContext] = useState<PreparationContext | null>(null);
  const [preferences, setPreferences] = useState<LanguagePreferences>(DEFAULT_LANGUAGE_PREFERENCES);
  const [step, setStep] = useState<"languages" | "menu" | "drink" | "done">("languages");
  const [order, setOrder] = useState<ArrivalOrder | null>(null);
  const [quantities, setQuantities] = useState<ArrivalQuantities>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const pending = useRef<{ body: string; id: string } | null>(null);
  const endpoint = `/api/events/${encodeURIComponent(slug)}/arrival`;

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetch(`${endpoint}?locale=${locale}`, { cache: "no-store", signal: controller.signal }).then(async response => { if (!response.ok) throw new Error("load"); return response.json() as Promise<PreparationContext>; }),
      fetch("/api/arrival/languages", { cache: "no-store", signal: controller.signal }).then(async response => { if (!response.ok) throw new Error("load"); return response.json() as Promise<{ preferences: LanguagePreferences | null }>; }),
    ]).then(([data, saved]) => {
      if (controller.signal.aborted) return;
      setContext(data); setOrder(data.receipt?.order || data.priorOrder || null);
      if (saved.preferences) {
        setPreferences(saved.preferences);
        setStep(ganeya || data.receipt?.order || data.priorOrder ? "done" : "menu");
      }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [endpoint, ganeya, locale]);

  const saveLanguages = async () => {
    if (lock.current || !languagePreferencesSchema.safeParse(preferences).success) return;
    lock.current = true; setBusy(true); setFailed(false);
    try {
      const response = await fetch("/api/arrival/languages", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(preferences) });
      if (!response.ok) throw new Error("save");
      setStep(ganeya || order ? "done" : "menu");
    } catch { setFailed(true); }
    finally { setBusy(false); lock.current = false; }
  };
  const reserve = async () => {
    if (lock.current || !context) return;
    lock.current = true; setBusy(true); setFailed(false);
    const changingDrink = ganeya && step === "drink" && Boolean(order?.sponsor_item_id);
    const freeDrink = (!ganeya || step === "drink") && canChooseFreeDrink(context) ? selected : null;
    const payload = changingDrink ? { itemId: selected } : {
      items: cartLines(context.menu, reservationQuantities(step === "drink" ? {} : quantities, freeDrink)),
      note: step === "drink" ? "" : note,
      sponsoredItemId: freeDrink ? readSelection(freeDrink).item_id : undefined,
      addItems: ganeya && order && ["pending", "confirmed"].includes(order.status) ? true : undefined,
    };
    const body = JSON.stringify(payload);
    if (pending.current?.body !== body) pending.current = { body, id: crypto.randomUUID() };
    try {
      const response = await fetch(`${endpoint}/reserve`, { method: changingDrink ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, requestId: pending.current.id }) });
      if (!response.ok) throw new Error("reserve");
      const data: { order: ArrivalOrder } = await response.json();
      if (data.order.sponsor_item_id && context.sponsorEligibility) {
        setContext({ ...context, sponsorEligibility: { ...context.sponsorEligibility, eligible: false, claimed: true } });
      }
      pending.current = null;
      setQuantities({}); setSelected(null); setNote("");
      setOrder(data.order); setStep("done");
    } catch { setFailed(true); }
    finally { lock.current = false; setBusy(false); }
  };

  const ganeyaFreeSet = context ? hasGaneyaFreeSet(context) : false;
  const activeOrder = order && ["pending", "confirmed"].includes(order.status);
  const showingSummary = step === "done" || ganeya && step !== "languages";
  const reservedDrinkId = order?.status !== "cancelled" ? order?.sponsor_item_id : null;
  const availableDrinks = context?.menu.flatMap(section => section.items).filter(item =>
    !item.is_sold_out && !item.option_groups?.length && item.price_vnd <= 50000
    && context.event.sponsorship?.eligibleItemIds.includes(item.id)) ?? [];
  const savedDrink = availableDrinks.find(item => item.id === reservedDrinkId)?.name
    ?? order?.items.find(line => line.menu_item_id === reservedDrinkId)?.name_snapshot;
  const canModifyOrder = !activeOrder || !order?.paid_at;
  const canEditDrink = !!context && availableDrinks.length > 0 && (reservedDrinkId
    ? order?.status === "pending" && !order.paid_at : canModifyOrder && canChooseFreeDrink(context));
  const defaultDrink = availableDrinks.find(item => item.id === "a747af4d-99d7-2451-933a-3ab5f161b6c7");
  const closeSheet = () => { setStep("done"); setFailed(false); setSelected(null); };
  const ganeyaOffer = ganeya ? <GaneyaOfferNotice confirmed={ganeyaFreeSet}
    amount={ganeyaFreeSet ? formatVnd(0, locale) : undefined}
    canChooseDrink={!!context && canChooseFreeDrink(context)}
    reservedDrink={context?.sponsorEligibility?.claimed} /> : null;

  return <main className="mx-auto max-w-xl px-4 pb-32 pt-5">
    {!showingSummary && <Link href={`/events/${slug}`} className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" aria-hidden />{common("backToEvent")}</Link>}
    <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">{showingSummary && <Check className="h-7 w-7 shrink-0 text-primary" aria-hidden />}{t(showingSummary ? "ready" : "prepare")}</h1>
    {context && <p className="mt-2 text-sm text-muted-foreground">{context.event.title}</p>}
    {context?.rsvpStatus === "going" && /^language-exchange-social-house-z8oc-\d{8}$/.test(slug) && <EventPractice slug={slug} />}
    {loading ? <p className="py-8" role="status">{common("loading")}</p> : !context ? <p className="py-8" role="alert">{common("loadError")}</p> : context.rsvpStatus !== "going" ? <section className="mt-8 space-y-4"><p>{t("rsvpFirst")}</p><Button asChild><Link href={`/events/${slug}`}>{common("backToEvent")}</Link></Button></section> : <>
      {!showingSummary && <div className="my-6 flex items-center gap-3 border-y py-4">
        {profile?.avatar_url && <Image src={profile.avatar_url} alt="" width={48} height={48} className="h-12 w-12 rounded-lg object-cover" />}
        <p className="font-semibold">{context.profile?.name || profile?.display_name || profile?.username}</p>
      </div>}
      {step === "languages" && <section className="space-y-6">{ganeyaOffer}<p className="text-muted-foreground">{t("intro")}</p><LanguageSetup value={preferences} onChange={setPreferences} disabled={busy} /><Button className="min-h-12 w-full" disabled={busy || !languagePreferencesSchema.safeParse(preferences).success} onClick={() => void saveLanguages()}>{common(busy ? "submitting" : "continue")}</Button></section>}
      {step === "menu" && <DrinkMenuSheet context={context} open onLater={closeSheet} busy={busy} failed={failed} quantities={quantities} onChange={setQuantities} selected={selected} onSelect={setSelected} note={note} onNoteChange={setNote} onReserve={() => void reserve()} addingToOrder={Boolean(ganeya && activeOrder)} paidOnly={ganeya} />}
      {step === "drink" && <Sheet open onOpenChange={open => { if (!open && !busy) closeSheet(); }}>
        <SheetContent side="bottom" className="mx-auto max-w-xl rounded-t-xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SheetHeader className="pr-8 text-left"><SheetTitle>{t("ganeyaChooseDrink")}</SheetTitle></SheetHeader>
          <select aria-label={t("ganeyaChooseDrink")} className="min-h-12 w-full rounded-md border bg-background px-3"
            value={selected ?? ""} disabled={busy} onChange={event => setSelected(event.target.value)}>
            {savedDrink && reservedDrinkId && !availableDrinks.some(item => item.id === reservedDrinkId) && <option value={reservedDrinkId} disabled>{savedDrink}</option>}
            {availableDrinks.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {failed && <p className="text-sm text-destructive" role="alert">{common("errorGeneric")}</p>}
          <Button className="min-h-12 w-full" loading={busy} disabled={busy || !selected || selected === reservedDrinkId}
            onClick={() => void reserve()}>{common("save")}</Button>
        </SheetContent>
      </Sheet>}
      {showingSummary && <section className="space-y-4 pt-6">
        {ganeyaFreeSet ? <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold">{t("ganeyaFreeOrder")}</h2>
            <span className="shrink-0 font-semibold tabular-nums text-primary">{formatVnd(0, locale)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1 text-sm">
              <p>{t(order?.ganeya_sushi_credit_vnd && order.items.some(item => item.menu_item_id === "1e31a6b1-a005-4a52-8c12-eea6cb6c490d") ? "ganeyaSushiUpgrade" : "ganeyaSushiSet")}</p>
              <p>{savedDrink || (context.sponsorEligibility?.claimed ? t("ganeyaDrinkReserved") : t("ganeyaDefaultDrink"))}</p>
            </div>
            {canEditDrink && <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => {
              setFailed(false); setSelected(reservedDrinkId || defaultDrink?.id || availableDrinks[0].id); setStep("drink");
            }}>{t("ganeyaEditDrink")}</Button>}
          </div>
        </div> : ganeyaOffer}
        {order && (!ganeya || (order.guest_due_vnd ?? order.total_vnd) > 0) && <ArrivalOrderView order={order} ganeya={ganeya} compact />}
        {order && !ganeya && <ExistingDrinkOffer eligible={context.sponsorEligibility?.eligible} event={context.event} order={order} onClaimed={setOrder} />}
        {(!order || ganeya && canModifyOrder) && <Button className="min-h-12 w-full" onClick={() => {
          setFailed(false); setStep("menu");
        }}>{t(ganeya ? "ganeyaPreorderExtras" : canChooseFreeDrink(context) ? "chooseFreeDrink" : "chooseFromMenu")}</Button>}
        <Button asChild variant={ganeya ? "outline" : "default"} className="min-h-12 w-full"><Link href={`/events/${slug}`}>{common("backToEvent")}</Link></Button>
        <Button variant="ghost" className="min-h-11" onClick={() => setStep("languages")}>{t("editLanguages")}</Button>
      </section>}
    </>}
    {failed && step !== "drink" && step !== "menu" && <p className="mt-4 text-destructive" role="alert">{common("errorGeneric")}</p>}
  </main>;
}
