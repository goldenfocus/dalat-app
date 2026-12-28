import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { EventAttribution } from "./event-attribution";

const submit = vi.hoisted(() => vi.fn());
vi.mock("@/lib/events/listing-actions", () => ({ submitListingRequest: submit }));
vi.mock("@/lib/i18n/routing", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  submit.mockReset();
});

function open(curated = true, signedIn = true) {
  render(<NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Ho_Chi_Minh">
    <EventAttribution eventId="event" slug="example" curated={curated} signedIn={signedIn} />
  </NextIntlClientProvider>);
}

const t = messages.events;
it("preserves the listing as the return destination without collecting anonymous proof", () => {
  open(true, false);
  fireEvent.click(screen.getByText(t.claimListing));
  expect(screen.getByRole("link")).toHaveAttribute("href", "/auth/login?next=%2Fevents%2Fexample%23listing");
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(submit).not.toHaveBeenCalled();
});

it("keeps corrections available on confirmed listings without a claim or AI credit", () => {
  open(false);
  expect(screen.queryByText(t.claimListing)).toBeNull();
  expect(screen.queryByText(/Dalat.app AI/)).toBeNull();
  fireEvent.click(screen.getByText(t.reportListing));
  expect(screen.getByRole("combobox")).toHaveValue("correct");
});

it.each(["claim", "correct", "remove"])("sends a %s request for review", async kind => {
  submit.mockResolvedValue(true);
  open();
  fireEvent.click(screen.getByText(kind === "claim" ? t.claimListing : t.reportListing));
  if (kind === "remove") fireEvent.change(screen.getByRole("combobox"), { target: { value: "remove" } });
  const details = "https://example.org/official-event";
  fireEvent.change(screen.getByRole("textbox"), { target: { value: details } });
  fireEvent.click(screen.getByText(t.listingSend));
  expect(await screen.findByRole("status")).toHaveTextContent(t.listingSent);
  expect(submit).toHaveBeenCalledWith({ eventId: "event", kind, details });
  expect(screen.queryByRole("textbox")).toBeNull();
});
