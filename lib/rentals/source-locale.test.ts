import { describe, expect, it } from "vitest";
import { rentalSourceLocale } from "./source-locale";

describe("rental source language", () => {
  it("recognizes Vietnamese from an English posting form", () => {
    expect(rentalSourceLocale("Villa", "Cho thuê nhà nguyên căn gần trung tâm Đà Lạt", "en")).toBe("vi");
  });
  it("keeps English copy near a local landmark", () => {
    expect(rentalSourceLocale("Garden Villa near Xuân Hương Lake", "", "en")).toBe("en");
  });
  it("uses the saved locale for ambiguous prose", () => {
    expect(rentalSourceLocale("Villa", "Au centre", "fr")).toBe("fr");
  });
});
