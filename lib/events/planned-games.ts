import { gameModes, selectGameMode, type GameMode } from "@/lib/games/catalog";

export function parsePlannedGameModes(value: unknown): GameMode[] | null {
  if (!Array.isArray(value) || value.length > gameModes.length) return null;
  const modes = new Set(value);
  if (modes.size !== value.length || !value.every(selectGameMode)) return null;

  return gameModes.filter(({ id }) => modes.has(id)).map(({ id }) => id);
}
