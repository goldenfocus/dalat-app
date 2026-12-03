import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ context: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/arrival/server", () => ({ arrivalContext: mocks.context }));
import { POST } from "./route";

const context = { params: Promise.resolve({ slug: "exchange" }) };
const url = "https://dalat.app/api/events/exchange/arrival/staff";
const add = (body: unknown, origin = "https://dalat.app") => POST(new NextRequest(url, {
  method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
}), context);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.context.mockResolvedValue({
    admin: { rpc: mocks.rpc }, user: { id: "manager" }, event: { id: "event" }, access: { canManage: true },
  });
  mocks.rpc.mockResolvedValue({ data: { ok: true }, error: null });
});

describe("event co-host grant", () => {
  it.each(["mai@example.test", "@MAI"])("adds by exact account identifier %s", async (identifier) => {
    const response = await add({ action: "addCoHost", identifier });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("private, no-store");
    expect(await response.json()).toEqual({ ok: true });
    expect(mocks.rpc).toHaveBeenCalledWith("arrival_add_event_cohost", {
      p_event_id: "event", p_actor_id: "manager", p_identifier: identifier,
    });
  });

  it("requires event management permission and rejects role escalation in the request", async () => {
    mocks.context.mockResolvedValueOnce({ user: { id: "cohost" }, access: { canManage: false } });
    expect((await add({ action: "addCoHost", identifier: "mai" })).status).toBe(403);
    expect((await add({ action: "addCoHost", identifier: "mai", role: "manager" })).status).toBe(400);
    expect((await add({ action: "addCoHost", identifier: "mai" }, "https://other.test")).status).toBe(403);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
