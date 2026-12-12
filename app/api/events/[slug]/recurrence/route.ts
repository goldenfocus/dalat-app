import { formatInTimeZone } from "date-fns-tz";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache/server-cache";
import { schedulePublishedEventTranslations } from "@/lib/event-translation";
import { buildRRule, parseRRule } from "@/lib/recurrence";
import { additionalOccurrenceDates } from "@/lib/recurrence/additional-dates";
import { createClient } from "@/lib/supabase/server";

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const rule = /^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;INTERVAL=[1-9]\d?)?(;BYDAY=(?:-1|[1-5])?(?:MO|TU|WE|TH|FR|SA|SU)(?:,(?:MO|TU|WE|TH|FR|SA|SU))*|;BYMONTHDAY=(?:[1-9]|[12]\d|3[01]))?(;COUNT=[1-9]\d{0,2})?$/;
const payload = z.object({
  changes: z.object({ starts_at: z.string().datetime({ offset: true }) }).passthrough(),
  rrule: z.string().max(180).regex(rule),
  until: dateKey.nullable(),
  count: z.number().int().min(1).max(999).nullable(),
});

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const input = payload.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid recurrence" }, { status: 400 });
  const { changes, rrule, until, count } = input.data;
  const { slug: eventId } = await context.params;
  if (!z.string().uuid().safeParse(eventId).success) return NextResponse.json({ error: "Invalid event ID" }, { status: 400 });
  const parsed = parseRRule(rrule);
  if (buildRRule(parsed) !== rrule || (parsed.endCount ?? null) !== count) {
    return NextResponse.json({ error: "Invalid recurrence" }, { status: 400 });
  }

  // Expand calendar days in Đà Lạt, independent of the server's timezone.
  const dayInDaLat = (instant: Date) => formatInTimeZone(instant, "Asia/Ho_Chi_Minh", "yyyy-MM-dd");
  const first = dayInDaLat(new Date(changes.starts_at));
  if (until && (until < first || !Number.isFinite(Date.parse(until)) ||
    new Date(until).toISOString().slice(0, 10) !== until)) {
    return NextResponse.json({ error: "Invalid recurrence end date" }, { status: 400 });
  }
  const dates = additionalOccurrenceDates(first, rrule, until, count);

  const { data, error } = await db.rpc("convert_event_to_series", {
    p_event_id: eventId, p_changes: changes, p_rrule: rrule, p_until: until, p_count: count, p_dates: dates,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: error.code === "42501" ? 403 : 409 });
  schedulePublishedEventTranslations(data.event_ids);
  revalidateTag(CACHE_TAGS.events, "max");
  return NextResponse.json({ event_slug: data.event_slug, series_slug: data.slug });
}
