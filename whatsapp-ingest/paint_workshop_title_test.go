package main

import "testing"

const paintWorkshopEvidence = "💧🎨 A FREE COMMUNITY ART WORKSHOP — PAINT WITH ARTIST HÀ MINH!\n\nMy studio will be open all day and you can come in paint being alongside me whenever you want! All the materials are provided.\n\nhttps://www.facebook.com/share/1E7stB7QQC/\n\nUnlike a conventional art workshop, this is an invitation to step inside an artist's creative world and become part of an artwork yourself.\n\n📍 Location: Loisongdep, 71 Hùng Vương, Đà Lạt\n🗓️ Date: 28 December 2026\n⏰ Time: 9 AM – 8 PM (Drop in anytime!)\n🎨 All materials provided\n💧 FREE COMMUNITY WORKSHOP — Limited spots!\n\n📩 Message us to reserve your place or find out more.\n\nCome make art with us, and become part of BRIGHT WATER!\n\nBe BRIGHT, be WATER! 💧"

func TestPaintWorkshopPrefersHeadlineOverCTA(t *testing.T) {
	const want = "Free Community Art Workshop — Paint with Artist Hà Minh"
	if got := chooseTitle(paintWorkshopEvidence, "", "", false); got != want {
		t.Fatalf("title=%q, want %q", got, want)
	}
	// Even when the model hands back the slogan line, the headline wins.
	if got := chooseTitle(paintWorkshopEvidence, "FREE COMMUNITY WORKSHOP — Limited spots!", "", false); got != want {
		t.Fatalf("with llm CTA title=%q, want %q", got, want)
	}
}

func TestCTAUrgencyLinesAreDemoted(t *testing.T) {
	for _, line := range []string{"FREE COMMUNITY WORKSHOP — Limited spots!", "Salsa Night - Register now", "Don't miss it!", "Book now: Jazz Night"} {
		if !isCTATitle(line) {
			t.Errorf("%q should be a CTA line", line)
		}
	}
	if isCTATitle("Free Community Art Workshop — Paint with Artist Hà Minh") {
		t.Error("headline flagged as CTA")
	}
	if got := stripCTASegment("💧 FREE COMMUNITY WORKSHOP — Limited spots!"); got != "FREE COMMUNITY WORKSHOP" {
		t.Errorf("strip=%q", got)
	}
	// Only a slogan line: keep its name part rather than nothing.
	if got := chooseTitle("💧 FREE COMMUNITY WORKSHOP — Limited spots!\n📍 Loisongdep", "", "", false); got != "Free Community Workshop" {
		t.Errorf("slogan-only title=%q", got)
	}
}

func TestNormalizeHeadline(t *testing.T) {
	cases := map[string]string{
		"A FREE COMMUNITY ART WORKSHOP — PAINT WITH ARTIST HÀ MINH!": "Free Community Art Workshop — Paint with Artist Hà Minh",
		"THURSDAY GAME NIGHT":                   "Thursday Game Night",
		"DJ NIGHT AT THE HIDEOUT":               "DJ Night at the Hideout",
		"Acoustic Music Night: Peter & Ernest!": "Acoustic Music Night: Peter & Ernest",
		"A Night at the Opera":                  "A Night at the Opera",
		"OPEN MIC: THE FINAL ROUND":             "Open Mic: The Final Round",
	}
	for in, want := range cases {
		if got := normalizeHeadline(in); got != want {
			t.Errorf("normalizeHeadline(%q)=%q, want %q", in, got, want)
		}
	}
}

func TestNormalizeHeroKind(t *testing.T) {
	if normalizeHeroKind("Activity_Photo", false) != "activity_photo" || normalizeHeroKind("personal_portrait", false) != "personal_portrait" {
		t.Fatal("known kinds dropped")
	}
	if normalizeHeroKind("flyer", false) != "" || normalizeHeroKind("nice pic", false) != "" {
		t.Fatal("unknown/contradicting kinds must be dropped")
	}
}
