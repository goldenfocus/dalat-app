package main

import (
	"testing"
	"time"
)

func TestOvernightEndKeepsStatedHour(t *testing.T) {
	ref := time.Date(2026, 12, 1, 12, 0, 0, 0, testLoc)
	cases := []struct {
		name, src      string
		startH, startM int
		endDay         int
		endH, endM     int
	}{
		{"20:00–01:00", "DECEMBER 5\n20:00 – 01:00", 20, 0, 6, 1, 0},
		{"9pm–2am", "Sat Dec 5, 9pm–2am at Cù Rú", 21, 0, 6, 2, 0},
		{"22:00–04:00", "December 5, 22:00–04:00", 22, 0, 6, 4, 0},
		{"18:00–23:00", "December 5, 18:00–23:00", 18, 0, 5, 23, 0},
		{"10–12", "December 5, 10-12pm", 10, 0, 5, 12, 0},
		{"2–5pm", "December 5, 2–5pm", 14, 0, 5, 17, 0},
		{"20:00-1:00 unpadded end", "December 5, 20:00-1:00", 20, 0, 6, 1, 0},
		{"22:00–4:00 unpadded end", "December 5 22:00–4:00", 22, 0, 6, 4, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			start, end, inferred, err := extractSchedule([]string{tc.src}, testLoc, ref)
			if err != nil {
				t.Fatal(err)
			}
			if inferred {
				t.Fatalf("inferred=true for %q", tc.src)
			}
			wantStart := time.Date(2026, 12, 5, tc.startH, tc.startM, 0, 0, testLoc)
			if !start.Equal(wantStart) {
				t.Fatalf("start=%s want %s", start.In(testLoc), wantStart)
			}
			if end == nil {
				t.Fatal("missing end")
			}
			wantEnd := time.Date(2026, 12, tc.endDay, tc.endH, tc.endM, 0, 0, testLoc)
			if !end.Equal(wantEnd) {
				t.Fatalf("end=%s want %s", end.In(testLoc), wantEnd)
			}
		})
	}
}

func TestPhonolithFlyerRange(t *testing.T) {
	text := "D.L.T. × PHONOLITH\n\n🗓 DECEMBER 5\n20:00 – 01:00\n\nFREE ENTRY\n\n📍 CÙ RÚ\n(2 Đ. Phạm Hồng Thái, Thành phố Đà Lạt)\n\n■ 20:00 - 01:00 ■"
	ref := time.Date(2026, 12, 1, 12, 0, 0, 0, testLoc)
	start, end, inferred, err := extractSchedule([]string{text}, testLoc, ref)
	if err != nil || inferred || end == nil {
		t.Fatalf("err=%v inferred=%v end=%v", err, inferred, end)
	}
	if !start.Equal(time.Date(2026, 12, 5, 20, 0, 0, 0, testLoc)) {
		t.Fatalf("start=%s", start.In(testLoc))
	}
	if !end.Equal(time.Date(2026, 12, 6, 1, 0, 0, 0, testLoc)) {
		t.Fatalf("end=%s, want 01:00 Dec 6 ICT (not 13:00)", end.In(testLoc))
	}
	if got := end.UTC(); !got.Equal(time.Date(2026, 12, 5, 18, 0, 0, 0, time.UTC)) {
		t.Fatalf("end UTC=%s want 2026-12-05T18:00:00Z", got.Format(time.RFC3339))
	}
}
