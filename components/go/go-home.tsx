import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  Building2,
  CalendarDays,
  Coffee,
  LayoutGrid,
  MapPin,
  Music,
  PartyPopper,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { EventTile } from "@/components/go/event-tile";
import { GoSearch } from "@/components/go/go-search";
import { GoBell, GoLanguage } from "@/components/go/go-actions";
import { ResilientImage } from "@/components/ui/resilient-image";
import { getCardCoverUrl } from "@/lib/events/social-proof";
import { optimizedImageUrl } from "@/lib/image-cdn";
import { isVideoUrl } from "@/lib/media-utils";
import { getGoEvents, isLive, isThisWeek, isToday, isWeekend, topicsOf } from "@/lib/go/catalog";
import { tileText } from "@/lib/go/tile-text";
import type { Locale } from "@/lib/i18n/routing";

const TILES: { key: string; href: string; icon: LucideIcon }[] = [
  { key: "today", href: "/go/categories?c=today", icon: Sun },
  { key: "weekend", href: "/go/categories?c=weekend", icon: PartyPopper },
  { key: "music", href: "/go/categories?c=music", icon: Music },
  { key: "cafe", href: "/go/categories?c=cafe", icon: Coffee },
  { key: "map", href: "/map", icon: MapPin },
  { key: "calendar", href: "/calendar", icon: CalendarDays },
  { key: "venues", href: "/venues", icon: Building2 },
  { key: "all", href: "/go/explore", icon: LayoutGrid },
];

export async function GoHome({ locale }: { locale: Locale }) {
  setRequestLocale(locale);
  const t = await getTranslations("go");
  const nav = await getTranslations("nav");
  const rentals = await getTranslations("rentalsPilot");

  const events = await getGoEvents();
  const todayCount = events.filter((e) => isToday(e)).length;
  const weekCount = events.filter((e) => isThisWeek(e)).length;
  const withPhoto = events.filter((e) => {
    const cover = getCardCoverUrl(e.image_url, undefined);
    return cover && !isVideoUrl(cover);
  });
  const featured = withPhoto.find((e) => isLive(e)) ?? withPhoto.find((e) => isToday(e)) ?? withPhoto[0];
  const strings = { join: t("join"), free: t("free"), live: t("live") };

  const hot = withPhoto.filter((e) => e.id !== featured?.id).slice(0, 3);
  const weekend = withPhoto.filter((e) => isWeekend(e) && !hot.includes(e)).slice(0, 4);
  const music = events.filter((e) => topicsOf(e).has("music")).slice(0, 4);
  const rest = events.filter((e) => e.id !== featured?.id).slice(0, 12);

  const featuredCover = featured ? getCardCoverUrl(featured.image_url, undefined) : null;
  const featuredSrc = featuredCover
    ? optimizedImageUrl(featuredCover, { width: 828, quality: 72 }) || featuredCover
    : null;
  const featuredText = featured ? await tileText(featured, locale, strings) : null;

  const section = async (title: string, list: typeof events, href: string) => {
    if (list.length === 0) return null;
    const texts = await Promise.all(list.map((e) => tileText(e, locale, strings)));
    return (
      <section className="px-3 pt-5">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold text-neutral-900">{title}</h2>
          <Link href={href} prefetch={false} className="text-[13px] font-semibold text-[#d71920]">
            {t("seeAll")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {list.map((e, i) => (
            <EventTile key={e.id} event={e} text={texts[i]} />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="bg-[#f4f4f4] text-neutral-900 [color-scheme:light]">
      {/* Red header: city, search, hero promo */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#d71920] to-[#e8434a] px-3 pb-24 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[13px] font-medium opacity-95">
            <MapPin className="size-4" aria-hidden="true" />
            {t("city")}
          </div>
          <div className="-mr-2 flex items-center">
            <GoLanguage labels={{ search: t("search"), close: nav("closeMenu"), language: t("language"), rentals: rentals("title") }} />
            <GoBell />
          </div>
        </div>
        <div className="mt-2.5">
          <GoSearch
            placeholder={t("search")}
            closeLabel={nav("closeMenu")}
            rentalsLabel={rentals("title")}
          />
        </div>
        {featured && featuredSrc && featuredText && (
          <Link
            href={`/events/${featured.slug}`}
            prefetch={false}
            className="relative mt-3 block aspect-[16/10] overflow-hidden rounded-2xl bg-white/20 shadow-lg active:scale-[0.99]"
          >
            <ResilientImage
              src={featuredSrc}
              fallbackSrc={featuredCover!}
              alt={featured.title}
              fetchPriority="high"
              loading="eager"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
              <div className="min-w-0">
                {featuredText.live && (
                  <span className="mb-1 inline-block rounded-full bg-[#d71920] px-2 py-0.5 text-[11px] font-bold">
                    {featuredText.live}
                  </span>
                )}
                <p className="line-clamp-2 text-[17px] font-bold leading-tight">{featured.title}</p>
                <p className="mt-0.5 line-clamp-1 text-[12px] opacity-90">{featuredText.when}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#ffd23f] px-3.5 py-2 text-[13px] font-bold text-[#7a1013]">
                {t("join")}
              </span>
            </div>
          </Link>
        )}
      </header>

      {/* Two wallet-style cards overlapping the header */}
      <div className="relative z-10 -mt-20 grid grid-cols-2 gap-2.5 px-3">
        <Link
          href="/go/categories?c=today"
          prefetch={false}
          className="rounded-xl bg-white p-3 shadow-md active:scale-[0.98]"
        >
          <p className="text-[13px] font-semibold text-neutral-800">{t("tiles.today")} ›</p>
          <p className="mt-1 text-[16px] font-bold text-[#d71920]">
            {t("count", { count: todayCount })}
          </p>
        </Link>
        <Link
          href="/go/categories"
          prefetch={false}
          className="rounded-xl bg-white p-3 shadow-md active:scale-[0.98]"
        >
          <p className="text-[13px] font-semibold text-neutral-800">{t("thisWeek")} ›</p>
          <p className="mt-1 text-[16px] font-bold text-[#d71920]">
            {t("count", { count: weekCount })}
          </p>
        </Link>
      </div>

      {/* Red icon grid, the heart of the GO! look */}
      <nav aria-label={t("shortcuts")} className="mt-3 bg-[#d71920] px-3 pb-4 pt-4">
        <ul className="grid grid-cols-4 gap-2.5">
          {TILES.map(({ key, href, icon: Icon }) => (
            <li key={key}>
              <Link
                href={href}
                prefetch={false}
                className="flex h-[88px] flex-col items-center justify-center gap-1.5 rounded-xl bg-white px-1 text-center active:scale-95"
              >
                <span className="grid size-10 place-items-center rounded-full bg-[#d71920] text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="text-[12px] font-medium leading-tight text-neutral-700">
                  {t(`tiles.${key}`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {await section(t("hot"), hot, "/go/categories")}
      {await section(t("weekendTitle"), weekend, "/go/categories?c=weekend")}
      {await section(t("musicTitle"), music, "/go/categories?c=music")}
      {await section(t("comingUp"), rest, "/go/categories")}
    </div>
  );
}
