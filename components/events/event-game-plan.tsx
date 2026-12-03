import { Gamepad2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ganeyaGameEventSlug } from "@/lib/games/clue-room";
import { gameModes } from "@/lib/games/catalog";
import { Link } from "@/lib/i18n/routing";
import { parsePlannedGameModes } from "@/lib/events/planned-games";

export async function EventGamePlan({ slug, modes }: { slug: string; modes: unknown }) {
  const planned = parsePlannedGameModes(modes);
  if (!planned?.length) return null;

  const t = await getTranslations("games");

  return (
    <section aria-labelledby="event-game-plan" className="space-y-2 rounded-xl border bg-card p-4">
      <h2 id="event-game-plan" className="flex items-center gap-2 text-sm font-semibold">
        <Gamepad2 aria-hidden="true" className="size-4" />
        {t("gameAtEvent")}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {gameModes.filter(({ id }) => planned.includes(id)).map(({ id, label }) => (
          <li key={id}>
            <Link
              href={{ pathname: "/games/clue-duel", query: { mode: id, event: slug } }}
              className="inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg border px-3 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span>{t(slug === ganeyaGameEventSlug && id === "teams" ? "teamChallenge" : "clueDuel")}</span>
              <span className="text-muted-foreground">{t(label)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
