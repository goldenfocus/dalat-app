import { describe, expect, it } from "vitest";
import { buildIntakeDraft, explicitIntakeDate, explicitIntakeTime } from "./intake-draft";

describe("event intake evidence", () => {
  it("uses explicitly stated calendars in Vietnamese and English and rejects missing years", () => {
    expect(explicitIntakeDate("ngày 7 tháng 12 năm 2026")).toBe("2026-12-07");
    expect(explicitIntakeDate("December 7, 2026")).toBe("2026-12-07");
    expect(explicitIntakeDate("Dec 7, 2026")).toBe("2026-12-07");
    expect(explicitIntakeDate("06/12/2026")).toBe("");
    expect(explicitIntakeDate("2026-02-30")).toBe("");
    expect(explicitIntakeDate("tomorrow")).toBe("");
    expect(explicitIntakeTime("6 p.m.")).toBe("18:00");
    expect(explicitIntakeTime("18h30")).toBe("18:30");
    expect(explicitIntakeTime("6 giờ tối")).toBe("18:00");
    expect(explicitIntakeTime("6:30")).toBe("");
  });

  it("keeps source spelling and declines invented schedule and location values", () => {
    const source = "Giao lưu đêm nhạc. Bắt đầu ngày 7 tháng 12 năm 2026 lúc 18h30. Ganeya.";
    expect(buildIntakeDraft(source, {
      title: "Giao lưu đêm nhạc", date: "ngày 7 tháng 12 năm 2026",
      time: "18h30", locationName: "Ganeya", address: "10 đường Phan Đình Phùng",
    }, source)).toMatchObject({
      title: "Giao lưu đêm nhạc", date: "2026-12-07", time: "18:30",
      locationName: "Ganeya", address: "", description: source,
    });
    expect(buildIntakeDraft(source, {
      date: "2026-12-08", time: "19:00", locationName: "Café de la Poste",
    }, "")).toMatchObject({ date: "", time: "", locationName: "", description: "" });
  });
});
