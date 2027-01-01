import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { locales } from "@/lib/i18n/locales";
import { DALAT_TIMEZONE } from "@/lib/timezone";
import type { VoiceEvent } from "./catalog";

const payload = z.object({
  text: z.string().trim().min(1).max(320),
  locale: z.enum(locales),
  expires: z.number().int(),
}).strict();

type Locale = (typeof locales)[number];

function signature(text: string, secret: string) {
  return createHmac("sha256", secret).update("dalat.speech.v1.").update(text).digest();
}

// Only the search server can issue a script. It contains a public recommendation
// or a translated UI response, never a transcript, user identifier or history.
export async function issueNarration(
  locale: Locale,
  first: VoiceEvent | undefined,
  detail: "place" | "time" | "list" | undefined,
  clarify: boolean,
  now: Date,
) {
  const secret = process.env.DALAT_VOICE_TOKEN;
  if (!secret || secret.length < 32) return undefined;
  const t = await getTranslations({ locale, namespace: "home.voice" });
  const script = () => {
    if (!first) return t(clarify ? "clarify" : "empty");
    const title = first.title.trim().replace(/\s*\|\s*\d{1,2}[/.-]\d{1,2}[/.-]\d{4}\s*$/u, "");
    const venue = first.venue;
    if (detail === "place" && venue) return t("place", { venue });
    const date = new Date(first.startsAt);
    if (date <= now) {
      return venue && !title.toLowerCase().includes(venue.toLowerCase())
        ? t("ongoingAt", { title, venue }) : t("ongoing", { title });
    }
    const time = new Intl.DateTimeFormat(locale, {
      timeZone: DALAT_TIMEZONE, weekday: detail === "time" ? undefined : "long", hour: "numeric", minute: "2-digit",
    }).format(date);
    return detail === "time" ? t("time", { time }) : t("recommend", { title, time });
  };
  const value = payload.safeParse({ text: script().replace(/\s+/gu, " "), locale, expires: +now + 900_000 });
  if (!value.success) return undefined;
  const data = Buffer.from(JSON.stringify(value.data)).toString("base64url");
  return data + "." + signature(data, secret).toString("base64url");
}

export function readNarration(ticket: string) {
  const secret = process.env.DALAT_VOICE_TOKEN;
  if (!secret || secret.length < 32 || ticket.length > 2048 || !/^[\w-]+\.[\w-]{43}$/.test(ticket)) return null;
  const [data, encoded] = ticket.split(".");
  const mac = signature(data, secret).toString("base64url");
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(encoded))) return null;
  try {
    const value = payload.safeParse(JSON.parse(Buffer.from(data, "base64url").toString("utf8")));
    return value.success && value.data.expires > Date.now() ? value.data : null;
  } catch {
    return null;
  }
}
