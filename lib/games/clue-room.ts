export const ganeyaGameEventSlug = "sushi-language-exchange-ganeya-2026-12-03";
export const clueDuelOrigin = "https://dalat-bonfire-duel.love-00b.workers.dev";
export const clueRoomPattern = /^[A-Z2-9]{10}$/u;
export const clueInvitePattern = /^[a-f0-9]{32}$/u;
export const clueTeamPattern = /^[a-j]$/u;

export function isClueRoom(value: unknown): value is string {
  return typeof value === "string" && clueRoomPattern.test(value);
}

export function isClueInvite(value: unknown): value is string {
  return typeof value === "string" && clueInvitePattern.test(value);
}

export function isClueRole(value: unknown): value is string {
  return typeof value === "string" && (value === "host" || clueTeamPattern.test(value));
}

export function clueRoomScope(room: string, role: string) {
  return `team:${role}:${room}`;
}

export function clueJoinPath(room: string, role: string, locale: string) {
  const path = locale === "en" ? "/games/clue-duel/join" : `/${locale}/games/clue-duel/join`;
  return `${path}?${new URLSearchParams({ room, view: role })}`;
}

export function cluePlayUrl(room: string, role: string, key: string, locale: string, proof?: string) {
  const url = new URL(clueDuelOrigin);
  url.search = new URLSearchParams({ room, view: role, lang: locale === "vi" ? "vi" : "en" }).toString();
  url.hash = proof ? `${key}&account=${proof}` : key;
  return url.href;
}
