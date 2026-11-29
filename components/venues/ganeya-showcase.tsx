import { CalendarDays, Clock, Layers3, MapPin, Navigation, Phone, Play, UtensilsCrossed } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { VenueGallery, type VenueGalleryPhoto } from "@/components/venues/venue-gallery";
import { VenueShareButton } from "@/components/venues/venue-share-button";

export const GANEYA_SLUG = "ganeya-sushi-da-lat";

const root = "/media/ganeya";

type GaneyaHeroProps = {
  name: string;
  address: string | null;
  phone: string | null;
  directionsUrl: string;
  shareUrl: string;
  facebook?: string;
  photos: VenueGalleryPhoto[];
  rating: React.ReactNode;
};

export async function GaneyaHero({
  name, address, phone, directionsUrl, shareUrl, facebook, photos, rating,
}: GaneyaHeroProps) {
  const t = await getTranslations("venues");

  return (
    <section className="mx-auto mb-6 grid w-[calc(100%_-_2rem)] max-w-5xl overflow-hidden rounded-3xl border border-[#d0bbae] bg-[#faf1e6] text-[#2e211a] shadow-sm dark:border-[#654337] dark:bg-[#30231e] dark:text-[#fff0df] md:grid-cols-[5fr_6fr]">
      {photos.length > 0 && <VenueGallery photos={photos} venueName={name} hero />}
      <div className="min-w-0 px-5 py-6 sm:p-8 lg:px-10 lg:py-11">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-[#8f362a] dark:text-[#ffad9a]">
            {t("ganeya.cuisine")}
          </span>
          <VenueShareButton url={shareUrl} label={t("shareVenue")} compact />
        </div>
        <h1 className="max-w-md text-balance font-serif text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          {name}
        </h1>
        {rating && <div className="mt-3">{rating}</div>}
        {address && (
          <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{address}<br /><span className="opacity-80">Chung Cư Mạc Đỉnh Chi</span></span>
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {phone && (
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#862d22] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6d231b] dark:bg-[#9d3b2e] dark:hover:bg-[#ae493a]">
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t("ganeya.book")}
            </a>
          )}
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-current/25 px-4 py-2 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10">
            <Navigation className="h-4 w-4" aria-hidden="true" />
            {t("directionsGoogle")}
          </a>
        </div>
        {facebook && (
          <a href={facebook} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
            Facebook
          </a>
        )}
      </div>
    </section>
  );
}

export async function GaneyaDetails({
  locale, mapsUrl, website, menuUrl,
}: {
  locale: string;
  mapsUrl: string;
  website?: string | null;
  menuUrl?: string | null;
}) {
  const t = await getTranslations("venues.ganeya");
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const day = (date: number) => weekday.format(new Date(Date.UTC(2026, 0, date)));
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "VND" });
  const times = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
  const time = (hour: number) => times.format(new Date(Date.UTC(2026, 0, 1, hour)));
  const sectionClass = "rounded-2xl border bg-card p-5 sm:p-6";
  const headingClass = "flex items-center gap-2 text-lg font-semibold tracking-tight";

  return (
    <div className="mb-8 grid gap-3 sm:grid-cols-2">
      <section className={sectionClass}>
        <h2 className={headingClass}><UtensilsCrossed className="h-4 w-4" aria-hidden="true" />{t("menu")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("dishes")}</p>
        <p className="mt-2 text-sm">{t("services")}</p>
        <p className="mt-2 text-sm font-medium">{t("price", { low: currency.format(100000), high: currency.format(500000) })}</p>
        {menuUrl && <a href={menuUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">{t("menuLink")}</a>}
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}><Clock className="h-4 w-4" aria-hidden="true" />{t("hours")}</h2>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt>{day(4)}–{day(7)}</dt><dd>{time(10)}–{time(14)} · {time(16)}–{time(22)}</dd>
          <dt>{day(8)}–{day(10)}</dt><dd>{time(10)}–{time(22)}</dd>
        </dl>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("hoursNote", { time: time(21) })}</p>
        <div className="flex flex-wrap gap-x-4">
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Google Maps</a>
          {website && <a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">{t("website")}</a>}
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}><Layers3 className="h-4 w-4" aria-hidden="true" />{t("space")}</h2>
        <ol className="mt-3 space-y-2 text-sm">
          {(["floor1", "floor2", "floor3"] as const).map((key, index) => (
            <li key={key} className="flex items-center gap-3">
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-muted font-mono text-xs">{index + 1}</span>
              {t(key)}
            </li>
          ))}
        </ol>
        <details className="mt-2">
          <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 text-sm underline underline-offset-4 [&::-webkit-details-marker]:hidden">
            <Play className="h-4 w-4" aria-hidden="true" />{t("entrance")}
          </summary>
          <video
            className="mt-2 max-h-80 rounded-lg bg-black"
            src={`${root}/entrance.mp4`}
            poster={`${root}/entrance.webp`}
            aria-label={t("entrance")}
            controls
            muted
            playsInline
            preload="none"
          />
        </details>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}><CalendarDays className="h-4 w-4" aria-hidden="true" />{t("exchange")}</h2>
        <p className="mt-2 text-sm font-medium">{t("schedule", { start: time(18), end: time(21) })}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("exchangeNote", { cutoff: time(16) })}</p>
      </section>
    </div>
  );
}
