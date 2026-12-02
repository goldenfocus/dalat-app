import { useTranslations } from "next-intl";

export function GaneyaOfferNotice() {
  const t = useTranslations("arrival.registration");
  return <div className="space-y-1 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
    <p className="font-semibold">{t("ganeyaFreeSet")}</p>
    <p>{t("ganeyaFreeSetAtVenue")}</p>
  </div>;
}
