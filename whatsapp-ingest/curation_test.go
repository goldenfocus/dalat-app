package main

import (
	"testing"
	"time"
)

func TestPrivateSourceNeverBecomesCredit(t *testing.T) {
	d := eventDraft{Title: "Coffee", StartsAt: time.Now(), Description: "Coffee at ten", Meta: map[string]any{"group_name": "Private", "sender": "sender@lid"}}
	row := d.toRow("custodian")
	if row["organizer_id"] != nil || row["description"] != "Coffee at ten" {
		t.Fatal("source attributed as host")
	}
}

func TestCheckBeforePublicUpload(t *testing.T) {
	for _, draft := range []eventDraft{
		{ReadableText: "Logo: Life:in Dalat"},
		{ReadableText: "Life in Đà Lạt"},
		{Description: "Join https://chat.whatsapp.com/example"},
		{PersonalPhoto: true},
		{Meta: map[string]any{"hero_kind": "personal_portrait"}},
	} {
		if !requiresMediaReview(&draft) {
			t.Fatal("unsafe media accepted")
		}
	}
	if requiresMediaReview(&eventDraft{Title: "Nightlife in Dalat", IsEventFlyer: true}) {
		t.Fatal("ordinary event title blocked")
	}
	if flyerHeroAlt != "Event flyer" {
		t.Fatal("unexpected attribution")
	}
}
