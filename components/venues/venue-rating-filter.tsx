"use client";

import { useFormatter, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Star } from "lucide-react";
import { VENUE_RATING_THRESHOLDS } from "@/lib/venues/ratings";

export function VenueRatingFilter({ value }: { value: number | null }) {
  const t = useTranslations("venues");
  const format = useFormatter();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <div className="relative">
      <Star className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
      <select
        aria-label={t("rating.minimum")}
        className="min-h-11 rounded-lg border bg-background pl-9 pr-3 text-sm"
        value={value ?? ""}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams?.toString());
          if (event.target.value) params.set("stars", event.target.value);
          else params.delete("stars");
          router.push(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
        }}
      >
        <option value="">{t("rating.any")}</option>
        {VENUE_RATING_THRESHOLDS.map((stars) => (
          <option value={stars} key={stars}>{t("rating.threshold", { stars: format.number(stars) })}</option>
        ))}
      </select>
    </div>
  );
}
