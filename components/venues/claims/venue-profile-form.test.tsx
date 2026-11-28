import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
vi.mock("@/lib/i18n/routing", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("next-intl", () => ({ useLocale: () => "en", useTranslations: () => (key: string) => key }));
vi.mock("@/lib/storage/client", () => ({ uploadFile: vi.fn() }));
vi.mock("@/components/events/event-pin-picker", () => ({
  EventPinPicker: ({ initialPin, onConfirm }: { initialPin: unknown; onConfirm: (pin: { latitude: number; longitude: number }) => void }) =>
    <button type="button" data-initial={JSON.stringify(initialPin)} onClick={() => onConfirm({ latitude: 11.9485, longitude: 108.4329 })}>pick</button>,
}));
import { VenueProfileForm } from "./venue-profile-form";
const venue = { id: "venue", slug: "social-house", name: "Social House", description: "Venue description", phone: "", email: "", website_url: "", facebook_url: "", instagram_url: "", logo_url: "", operating_hours: null, address: "57 An Bình, Phường Xuân Hương, Đà Lạt", latitude: 11.92462, longitude: 108.4371 };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("saves a venue with blank optional contact fields as null", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetcher);
  render(<VenueProfileForm venue={venue} />);
  fireEvent.click(screen.getByRole("button", { name: "save" }));
  await screen.findByText("saved");
  const body = JSON.parse(fetcher.mock.calls[0][1].body);
  expect(body).toMatchObject({ name: "Social House", email: null, phone: null, website_url: null, description: venue.description });
  expect(body).not.toHaveProperty("address");
  expect(body).not.toHaveProperty("latitude");
});
it("asks for a fresh pin before saving a different street address", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetcher);
  render(<VenueProfileForm venue={venue} />);
  fireEvent.change(screen.getByLabelText("address"), { target: { value: " 136 Phan Đình Phùng, Phường Xuân Hương, Đà Lạt " } });
  expect(screen.getByRole("status")).toHaveTextContent("pinRequired");
  fireEvent.click(screen.getByRole("button", { name: "save" }));
  const picker = await screen.findByRole("button", { name: "pick" });
  expect(fetcher).not.toHaveBeenCalled();
  expect(picker).toHaveAttribute("data-initial", "null");
  fireEvent.click(picker);
  fireEvent.click(screen.getByRole("button", { name: "save" }));
  await screen.findByText("saved");
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({
    address: "136 Phan Đình Phùng, Phường Xuân Hương, Đà Lạt", latitude: 11.9485, longitude: 108.4329,
  });
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
it("saves a respelled address on the same street with its existing pin", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetcher);
  render(<VenueProfileForm venue={venue} />);
  fireEvent.change(screen.getByLabelText("address"), { target: { value: "57 An Binh, Xuan Huong Ward, Da Lat" } });
  fireEvent.click(screen.getByRole("button", { name: "save" }));
  await screen.findByText("saved");
  const body = JSON.parse(fetcher.mock.calls[0][1].body);
  expect(body.address).toBe("57 An Binh, Xuan Huong Ward, Da Lat");
  expect(body).not.toHaveProperty("latitude");
});
it("recovers the save button after a network error", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  render(<VenueProfileForm venue={venue} />);
  fireEvent.click(screen.getByRole("button", { name: "save" }));
  await screen.findByText("failed");
  await waitFor(() => expect(screen.getByRole("button", { name: "save" })).not.toBeDisabled());
});
