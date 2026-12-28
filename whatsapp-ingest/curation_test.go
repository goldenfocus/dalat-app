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
