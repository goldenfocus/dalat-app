import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isGeneratedEventFallback, resolveEventCover } from "./event-cover";

const photo = { id: "moment", event_id: "old", media_url: "https://cdn.dalat.app/real.jpg",
  events: { status: "published", has_private_details: false, tribe_id: null, tribe_visibility: "members_only" } };
const event = { id: "new", image_url: null, fallback_image_url: photo.media_url,
  fallback_moment_id: photo.id, fallback_photo_credit: "yan" };

function client(rows: unknown[]) {
  const query = { select: vi.fn(), in: vi.fn(), eq: vi.fn(), not: vi.fn() };
  query.select.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.not.mockResolvedValue({data: rows});
  const from = vi.fn().mockReturnValue(query);
  return { db: { from } as unknown as SupabaseClient, from, query };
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
  it("recognizes only the hosted generated fallback and prefers a real series cover", async () => {
    const url = "https://cdn.dalat.app/event-media/ai-fallback/asset.png";
    expect(isGeneratedEventFallback(url)).toBe(true);
    expect(isGeneratedEventFallback("https://other.test/" + url)).toBe(false);
    const generated = {...event, fallback_moment_id: null, fallback_image_url: url};
    expect(await resolveEventCover(client([]).db, generated)).toEqual({url});
    expect(await resolveEventCover(client([]).db, generated, "series.jpg")).toEqual({url:"series.jpg"});
  });
});
