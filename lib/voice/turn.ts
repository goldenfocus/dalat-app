import "server-only";
import { createHmac } from "node:crypto";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { z } from "zod";
import { getDaLatDateKey, getTonightBounds, getWeekendBounds } from "@/lib/events/discovery-windows";
import { DALAT_TIMEZONE } from "@/lib/timezone";
import { locales } from "@/lib/i18n/locales";
import type { VoiceEvent } from "./catalog";

const question = z.string().trim().min(1).max(280);
export const turnSchema = z.object({
  locale: z.enum(locales),
  question,
  history: z.array(z.object({
    question, ids: z.array(z.uuid()).max(3),
  }).strict()).max(2).default([]),
}).strict();
type Turn = z.infer<typeof turnSchema>;
const choice = z.object({
  window: z.enum(["tonight", "now", "today", "tomorrow", "weekend", "week", "other"]),
  topic: z.enum(["events", "music", "sports", "arts", "workshops", "markets", "food", "community"]),
  detail: z.enum(["list", "place", "time"]).optional(),
  picks: z.array(z.number().int().nonnegative()).max(3),
}).strict();
type Choice = z.infer<typeof choice>;
const day = 86400000;

export function bounds(range: Choice["window"], now: Date) {
  const midnight = fromZonedTime(getDaLatDateKey(now) + "T00:00:00", DALAT_TIMEZONE);
  const next = new Date(+midnight + day);
  switch (range) {
    case "tonight": return getTonightBounds(now);
    case "today": return { start: midnight, end: next };
    case "tomorrow": return { start: next, end: new Date(+next + day) };
    case "weekend": return getWeekendBounds(now);
    case "now": return { start: now, end: new Date(+now + 1) };
    case "week": return { start: now, end: new Date(+now + 7 * day) };
    case "other": return null;
  }
}

function localTime(d: Date | string) {
  return formatInTimeZone(d, DALAT_TIMEZONE, "yyyy-MM-dd'T'HH:mm");
}

export function pickEvents(events: VoiceEvent[], selection: Choice, now: Date) {
  const window = bounds(selection.window, now);
  if (!window) return [];
  return [...new Set(selection.picks)].flatMap(index => {
    const event = events[index];
    if (!event) return [];
    const start = Date.parse(event.startsAt);
    const end = event.endsAt ? Date.parse(event.endsAt) : start + 4 * 3600000;
    if (end <= +now || start >= +window.end || end <= +window.start) return [];
    // A multi-day pass is not an evening show. Keep ongoing events that
    // began this evening, and previous starts only for "now" or general asks.
    if (start < +window.start && selection.window !== "now" && selection.window !== "week") return [];
    return [event];
  }).slice(0, 3);
}

export class CapacityError extends Error {}

export function bridge(request: Request) {
  const token = process.env.DALAT_VOICE_TOKEN;
  if (!token || token.length < 32) return null;
  // Local development uses the private loopback forward over Tailscale.
  const endpoint = process.env.DALAT_VOICE_LOCAL_FORWARD === "1"
    ? "http://127.0.0.1:11511/voice" : "https://dalat-ai.goldenfoc.us/voice";
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "local";
  const client = createHmac("sha256", token).update(ip).digest("hex").slice(0, 32);
  return async (body: Record<string, unknown>, timeout: number, signal?: AbortSignal) => {
    const timer = AbortSignal.timeout(timeout);
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ ...body, client }),
      signal: signal ? AbortSignal.any([timer, signal]) : timer,
    });
    if (response.status === 429) throw new CapacityError();
    if (!response.ok) throw new Error("voice_unavailable");
    return response.json() as Promise<unknown>;
  };
}
type Bridge = NonNullable<ReturnType<typeof bridge>>;

export async function selectEvents(call: Bridge, turn: Turn, catalog: VoiceEvent[], now: Date, signal: AbortSignal) {
  const result = await call({
    task: "select", now: localTime(now), question: turn.question,
    history: turn.history.map(({ question, ids }) => ({
      question, picks: ids.map(id => catalog.findIndex(e => e.id === id)).filter(i => i !== -1),
    })),
    catalog: catalog.map((e, index) => ({
      index, title: e.title.slice(0, 150), start: localTime(e.startsAt), end: e.endsAt ? localTime(e.endsAt) : null,
      venue: e.venue?.slice(0, 100), category: e.category,
    })),
  }, 31000, signal);
  return choice.parse(result);
}

function clean(value: string) {
  return value.toLowerCase().replace(/[’'?!？.,。]/gu, "").replace(/^(hey|hi)\s+/, "").trim();
}

// Only exact, unfiltered questions can be resolved from the calendar alone.
// Leave preferences, ambiguous references and other wording to GoldenFocus.
export function calendarSelection(turn: Turn, example: string, catalog: VoiceEvent[]): Choice | null {
  const q = clean(turn.question);
  const previous = turn.history.at(-1);
  if (!previous) {
    const examples = [example, "what's going on tonight", "what's happening tonight", "what’s on tonight", "tonight", "tối nay có gì"];
    if (!examples.map(clean).includes(q)) return null;
    return { window: "tonight", topic: "events", detail: "list", picks: catalog.map((_, index) => index) };
  }

  const place = ["wheres the first one", "where is the first one", "sự kiện đầu tiên ở đâu vậy", "sự kiện đầu tiên ở đâu"];
  const time = ["what time is the first one", "when does the first one start", "sự kiện đầu tiên lúc mấy giờ"];
  const detail = place.includes(q) ? "place" : time.includes(q) ? "time" : null;
  if (!detail || !previous.ids.length) return null;
  // Recheck the exact event against the fresh public catalog. Never shift the
  // reference to the next listing if the original one has since disappeared.
  const index = catalog.findIndex(event => event.id === previous.ids[0]);
  return { window: "week", topic: "events", detail, picks: index < 0 ? [] : [index] };
}

export async function research(call: Bridge, selection: Choice, now: Date) {
  const window = bounds(selection.window, now);
  if (!window || (selection.detail && selection.detail !== "list") || selection.window === "now" || +window.end <= +now) return;
  const result = await call({
    task: "discover", topic: selection.topic, start: localTime(new Date(Math.max(+now, +window.start))),
    end: localTime(window.end),
  }, 49000);
  const { urls } = z.object({ urls: z.array(z.url().max(512)).max(3) }).strict().parse(result);
  // Only the production worker may create drafts. Test and preview calls
  // can exercise live web search without ever acquiring write credentials.
  if (!urls.length || process.env.VERCEL_ENV !== "production" || process.env.NODE_ENV !== "production" ||
      process.env.DALAT_VOICE_DISCOVERY !== "1") return;
  const { discoverVoiceEvent } = await import("./discover");
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  for (const lead of new Set(urls)) {
    const disposition = await discoverVoiceEvent(db, lead, window, new Date());
    if (disposition === "created") break;
  }
}
