import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mock = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  rpc: vi.fn(),
  ai: vi.fn(),
  link: vi.fn(),
  transcribe: vi.fn(),
  profile: vi.fn(),
  matches: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({
  auth: { getUser: mock.getUser }, from: mock.from, rpc: mock.rpc,
}) }));
vi.mock("@/lib/events/intake-model", () => ({ extractEventIntake: mock.ai }));
vi.mock("@/lib/events/intake-matches", () => ({ matchIntakeDraft: mock.matches }));
vi.mock("@/lib/events/event-suggestion", () => ({ fetchEventSourcePreview: mock.link }));
vi.mock("@/lib/experiences/provider", () => ({ transcribe: mock.transcribe }));

const request = (body: unknown, origin = "https://dalat.app") => new Request(
  "https://dalat.app/api/events/intake",
  { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) },
);

beforeEach(() => {
  vi.resetAllMocks();
  mock.getUser.mockResolvedValue({ data: { user: { id: "host" } } });
  mock.from.mockReturnValue({ select: () => ({ eq: () => ({ single: mock.profile }) }) });
  mock.profile.mockResolvedValue({ data: { display_name: "Organizer", username: "organizer" } });
  mock.rpc.mockResolvedValue({ data: { allowed: true } });
  mock.matches.mockImplementation(async (_db, _userId, draft) => draft);
});

describe("draft-only event intake", () => {
  it("rejects cross-site, anonymous and incomplete-profile requests before processing evidence", async () => {
    expect((await POST(request({ kind: "paste", text: "test" }, "https://other.example"))).status).toBe(403);
    mock.getUser.mockResolvedValueOnce({ data: { user: { id: "host", is_anonymous: true } } });
    expect((await POST(request({ kind: "paste", text: "test" }))).status).toBe(401);
    mock.profile.mockResolvedValueOnce({ data: { display_name: "Anonymous", username: "anonymous" } });
    expect((await POST(request({ kind: "paste", text: "test" }))).status).toBe(403);
    expect(mock.rpc).not.toHaveBeenCalled();
    expect(mock.ai).not.toHaveBeenCalled();
  });

  it("returns a pasted announcement as a reviewable draft, without persisting anything", async () => {
    mock.ai.mockResolvedValue({ title: "Chợ cuối tuần", date: "2026-12-07", time: "6 pm", locationName: "Secret venue", address: null });
    const source = "Chợ cuối tuần, 2026-12-07, 6 pm";
    const response = await POST(request({ kind: "paste", text: source }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ draft: {
      title: "Chợ cuối tuần", description: source, date: "2026-12-07", time: "18:00", locationName: "", address: "",
    } });
    expect(mock.from).toHaveBeenCalledTimes(1);
    expect(mock.from).toHaveBeenCalledWith("profiles");
    expect(mock.rpc).toHaveBeenCalledTimes(1);
    expect(mock.rpc).toHaveBeenCalledWith("check_rate_limit", expect.objectContaining({ p_action: "event_intake" }));
  });

  it("leaves a third-party link without automatic images or a guessed schedule", async () => {
    const url = "https://lu.ma/example";
    mock.link.mockResolvedValue({ url, title: "Music Meetup", content: "Full description.", publishDate: "2026-12-06", imageUrls: ["https://source.example/cover"] });
    mock.ai.mockRejectedValue(new Error("provider down"));
    const response = await POST(request({ kind: "paste", text: url }));
    expect(mock.link).toHaveBeenCalledWith(url);
    expect(await response.json()).toEqual({ draft: {
      title: "", description: "", date: "", time: "", locationName: "", address: "", sourceUrl: url,
    } });
  });

  it("keeps unsupported link errors actionable and never runs the model on a failed preview", async () => {
    mock.link.mockRejectedValue(new Error("unavailable"));
    const response = await POST(request({ kind: "paste", text: "https://private.example/event" }));
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ code: "link_unavailable" });
    expect(mock.ai).not.toHaveBeenCalled();
  });

  it("keeps a transcript editable if extraction is unavailable and rejects non-audio signatures", async () => {
    const bad = await POST(request({ kind: "voice", format: "webm", audio: "abcdefgh" }));
    expect(bad.status).toBe(400);
    expect(mock.transcribe).not.toHaveBeenCalled();
    mock.transcribe.mockResolvedValue({ text: "A poetry night at the public library." });
    mock.ai.mockRejectedValue(new Error("provider down"));
    const audio = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x01]).toString("base64");
    const response = await POST(request({ kind: "voice", format: "webm", audio }));
    expect(mock.transcribe).toHaveBeenCalledWith(audio, "webm");
    expect(await response.json()).toMatchObject({
      transcript: "A poetry night at the public library.",
      draft: { description: "A poetry night at the public library.", date: "", time: "" },
    });
  });
});
