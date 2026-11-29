import { cache } from "react";
import { getCachedEventsByLifecycle } from "@/lib/cache/server-cache";
import { isDiscoveryDuplicate } from "@/lib/events/listing";
import { hasTbdStartTime } from "@/lib/events/schedule-time-display";
import { DALAT_TIMEZONE } from "@/lib/timezone";
import type { EventWithSeriesData } from "@/lib/types";

export const GO_CATEGORY_KEYS = [
  "all",
  "today",
  "weekend",
  "music",
  "cafe",
  "outdoor",
  "learn",
  "social",
  "food",
] as const;
export type GoCategory = (typeof GO_CATEGORY_KEYS)[number];

export function parseGoCategory(value: string | undefined): GoCategory {
  return GO_CATEGORY_KEYS.find((key) => key === value) ?? "all";
}

const TOPICS: Record<"music" | "cafe" | "outdoor" | "learn" | "social" | "food", RegExp> = {
  music: /\b(live|acoustic|concert|jazz|dj|music|band|karaoke|piano|open mic)\b|nhạc|âm nhạc|hòa nhạc/i,
  cafe: /\bcaf[eé]\b|coffee|cà phê|ca phe|roastery/i,
  outdoor: /\b(hik|trek|run|running|yoga|fitness|bike|cycling|camp|sunrise|trail|swim|climb|sport)\w*|chạy|leo núi|dã ngoại|thể thao/i,
  learn: /\b(workshop|class|course|lesson|learn|english|talk|seminar|training|masterclass|lecture)\b|lớp|học|hội thảo/i,
  social: /\b(meetup|meet-up|game|games|language|exchange|community|networking|party|social|dating|board)\b|gặp gỡ|giao lưu/i,
  food: /\b(market|food|dinner|brunch|lunch|tasting|wine|beer|bbq|cooking|menu|vegan|bakery)\b|chợ|ẩm thực|món/i,
};

export function topicsOf(event: EventWithSeriesData): Set<string> {
  const haystack = `${event.title} ${event.location_name ?? ""}`;
  return new Set(
    Object.entries(TOPICS)
      .filter(([, pattern]) => pattern.test(haystack))
      .map(([key]) => key),
  );
}

const dayKey = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: DALAT_TIMEZONE }).format(new Date(iso));

function weekdayOf(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: DALAT_TIMEZONE, weekday: "short" }).format(
    new Date(iso),
  );
}

export function isToday(event: EventWithSeriesData, now = new Date()): boolean {
  const start = dayKey(event.starts_at);
  const end = event.ends_at ? dayKey(event.ends_at) : start;
  const today = dayKey(now);
  return start <= today && today <= end;
}

export function isWeekend(event: EventWithSeriesData): boolean {
  const weekday = weekdayOf(event.starts_at);
  return weekday === "Sat" || weekday === "Sun";
}

export function isThisWeek(event: EventWithSeriesData, now = new Date()): boolean {
  const diff = Date.parse(event.starts_at) - now.getTime();
  return diff < 7 * 24 * 3600 * 1000;
}

export function matchesCategory(event: EventWithSeriesData, category: GoCategory): boolean {
  switch (category) {
    case "all":
      return true;
    case "today":
      return isToday(event);
    case "weekend":
      return isWeekend(event);
    default:
      return topicsOf(event).has(category);
  }
}

/** Live + upcoming events, one per series, real DB rows. */
export const getGoEvents = cache(async (): Promise<EventWithSeriesData[]> => {
  const [happening, upcoming] = await Promise.all([
    getCachedEventsByLifecycle("happening", 120),
    getCachedEventsByLifecycle("upcoming", 120),
  ]);
  const seen = new Map<string, EventWithSeriesData>();
  for (const event of [...happening, ...upcoming]) {
    if (isDiscoveryDuplicate(event.source_metadata)) continue;
    if (!seen.has(event.id)) seen.set(event.id, event);
  }
  return [...seen.values()].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
});

export function isLive(event: EventWithSeriesData, now = Date.now()): boolean {
  if (hasTbdStartTime(event.source_metadata)) return false;
  const start = Date.parse(event.starts_at);
  const end = event.ends_at ? Date.parse(event.ends_at) : start + 3 * 3600 * 1000;
  return start <= now && now <= end;
}

export function minPrice(event: EventWithSeriesData): number | null {
  const prices = (event.ticket_tiers ?? []).map((tier) => tier.price).filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : null;
}
