import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import * as continuation from "@/lib/auth/continuation";
import { LoginForm } from "@/components/login-form";

const auth = vi.hoisted(() => ({ signInWithOtp: vi.fn(), verifyOtp: vi.fn(), signInWithOAuth: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth }) }));
vi.mock("@/components/deovia/PeerSignIn", () => ({ PeerSignIn: () => null }));
vi.mock("@/lib/i18n/routing", () => ({ Link: "a" }));
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (namespace: string) => (key: string, values: Record<string, string> = {}) => {
    const path = (namespace + "." + key).split(".");
    const value = path.reduce<unknown>((obj, segment) => (obj as Record<string, unknown>)[segment], en) as string;
    return value.replace(/\{(\w+)\}/g, (_, name) => values[name]);
  },
}));

const handoff = "/vi/events/door/arrive?table=3";
const login = "/vi/auth/login?next=" + encodeURIComponent(handoff);
const zalo = "Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1 Zalo/123";

beforeEach(() => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(zalo);
  window.history.replaceState(null, "", login);
  sessionStorage.clear();
  auth.signInWithOtp.mockResolvedValue({ error: null });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function requestCode() {
  fireEvent.change(screen.getByLabelText("Email", { selector: "#embedded-email" }), { target: { value: "Guest@Example.com" } });
  fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.sendCode }));
  return screen.findByLabelText(en.auth.inAppBrowser.codeLabel);
}

describe("embedded event login", () => {
  it("requests a code for the RSVP email and keeps the QR destination on the fallback confirmation link", async () => {
    render(<LoginForm handoffPath={handoff} />);
    expect(screen.queryByRole("button", { name: en.auth.continueWithGoogle })).toBeNull();
    const input = await requestCode();
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    expect(auth.signInWithOtp).toHaveBeenCalledTimes(1);
    const request = auth.signInWithOtp.mock.calls[0][0];
    expect(request.email).toBe("guest@example.com");
    const callback = new URL(request.options.emailRedirectTo);
    const continuation = new URL(callback.searchParams.get("next")!, callback.origin);
    expect(continuation.searchParams.get("next")).toBe(handoff);
  });

  it("restores the code form after Mail, verifies eight digits in this window, and lets an expired code be retried", async () => {
    auth.verifyOtp.mockResolvedValue({ data: { session: null }, error: { status: 403 } });
    const first = render(<LoginForm />);
    await requestCode();
    first.unmount();
    render(<LoginForm />);
    const input = await screen.findByLabelText(en.auth.inAppBrowser.codeLabel);
    fireEvent.change(input, { target: { value: "01234567" } });
    fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.verifyCode }));
    await waitFor(() => expect(auth.verifyOtp).toHaveBeenCalledWith({ email: "guest@example.com", token: "01234567", type: "email" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.auth.inAppBrowser.invalidCode);
    fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.changeEmail }));
    expect(screen.getByLabelText("Email", { selector: "#embedded-email" })).toHaveValue("Guest@Example.com".toLowerCase());
  });

  it("resumes the exact intent when a code is verified and clears the pending challenge", async () => {
    window.history.replaceState(null, "", "/auth/login?intent=b9b1b614-cd0c-4b83-ab95-18ec97792484");
    auth.verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });
    const resume = vi.spyOn(continuation, "authContinuation").mockReturnValueOnce("#verified");
    render(<LoginForm />);
    const input = await requestCode();
    fireEvent.change(input, { target: { value: "98765432" } });
    fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.verifyCode }));
    await waitFor(() => expect(location.hash).toBe("#verified"));
    expect(resume.mock.calls[0][0].get("intent")).toBe("b9b1b614-cd0c-4b83-ab95-18ec97792484");
    expect(sessionStorage.length).toBe(0);
  });

  it("keeps password and browser choices available when email delivery is rate limited", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: { status: 429 } });
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email", { selector: "#embedded-email" }), { target: { value: "guest@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.sendCode }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.auth.inAppBrowser.rateLimit);
    expect(screen.getByText(en.auth.inAppBrowser.browserChoice)).toBeVisible();
    expect(screen.getByText(en.auth.signInWithPassword, { selector: "summary" })).toBeVisible();
  });

  it("keeps a walk-in receipt in its webview", () => {
    window.history.replaceState(null, "", login + "&keepReceipt=1");
    render(<LoginForm />);
    expect(screen.queryByText(en.auth.inAppBrowser.browserChoice)).toBeNull();
    expect(screen.getByRole("button", { name: en.auth.inAppBrowser.sendCode })).toBeVisible();
  });

  it("retains the one-minute resend cooldown across a webview reload", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const first = render(<LoginForm />);
      await requestCode();
      expect(screen.getByRole("button", { name: en.auth.inAppBrowser.sendAgain })).toBeDisabled();
      first.unmount();
      render(<LoginForm />);
      const resend = screen.getByRole("button", { name: en.auth.inAppBrowser.sendAgain });
      expect(resend).toBeDisabled();
      fireEvent.click(resend);
      expect(auth.signInWithOtp).toHaveBeenCalledTimes(1);
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      expect(resend).toBeEnabled();
      fireEvent.click(resend);
      expect(await screen.findByText(en.auth.emailResent)).toBeVisible();
      expect(auth.signInWithOtp).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("retains a bound RSVP when the guest uses an EZViet account", async () => {
    const { PeerSignIn } = await vi.importActual<typeof import("@/components/deovia/PeerSignIn")>("@/components/deovia/PeerSignIn");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ available: true })));
    const intent = "b9b1b614-cd0c-4b83-ab95-18ec97792484";
    window.history.replaceState(null, "", "/auth/login?intent=" + intent);
    render(<PeerSignIn />);
    const peer = await screen.findByRole("link", { name: en.auth.deoviaContinue });
    expect(new URL(peer.getAttribute("href")!, location.origin).searchParams.get("next")).toBe("/auth/continue?intent=" + intent);
  });

  it("copies the public handoff address and exposes a selectable URL if the clipboard is unavailable", async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      render(<LoginForm handoffPath={handoff} />);
      fireEvent.click(screen.getByText(en.auth.inAppBrowser.browserChoice));
      fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.copyLink }));
      expect(await screen.findByLabelText(en.auth.inAppBrowser.manualCopy)).toHaveValue(location.origin + handoff);
      fireEvent.click(screen.getByRole("button", { name: en.auth.inAppBrowser.copyLink }));
      expect(await screen.findByRole("button", { name: en.auth.inAppBrowser.linkCopied })).toBeVisible();
      expect(writeText).toHaveBeenCalledWith(location.origin + handoff);
    } finally {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("preserves Google and password sign-in in a normal browser and an installed web app", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(zalo.replace(" Zalo/123", ""));
    const first = render(<LoginForm />);
    expect(screen.getByRole("button", { name: en.auth.continueWithGoogle })).toBeVisible();
    expect(screen.getByRole("button", { name: en.auth.signInWithPassword })).toBeVisible();
    first.unmount();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<LoginForm />);
    expect(screen.getByRole("button", { name: en.auth.continueWithGoogle })).toBeVisible();
  });
});
