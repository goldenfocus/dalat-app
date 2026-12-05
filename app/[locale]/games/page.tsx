import type { Metadata } from "next";
import { ClueGameResume } from "@/components/games/clue-game-resume";
import { Flame, MessageCircle } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, type Locale } from "@/lib/i18n/routing";
import { generateLocalizedMetadata } from "@/lib/metadata";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ venue?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "games" });
  return generateLocalizedMetadata({
    locale,
    path: "/games",
    title: t("title"),
    description: t("description"),
  });
}

export default async function GamesPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations("games");

  if (query.venue === "ganeya") {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const signedIn = user && !user.is_anonymous;
    const next = `${locale === "en" ? "" : `/${locale}`}/games?venue=ganeya`;
    return (
      <section className="mx-auto max-w-lg space-y-5 px-4 pb-28 pt-10">
        <h1 className="text-3xl font-bold tracking-tight">Ganeya</h1>
        {signedIn ? (
          <ClueGameResume locale={locale} label={t("resumeGame")} hostLabel={t("hostRoom")} teamLabel={t("captains")} requested />
        ) : (
          <Link href={{ pathname: "/auth/login", query: { next } }}
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground">
            {t("signInOptional")}
          </Link>
        )}
        <p className="text-sm text-muted-foreground">{t("teamInviteHint")}</p>
        <Link href="/ganeya-sushi-da-lat" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          Ganeya Sushi Đà Lạt
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 pb-28 pt-6 sm:pt-12">
      <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("description")}</p>
      <ClueGameResume locale={locale} label={t("resumeGame")} hostLabel={t("hostRoom")} teamLabel={t("captains")} />
      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <article className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5">
          <Flame className="size-7 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <h2 className="text-2xl font-bold">{t("teamChallenge")}</h2>
          <p className="flex-1 text-sm text-muted-foreground">{t("teamChallengeDescription")}</p>
          <Link href="/games/clue-duel" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground">
            {t("hostRoom")}
          </Link>
        </article>
        <article className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5">
          <MessageCircle className="size-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="text-2xl font-bold">{t("sprint")}</h2>
          <p className="flex-1 text-sm text-muted-foreground">{t("sprintDescription")}</p>
          <Link href="/games/clue-sprint" className="inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold hover:bg-accent">
            {t("playSolo")}
          </Link>
        </article>
      </div>
      <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>{t("guestHint")}</span>
        <Link href={{ pathname: "/auth/login", query: { next: locale === "en" ? "/games" : `/${locale}/games` } }} className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4">{t("signInOptional")}</Link>
      </p>
    </section>
  );
}
