import { describe, expect, it } from "vitest";
import { arrivalSchema, menuItemIdSchema, reservationSchema, staffActionSchema } from "./schema";

const requestId = "a1000000-0000-4000-8000-000000000001";
const itemId = "a2000000-0000-4000-8000-000000000001";
const guest = { requestId, nickname: " Vi ", practiceLanguage: "vietnamese", englishLevel: "comfortable", vietnameseLevel: "starting", items: [{ item_id: itemId, qty: 1 }] };

describe("arrival request boundary", () => {
  it("accepts and normalizes a guest without an account", () => {
    expect(arrivalSchema.parse(guest)).toMatchObject({ nickname: "Vi", staffEntry: false });
  });
  it("rejects a guest impersonating another account or participant", () => {
    expect(arrivalSchema.safeParse({ ...guest, userId: requestId }).success).toBe(false);
    expect(arrivalSchema.safeParse({ ...guest, participantId: requestId }).success).toBe(false);
  });
  it("rejects client prices, duplicate lines and invalid quantities", () => {
    expect(arrivalSchema.safeParse({ ...guest, total_vnd: 1 }).success).toBe(false);
    expect(arrivalSchema.safeParse({ ...guest, items: [{ item_id: itemId, qty: 1, price: 1 }] }).success).toBe(false);
    expect(arrivalSchema.safeParse({ ...guest, items: [...guest.items, ...guest.items] }).success).toBe(false);
    for (const qty of [0, 21, -1, 1.5]) expect(arrivalSchema.safeParse({ ...guest, items: [{ item_id: itemId, qty }] }).success).toBe(false);
  });
  it("allows a no-order arrival and explicit assisted identity", () => {
    expect(arrivalSchema.safeParse({ ...guest, items: [] }).success).toBe(true);
    expect(arrivalSchema.safeParse({ ...guest, staffEntry: true, userId: requestId }).success).toBe(true);
  });
  it("accepts a bounded door key and nothing else unknown", () => {
    expect(arrivalSchema.parse({ ...guest, doorKey: "0123456789abcdef0123" }).doorKey).toBe("0123456789abcdef0123");
    expect(arrivalSchema.parse(guest).doorKey).toBeUndefined();
    expect(arrivalSchema.safeParse({ ...guest, doorKey: "x".repeat(65) }).success).toBe(false);
    expect(arrivalSchema.safeParse({ ...guest, doorKey: 1 }).success).toBe(false);
    expect(arrivalSchema.safeParse({ ...guest, door: "0123456789abcdef0123" }).success).toBe(false);
  });
  it("requires expected status for concurrent staff transitions", () => {
    const transition = { action: "setOrderStatus", orderId: itemId, status: "confirmed" };
    expect(staffActionSchema.safeParse(transition).success).toBe(false);
    expect(staffActionSchema.safeParse({ ...transition, expectedStatus: "pending" }).success).toBe(true);
  });
  it("keeps payment independent and refuses arbitrary account roles", () => {
    expect(staffActionSchema.safeParse({ action: "setPaid", orderId: itemId, paid: true }).success).toBe(true);
    expect(staffActionSchema.safeParse({ action: "addStaff", username: "vi", role: "admin" }).success).toBe(false);
  });
});


describe("sponsored reservation boundary", () => {
  const reservation = { requestId, items: guest.items, sponsoredItemId: itemId };
  it("accepts an explicit drink, rejecting client prices and subsidy amounts", () => {
    expect(reservationSchema.safeParse(reservation).success).toBe(true);
    expect(reservationSchema.safeParse({ ...reservation, sponsored_vnd: 1 }).success).toBe(false);
    expect(reservationSchema.safeParse({ ...reservation, userId: requestId }).success).toBe(false);
  });
  it("rejects duplicate lines and empty reservations", () => {
    expect(reservationSchema.safeParse({ ...reservation, items: [...guest.items, ...guest.items] }).success).toBe(false);
    expect(reservationSchema.safeParse({ ...reservation, items: [] }).success).toBe(false);
  });
  it("accepts only explicit manager settlement action", () => {
    expect(staffActionSchema.safeParse({ action: "settleSponsor", orderId: itemId }).success).toBe(true);
    expect(staffActionSchema.safeParse({ action: "settleSponsor", orderId: itemId, amount: 1 }).success).toBe(false);
  });
});

it("accepts actual imported Ganeya menu identifiers without weakening request identity", () => {
  const carrot = "9057810c-8ee0-e456-c2c8-92cd8ba29ba4";
  const payload = { requestId, items: [{ item_id: carrot, qty: 1 }], sponsoredItemId: carrot };
  expect(reservationSchema.safeParse(payload).success).toBe(true);
  expect(arrivalSchema.safeParse({ ...guest, ...payload }).success).toBe(true);
  expect(menuItemIdSchema.safeParse(carrot).success).toBe(true);
  expect(menuItemIdSchema.safeParse("not-an-id").success).toBe(false);
  expect(reservationSchema.safeParse({ ...payload, requestId: carrot }).success).toBe(false);
});
