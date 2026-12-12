import { afterEach, beforeEach, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const getUser = vi.hoisted(() => vi.fn());
const translations = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser }, rpc }) }));
vi.mock("@/lib/cache/server-cache", () => ({ CACHE_TAGS: { events: "events" } }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/event-translation", () => ({ schedulePublishedEventTranslations: translations }));
import { POST } from "./route";

const sourceId = "6516bf98-72d1-44b7-873f-80cfaf1ca30c";
const context = { params: Promise.resolve({ slug: sourceId }) };
function submit(overrides = {}) {
  return POST(new Request("https://dalat.app/api/events/" + sourceId + "/recurrence", {
    method: "POST",
    body: JSON.stringify({ changes: { starts_at: "2026-12-15T17:05:00.000Z", title: "English" },
      rrule: "FREQ=WEEKLY;BYDAY=WE;COUNT=3", until: null, count: 3, ...overrides }),
  }), context);
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-12T00:00:00Z"));
  getUser.mockResolvedValue({ data: { user: { id: "organizer" } } });
  rpc.mockResolvedValue({ data: { event_slug: "english", slug: "english-series", event_ids: ["second", "third"] } });
});
afterEach(() => vi.useRealTimers());

it("saves edits, attaches the existing event, and inserts only the two additional Wednesdays in one transaction", async () => {
  expect((await submit()).status).toBe(200);
  expect(rpc).toHaveBeenCalledExactlyOnceWith("convert_event_to_series", {
    p_event_id: sourceId, p_changes: { starts_at: "2026-12-15T17:05:00.000Z", title: "English" },
    p_rrule: "FREQ=WEEKLY;BYDAY=WE;COUNT=3", p_count: 3, p_until: null, p_dates: ["2026-12-23", "2026-12-30"],
  });
  expect(translations).toHaveBeenCalledWith(["second", "third"]);
});
it("requires a signed-in organizer before saving", async () => {
  getUser.mockResolvedValue({ data: { user: null } });
  expect((await submit()).status).toBe(401);
  expect(rpc).not.toHaveBeenCalled();
});
it("keeps malformed calendar dates and invalid weekdays out of the scheduler", async () => {
  expect((await submit({ until: "2027-02-30" })).status).toBe(400);
  expect((await submit({ rrule: "FREQ=MONTHLY;BYDAY=5ZZ" })).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});
it("returns the database authorization result without reporting a successful save", async () => {
  rpc.mockResolvedValue({ error: { code: "42501", message: "Not authorized" } });
  expect((await submit()).status).toBe(403);
  expect(translations).not.toHaveBeenCalled();
});
