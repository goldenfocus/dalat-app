import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClueSprint } from "@/components/games/clue-sprint";
import { Link, type Locale } from "@/lib/i18n/routing";
import { generateLocalizedMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "games" });
  return generateLocalizedMetadata({
    locale,
    path: "/games/clue-sprint",
    title: t("sprint"),
    description: t("sprintDescription"),
  });
}

export default async function ClueSprintPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("games");
  const keys = ["clue", "answer", "check", "nextClue", "reveal", "nextWord", "playAgain", "correct", "tryAgain", "phrase", "direction", "english", "vietnamese", "result", "score"] as const;
  const copy = Object.fromEntries(keys.map((key) => [key, t(key)])) as Record<(typeof keys)[number], string>;

  return (
    <section className="mx-auto max-w-xl space-y-4 px-4 pb-28 pt-2">
      <Link href="/games" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium">
        <ChevronLeft aria-hidden="true" className="size-4" />{t("back")}
      </Link>
      <h1 className="text-3xl font-bold">{t("sprint")}</h1>
      <ClueSprint copy={copy} initialLanguage={locale === "vi" ? "en" : "vi"} pointLabels={[3, 2, 1].map((count) => t("points", { count }))} />
    </section>
  );
}
