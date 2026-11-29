import { getTranslations, setRequestLocale } from "next-intl/server";
import { MapPin } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { EventTile } from "@/components/go/event-tile";
import { GoSearch } from "@/components/go/go-search";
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
  setRequestLocale(locale);
  const t = await getTranslations("go");
  const nav = await getTranslations("nav");
  const rentals = await getTranslations("rentalsPilot");
  const category = parseGoCategory(c);

  const all = await getGoEvents();
  const events = all.filter((e) => matchesCategory(e, category));
  const strings = { join: t("join"), free: t("free"), live: t("live") };
  const texts = await Promise.all(events.map((e) => tileText(e, locale, strings)));

  return (
    <>
      <header className="sticky top-0 z-20 bg-[#d71920] px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="flex items-center justify-between">
          <h1 className="text-[17px] font-bold">{t("tabs.categories")}</h1>
          <Link href="/map" prefetch={false} aria-label={t("tabs.map")} className="grid size-9 place-items-center">
            <MapPin className="size-5" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-2">
          <GoSearch placeholder={t("search")} closeLabel={nav("closeMenu")} rentalsLabel={rentals("title")} />
        </div>
      </header>

      <div className="flex items-start">
        <nav aria-label={t("tabs.categories")} className="sticky top-[7.25rem] w-[84px] shrink-0 self-start bg-white">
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
    </>
  );
}
