import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/lib/i18n/routing";
import { GO_SHELL } from "@/lib/go/flag";
import { EventTile } from "@/components/go/event-tile";
import {
  GO_CATEGORY_KEYS,
  getGoEvents,
  matchesCategory,
  parseGoCategory,
} from "@/lib/go/catalog";
import { tileText } from "@/lib/go/tile-text";
import type { Locale } from "@/lib/i18n/routing";

export const revalidate = 60;

export default async function GoCategories({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const [{ locale }, { c }] = await Promise.all([params, searchParams]);
  if (!GO_SHELL) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("go");
  const category = parseGoCategory(c);

  const all = await getGoEvents();
  const events = all.filter((e) => matchesCategory(e, category));
  const strings = { join: t("join"), free: t("free"), live: t("live") };
  const texts = await Promise.all(events.map((e) => tileText(e, locale, strings)));

  return (
    <div className="min-h-[calc(100dvh-7rem)] bg-[#f4f4f4] text-neutral-900 [color-scheme:light]">
      <div className="flex items-start">
        <nav aria-label={t("tabs.events")} className="sticky top-[calc(3rem+env(safe-area-inset-top))] w-[84px] shrink-0 self-start bg-white">
          <ul>
            {GO_CATEGORY_KEYS.map((key) => {
              const active = key === category;
              return (
                <li key={key}>
                  <Link
                    href={key === "all" ? "/go/categories" : `/go/categories?c=${key}`}
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-14 items-center justify-center border-l-4 px-1.5 py-2 text-center text-[12px] leading-tight ${
                      active
                        ? "border-[#d71920] bg-[#fff1f1] font-bold text-[#d71920]"
                        : "border-transparent text-neutral-600"
                    }`}
                  >
                    {t(`cats.${key}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className="min-w-0 flex-1 p-2.5">
          {events.length === 0 ? (
            <p className="p-6 text-center text-[14px] text-neutral-500">{t("empty")}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {events.map((e, i) => (
                <EventTile key={e.id} event={e} text={texts[i]} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
