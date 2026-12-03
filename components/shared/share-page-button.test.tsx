import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SharePageButton } from "./share-page-button";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/haptics", () => ({ triggerHaptic: vi.fn() }));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

it("shares only the canonical listing URL through the native share action", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });
  const url = "https://dalat.app/vi/rentals/listing/example";
  render(<SharePageButton url={url} />);
  const button = screen.getByRole("button", { name: "share" });
  expect(button.textContent).toBe("");
  fireEvent.click(button);
  await waitFor(() => expect(share).toHaveBeenCalledWith({ url }));
});

it("shares the visible URL after client navigation, including locale, query and fragment", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });
  window.history.replaceState(null, "", "/moments");
  render(<SharePageButton />);
  window.history.replaceState(null, "", "/vi/events/bonfire/moments?sort=oldest#evening");
  fireEvent.click(screen.getByRole("button", { name: "share" }));
  await waitFor(() => expect(share).toHaveBeenCalledWith({ url: window.location.href }));
});

it("copies the exact page link when native sharing is unavailable", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  window.history.replaceState(null, "", "/de/moments?search=feuer#results");
  render(<SharePageButton />);
  fireEvent.click(screen.getByRole("button", { name: "share" }));
  expect(await screen.findByRole("button", { name: "copied" })).toBeVisible();
  expect(writeText).toHaveBeenCalledWith(window.location.href);
});

it("shares the authentication page without its recovery credentials", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });
  window.history.replaceState(null, "", "/vi/auth/reset-password?token_hash=one-time#access_token=private");
  render(<SharePageButton />);
  fireEvent.click(screen.getByRole("button", { name: "share" }));
  await waitFor(() => expect(share).toHaveBeenCalledWith({ url: window.location.origin + "/vi/auth/reset-password" }));
});
