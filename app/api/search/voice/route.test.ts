// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const { after, catalog, createClient, discover } = vi.hoisted(() => ({
  after: vi.fn<(callback: () => Promise<void>) => void>(),
  catalog: vi.fn(), createClient: vi.fn(), discover: vi.fn(),
}));
vi.mock("next/server", () => ({ after }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => () => "What's on tonight?" }));
vi.mock("@/lib/voice/catalog", () => ({ loadVoiceCatalog: catalog }));
vi.mock("@/lib/voice/discover", () => ({ discoverVoiceEvent: discover }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

const origin = "https://dalat.app";
const query = { locale: "en", question: "Hey, what's going on tonight?" };
const filtered = { ...query, question: "Any jazz tonight?" };
const event = {
  id: "35f83e34-975d-4484-8f13-c86d7b609712", slug: "live-music",
  title: "Live music", originalTitle: "Nhạc sống", venue: "House", category: "performance",
  startsAt: "2026-12-18T12:00Z", endsAt: "2026-12-18T14:00Z",
};
const choice = { topic: "music", window: "tonight", picks: [0, 0, 888] };
const lead = "https://maylangthang.com.vn/shows/demo";
const network = vi.fn<typeof fetch>();

function request(payload: unknown = query, overrides: Record<string, string> = {}) {
  const body = JSON.stringify(payload);
  return new Request(origin + "/api/search/voice", {
    method: "POST", body, headers: {
      origin, "content-type": "application/json; charset=utf-8",
      "content-length": String(Buffer.byteLength(body)), "x-vercel-forwarded-for": "203.0.113.27",
      ...overrides,
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T11:15Z"));
  vi.stubEnv("DALAT_VOICE_TOKEN", "x".repeat(32));
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("DALAT_VOICE_LOCAL_FORWARD", "0");
  vi.stubEnv("DALAT_VOICE_DISCOVERY", "1");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only");
  vi.stubGlobal("fetch", network);
  catalog.mockResolvedValue([event]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/search/voice", () => {
  it("rejects invalid requests before any catalog lookup, model call or background work", async () => {
    expect((await POST(request(query, { origin: "https://caller.invalid" }))).status).toBe(403);
    expect((await POST(request(query, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(request(query, { "content-length": "6145" }))).status).toBe(413);
    expect((await POST(request({ ...query, urls: [lead] }))).status).toBe(400);
    expect(catalog).not.toHaveBeenCalled();
    expect(network).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();
  });

  it("answers the unfiltered opening question immediately and still searches the web after responding", async () => {
    const response = await POST(request());
    expect(await response.json()).toMatchObject({ events: [event], local: false, detail: "list" });
    expect(network).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledOnce();
    network.mockResolvedValueOnce(Response.json({ urls: [] }));
    await after.mock.calls[0][0]();
    expect(JSON.parse(String(network.mock.calls[0][1]?.body))).toMatchObject({ task: "discover", topic: "events" });
  });

  it("uses catalog indices for follow-ups, returns a private reply, then researches only the topic and time", async () => {
    network.mockResolvedValueOnce(Response.json(choice)).mockResolvedValueOnce(Response.json({ urls: [lead] }));
    const history = [{ question: "Earlier?", ids: [event.id, "61bc8f01-5cf5-4f0e-a2db-b00a8567d210"] }];
    const response = await POST(request({ ...query, question: "Music from https://caller.invalid?", history }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({ events: [event], local: false, clarify: false });
    expect(network).toHaveBeenCalledTimes(1);
    const [url, options] = network.mock.calls[0];
    expect(url).toBe("https://dalat-ai.goldenfoc.us/voice");
    expect(options).toMatchObject({ method: "POST", redirect: "error", cache: "no-store" });
    const select = JSON.parse(String(options?.body));
    expect(select).toMatchObject({
      task: "select", now: "2026-12-18T18:15", client: expect.stringMatching(/^[0-9a-f]{32}$/),
      history: [{ question: "Earlier?", picks: [0] }], catalog: [{ index: 0, title: event.title, start: "2026-12-18T19:00" }],
    });
    for (const value of [...history[0].ids, event.slug, "203.0.113.27"]) expect(options?.body).not.toContain(value);

    expect(after).toHaveBeenCalledTimes(1);
    await after.mock.calls[0][0]();
    expect(JSON.parse(String(network.mock.calls[1][1]?.body))).toEqual({
      task: "discover", topic: "music", start: "2026-12-18T18:15", end: "2026-12-19T04:00", client: select.client,
    });
    // Even an enabled preview with configured database variables cannot acquire a write client.
    expect(createClient).not.toHaveBeenCalled();
    expect(discover).not.toHaveBeenCalled();
  });

  it.each([
    { disposition: "created", expected: [lead] },
    { disposition: "existing", expected: [lead, lead + "-two"] },
  ])("checks distinct leads and stops after one creation (first lead $disposition)", async ({ disposition, expected }) => {
    vi.stubEnv("VERCEL_ENV", "production");
    createClient.mockReturnValue({ test: true });
    discover.mockResolvedValueOnce(disposition).mockResolvedValue("created");
    network.mockResolvedValueOnce(Response.json({ ...choice, picks: [] }))
      .mockResolvedValueOnce(Response.json({ urls: [lead, lead, lead + "-two"] }));
    const response = await POST(request(filtered));
    expect(await response.json()).toMatchObject({ events: [], local: false });
    expect(discover).not.toHaveBeenCalled();
    await after.mock.calls[0][0]();
    expect(discover.mock.calls.map(([, url]) => url)).toEqual(expected);
    expect(discover).toHaveBeenCalledWith({ test: true }, lead, {
      start: new Date("2026-12-18T10:00Z"), end: new Date("2026-12-18T21:00Z"),
    }, expect.any(Date));
  });

  it("never returns arbitrary model prose or launches research after invalid output", async () => {
    network.mockImplementation(async () => Response.json({ ...choice, answer: "Invented show" }));
    const reply = await (await POST(request(filtered))).json();
    expect(reply).toEqual({});
    expect(JSON.stringify(reply)).not.toContain("Invented show");
    const specific = await POST(request({ ...query, question: "Jazz only?" }));
    expect(specific.status).toBe(503);
    expect(await specific.json()).toEqual({});
    expect(after).not.toHaveBeenCalled();
  });

  it("can still answer a generic tonight request without a bridge, but not without a catalog", async () => {
    vi.stubEnv("DALAT_VOICE_TOKEN", "");
    expect(await (await POST(request())).json()).toMatchObject({ events: [event], local: true });
    catalog.mockRejectedValue(new Error("catalog offline"));
    expect((await POST(request())).status).toBe(503);
    expect(network).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();
  });

  it("propagates capacity limits instead of bypassing them through fallback", async () => {
    network.mockResolvedValueOnce(new Response("private error", { status: 429 }));
    const response = await POST(request(filtered));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({});
    expect(after).not.toHaveBeenCalled();
  });

  it("keeps out-of-scope turns out of discovery", async () => {
    network.mockResolvedValueOnce(Response.json({ ...choice, window: "other" }));
    expect(await (await POST(request({ ...query, question: "How about next year?" }))).json()).toMatchObject({ events: [], clarify: true });
    expect(after).not.toHaveBeenCalled();
  });
});
