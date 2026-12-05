import { expect, it } from "vitest";
import { planDinnerSeating } from "./dinner";
import type { Person } from "./model";

const guest = (id: string, speaks: string[], arrived = true): Person => ({ id, name: id, speaks, learns: null, arrived });

it("places opposite languages across the VIP tables and preserves earlier seats", () => {
  const first = guest("vi1", ["vi"]);
  const otherSide = guest("en1", ["en"]);
  const earlier = planDinnerSeating({ rounds: [] }, [first], new Set());
  expect(earlier).toEqual({ vi1: { table: 13, seat: 1 } });
  expect(planDinnerSeating({ rounds: [], dinnerSeating: earlier }, [otherSide, first], new Set())).toEqual({
    vi1: { table: 13, seat: 1 },
    en1: { table: 13, seat: 6 },
  });
});

it("fills the 30 numbered VIP seats without repeats and leaves hosts and no-shows out", () => {
  const speakers = ["vi", "en"].flatMap(language => Array.from({ length: 16 }, (_, i) => guest(language + i, [language])));
  const guestList = [...speakers, guest("staff", ["vi", "en"]), guest("notHere", ["vi"], false)];
  const seating = planDinnerSeating({ rounds: [] }, guestList, new Set(["staff"]));
  expect(Object.keys(seating)).toHaveLength(30);
  expect(new Set(Object.values(seating).map(seat => JSON.stringify(seat))).size).toBe(30);
  expect(seating.en14).toEqual({ table: 15, seat: 10 });
  expect(seating.staff).toBeUndefined();
  expect(seating.notHere).toBeUndefined();
});
