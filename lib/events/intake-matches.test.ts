import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emptyIntakeDraft } from "./intake-draft";
import { matchIntakeDraft } from "./intake-matches";

const directory = vi.hoisted(() => vi.fn());
vi.mock("@/lib/venues/directory-search", () => ({ getVenueSearchDirectory: directory }));

const venue = {
  id: "venue-1", name: "Tiệm Ăn Nhà Làm", slug: "tiem-an-nha-lam",
  address: "3 Trần Khánh Dư, Đà Lạt", latitude: 11.95, longitude: 108.45,
  google_maps_url: "https://maps.example/venue-1",
};
const prior = { id: "older", title: "Board Games Night", slug: "board-games-older", venue_id: venue.id };
const upcoming = { id: "listed", title: prior.title, slug: "board-games-listed", venue_id: venue.id, starts_at: "2098-12-12T11:30:00Z" };

function database(future: object[] = [upcoming], past: object[] = [prior]) {
  const from = vi.fn(() => {
    const query = {
      select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(), not: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(), gte: vi.fn(() => ({ limit: async () => ({ data: future }) })),
      lt: vi.fn(() => ({ limit: async () => ({ data: past }) })),
    };
    return query;
  });
  return { db: { from } as unknown as SupabaseClient, from };
}

beforeEach(() => directory.mockResolvedValue([venue]));

describe("event intake matches", () => {
  it("links a unique venue and prioritizes the host's existing listing at the same Da Lat time", async () => {
    const { db, from } = database();
    const result = await matchIntakeDraft(db, "organizer", {
      ...emptyIntakeDraft, title: "Board Games Night", date: "2098-12-12", time: "18:30",
      locationName: "Tiem An Nha Lam",
    });
    expect(result).toMatchObject({
      venue: { id: venue.id, address: venue.address },
      existingEvent: { id: upcoming.id, sameDate: true },
      previousEventId: prior.id,
    });
    expect(from.mock.results[0].value.eq).toHaveBeenCalledWith("created_by", "organizer");
  });

  it("does not link a similarly named venue if the supplied street conflicts", async () => {
    const { db } = database();
    const result = await matchIntakeDraft(db, "organizer", {
      ...emptyIntakeDraft, title: "Board Games Night", locationName: venue.name, address: "26 An Bình",
    });
    expect(result.venue).toBeUndefined();
    expect(result.previousEventId).toBeUndefined();
    expect(result.existingEvent).toMatchObject({ id: prior.id, sameDate: false });
  });

  it("skips ambiguous venues and a different slot on the same date", async () => {
    directory.mockResolvedValueOnce([venue, { ...venue, id: "venue-2" }]);
    const { db } = database();
    const result = await matchIntakeDraft(db, "organizer", {
      ...emptyIntakeDraft, title: upcoming.title, date: "2098-12-12", time: "20:30", locationName: venue.name,
    });
    expect(result.venue).toBeUndefined();
    expect(result.existingEvent).toMatchObject({ id: prior.id, sameDate: false });
  });
});
