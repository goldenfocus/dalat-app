import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "./route";

const { createClient, revalidatePath } = vi.hoisted(() => ({
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("next/cache", () => ({ revalidatePath }));

interface MockOptions {
  signedIn?: boolean;
  allowed?: boolean;
  updated?: { planned_game_modes: string[] } | null;
}

function mockClient({ signedIn = true, allowed = false, updated = { planned_game_modes: ["duel", "teams"] } }: MockOptions = {}) {
  const read = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: "event-id" }, error: null }) };
  read.select.mockReturnValue(read);
  read.eq.mockReturnValue(read);
  const write = { update: vi.fn(), eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: updated, error: null }) };
  write.update.mockReturnValue(write);
  write.eq.mockReturnValue(write);
  write.select.mockReturnValue(write);
  const from = vi.fn().mockReturnValueOnce(read).mockReturnValueOnce(write);
  const rpc = vi.fn().mockResolvedValue({ data: allowed, error: null });
  createClient.mockResolvedValue({ from, rpc, auth: { getUser: async () => ({ data: { user: signedIn ? { id: "user-id" } : null } }) } });
  return { read, write, from, rpc };
}

function patch(body: unknown, origin = "https://dalat.app") {
  const request = new Request("https://dalat.app/api/events/bonfire/games", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(body),
  });
  return PATCH(request, { params: Promise.resolve({ slug: "bonfire" }) });
}

describe("event game plans", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejects cross-origin writes before touching the database", async () => {
    expect((await patch({ modes: ["teams"] }, "https://example.com")).status).toBe(403);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("rejects a guest before reading any event", async () => {
    const { from } = mockClient({ signedIn: false });
    expect((await patch({ modes: ["teams"] })).status).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });

  it.each([
    { modes: ["teams", "teams"] },
    { modes: ["room-token"] },
    { modes: [null] },
    { modes: "teams" },
  ])("rejects a malformed plan ($modes)", async ({ modes }) => {
    const { from } = mockClient();
    expect((await patch({ modes })).status).toBe(400);
    expect(from).not.toHaveBeenCalled();
  });

  it("denies signed-in attendees with no scoped editor permission", async () => {
    const { read, rpc, write } = mockClient();
    expect((await patch({ modes: ["teams"] })).status).toBe(403);
    expect(read.eq).toHaveBeenCalledWith("slug", "bonfire");
    expect(rpc).toHaveBeenCalledWith("can_edit_event", { p_event_id: "event-id" });
    expect(write.update).not.toHaveBeenCalled();
  });

  it("updates only the validated modes for the authorized event", async () => {
    const { write } = mockClient({ allowed: true });
    const response = await patch({ modes: ["teams", "duel"], venue_id: "new-venue", created_by: "new-owner" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ modes: ["duel", "teams"] });
    expect(write.eq).toHaveBeenCalledWith("id", "event-id");
    expect(write.update).toHaveBeenCalledWith({ planned_game_modes: ["duel", "teams"] });
    expect(revalidatePath).toHaveBeenCalledWith("/events/bonfire");
    expect(revalidatePath).toHaveBeenCalledWith("/vi/events/bonfire");
  });

  it("clears all modes when an editor saves an empty plan", async () => {
    const { write } = mockClient({ allowed: true, updated: { planned_game_modes: [] } });
    const response = await patch({ modes: [] });
    expect(await response.json()).toEqual({ modes: [] });
    expect(write.update).toHaveBeenCalledWith({ planned_game_modes: [] });
  });

  it("denies a silent RLS no-op after permission changes", async () => {
    mockClient({ allowed: true, updated: null });
    expect((await patch({ modes: ["teams"] })).status).toBe(403);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
