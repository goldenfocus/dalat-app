import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  Beer, BookOpen, Briefcase, Building2, CalendarDays, Camera, Church, Coffee, Compass,
  Footprints, Heart, Hotel, House, KeyRound, Leaf, Map as MapIcon, Mountain, Newspaper,
  PartyPopper, Salad, Sparkles, Trees, Trophy, Users, Utensils, Activity, Handshake,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { GO_SHELL } from "@/lib/go/flag";
import type { Locale } from "@/lib/i18n/routing";

const GROUPS: { key: string; items: { key: string; href: string; icon: LucideIcon }[] }[] = [
  { key: "city", items: [
    { key: "map", href: "/map", icon: MapIcon },
    { key: "calendar", href: "/calendar", icon: CalendarDays },
    { key: "venues", href: "/venues", icon: Building2 },
    { key: "activity", href: "/activity", icon: Activity },
    { key: "discover", href: "/discover", icon: Compass },
    { key: "loyalty", href: "/loyalty", icon: Trophy },
  ] },
  { key: "eat", items: [
    { key: "cafes", href: "/cafes", icon: Coffee },
    { key: "bars", href: "/bars", icon: Beer },
    { key: "restaurants", href: "/restaurants", icon: Utensils },
    { key: "vegan", href: "/vegan", icon: Salad },
  ] },
  { key: "stay", items: [
    { key: "hotels", href: "/hotels", icon: Hotel },
    { key: "homestays", href: "/homestays", icon: House },
    { key: "rentals", href: "/rentals", icon: KeyRound },
    { key: "coworking", href: "/coworking", icon: Briefcase },
  ] },
  { key: "outdoors", items: [
    { key: "hiking", href: "/hiking", icon: Mountain },
    { key: "parks", href: "/parks", icon: Trees },
    { key: "pickleball", href: "/pickleball", icon: Footprints },
  ] },
  { key: "community", items: [
    { key: "communities", href: "/communities", icon: Users },
    { key: "tribes", href: "/tribes", icon: Handshake },
    { key: "people", href: "/people", icon: Sparkles },
    { key: "dating", href: "/dating", icon: Heart },
    { key: "festivals", href: "/festivals", icon: PartyPopper },
  ] },
  { key: "media", items: [
    { key: "news", href: "/news", icon: Newspaper },
    { key: "blog", href: "/blog", icon: BookOpen },
    { key: "moments", href: "/moments", icon: Camera },
    { key: "experiences", href: "/experiences", icon: Leaf },
    { key: "galleries", href: "/galleries", icon: Church },
  ] },
];

export const revalidate = 3600;

export default async function GoExplore({ params }: { params: Promise<{ locale: Locale }> }) {
  if (!GO_SHELL) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("go");
  return (
    <div className="min-h-[calc(100dvh-7rem)] bg-[#f4f4f4] pb-4 text-neutral-900 [color-scheme:light]">
      {GROUPS.map((group) => (
        <section key={group.key} className="px-3 pt-4">
          <h2 className="mb-2 text-[16px] font-bold">{t(`explore.groups.${group.key}`)}</h2>
          <ul className="grid grid-cols-4 gap-2.5">
            {group.items.map(({ key, href, icon: Icon }) => (
              <li key={key}>
                <Link
                  href={href}
                  prefetch={false}
                  className="flex h-[88px] flex-col items-center justify-center gap-1.5 rounded-xl bg-white px-1 text-center shadow-sm active:scale-95"
                >
                  <span className="grid size-10 place-items-center rounded-full bg-[#d71920] text-white">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="line-clamp-2 text-[12px] font-medium leading-tight text-neutral-700">
                    {t(`explore.items.${key}`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
