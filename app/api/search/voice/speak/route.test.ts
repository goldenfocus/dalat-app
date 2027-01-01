// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { issueNarration } from "@/lib/voice/narration";
import { VOICES } from "@/lib/voice/voices";

const { renderSpeech } = vi.hoisted(() => ({ renderSpeech: vi.fn() }));
vi.mock("@/lib/voice/realtime-speech", () => ({ renderSpeech }));
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale }: { locale: string }) => (key: string) => locale + " " + key,
}));

const transport = vi.fn<typeof fetch>();
const origin = "https://dalat.app";
const now = new Date("2027-01-01T10:00:00Z");
const preview = { voice: "marin", preview: true, locale: "vi" };
const wav = new Uint8Array([82, 73, 70, 70]);
let POST: typeof import("./route").POST;

function request(data: unknown = preview, headers: Record<string, string> = {}) {
  return new Request(origin + "/api/search/voice/speak", {
    method: "POST", body: typeof data === "string" ? data : JSON.stringify(data),
    headers: { origin, "content-type": "application/json", "x-vercel-forwarded-for": "203.0.113.60", ...headers },
  });
}

beforeEach(async () => {
  // Isolate the module-level audio cache between tests.
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  vi.stubEnv("DALAT_VOICE_TOKEN", "b".repeat(64));
  vi.stubEnv("DALAT_SPEECH_GATEWAY_KEY", "s".repeat(64));
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("DALAT_VOICE_LOCAL_FORWARD", "0");
  vi.stubGlobal("fetch", transport);
  transport.mockImplementation(async () => Response.json({ allowed: true }));
  renderSpeech.mockResolvedValue(wav);
  ({ POST } = await import("./route"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  vi.useRealTimers();
});

describe("POST /api/search/voice/speak", () => {
  it("blocks invalid, oversized or caller-scripted requests before any reservation", async () => {
    expect((await POST(request(preview, { origin: "https://other.invalid" }))).status).toBe(403);
    expect((await POST(request(preview, { "content-type": "audio/wav" }))).status).toBe(415);
    expect((await POST(request("a".repeat(3073), { "content-length": "1" }))).status).toBe(413);
    for (const data of ["{", null, { ...preview, locale: "invalid" }, { ...preview, voice: "unknown" },
      { ...preview, preview: false }, { ...preview, ticket: "extra" }, { ...preview, text: "untrusted" },
      { voice: "ash", text: "custom speech" }, { voice: "echo", ticket: "x".repeat(2049) }]) {
      expect((await POST(request(data))).status).toBe(400);
    }
    expect(transport).not.toHaveBeenCalled();
    expect(renderSpeech).not.toHaveBeenCalled();
  });

  it("requires both the dedicated speech credential and the private bridge", async () => {
    vi.stubEnv("OPENAI_API_KEY", "unrelated-key");
    vi.stubEnv("DALAT_SPEECH_GATEWAY_KEY", " ");
    expect((await POST(request())).status).toBe(503);
    vi.stubEnv("DALAT_SPEECH_GATEWAY_KEY", "s".repeat(64));
    vi.stubEnv("DALAT_VOICE_TOKEN", "");
    expect((await POST(request())).status).toBe(503);
    expect(transport).not.toHaveBeenCalled();
    expect(renderSpeech).not.toHaveBeenCalled();
  });

  it.each(VOICES)("reserves and renders the localized sample for %s with no visitor data", async voice => {
    const req = request({ ...preview, voice });
    const response = await POST(req);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/wav");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(wav);
    const [url, init] = transport.mock.calls[0];
    expect(url).toBe("https://dalat-ai.goldenfoc.us/voice");
    expect(JSON.parse(String(init?.body))).toEqual({
      task: "reserve-speech", preview: true, client: expect.stringMatching(/^[0-9a-f]{32}$/),
    });
    expect(renderSpeech).toHaveBeenCalledWith({ voice, text: "vi sample", locale: "vi", preview: true }, req.signal);
  });

  it("separates cached samples by locale and voice and expires them after 24 hours", async () => {
    await POST(request());
    await POST(request({ ...preview, voice: "ash" }));
    await POST(request({ ...preview, locale: "en" }));
    vi.setSystemTime(+now + 86_399_999);
    expect((await POST(request())).status).toBe(200);
    expect(transport).toHaveBeenCalledTimes(3);
    expect(renderSpeech).toHaveBeenCalledTimes(3);
    vi.setSystemTime(+now + 86_400_000);
    await POST(request());
    expect(transport).toHaveBeenCalledTimes(4);
    expect(renderSpeech).toHaveBeenCalledTimes(4);
  });

  it("checks the ticket before cached playback, including tampering and the 15-minute cutoff", async () => {
    const ticket = (await issueNarration("en", undefined, undefined, true, now))!;
    const data = { voice: "cedar", ticket };
    const req = request(data);
    expect((await POST(req)).status).toBe(200);
    expect(JSON.parse(String(transport.mock.calls[0][1]?.body))).toMatchObject({ task: "reserve-speech", preview: false });
    expect(renderSpeech).toHaveBeenCalledWith({
      voice: "cedar", text: "en clarify", locale: "en", preview: false,
    }, req.signal);
    expect((await POST(request(data))).status).toBe(200);
    expect((await POST(request({ ...data, ticket: "x" + ticket }))).status).toBe(403);
    vi.setSystemTime(+now + 900_000);
    expect((await POST(request(data))).status).toBe(403);
    expect(transport).toHaveBeenCalledTimes(1);
    expect(renderSpeech).toHaveBeenCalledTimes(1);
    const renewed = await issueNarration("en", undefined, undefined, true, new Date());
    expect((await POST(request({ ...data, ticket: renewed }))).status).toBe(200);
    expect(renderSpeech).toHaveBeenCalledTimes(2);
  });

  it("evicts old clips when the worker reaches its memory bound", async () => {
    renderSpeech.mockResolvedValue(new Uint8Array(3 * 1024 * 1024));
    for (const voice of ["marin", "ash", "echo", "ash", "marin"]) {
      expect((await POST(request({ ...preview, voice }))).status).toBe(200);
    }
    expect(renderSpeech).toHaveBeenCalledTimes(4);
  });

  it("maps quota exhaustion to 429 and fails closed for broken or unexpected grants", async () => {
    transport.mockResolvedValueOnce(new Response("internal", { status: 429 }))
      .mockResolvedValueOnce(new Response("private", { status: 503 }))
      .mockResolvedValueOnce(Response.json({ allowed: false }))
      .mockResolvedValueOnce(Response.json({ allowed: true, unexpected: "extra" }))
      .mockRejectedValueOnce(new Error("private transport error"));
    for (const status of [429, 503, 503, 503, 503]) {
      const response = await POST(request());
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({});
    }
    expect(renderSpeech).not.toHaveBeenCalled();
  });

  it("does not leak or cache rendering failures and requires a fresh grant to retry", async () => {
    renderSpeech.mockRejectedValueOnce(new Error("private provider failure"));
    const failed = await POST(request());
    expect(failed.status).toBe(503);
    expect(await failed.json()).toEqual({});
    expect((await POST(request())).status).toBe(200);
    expect(transport).toHaveBeenCalledTimes(2);
    expect(renderSpeech).toHaveBeenCalledTimes(2);
  });
});
