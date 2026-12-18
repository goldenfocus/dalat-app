// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const network = vi.fn<typeof fetch>();
const origin = "https://dalat.app";
function audio(size = 3200, locale = "vi", headers: Record<string, string> = {}) {
  return new Request(origin + "/api/search/voice/transcribe?locale=" + locale, {
    method: "POST", headers: { origin, "content-type": "application/octet-stream", ...headers },
    body: new Uint8Array(size),
  });
}

beforeEach(() => {
  vi.stubEnv("DALAT_VOICE_TOKEN", "x".repeat(64));
  vi.stubEnv("DALAT_VOICE_LOCAL_FORWARD", "1");
  vi.stubGlobal("fetch", network);
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("microphone turns", () => {
  it("only accepts same-origin bounded PCM and known locales", async () => {
    expect((await POST(audio(3200, "en", { origin: "https://other.invalid" }))).status).toBe(403);
    expect((await POST(audio(3200, "en", { "content-type": "audio/webm" }))).status).toBe(415);
    expect((await POST(audio(3200, "xx"))).status).toBe(400);
    expect((await POST(audio(480002, "en", { "content-length": "300" }))).status).toBe(413);
    for (const size of [0, 100, 3201]) expect((await POST(audio(size))).status).toBe(400);
    expect(network).not.toHaveBeenCalled();
  });

  it("accepts a 15-second clip with no Content-Length and never returns worker diagnostics or audio", async () => {
    network.mockResolvedValueOnce(Response.json({ text: "Tối nay có gì?", internal: true }));
    const response = await POST(audio(480000));
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ text: "Tối nay có gì?" });
    const [url, init] = network.mock.calls[0];
    expect(url).toBe("http://127.0.0.1:11511/voice");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ task: "transcribe", locale: "vi" });
    expect(Buffer.from(body.pcm, "base64")).toHaveLength(480000);
  });

  it("sends nothing without the dedicated key and fails closed on upstream errors", async () => {
    network.mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ text: "x".repeat(281) }));
    expect((await POST(audio())).status).toBe(429);
    expect((await POST(audio())).status).toBe(503);
    vi.stubEnv("DALAT_VOICE_TOKEN", "");
    expect((await POST(audio())).status).toBe(503);
    expect(network).toHaveBeenCalledTimes(2);
  });
});
