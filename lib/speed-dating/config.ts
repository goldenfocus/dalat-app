import "server-only";
import { getDateTimeInDaLat, toUTCFromDaLat } from "@/lib/timezone";
import type { SpeedDatingSchedule } from "./engine.mjs";

/** The native trial is available on explicitly configured non-production deployments. */
export function speedDatingEventSlug(host: string | null): string | null {
  const hostname = host?.toLowerCase().split(":")[0].replace(/\.$/, "");
  if (process.env.SPEED_DATING_ENABLED !== "1" || process.env.VERCEL_ENV === "production" ||
    hostname === "dalat.app" || hostname === "www.dalat.app") {
    return null;
  }
  const slug = process.env.SPEED_DATING_EVENT_SLUG;
  return slug && /^[a-z0-9_-]{1,160}$/i.test(slug) ? slug : null;
}

export function eventSchedule(startsAtIso: string): SpeedDatingSchedule {
  const startsAt = Date.parse(startsAtIso);
  const { date } = getDateTimeInDaLat(startsAtIso);
  // Advance the local calendar date, regardless of the server's timezone.
  const nextDay = new Date(`${date}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const localDate = nextDay.toISOString().slice(0, 10);
  return {
    startsAt,
    voteClosesAt: Date.parse(toUTCFromDaLat(localDate, "09:30")),
    revealAt: Date.parse(toUTCFromDaLat(localDate, "10:00")),
  };
}
