// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createStaticClient } from "@/lib/supabase/server";
import { loadVoiceCatalog } from "./catalog";

vi.mock("@/lib/supabase/server", () => ({ createStaticClient: vi.fn() }));
const now = new Date("2026-12-18T11:00:00Z");
const event = {
  id: "event-1", slug: "live-music", title: "Nhạc tối", source_locale: "vi",
  starts_at: "2026-12-18T12:00:00Z", ends_at: "2026-12-18T14:00:00Z",
  activity_kind: "performance", location_name: "Cafe", address: "12 Bùi Thị Xuân, Đà Lạt",
  latitude: null, longitude: null, venue_id: null, series_id: null, event_series: null,
};

// Exercise the real PostgREST query builder, without network or user credentials.
function catalog(rows: object[] | null, titles: object[] | null = []) {
  const calls: URL[] = [];
  vi.mocked(createStaticClient).mockReturnValue(createClient("https://db.invalid", "anon", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async input => {
      const url = new URL(String(input));
      calls.push(url);
      const data = url.pathname.endsWith("/events") ? rows : titles;
      return data ? Response.json(data) : Response.json({ message: "internal error" }, { status: 500 });
    } },
  }));
  return calls;
}

describe("loadVoiceCatalog", () => {
  it("only requests public, unsuppressed, active events for the next week and reviewed titles", async () => {
    const calls = catalog([event], [{ content_id: event.id, translated_text: "Evening music" }]);
    expect(await loadVoiceCatalog("en", now)).toEqual([{
      id: event.id, slug: event.slug, title: "Evening music", originalTitle: event.title,
      startsAt: event.starts_at, endsAt: event.ends_at, venue: "Cafe", category: "performance",
    }]);
    const [events, titles] = calls.map(c => c.searchParams);
    expect(Object.fromEntries(events)).toMatchObject({
      status: "eq.published", has_private_details: "eq.false", is_online: "eq.false",
      activity_admin_suppressed_at: "is.null", starts_at: "lt.2026-12-25T11:00:00.000Z",
    });
    expect(events.getAll("or")).toEqual(expect.arrayContaining([
      "(tribe_id.is.null,tribe_visibility.eq.public)",
      "(public_access.is.null,public_access.eq.confirmed)",
      "(exception_type.is.null,exception_type.neq.cancelled)",
      expect.stringContaining("ends_at.gt.2026-12-18T11:00:00.000Z"),
    ]));
    expect(events.get("select")).not.toMatch(/\*|profiles|rsvps|private_details|description/);
    expect(Object.fromEntries(titles)).toMatchObject({
      content_type: "eq.event", field_name: "eq.title", target_locale: "eq.en",
      is_stale: "eq.false", or: "(ai_reviewed_at.not.is.null,translation_status.eq.human)",
    });
  });

  it("hides unknown times, duplicates, ended or inconsistent schedules, nonlocal and suppressed rows", async () => {
    const series = { series_id: "weekly", event_series: { status: "active" } };
    const calls = catalog([
      { time_inferred: "true" }, { time_precision: "approximate" },
      { time_precision: "tba" }, { time_precision: "date_only" },
      { starts_at: "2026-12-18T16:59:00Z", ends_at: null },
      { schedule_policy: "dates_known_time_tbd" }, { discovery_duplicate_of: "other" },
      { starts_at: "2026-12-18T07:00:00Z", ends_at: null },
      { starts_at: "2026-12-18T10:00:00Z", ends_at: now.toISOString() },
      { ends_at: "2026-12-17T14:00:00Z" }, { address: "Lâm Đồng" },
      { latitude: 21.028, longitude: 105.834 }, { slug: "../admin" },
      { ...series, event_series: null }, { ...series, event_series: { status: "paused" } },
      { ...series, event_series: { status: "active", public_access: "restricted" } },
      { ...series, event_series: { status: "active", activity_admin_suppressed_at: "2026-12-01" } },
    ].map(values => ({ ...event, ...values })));
    expect(await loadVoiceCatalog("en", now)).toEqual([]);
    expect(calls).toHaveLength(1);
  });

  it("resolves live and future events with public venue precedence and preserves source titles", async () => {
    const venue = { name: "House", latitude: 11.94, longitude: 108.44, address: "Public road" };
    const recurring = { ...event, series_id: "weekly", event_series: { status: "active", venues: venue } };
    const calls = catalog([
      { ...recurring, starts_at: "2026-12-18T10:00:00Z", ends_at: null },
      { ...recurring, id: "event-2", venue_id: "cafe", venues: { ...venue, name: "Cafe 2" } },
    ]);
    const rows = await loadVoiceCatalog("vi", now);
    expect(rows.map(row => row.venue)).toEqual(["House", "Cafe 2"]);
    expect(rows.map(row => row.title)).toEqual([event.title, event.title]);
    expect(calls).toHaveLength(1);
  });

  it("can fall back to an original title but never reports an outage as no events", async () => {
    catalog([event], null);
    expect((await loadVoiceCatalog("en", now))[0].title).toBe(event.title);
    catalog(null);
    await expect(loadVoiceCatalog("en", now)).rejects.toThrow("voice_catalog_unavailable");
  });
});
