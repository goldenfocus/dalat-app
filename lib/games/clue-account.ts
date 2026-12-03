import { createHmac, timingSafeEqual } from "node:crypto";
import { clueDuelOrigin, isClueInvite, isClueRole, isClueRoom } from "./clue-room";

const hostScope = "host:create";
const teamScope = /^team:[a-j]:[A-Z2-9]{10}$/u;
const proofPattern = /^[A-Za-z0-9_-]{1,400}\.[A-Za-z0-9_-]{43}$/u;
const hour = 60 * 60 * 1000;

function signingKey() {
  const base = process.env.CLUEDUEL_AUTH_SIGNING_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return base?.trim() ? createHmac("sha256", base.trim()).update("clue-duel-account/v1").digest() : null;
}

export function issueClueAccountProof(userId: string, scope: string, now = Date.now()) {
  const key = signingKey();
  if (!key || (scope !== hostScope && !teamScope.test(scope))) return null;
  const member = createHmac("sha256", key).update(`member:${userId}`).digest("hex").slice(0, 32);
  const payload = Buffer.from(JSON.stringify({
    member, scope, expires: now + (scope === hostScope ? hour / 2 : 25 * hour),
  })).toString("base64url");
  const signature = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyClueAccountProof(proof: unknown, scope: unknown, now = Date.now()) {
  const key = signingKey();
  if (!key || typeof scope !== "string" || typeof proof !== "string" || !proofPattern.test(proof)) return null;
  if (scope !== hostScope && !teamScope.test(scope)) return null;
  const [payload, signature] = proof.split(".");
  const expected = createHmac("sha256", key).update(payload).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "base64url"))) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
    return claims.scope === scope && typeof claims.expires === "number" && claims.expires > now &&
      isClueInvite(claims.member) ? claims.member : null;
  } catch {
    return null;
  }
}

export type ClueRoomReference = { room: string; role: string; key: string };

export function readClueRoomReference(input: unknown): ClueRoomReference | null {
  if (!input || typeof input !== "object") return null;
  const { room, role, key } = input as Record<string, unknown>;
  return isClueRoom(room) && isClueRole(role) && isClueInvite(key) ? { room, role, key } : null;
}

export async function checkClueRoomAccess({ room, role, key }: ClueRoomReference) {
  try {
    const response = await fetch(`${clueDuelOrigin}/api/rooms/${room}/recovery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, key }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const access = await response.json() as Record<string, unknown>;
    if (access.role !== role || typeof access.expires !== "number" ||
        !Number.isFinite(access.expires) || access.expires <= Date.now() || !["lobby", "guess", "reveal", "finished"].includes(String(access.phase))) {
      return null;
    }
    return {
      expires: new Date(access.expires).toISOString(),
      phase: String(access.phase),
      teamName: typeof access.teamName === "string" ? access.teamName.slice(0, 24) : undefined,
    };
  } catch {
    return null;
  }
}
