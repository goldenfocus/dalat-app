import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";
import type { PracticeState } from "./model";

export function isPracticeEvent(slug: string) {
  return isGaneyaLaunchOffer(slug) || /^language-exchange-social-house-z8oc-\d{8}$/.test(slug);
}

export function initialPracticeState(slug: string): PracticeState {
  if (!isGaneyaLaunchOffer(slug)) return { rounds: [] };
  return {
    rounds: [],
    floorPolicy: "upstairs",
    tables: [
      ...Array.from({ length: 12 }, (_, index) => ({ number: index + 1, floor: "upstairs" as const, capacity: 5, available: true })),
      ...[13, 14, 15].map(number => ({ number, floor: "downstairs" as const, capacity: 10, available: true })),
    ],
  };
}
