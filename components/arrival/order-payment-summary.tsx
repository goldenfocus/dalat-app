"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatVnd } from "@/lib/menu/format";
import type { ArrivalOrder } from "@/lib/arrival/types";
import { DrinkSponsorLink } from "./drink-sponsor-link";

export function OrderPaymentSummary({ order, staff = false, compact = false, ganeya = false }: { order: ArrivalOrder; staff?: boolean; compact?: boolean; ganeya?: boolean }) {
  const t = useTranslations("arrival");
  const offer = useTranslations("arrival.registration");
  const locale = useLocale();
  const covered = order.sponsor_status !== "void" && (order.sponsored_vnd ?? 0) > 0;
  const drink = ganeya ? order.items.find(item => item.menu_item_id === order.sponsor_item_id) : undefined;
  return <div className="space-y-2 border-t pt-3 text-sm">
    {!compact && <p className="flex justify-between gap-3"><span>{t("total")}</span><span className="tabular-nums">{formatVnd(order.total_vnd, locale)}</span></p>}
    {covered && <>
      <p className="flex justify-between gap-3 text-primary">{ganeya ? (drink ? t("ganeyaCoveredDrink", { name: drink.name_snapshot }) : t("ganeyaComplimentaryDrink")) : <DrinkSponsorLink>{t("sponsorCovered")}</DrinkSponsorLink>}<span className="tabular-nums">−{formatVnd(order.sponsored_vnd ?? 0, locale)}</span></p>
      {!compact && (!ganeya || staff) && <p className="text-xs text-muted-foreground">{staff ? t("sponsorNoCollect") : <DrinkSponsorLink>{t("sponsorGuestCoveredHint")}</DrinkSponsorLink>}</p>}
    </>}
    {(order.ganeya_sushi_credit_vnd ?? 0) > 0 && order.status !== "cancelled" && <p className="flex justify-between gap-3 text-primary"><span>{offer("ganeyaSushiCredit")}</span><span className="tabular-nums">−{formatVnd(order.ganeya_sushi_credit_vnd ?? 0, locale)}</span></p>}
    <p className="flex justify-between gap-3 font-semibold"><span>{t("sponsorGuestDue")}</span><span className="tabular-nums">{formatVnd(order.guest_due_vnd ?? order.total_vnd, locale)}</span></p>
  </div>;
}
