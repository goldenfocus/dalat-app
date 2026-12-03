import { expect, it } from "vitest";
import { GANEYA_LAUNCH_EVENT_SLUG } from "@/lib/arrival/ganeya-offer";
import { initialPracticeState, isPracticeEvent } from "./events";
import { assignTables } from "./model";

it("enables the Ganeya launch with the third-floor tables first and the VIP rooms available", () => {
  expect(isPracticeEvent(GANEYA_LAUNCH_EVENT_SLUG)).toBe(true);
  expect(isPracticeEvent("language-exchange-social-house-z8oc-20261203")).toBe(true);
  expect(isPracticeEvent("other-event")).toBe(false);

  const layout = initialPracticeState(GANEYA_LAUNCH_EVENT_SLUG);
  const tables = layout.tables!;
  expect(tables.map(table => table.number)).toEqual(Array.from({ length: 15 }, (_, index) => index + 1));
  expect(tables.slice(0, 12).map(table => [table.floor, table.capacity])).toEqual(Array.from({ length: 12 }, () => ["upstairs", 5]));
  expect(tables.slice(12).map(table => [table.floor, table.capacity])).toEqual(Array.from({ length: 3 }, () => ["downstairs", 10]));
  const group = [{ id: "a", name: "A", speaks: ["vi"], learns: "en", arrived: true }, { id: "b", name: "B", speaks: ["en"], learns: "vi", arrived: true }];
  expect(assignTables([group], tables, layout.floorPolicy!)[0]).toMatchObject({ tableNumber: 1, floor: "upstairs" });
});
