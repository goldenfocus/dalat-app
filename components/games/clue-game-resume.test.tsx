import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ClueGameResume } from "./clue-game-resume";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("shows the latest saved session and its time on the homepage with older roles available on Games", async () => {
  const updatedAt = "2026-12-03T12:35:00Z";
  const active = [
    { room: "UUUQEF7UYX", role: "host", updatedAt },
    { room: "HYEGRA4DB7", role: "a", teamName: "Lamer", updatedAt: "2026-12-03T11:00:00Z" },
    { room: "HYEGRA4DB7", role: "host", updatedAt: "2026-12-03T10:00:00Z" },
  ];
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ active })));
  const props = { locale: "en", label: "Resume game", hostLabel: "Host", teamLabel: "Team" };
  const page = render(<ClueGameResume {...props} auto />);
  const link = await screen.findByRole("link");
  expect(link.getAttribute("href")).toBe("/games/clue-duel/join?room=UUUQEF7UYX&view=host");
  expect(link.querySelector("time")?.dateTime).toBe(updatedAt);
  page.unmount();
  render(<ClueGameResume {...props} />);
  expect(await screen.findAllByRole("link")).toHaveLength(3);
});
