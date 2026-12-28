import { describe, expect, it } from "vitest";
import { isWhatsAppSourced } from "./whatsapp-source";

describe("whatsapp source privacy", () => {
  it("detects WhatsApp-sourced events", () => {
    expect(isWhatsAppSourced("whatsapp")).toBe(true);
    expect(isWhatsAppSourced("activity-graph")).toBe(false);
    expect(isWhatsAppSourced(null)).toBe(false);
  });
});
