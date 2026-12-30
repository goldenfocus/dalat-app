import { expect, it } from "vitest";
import { GANEYA_LAUNCH_EVENT_SLUG } from "@/lib/arrival/ganeya-offer";
import { hasPracticeTables, initialPracticeState, isPracticeEvent } from "./events";
import { assignTables } from "./model";

it("enables the Ganeya launch and keeps the group game on the third floor", () => {
  expect(hasPracticeTables(GANEYA_LAUNCH_EVENT_SLUG)).toBe(false);
  expect(hasPracticeTables("language-exchange-social-house-z8oc-20261203")).toBe(true);
  expect(isPracticeEvent(GANEYA_LAUNCH_EVENT_SLUG)).toBe(true);
  expect(isPracticeEvent("language-exchange-social-house-z8oc-20261203")).toBe(true);
  expect(isPracticeEvent("other-event")).toBe(false);
  const layout = initialPracticeState(GANEYA_LAUNCH_EVENT_SLUG);
  const tables = layout.tables!;
  expect(tables.map(table => table.number)).toEqual(Array.from({ length: 12 }, (_, index) => index + 1));
  expect(tables.map(table => [table.floor, table.capacity])).toEqual(Array.from({ length: 12 }, () => ["upstairs", 5]));
  const group = [{ id: "a", name: "A", speaks: ["vi"], learns: "en", arrived: true }, { id: "b", name: "B", speaks: ["en"], learns: "vi", arrived: true }];
  expect(assignTables([group], tables, layout.floorPolicy!)[0]).toMatchObject({ tableNumber: 1, floor: "upstairs" });
});
