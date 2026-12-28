package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSingleFlyerDocumentsPromoGap(t *testing.T) {
	draft := &eventDraft{
		Slug: "wa-fly", Title: "Sunday canyon ride", Description: "Poster",
		StartsAt: ref, ImageURL: "https://cdn.example/flyer.png", IsEventFlyer: true,
		ImageAlt: "Event flyer shared by the organizer in the Motorcycle Ride Squad WhatsApp group",
		Meta:     map[string]any{"message_id": "FLY", "group_jid": "120363@g.us"},
	}
	row := draft.toRow("profile")
	meta := row["source_metadata"].(map[string]any)
	gap := meta["visual_gap"].(map[string]any)
	covers := gap["covers"].([]string)
	if len(covers) != 1 || covers[0] != "promo" {
		t.Fatalf("gap=%v", gap)
	}
	if row["image_url"] == "" {
		t.Fatal("missing hero")
	}
	if meta["visual_provenance"] != "owner_authorized_source" {
		t.Fatalf("provenance=%v", meta["visual_provenance"])
	}
	if strings.Contains(strings.ToLower(row["image_alt"].(string)), "ai-generated") {
		t.Fatalf("alt=%v", row["image_alt"])
	}
}

func TestSaveDraftDoesNotClobberPublished(t *testing.T) {
	var patched bool
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			_ = json.NewEncoder(w).Encode([]storedEvent{{ID: "evt-1", Slug: "wa-fly", Status: "published"}})
		default:
			patched = true
			w.WriteHeader(http.StatusOK)
		}
	}))
	defer server.Close()
	client := newSupabaseClient(server.URL, "service")
	_, err := client.saveDraft(context.Background(), map[string]any{"slug": "wa-fly", "status": "draft"})
	if err != errNotMutable {
		t.Fatalf("err=%v", err)
	}
	if patched {
		t.Fatal("published row was patched")
	}
}

func TestSaveDraftPatchesExistingDraft(t *testing.T) {
	var method, path string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			_ = json.NewEncoder(w).Encode([]storedEvent{{ID: "evt-1", Slug: "wa-fly", Status: "draft"}})
			return
		}
		method, path = r.Method, r.URL.String()
		_ = json.NewEncoder(w).Encode([]insertedEvent{{ID: "evt-1", Slug: "wa-fly"}})
	}))
	defer server.Close()
	client := newSupabaseClient(server.URL, "service")
	saved, err := client.saveDraft(context.Background(), map[string]any{
		"slug": "wa-fly", "title": "Sunday canyon ride", "status": "draft",
	})
	if err != nil {
		t.Fatal(err)
	}
	if method != http.MethodPatch || !strings.Contains(path, "id=eq.evt-1") {
		t.Fatalf("%s %s", method, path)
	}
	if saved.ID != "evt-1" {
		t.Fatalf("%+v", saved)
	}
}

func TestSaveDraftReopensRejectedDraft(t *testing.T) {
	var patched bool
	var body map[string]any
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			if strings.Contains(r.URL.RawQuery, "slug=eq.") && strings.Contains(r.URL.RawQuery, "wa-missing") {
				_ = json.NewEncoder(w).Encode([]storedEvent{})
				return
			}
			if strings.Contains(r.URL.RawQuery, "event_discovery.source_ref") {
				_ = json.NewEncoder(w).Encode([]storedEvent{{
					ID: "evt-9", Slug: "wa-old", Status: "draft",
					SourceMetadata: map[string]any{"review_result": "rejected", "needs_review": false},
				}})
				return
			}
			_ = json.NewEncoder(w).Encode([]storedEvent{{
				ID: "evt-9", Slug: "wa-old", Status: "draft",
				SourceMetadata: map[string]any{"review_result": "rejected"},
			}})
			return
		}
		patched = true
		raw, _ := io.ReadAll(r.Body)
		_ = json.Unmarshal(raw, &body)
		_ = json.NewEncoder(w).Encode([]insertedEvent{{ID: "evt-9", Slug: "wa-old"}})
	}))
	defer server.Close()
	client := newSupabaseClient(server.URL, "service")
	saved, err := client.saveDraft(context.Background(), map[string]any{
		"slug": "wa-missing", "title": "TECHNO CALLING", "status": "draft",
		"external_chat_url": "whatsapp:120363@g.us/OLD",
		"source_metadata":   map[string]any{"source_url": "whatsapp:120363@g.us/OLD", "needs_review": true, "review_result": nil},
	})
	if err != nil {
		t.Fatal(err)
	}
	if !patched || !saved.Reopened || saved.ID != "evt-9" {
		t.Fatalf("patched=%v saved=%+v", patched, saved)
	}
	if _, ok := body["slug"]; ok {
		t.Fatal("patch rewrote slug")
	}
	meta, _ := body["source_metadata"].(map[string]any)
	if meta["needs_review"] != true {
		t.Fatalf("needs_review=%v", meta["needs_review"])
	}
}

func testFlyerPNG(t *testing.T) []byte {
	t.Helper()
	// 1×1 PNG fixture. The bytes are what a vision call must receive; the
	// model is stubbed, so the picture does not need to depict a real flyer.
	return []byte{
		0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
		0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
		0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
		0x00, 0x03, 0x01, 0x01, 0x00, 0xc9, 0xfe, 0x92, 0xef, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
		0x44, 0xae, 0x42, 0x60, 0x82,
	}
}
