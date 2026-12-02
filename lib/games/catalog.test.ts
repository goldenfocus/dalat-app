import { describe, expect, it } from "vitest";
import { getClueDuelUrl, selectCluePack, selectGameMode } from "@/lib/games/catalog";
import { matchesSprintAnswer, sprintWords } from "@/lib/games/sprint";

describe("games catalog", () => {
  it("keeps room modes, packs and language on the trusted game origin", () => {
    expect(selectGameMode(["everybody"])).toBeUndefined();
    expect(selectGameMode("https://elsewhere.test")).toBeUndefined();
    expect(selectCluePack("unknown").id).toBe("culture");
    const url = new URL(getClueDuelUrl("everybody", "culture", "vi", 3));
    expect(url.origin).toBe("https://dalat-bonfire-duel.love-00b.workers.dev");
    expect(Object.fromEntries(url.searchParams)).toEqual({ mode: "everybody", pack: "culture", lang: "vi", length: "3" });
  });

  it("recognizes Vietnamese input without accents, common aliases and English articles", () => {
    expect(matchesSprintAnswer("den long", "đèn lồng")).toBe(true);
    expect(matchesSprintAnswer("cái dù", "ô")).toBe(true);
    expect(matchesSprintAnswer("The ferry boat!", "ferry")).toBe(true);
    expect(matchesSprintAnswer("sông", "cầu")).toBe(false);
    expect(new Set(sprintWords.slice(0, 10).map((word) => word.answer.en)).size).toBe(10);
  });
});
