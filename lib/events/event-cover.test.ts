import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isGeneratedEventFallback, resolveEventCover, resolveSeriesCover } from "./event-cover";

const photo = { id: "moment", event_id: "old", media_url: "https://cdn.dalat.app/real.jpg",
  events: { status: "published", has_private_details: false, tribe_id: null, tribe_visibility: "members_only" } };
const event = { id: "new", linked_past_event_id: "old", image_url: null, fallback_image_url: photo.media_url,
  fallback_moment_id: photo.id, fallback_photo_credit: "yan" };

function client(rows: unknown[], current: unknown[] = []) {
  const query = { select: vi.fn(), in: vi.fn(), eq: vi.fn(), not: vi.fn() };
  query.select.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.not.mockResolvedValue({data: rows});
  const from = vi.fn().mockReturnValue(query);
  const rpc = vi.fn().mockResolvedValue({ data: current });
  return { db: { from, rpc } as unknown as SupabaseClient, from, query, rpc };
}

describe("event detail cover", () => {
  it("uses the featured moment on the notification destination and credits its photographer", async () => {
    const {db, query} = client([photo]);
    expect(await resolveEventCover(db, event)).toEqual({url: photo.media_url, photoCredit: "yan"});
    expect(query.eq).toHaveBeenCalledWith("status", "published");
    expect(query.eq).toHaveBeenCalledWith("events.status", "published");
  });
  it("uses the organizer's picture first", async () => {
    const {db, from} = client([photo]);
    expect(await resolveEventCover(db, {...event, image_url: "poster"})).toEqual({url: "poster"});
    expect(from).not.toHaveBeenCalled();
  });
  it("keeps a removed or private cross-event photo out of the cover", async () => {
    const privatePhoto = {...photo, events: {...photo.events, tribe_id: "members-group"}};
    for (const rows of [[], [privatePhoto], [{...photo, events: {...photo.events, has_private_details: true}}]]) {
      expect(await resolveEventCover(client(rows).db, event, "series.jpg")).toEqual({url: "series.jpg"});
      expect(await resolveEventCover(client(rows).db, event)).toBeNull();
    }
  });
  it("renders a verified prior poster or promo and drops a stale stored URL", async () => {
    const item = {...event, fallback_moment_id: null, fallback_image_url: "old-poster"};
    const {db, rpc} = client([], [{url: "current-promo"}]);
    expect(await resolveEventCover(db, item)).toEqual({url: "current-promo"});
    expect(rpc).toHaveBeenCalledWith("get_public_event_fallback", {p_event_id: "new"});
    expect(await resolveEventCover(client([]).db, item)).toBeNull();
    expect(await resolveEventCover(client([photo]).db, {...event, linked_past_event_id: null})).toBeNull();
  });
  it("recognizes only the hosted generated fallback and prefers a real series cover", async () => {
    const url = "https://cdn.dalat.app/event-media/ai-fallback/asset.png";
    expect(isGeneratedEventFallback(url)).toBe(true);
    expect(isGeneratedEventFallback("https://other.test/" + url)).toBe(false);
    const generated = {...event, fallback_moment_id: null, fallback_image_url: url};
    expect(await resolveEventCover(client([]).db, generated)).toEqual({url});
    expect(await resolveEventCover(client([]).db, generated, "series.jpg")).toEqual({url:"series.jpg"});
  });
});

describe("series without organizer artwork", () => {
  it("uses the generated illustration attached to a public occurrence", async () => {
    const url = "https://cdn.dalat.app/event-media/ai-fallback/series.png";
    const query = {
      select: vi.fn(), eq: vi.fn(), or: vi.fn(), gte: vi.fn(), order: vi.fn(), limit: vi.fn(),
      maybeSingle: vi.fn().mockResolvedValue({data: { id: "edition", image_url: null, fallback_image_url: url }}),
    };
    for (const fn of [query.select, query.eq, query.or, query.gte, query.order, query.limit]) fn.mockReturnValue(query);
    const db = { from: vi.fn().mockReturnValue(query), rpc: vi.fn().mockResolvedValue({data: []}) } as unknown as SupabaseClient;
    expect(await resolveSeriesCover(db, {id:"series", image_url:null})).toEqual({url});
    expect(query.eq).toHaveBeenCalledWith("has_private_details", false);
    expect(query.or).toHaveBeenCalledWith("tribe_id.is.null,tribe_visibility.eq.public");
  });
});
