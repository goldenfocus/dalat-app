import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";
import type { PracticeState } from "./model";

export function hasPracticeTables(slug: string) {
  return /^language-exchange-social-house-z8oc-\d{8}$/.test(slug);
}

export function isPracticeEvent(slug: string) {
  return isGaneyaLaunchOffer(slug) || hasPracticeTables(slug);
}

export function initialPracticeState(slug: string): PracticeState {
  if (!isGaneyaLaunchOffer(slug)) return { rounds: [] };
  return {
    rounds: [],
    floorPolicy: "upstairs",
    tables: [
      ...Array.from({ length: 12 }, (_, index) => ({ number: index + 1, floor: "upstairs" as const, capacity: 5, available: true })),
    ],
  };
}
