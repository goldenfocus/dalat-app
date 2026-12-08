import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import { EventIntake } from "./event-intake";

vi.mock("@/lib/i18n/routing", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const form = vi.hoisted(() => vi.fn());
vi.mock("./event-form", () => ({
  EventForm: (props: unknown) => { form(props); return <div data-testid="existing-form" />; },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  form.mockReset();
});

function open(locale: "en" | "vi" = "en") {
  const messages = locale === "en" ? en : viMessages;
  return render(<NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
    <EventIntake userId="host" userRole="user" initialTribeSlug="friends" />
  </NextIntlClientProvider>);
}

it("starts with paste and keeps voice and the manual form available", () => {
  open();
  expect(screen.getByRole("button", { name: /^Talk/ })).toBeVisible();
  expect(screen.getByRole("textbox", { name: "Event details or a public event link" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /^Fill in the form/ }));
  expect(screen.getByTestId("existing-form")).toBeVisible();
  expect(form).toHaveBeenLastCalledWith(expect.objectContaining({
    initialIntake: undefined, initialTribeSlug: "friends", userId: "host",
  }));
});

it("keeps an unreadable link in the editor and offers the existing form", async () => {
  const url = "https://private.example/my-event";
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, json: async () => ({ code: "link_unavailable" }) })));
  open();
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: url } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("We couldn’t read this link");
  expect(input).toHaveValue(url);
  fireEvent.click(screen.getByRole("button", { name: "Fill in the form" }));
  expect(screen.getByText("Reference link (not published):")).toBeVisible();
  expect(form).toHaveBeenLastCalledWith(expect.objectContaining({
    initialIntake: expect.objectContaining({ sourceUrl: url, date: "", time: "" }),
  }));
});

it("opens a localized, editable review and flags details AI could not find", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => ({
    ok: true, json: async () => ({ draft: { title: "Giao lưu", description: "Một đêm vui.", date: "", time: "", locationName: "", address: "" } }),
  })));
  open("vi");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Giao lưu: một đêm vui." } });
  fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
  expect(await screen.findByRole("heading", { name: "Xem lại bản nháp" })).toBeVisible();
  expect(screen.getByText(/Vui lòng điền:/)).toHaveTextContent("ngày, giờ bắt đầu và địa điểm");
  expect(form).toHaveBeenLastCalledWith(expect.objectContaining({
    initialIntake: expect.objectContaining({ title: "Giao lưu", date: "", time: "" }),
  }));
});

it("offers text when the microphone is unavailable", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: /^Talk/ }));
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Start recording" })); });
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("The microphone isn’t available"));
  fireEvent.click(screen.getByRole("button", { name: "Paste or type instead" }));
  expect(screen.getByRole("textbox")).toBeVisible();
});

it("continues with the announcement if an optional poster cannot be used", async () => {
  const intake = vi.fn(async () => ({
    ok: true, json: async () => ({ draft: { title: "Board games", description: "", date: "", time: "", locationName: "", address: "" } }),
  }));
  vi.stubGlobal("fetch", intake);
  open();
  const poster = screen.getByLabelText("Add a poster (optional)");
  expect(poster.closest("details")).not.toHaveAttribute("open");
  fireEvent.click(screen.getByText("Add a poster (optional)", { selector: "summary" }));
  fireEvent.change(poster, { target: { files: [new File(["invalid"], "phone.heic", { type: "image/heic" })] } });
  expect(await screen.findByRole("alert")).toHaveTextContent("You can continue without a poster");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Board games" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByTestId("existing-form")).toBeVisible();
  expect(intake).toHaveBeenCalledOnce();
  expect(form).toHaveBeenLastCalledWith(expect.objectContaining({ initialPoster: undefined }));
});
