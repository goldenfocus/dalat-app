import { participantStatus, presenceStatus, type Person, type PracticeState } from "./model";

export type DinnerSeat = { table: number; seat: number };
export type DinnerSeating = Record<string, DinnerSeat>;

const vipTables = [13, 14, 15];
const seats = vipTables.flatMap(table => Array.from({ length: 10 }, (_, index) => ({
  table,
  seat: index + 1,
})));

function seatKey({ table, seat }: DinnerSeat) {
  return `${table}:${seat}`;
}

function opposite({ table, seat }: DinnerSeat) {
  return seatKey({ table, seat: seat <= 5 ? seat + 5 : seat - 5 });
}

export function planDinnerSeating(state: PracticeState, people: Person[], staffIds: ReadonlySet<string>): DinnerSeating {
  const present = people.filter(person => {
    const status = participantStatus(state, person.id, staffIds);
    return status !== "hosting" && status !== "left" && presenceStatus(state, person.id, person) === "present";
  });
  const seating = { ...state.dinnerSeating };
  const occupied = new Set(Object.values(seating).map(seatKey));
  const speaksBoth = (person: Person) => person.speaks.includes("vi") && person.speaks.includes("en");
  const waiting = present.filter(person => !seating[person.id])
    .sort((a, b) => Number(speaksBoth(a)) - Number(speaksBoth(b)));
  for (const person of waiting) {
    const choices = seats.filter(seat =>
      !occupied.has(seatKey(seat)) && person.speaks.includes(seat.seat <= 5 ? "vi" : "en"),
    );
    const seat = choices.find(choice => occupied.has(opposite(choice))) ?? choices[0];
    if (seat) {
      seating[person.id] = seat;
      occupied.add(seatKey(seat));
    }
  }
  return seating;
}
