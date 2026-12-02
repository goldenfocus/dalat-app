import { useTranslations } from "next-intl";

export function GaneyaOfferNotice({ confirmed = false, amount }: { confirmed?: boolean; amount?: string } = {}) {
  const t = useTranslations("arrival.registration");
  return <div className="space-y-1 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
    <div className="flex items-baseline justify-between gap-3 font-semibold">
      <p>{t(confirmed ? "ganeyaYourFreeSet" : "ganeyaFreeSet")}</p>
      {amount && <span className="shrink-0 tabular-nums text-primary">{amount}</span>}
    </div>
    <p>{t(confirmed ? "ganeyaClaimAtVenue" : "ganeyaFreeSetAtVenue")}</p>
  </div>;
}
