import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EventFlyerSave } from "./event-flyer-save";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
const src = "https://cdn.dalat.app/event-media/flyer.png";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function prepareImage() {
  vi.stubGlobal("fetch", vi.fn().mockImplementation(async () =>
    new Response("original", { headers: { "Content-Type": "image/png" } })
  ));
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = vi.fn(() => "blob:flyer");
    static revokeObjectURL = vi.fn();
  });
}

it("prepares the original PNG and shares the file from the iPhone save tap", async () => {
  prepareImage();
  const share = vi.fn().mockRejectedValue(new DOMException("Dismissed", "AbortError"));
  vi.stubGlobal("navigator", { userAgent: "iPhone", canShare: () => true, share });
  render(<EventFlyerSave src={src} />);
  const save = await screen.findByRole("link", { name: "save" });
  expect(fetch).toHaveBeenCalledWith(src, expect.anything());
  expect(share).not.toHaveBeenCalled();
  fireEvent.click(save);
  const file = share.mock.calls[0][0].files[0];
  expect([file.name, file.type, file.size]).toEqual(["dalat.app-flyer.png", "image/png", 8]);
  expect(screen.queryByRole("link", { name: "openFile" })).toBeNull();
});

it("offers a real file download when native sharing is unavailable", async () => {
  prepareImage();
  render(<EventFlyerSave src={src} />);
  const save = await screen.findByRole("link", { name: "save" });
  expect(save).toHaveAttribute("download", "dalat.app-flyer.png");
  expect(save).toHaveAttribute("href", "blob:flyer");
  cleanup();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:flyer");
});

it("keeps the original accessible when image preparation fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Network error")));
  render(<EventFlyerSave src={src} />);
  expect(await screen.findByRole("link", { name: "openFile" })).toHaveAttribute("href", src);
});
