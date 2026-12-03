// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { GANEYA_LAUNCH_EVENT_SLUG } from "@/lib/arrival/ganeya-offer";

const mock = vi.hoisted(() => ({ context: vi.fn(), from: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/arrival/server", () => ({ arrivalContext: mock.context }));
import { POST } from "./route";

const requestId = "70000000-0000-4000-8000-000000000001";
const userId = "70000000-0000-4000-8000-000000000002";
const drinkId = "70000000-0000-4000-8000-000000000003";
const params = { params: Promise.resolve({ slug: GANEYA_LAUNCH_EVENT_SLUG }) };
const request = (origin = "https://dalat.app") => new Request("https://dalat.app/api/default-drink", {
  method: "POST", headers: { origin, "Content-Type": "application/json" },
  body: JSON.stringify({ requestId, userId }),
}) as NextRequest;
const hostContext = {
  admin: { from: mock.from, rpc: mock.rpc }, user: { id: "host" },
  event: { id: "event", sponsorship: { eligibleItemIds: [drinkId] } },
  access: { canWelcome: true, canOrder: true },
};

function row(data: { id: string } | null) {
  const query = { select: vi.fn(), eq: vi.fn(), in: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data, error: null }) };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.in.mockReturnValue(query);
  return query;
}

beforeEach(() => {
  vi.resetAllMocks();
  mock.context.mockResolvedValue(hostContext);
  mock.from.mockImplementation(table => row({ id: table === "venue_menu_items" ? drinkId : "participant" }));
  mock.rpc.mockResolvedValue({ error: null });
});

it("reserves the venue's configured Sapporo for the checked-in guest through the same ledger", async () => {
  expect((await POST(request(), params)).status).toBe(200);
  expect(mock.rpc).toHaveBeenCalledWith("arrival_reserve", {
    p_event_id: "event", p_actor_id: userId, p_request_id: requestId,
    p_payload: { addItems: true, sponsoredItemId: drinkId, items: [{ item_id: drinkId, qty: 1 }] },
  });
});

it("blocks cross-origin, unauthorized and absent-guest requests before reserving", async () => {
  expect((await POST(request("https://other.example"), params)).status).toBe(403);
  mock.context.mockResolvedValueOnce({ ...hostContext, access: { canWelcome: true, canOrder: false } });
  expect((await POST(request(), params)).status).toBe(403);
  mock.from.mockImplementation(table => row(table === "venue_menu_items" ? { id: drinkId } : null));
  expect((await POST(request(), params)).status).toBe(400);
  expect(mock.rpc).not.toHaveBeenCalled();
});

