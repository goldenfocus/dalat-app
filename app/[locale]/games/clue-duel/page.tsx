import type { Metadata } from "next";
import { ArrowDownRight, ChevronLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cluePacks, gameModes, getClueDuelUrl, selectCluePack, selectGameMode } from "@/lib/games/catalog";
import { ClueGameFrame } from "@/components/games/clue-game-frame";
import { ganeyaGameEventSlug } from "@/lib/games/clue-room";
import { issueClueAccountProof } from "@/lib/games/clue-account";
import { createClient } from "@/lib/supabase/server";
import { Link, type Locale } from "@/lib/i18n/routing";
import { generateLocalizedMetadata } from "@/lib/metadata";

type Props = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ mode?: string | string[]; pack?: string | string[]; length?: string | string[]; event?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale }, { event }] = await Promise.all([params, searchParams]);
  const t = await getTranslations({ locale, namespace: "games" });
  return generateLocalizedMetadata({
    locale,
    path: "/games/clue-duel",
    title: t(event === ganeyaGameEventSlug ? "teamChallenge" : "clueDuel"),
    description: t(event === ganeyaGameEventSlug ? "teamChallengeDescription" : "duelDescription"),
  });
}

export default async function ClueDuelPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations("games");
  const mode = selectGameMode(query.mode);
  const pack = selectCluePack(query.pack);
  const length = query.length === "3" ? 3 : 5;
  const event = typeof query.event === "string" && /^[a-z0-9-]{1,120}$/u.test(query.event) ? query.event : null;

  const ganeya = event === ganeyaGameEventSlug;
  if (ganeya && mode?.id === "teams") {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const proof = user && !user.is_anonymous ? issueClueAccountProof(user.id, "host:create") : null;
    const availablePacks = new Set(["rehearsal", "sushi", "food", "culture-mix"]);
    const selected = typeof query.pack === "string" && availablePacks.has(query.pack) ? query.pack : "sushi";
    const gameUrl = new URL(getClueDuelUrl("teams", "culture", locale, length));
    gameUrl.searchParams.set("integrated", "1");
    gameUrl.searchParams.set("preset", "ganeya");
    gameUrl.searchParams.set("pack", selected);
    if (selected === "rehearsal") gameUrl.searchParams.set("teams", "2");
    if (proof) gameUrl.hash = new URLSearchParams({ account: proof }).toString();

    const pathname = locale === "en" ? "/games/clue-duel" : `/${locale}/games/clue-duel`;
    const next = `${pathname}?${new URLSearchParams({ mode: "teams", event, pack: selected, length: String(length) })}`;

    return (
      <section className="mx-auto max-w-5xl px-3 pb-24 pt-2 sm:px-6">
        {proof ? (
          <ClueGameFrame src={gameUrl.href} title={t("teamChallenge")}
            exit={t("exitGame")} saveError={t("roomSaveError")} retry={t("tryRoomAgain")} />
        ) : (
          <section className="mx-auto max-w-md space-y-4 rounded-xl border bg-card p-6">
            <h1 className="text-2xl font-semibold">{t("teamChallenge")}</h1>
            <p>{user && !user.is_anonymous ? t("roomSaveError") : t("hostAccountDescription")}</p>
            {(!user || user.is_anonymous) && (
              <Link href={{ pathname: "/auth/login", query: { next } }}
                className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground">
                {t("signInOptional")}
              </Link>
            )}
          </section>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-3 pb-24 pt-2 sm:px-6">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <Link href="/games" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium">
          <ChevronLeft aria-hidden="true" className="size-4" />{t("back")}
        </Link>
        {mode && (
          <a href={getClueDuelUrl(mode.id, pack.id, locale, length)} className="inline-flex min-h-11 items-center gap-1 text-sm underline underline-offset-4">
            {t("openSetup")} <ArrowDownRight aria-hidden="true" className="size-4" />
          </a>
        )}
      </div>
      {mode ? (
        <iframe
          src={getClueDuelUrl(mode.id, pack.id, locale, length)}
          title={t("roomTitle")}
          allow="clipboard-write; fullscreen; web-share"
          allowFullScreen
          referrerPolicy="no-referrer"
          className="block h-[calc(100dvh-10rem)] min-h-[24rem] w-full rounded-xl border-0 bg-[#142921] sm:h-[calc(100dvh-8.5rem)]"
        />
      ) : (
        <section className="max-w-xl rounded-2xl border bg-card p-4 sm:p-6">
          <h1 className="text-3xl font-bold">{t("clueDuel")}</h1>
          <form className="mt-5 space-y-5" method="get">
            {event && <input type="hidden" name="event" value={event} />}
            <fieldset className="grid gap-2">
              <legend className="mb-2 font-semibold">{t("roomSetup")}</legend>
              {gameModes.map((item) => (
                <label key={item.id} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border p-3 has-checked:border-primary">
                  <input type="radio" name="mode" value={item.id} defaultChecked={item.id === "teams"} className="size-4 accent-primary" />
                  <span><b className="block text-sm">{t(item.label)}</b><span className="block text-sm text-muted-foreground">{t(item.hint)}</span></span>
                </label>
              ))}
            </fieldset>
            <label className="grid gap-2 text-sm font-semibold">
              {t("pack")}
              <select name="pack" defaultValue={pack.id} className="min-h-11 rounded-lg border bg-background px-3 text-base font-normal">
                {cluePacks.map((item) => <option key={item.id} value={item.id}>{t(item.label)}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              {t("length")}
              <select name="length" defaultValue={length} className="min-h-11 rounded-lg border bg-background px-3 text-base font-normal">
                <option value="3">3</option><option value="5">5</option>
              </select>
            </label>
            <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground">{t("hostRoom")}</button>
          </form>
        </section>
      )}
    </section>
  );
}
