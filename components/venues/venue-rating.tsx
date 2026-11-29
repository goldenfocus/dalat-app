"use client";

import { useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { createClient } from "@/lib/supabase/client";
import type { VenueRatingSummary } from "@/lib/venues/ratings";

export function VenueRating({
  venueId,
  slug,
  userId,
  initialStars,
  summary,
}: {
  venueId: string;
  slug: string;
  userId: string | null;
  initialStars: number | null;
  summary: VenueRatingSummary | null;
}) {
  const t = useTranslations("venues.rating");
  const format = useFormatter();
  const router = useRouter();
  const [stars, setStars] = useState(initialStars);
  const [message, setMessage] = useState<"saved" | "removed" | "failed" | null>(null);
  const [pending, startTransition] = useTransition();

  function save(value: number | null) {
    if (!userId || pending) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const table = createClient().from("venue_ratings");
        const { error } = value === null
          ? await table.delete().eq("venue_id", venueId).eq("user_id", userId)
          : await table.upsert({ venue_id: venueId, user_id: userId, stars: value });
        if (error) throw error;
        setStars(value);
        setMessage(value === null ? "removed" : "saved");
        router.refresh();
      } catch {
        setMessage("failed");
      }
    });
  }

  return (
    <section id="rating" className="mb-8 rounded-2xl border px-5 py-4" aria-labelledby="venue-rating-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="venue-rating-heading" className="font-semibold">{t("heading")}</h2>
        {summary && (
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Star className="h-4 w-4 fill-amber-400 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <strong className="text-foreground">{format.number(summary.average, { minimumFractionDigits: 1 })}</strong>
            {t("count", { count: summary.rating_count })}
          </p>
        )}
      </div>
      {userId ? (
        <>
          <div role="group" aria-label={t("rate")} className="flex flex-wrap items-center">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t("stars", { count: value })}
                aria-pressed={value === stars}
                disabled={pending}
                onClick={() => save(value)}
              >
                <Star className={value <= (stars ?? 0) ? "h-5 w-5 fill-amber-400 text-amber-600 dark:text-amber-400" : "h-5 w-5"} aria-hidden="true" />
              </button>
            ))}
            {stars != null && (
              <button type="button" disabled={pending} onClick={() => save(null)} className="min-h-11 px-2 text-sm text-muted-foreground underline">
                {t("remove")}
              </button>
            )}
          </div>
          <p role="status" className="text-sm text-muted-foreground">{message ? t(message) : null}</p>
        </>
      ) : (
        <Link href={`/auth/login?next=${encodeURIComponent(`/${slug}#rating`)}`} className="inline-flex min-h-11 items-center text-sm text-primary underline">
          {t("signIn")}
        </Link>
      )}
    </section>
  );
}
