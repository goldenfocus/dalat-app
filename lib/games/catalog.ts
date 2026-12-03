import type { Locale } from "@/lib/i18n/routing";
import { clueDuelOrigin } from "./clue-room";

export const gameModes = [
  { id: "duel", label: "oneOnOne", hint: "oneOnOneHint" },
  { id: "teams", label: "captains", hint: "captainsHint" },
  { id: "everybody", label: "everyone", hint: "everyoneHint" },
] as const;

export const cluePacks = [
  { id: "culture", label: "culture" },
  { id: "original", label: "classic" },
] as const;

export type GameMode = (typeof gameModes)[number]["id"];
export type CluePack = (typeof cluePacks)[number]["id"];

export function selectGameMode(value: unknown) {
  return gameModes.find((mode) => mode.id === value);
}

export function selectCluePack(value: unknown) {
  return cluePacks.find((pack) => pack.id === value) ?? cluePacks[0];
}

export function getClueDuelUrl(mode: GameMode, pack: CluePack, locale: Locale, length: 3 | 5) {
  const url = new URL(clueDuelOrigin);
  url.searchParams.set("mode", mode);
  url.searchParams.set("pack", pack);
  url.searchParams.set("length", String(length));
  url.searchParams.set("lang", locale === "vi" ? "vi" : "en");
  return url.toString();
}
