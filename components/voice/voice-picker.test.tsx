import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVoicePreference, VoicePicker } from "./voice-picker";
import type { VoiceName } from "@/lib/voice/voices";

const messages = {
  common: { close: "Close" },
  home: { voice: {
    chooseVoice: "Choose voice", aiVoice: "AI voice", feminine: "Feminine", masculine: "Masculine",
    selected: "{name} selected", preview: "Preview {name}",
  } },
};

const preview = vi.fn();
const stop = vi.fn();

function Harness({ playing = null, error }: { playing?: VoiceName | null; error?: string }) {
  const { voice, choose } = useVoicePreference();
  return (
    <NextIntlClientProvider locale="en" timeZone="Asia/Ho_Chi_Minh" messages={messages}>
      <VoicePicker voice={voice} choose={choose} preview={preview} previewing={playing} stop={stop} error={error} />
    </NextIntlClientProvider>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("voice preference", () => {
  it("starts with a single disclosure and lets visitors sample all six voices without choosing one", () => {
    const { rerender } = render(<Harness />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(button("AI voice Marin"));
    const dialog = screen.getByRole("dialog", { name: "Choose voice" });
    for (const label of ["Feminine", "Masculine"]) {
      const group = within(dialog).getByRole("group", { name: label });
      expect(within(group).getAllByRole("button", { name: /Preview/ })).toHaveLength(3);
    }
    for (const name of ["Marin", "Coral", "Shimmer", "Cedar", "Ash", "Echo"]) {
      fireEvent.click(button("Preview " + name));
      expect(preview).toHaveBeenLastCalledWith(name.toLowerCase());
    }
    rerender(<Harness playing="echo" />);
    expect(button("Preview Echo")).toHaveAttribute("aria-pressed", "true");
    expect(button("Marin selected")).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("dalat-voice")).toBeNull();
    stop.mockClear();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(stop).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the selected voice for the current visit if storage is blocked", () => {
    vi.spyOn(localStorage, "setItem").mockImplementation(() => { throw new Error("unavailable"); });
    render(<Harness error="Audio unavailable" />);
    fireEvent.click(button("AI voice Marin"));
    expect(screen.getByRole("status")).toHaveTextContent("Audio unavailable");
    fireEvent.click(button("Ash"));
    expect(button("AI voice Ash")).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ignores an invalid saved voice and persists only the new voice name across reloads", () => {
    localStorage.setItem("dalat-voice", JSON.stringify("unknown"));
    const { unmount } = render(<Harness />);
    fireEvent.click(button("AI voice Marin"));
    stop.mockClear();
    fireEvent.click(button("Cedar"));
    expect(stop).toHaveBeenCalledOnce();
    expect(button("AI voice Cedar")).toBeVisible();
    expect(localStorage.getItem("dalat-voice")).toBe(JSON.stringify("cedar"));
    unmount();
    expect(renderToString(<Harness />)).toContain("Marin");
    render(<Harness />);
    expect(button("AI voice Cedar")).toBeVisible();
  });
});
