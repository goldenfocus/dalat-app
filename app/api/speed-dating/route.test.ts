import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const native = vi.hoisted(() => ({ runSpeedDatingCommand: vi.fn() }));
vi.mock("@/lib/speed-dating/native", () => native);

const preview = "https://dalat-preview.vercel.app";
const path = "/api/speed-dating";

beforeEach(() => {
  vi.stubEnv("SPEED_DATING_ENABLED", "1");
  vi.stubEnv("SPEED_DATING_EVENT_SLUG", "one-more-conversation");
  vi.stubEnv("VERCEL_ENV", "preview");
  native.runSpeedDatingCommand.mockReset().mockResolvedValue({ guest: null, signedIn: false, hostAccess: false });
});

afterEach(() => vi.unstubAllEnvs());

it("keeps the live origin closed even when the preview configuration is set", async () => {
  const response = await GET(new Request(`https://dalat.app${path}`));
  expect(response.status).toBe(404);
  expect(native.runSpeedDatingCommand).not.toHaveBeenCalled();
});

it("passes the host view hint through the same-origin API without granting authority", async () => {
  const response = await POST(new Request(`${preview}${path}?view=host`, {
    method: "POST",
    headers: { origin: preview, "content-type": "application/json" },
    body: JSON.stringify({ action: "hostCheckIn", payload: { guestId: "test" } }),
  }));
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(native.runSpeedDatingCommand).toHaveBeenCalledWith("one-more-conversation", {
    action: "hostCheckIn", payload: { guestId: "test" }, view: "host",
  });
});

it("rejects mutations from another origin before reading private event state", async () => {
  const response = await POST(new Request(`${preview}${path}`, {
    method: "POST",
    headers: { origin: "https://different-origin.example", "content-type": "application/json" },
    body: JSON.stringify({ action: "checkIn" }),
  }));
  expect(response.status).toBe(403);
  expect(native.runSpeedDatingCommand).not.toHaveBeenCalled();
});
