"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { HostArrivals } from "./host-arrivals";
import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";
import { HostOrders } from "./host-orders";
import { HostTeam } from "./host-team";
import { DrinkOfferSettings } from "./drink-offer-settings";
import { SponsorLedger } from "./sponsor-ledger";
import { HostTabs } from "@/components/practice/host-tabs";
import { EventPractice } from "@/components/practice/event-practice";
import { isPracticeEvent } from "@/lib/practice/events";
import type { HostData } from "./host-types";

type Tab = "tables" | "arrivals" | "orders" | "sponsor" | "team";

export function HostWorkspace({ slug, initialTab = "arrivals" }: { slug: string; initialTab?: Tab }) {
  const t = useTranslations("arrival");
  const locale = useLocale();
  const game = useTranslations("eventPractice");
  const languageExchange = isPracticeEvent(slug);
  const [data, setData] = useState<HostData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>(initialTab);
  const sequence = useRef(0);
  const pendingLoad = useRef<Promise<void> | null>(null);
  const endpoint = `/api/events/${encodeURIComponent(slug)}/arrival/staff`;

  const load = useCallback((): Promise<void> => {
    if (pendingLoad.current) return pendingLoad.current;
    const task = (async () => {
      const current = ++sequence.current;
      setRefreshing(true);
      try {
        const response = await fetch(`${endpoint}?locale=${encodeURIComponent(locale)}`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
        if (current !== sequence.current) return;
        if (response.status === 401) {
          window.location.assign(`/auth/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
          return;
        }
        if (response.status === 403) { setForbidden(true); return; }
        if (!response.ok) throw new Error("load");
        const result = await response.json() as HostData;
        if (current !== sequence.current) return;
        setData(result);
        setError(null);
        setLastUpdated(new Date());
      } catch {
        if (current === sequence.current) setError(t("hostLoadError"));
      } finally {
        if (current === sequence.current) setRefreshing(false);
      }
    })();
    pendingLoad.current = task;
    void task.finally(() => { if (pendingLoad.current === task) pendingLoad.current = null; });
    return task;
  }, [endpoint, locale, t]);

  const reload = useCallback(async () => {
    await pendingLoad.current;
    await load();
  }, [load]);

  useEffect(() => {
    void load();
    const resume = () => { if (!document.hidden) void load(); };
    const timer = window.setInterval(resume, 5000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", resume); window.removeEventListener("focus", resume); window.removeEventListener("online", resume); };
  }, [load]);

  const act = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!response.ok) {
        const failure = body.action === "addCoHost" ? await response.json().catch(() => null) as { code?: string } | null : null;
        const message = t(failure?.code === "user_not_found" ? "hostCoHostNotFound"
          : response.status === 409 ? "hostConflict" : "hostSaveError");
        await reload();
        setError(message);
        return false;
      }
      await reload();
      return true;
    } catch { setError(t("hostSaveError")); return false; }
    finally { setBusy(false); }
  };

  const guestPath = `${locale === "en" ? "" : `/${locale}`}/events/${encodeURIComponent(slug)}/arrive`;
  const tabs: Tab[] = data ? [
    ...(data.access.canWelcome ? ["arrivals" as const] : []),
    ...(languageExchange && (data.access.canWelcome || data.access.canManage) ? ["tables" as const] : []),
    ...(data.access.canOrder ? ["orders" as const] : []),
    ...(data.access.canManage && data.sponsorAccounting ? ["sponsor" as const] : []),
    ...(data.access.canManage ? ["team" as const] : []),
  ] : [];
  const visibleTab = tabs.includes(tab) ? tab : tabs[0];

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-6 sm:px-6">
      <Link href={`/events/${slug}`} className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" />{t("backToEvent")}
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">{t("staffDesk")}</h1>
      {data && <p className="mt-2 text-muted-foreground">{data.event.title}{data.event.venueName ? ` · ${data.event.venueName}` : ""}</p>}
      {forbidden ? <section className="mt-8 border-l-2 border-destructive p-4"><h2 className="font-semibold">{t("hostForbidden")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("hostAskAccess")}</p></section> : <>
        <div className="my-5 flex flex-wrap items-center justify-between gap-2 border-y py-2">
          <p className="text-xs text-muted-foreground" role="status">{lastUpdated ? t("hostUpdated", { time: lastUpdated.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) }) : t("loading")}</p>
          <button type="button" className="flex min-h-11 items-center gap-2 px-3 text-sm" onClick={() => void reload()} disabled={refreshing}>
            <RefreshCw aria-hidden className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />{t("refresh")}
          </button>
        </div>
        {error && <p role="alert" className="mb-4 border-l-2 border-destructive bg-destructive/5 p-3 text-sm">{error}</p>}
        {data && <>
          <HostTabs value={visibleTab} onChange={setTab} label={t("hostTabs")} items={tabs.map(value=>({value,label:value === "tables" ? game("tablesTab") : value === "arrivals" ? game("checkInTab") : value === "sponsor" && data.event.sponsorship ? data.event.sponsorship.sponsorName : t(`host${value === "orders" ? "Orders" : value === "sponsor" ? "Sponsor" : "Team"}`)}))}>
          {visibleTab === "tables" && <EventPractice slug={slug} />}
          {visibleTab === "arrivals" && data.access.canWelcome && <HostArrivals data={data} slug={slug} guestPath={guestPath} busy={busy} onSaved={reload} />}
          {visibleTab === "orders" && data.access.canOrder && <HostOrders ganeya={isGaneyaLaunchOffer(slug)} orders={data.orders} busy={busy} act={act} />}
          {visibleTab === "sponsor" && data.access.canManage && <>{data.event.sponsorship && <details className="mb-6"><summary className="cursor-pointer py-3 font-medium">{t("registration.editOffer")}</summary><DrinkOfferSettings key={`${data.event.sponsorship.rsvpLimit}:${data.event.sponsorship.eligibleItemIds.join(",")}`} slug={slug} limit={data.event.sponsorship.rsvpLimit ?? 100} itemIds={data.event.sponsorship.eligibleItemIds} menu={data.menu} onSaved={reload} /></details>}<SponsorLedger data={data} busy={busy} act={act} /></>}
          {visibleTab === "team" && data.access.canManage && <HostTeam staff={data.staff} busy={busy} act={act} />}
          </HostTabs>
        </>}
      </>}
    </main>
  );
}
