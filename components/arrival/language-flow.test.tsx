vi.mock("@/lib/hooks/use-viewer", () => ({ useViewer: () => ({ isGodMode: false }) }));
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import messages from "@/messages/en.json";
import vietnameseMessages from "@/messages/vi.json";
import { GuestArrival } from "./guest-arrival";
import { useRsvpLanguages } from "./use-rsvp-languages";

vi.mock("./staff-desk-entry", () => ({ StaffDeskEntry: () => null }));
vi.mock("@/lib/i18n/routing", () => ({ Link: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a> }));
const preferences = { practiceLanguage: "vietnamese", englishLevel: "native", vietnameseLevel: "starting" };
const context = { event: { title: "Language Exchange @ Social House", isOpen: true, orderingEnabled: false, startsAt: "2026-10-28T12:00:00Z" }, profile: { name: "Chico" }, preferences, menu: [], receipt: null };
const json = (body: unknown, ok = true) => ({ ok, json: async () => body });
function wrap(node: React.ReactNode) { return render(<NextIntlClientProvider locale="en" messages={messages}>{node}</NextIntlClientProvider>); }
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("compact language exchange flow", () => {
  it("reuses the account name and saved levels at check-in without a questionnaire", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json(context)).mockResolvedValueOnce(json({ preferences: null })).mockResolvedValueOnce(json({ participant: { id: "12345678", user_id: "user-chico", nickname: "Chico", checked_in_at: "2026-10-28T12:00:00Z" }, order: null }));
    vi.stubGlobal("fetch", fetcher);
    wrap(<GuestArrival slug="social-house" />);
    const checkIn = await screen.findByRole("button", { name: "Check in" });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    fireEvent.click(checkIn);
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(3));
    expect(JSON.parse(fetcher.mock.calls[2][1].body)).toMatchObject({ nickname: "Chico", ...preferences, items: [] });
    expect(await screen.findByText("You’re checked in")).toBeInTheDocument();
  });

  it("asks an older RSVP only for missing languages and saves before advancing", async () => {
    const richPreferences = { speaks: [{ language: "en", level: "native" }], learning: { language: "vi", level: "new" } };
    const fetcher = vi.fn().mockResolvedValueOnce(json({ ...context, preferences: null })).mockResolvedValueOnce(json({ preferences: null })).mockResolvedValue(json({ preferences: richPreferences }));
    vi.stubGlobal("fetch", fetcher);
    wrap(<GuestArrival slug="social-house" />);
    await screen.findByRole("heading", { name: "Language practice" });
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: messages.arrival.languageSetup.chooseSpoken }));
    fireEvent.change(screen.getByRole("textbox", { name: messages.arrival.languageSetup.search }), { target: { value: "English" } });
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByRole("button", { name: "Check in" });
    expect(fetcher.mock.calls[2][0]).toBe("/api/arrival/languages");
    expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual(richPreferences);
  });

  it("asks a walk-in only for a name and one spoken language on a single screen", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ ...context, profile: null, preferences: null })));
    wrap(<GuestArrival slug="social-house" />);
    expect(await screen.findByLabelText("Your name or nickname")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("button", { name: "Tiếng Việt" })).toBeVisible();
    expect(screen.getByRole("button", { name: "English" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Check in" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
    expect(screen.queryByText("Step 1 of 3")).toBeNull();
  });
});

function RsvpHarness({ proceed, slug = "social-house" }: { proceed: () => Promise<void>; slug?: string }) {
  const { beforeRsvp, languageSheet } = useRsvpLanguages(slug);
  return <><button onClick={() => void beforeRsvp(proceed)}>RSVP</button>{languageSheet}</>;
}

const richPreferences = { speaks: [{ language: "en", level: "native" }], learning: { language: "vi", level: "new" } };

describe("RSVP language capture", () => {
  it("shows a spoken-language prompt in Vietnamese and reuses the saved choices at another event", async () => {
    let saved: unknown = null;
    const fetcher = vi.fn(async (_url: string, options?: RequestInit) => {
      if (options?.method === "PUT") saved = JSON.parse(String(options.body));
      return json({ preferences: saved });
    });
    vi.stubGlobal("fetch", fetcher);
    const confirm = vi.fn().mockResolvedValue(undefined);
    const renderEvent = (slug: string, proceed: () => Promise<void>) =>
      render(<NextIntlClientProvider locale="vi" messages={vietnameseMessages}>
        <RsvpHarness slug={slug} proceed={proceed} />
      </NextIntlClientProvider>);

    const first = renderEvent("ganeya", confirm);
    fireEvent.click(screen.getByText("RSVP"));
    const chooseSpoken = await screen.findByRole("button", { name: vietnameseMessages.arrival.languageSetup.chooseSpoken });
    expect(chooseSpoken).toHaveTextContent(vietnameseMessages.arrival.languageSetup.chooseSpoken);
    expect(screen.getByRole("button", { name: "Tiếng Anh" })).toBeVisible();
    const confirmButton = screen.getByRole("button", { name: vietnameseMessages.arrival.confirmRsvp });
    expect(confirmButton).toBeDisabled();
    fireEvent.click(chooseSpoken);
    fireEvent.click(screen.getByRole("button", { name: "Tiếng Việt" }));
    fireEvent.click(confirmButton);
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(saved).toEqual({ speaks: [{ language: "vi", level: "native" }], learning: { language: "en", level: "new" } });

    first.unmount();
    const confirmNext = vi.fn().mockResolvedValue(undefined);
    renderEvent("next-language-exchange", confirmNext);
    fireEvent.click(screen.getByText("RSVP"));
    await waitFor(() => expect(confirmNext).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fetcher.mock.calls.filter(([, options]) => options?.method === "PUT")).toHaveLength(1);
  });

  it("saves rich preferences before RSVP and preserves answers on a failed save", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ preferences: null })).mockResolvedValueOnce(json({}, false)).mockResolvedValueOnce(json({ preferences: richPreferences }));
    vi.stubGlobal("fetch", fetcher);
    const proceed = vi.fn().mockResolvedValue(undefined);
    wrap(<RsvpHarness proceed={proceed} />);
    fireEvent.click(screen.getByText("RSVP"));
    await screen.findByRole("dialog");
    expect(proceed).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Choose a language you speak" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Search languages" }), { target: { value: "English" } });
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm RSVP" }));
    await screen.findByRole("alert");
    expect(proceed).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "English" })).toBeVisible();
    expect(screen.getAllByRole("combobox", { name: "Your level" })[0]).toHaveValue("native");
    fireEvent.click(screen.getByRole("button", { name: "Confirm RSVP" }));
    await waitFor(() => expect(proceed).toHaveBeenCalledTimes(1));
    expect(fetcher.mock.calls[0][0]).toBe("/api/arrival/languages");
    expect(fetcher.mock.calls[2][0]).toBe("/api/arrival/languages");
    expect(fetcher.mock.calls[2][1].method).toBe("PUT");
    expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual(richPreferences);
  });

  it("continues directly when rich preferences already exist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ preferences: richPreferences })));
    const proceed = vi.fn().mockResolvedValue(undefined);
    wrap(<RsvpHarness proceed={proceed} />);
    await act(async () => { fireEvent.click(screen.getByText("RSVP")); });
    expect(proceed).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
