import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClueGameJoin } from "@/components/games/clue-game-join";
import { issueClueAccountProof } from "@/lib/games/clue-account";
import { clueJoinPath, clueRoomScope, isClueInvite, isClueRole, isClueRoom } from "@/lib/games/clue-room";
import { generateLocalizedMetadata } from "@/lib/metadata";
import type { Locale } from "@/lib/i18n/routing";
import { createClient } from "@/lib/supabase/server";

type Props = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ room?: string; view?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "games" });
  return {
    ...generateLocalizedMetadata({
      locale, path: "/games/clue-duel/join", title: t("teamChallenge"),
      description: t("teamChallengeDescription"), index: false,
    }),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function ClueDuelJoin({ params, searchParams }: Props) {
  const [{ locale }, { room, view: role }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  if (!isClueRoom(room) || !isClueRole(role)) notFound();
  const t = await getTranslations("games");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const registered = user && !user.is_anonymous ? user : null;
  const proof = registered
    ? issueClueAccountProof(registered.id, role === "host" ? "host:create" : clueRoomScope(room, role))
    : null;
  const { data: recovered } = registered ? await supabase.from("clue_duel_sessions")
    .select("invite_key").eq("user_id", registered.id).eq("room_code", room).eq("role", role)
    .gt("expires_at", new Date().toISOString()).maybeSingle() : { data: null };
  const recoveryKey = isClueInvite(recovered?.invite_key) ? recovered.invite_key : undefined;
  const copy = {
    title: t("teamChallenge"), exit: t("exitGame"), signIn: t("signInOptional"), guest: t("watchAsGuest"),
    signInDescription: t("joinAccountDescription"), invalid: t("roomUnavailable"), saving: t("openingRoom"),
    saveError: t("roomSaveError"), retry: t("tryRoomAgain"),
  };

  return <section className="mx-auto max-w-5xl px-3 pb-24 pt-2 sm:px-6">
    <ClueGameJoin room={room} role={role} locale={locale} next={clueJoinPath(room, role, locale)}
      proof={proof ?? undefined} recoveryKey={recoveryKey} copy={copy} />
  </section>;
}
