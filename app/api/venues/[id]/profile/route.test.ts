import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ editor: vi.fn(), update: vi.fn(), current: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("@/lib/venues/access", () => ({ venueEditor: mocks.editor }));
vi.mock("@/lib/experiences/server", () => ({ experienceAdmin: () => ({ from: () => ({
  update: mocks.update, select: () => ({ eq: () => ({ maybeSingle: mocks.current }) }),
}) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: mocks.revalidateTag }));
vi.mock("@/lib/cache/server-cache", () => ({ CACHE_TAGS: { events: "events" } }));
import { PATCH } from "./route";
const context = { params: Promise.resolve({ id: "venue" }) };
const request = (body: unknown) => new Request("https://dalat.app/api/venues/venue/profile", { method: "PATCH", body: JSON.stringify(body) });
const oldPin = "https://www.google.com/maps/search/?api=1&query=11.92462%2C108.43710";
const saved = (google_maps_url: string | null = oldPin) =>
  mocks.current.mockResolvedValue({ data: { address: "57 An Bình, Phường Xuân Hương, Đà Lạt, Lâm Đồng", google_maps_url } });
const moved = { address: "136 Phan Đình Phùng, Phường Xuân Hương, Đà Lạt, Lâm Đồng", latitude: 11.9485, longitude: 108.4329 };
beforeEach(() => { vi.clearAllMocks(); mocks.editor.mockResolvedValue({ user: { id: "owner" } }); mocks.update.mockReturnValue({ eq: async () => ({ error: null }) }); saved(); });
it("saves a trimmed venue name without changing its canonical slug", async () => {
  expect((await PATCH(request({ name: " Socialhouse Dalat " }), context)).status).toBe(200);
  expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ name: "Socialhouse Dalat" }));
  expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("slug");
});
it("rejects blank names and non-editors", async () => {
  expect((await PATCH(request({ name: " " }), context)).status).toBe(400);
  expect(mocks.update).not.toHaveBeenCalled();
  mocks.editor.mockResolvedValue(null);
  expect((await PATCH(request({ name: "New name" }), context)).status).toBe(403);
});
it("refuses a new street address that would keep the old map pin", async () => {
  const response = await PATCH(request({ address: moved.address }), context);
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual({ error: "pin_required" });
  expect(mocks.update).not.toHaveBeenCalled();
});
it("moves a venue to the owner's address and pin", async () => {
  expect((await PATCH(request(moved), context)).status).toBe(200);
  expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
    ...moved, geocode_source: "owner_pin",
    google_maps_url: "https://www.google.com/maps/search/?api=1&query=11.9485,108.4329",
  }));
  expect(mocks.revalidateTag).toHaveBeenCalledWith("events", "max");
});
it("keeps a Google listing link when the owner sets a pin", async () => {
  saved("https://maps.google.com/?cid=123");
  expect((await PATCH(request(moved), context)).status).toBe(200);
  expect(mocks.update.mock.calls[0][0]).not.toHaveProperty("google_maps_url");
});
it("accepts a respelled address on the same street without a new pin", async () => {
  expect((await PATCH(request({ address: "57 An Binh, Xuan Huong Ward, Da Lat" }), context)).status).toBe(200);
  const update = mocks.update.mock.calls[0][0];
  expect(update).toMatchObject({ address: "57 An Binh, Xuan Huong Ward, Da Lat" });
  expect(update).not.toHaveProperty("latitude");
  expect(update).not.toHaveProperty("geocode_source");
});
it("rejects half a pin and a missing venue", async () => {
  expect((await PATCH(request({ latitude: 11.94 }), context)).status).toBe(400);
  mocks.current.mockResolvedValue({ data: null });
  expect((await PATCH(request(moved), context)).status).toBe(404);
  expect(mocks.update).not.toHaveBeenCalled();
});
