import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { EventShareButton } from "./event-share-button";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("copies the bare event URL and keeps invitation details in Share", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share, clipboard: { writeText } });

  const eventUrl = `${window.location.origin}/events/sunday-yoga`;
  render(
    <NextIntlClientProvider locale="en" messages={{ invite: en.invite }} timeZone="Asia/Ho_Chi_Minh">
      <EventShareButton
        eventSlug="sunday-yoga"
        eventTitle="Sunday yoga"
        eventDescription="Bring a mat."
        startsAt="2026-12-06T01:00:00Z"
      />
    </NextIntlClientProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Copied!"));
  expect(writeText.mock.calls).toEqual([[eventUrl]]);
  expect(share).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Share event" }));
  expect(share).toHaveBeenCalledWith({
    title: "Sunday yoga",
    text: expect.stringContaining("Bring a mat."),
    url: eventUrl,
  });
  expect(writeText).toHaveBeenCalledTimes(1);
});
