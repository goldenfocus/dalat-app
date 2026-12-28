package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"time"
)

// extractRequest is one vision or text call. Images is empty for text-only.
type extractRequest struct {
	Text      string
	Context   string
	GroupName string
	Image     []byte   // first / only image (kept for callers and tests)
	Images    [][]byte // full burst when several photos share one candidate
	MIME      string
	Now       time.Time
}

// extractResult is the model JSON. Evidence strings have to appear in the
// conversation or in readable_text before a field is trusted. FromImage is
// only valid when is_event_flyer is true and the words were read from the image.
type extractResult struct {
	IsEvent           bool   `json:"is_event"`
	IsEventFlyer      bool   `json:"is_event_flyer"`
	ImageKind         string `json:"image_kind"`
	HeroKind          string `json:"hero_kind"`
	ReadableText      string `json:"readable_text"`
	Title             string `json:"title"`
	Date              string `json:"date"`
	Time              string `json:"time"`
	EndDate           string `json:"end_date"`
	EndTime           string `json:"end_time"`
	VenueName         string `json:"venue_name"`
	StreetAddress     string `json:"street_address"`
	Location          string `json:"location"` // legacy alias of venue_name
	Address           string `json:"address"`  // legacy alias of street_address
	Price             string `json:"price"`
	Organizer         string `json:"organizer"`
	Cancelled         bool   `json:"cancelled"`
	UpdatesMessageID  string `json:"updates_message_id"`
	FromImage         bool   `json:"from_image"`
	DateEvidence      string `json:"date_evidence"`
	TimeEvidence      string `json:"time_evidence"`
	LocationEvidence  string `json:"location_evidence"`
	PriceEvidence     string `json:"price_evidence"`
	OrganizerEvidence string `json:"organizer_evidence"`

	// Provider names the CLI/model that answered (not part of the model JSON).
	Provider string `json:"-"`
}

// extractor is the vision/text client. Tests substitute a fake.
type extractor interface {
	Extract(ctx context.Context, req extractRequest) (extractResult, error)
}

// newExtractorFromEnv returns the CLI model chain (grok → kimi → codex →
// claude). It never reads OPENAI/ANTHROPIC/OPENROUTER API keys: each CLI uses
// its own signed-in session. WHATSAPP_EVENT_LLM=off disables it.
func newExtractorFromEnv() extractor {
	if strings.EqualFold(strings.TrimSpace(os.Getenv("WHATSAPP_EVENT_LLM")), "off") {
		return nil
	}
	return newCLIExtractorFromEnv()
}

const extractSystem = `You extract public event announcements from a Đà Lạt WhatsApp group. Return one JSON object and nothing else.
Rules:
- First classify any attached image: image_kind is one of flyer, photo_of_people, scenery, food, other. Put every character of event text you can actually read from the image into readable_text (OCR), including logo text and sponsor names. A logo does not establish an organizer. If there is no readable event text, readable_text is "".
- is_event_flyer is true only when the image is a promotional flyer/poster AND readable_text contains both an event title and a date. Uncaptioned photos of people, scenery, food, or selfies are never flyers.
- is_event is true only when the caption announces a meetup/show/ride/workshop/class/market, OR is_event_flyer is true. False for chatter, thank-yous, questions, emoji, private meal plans ("lunch", "cơm tấm"), and photos with no event text.
- Never invent a title, venue, address, price, organizer, date, or time. Use empty strings when the conversation and readable_text do not show that fact. Do not guess from scenery, clothing, group names, or prior knowledge.
- date is YYYY-MM-DD in Asia/Ho_Chi_Minh. time and end_time are 24-hour HH:MM or "".
- When the fact comes from the written conversation, date_evidence, time_evidence, location_evidence, price_evidence, and organizer_evidence must be exact substrings of that conversation.
- When the fact is visible only on a flyer, set from_image true, set is_event_flyer true, and copy only text that appears in readable_text. Evidence fields must be exact substrings of readable_text.
- If this message only adds details to an earlier announcement, set updates_message_id to that transcript message id. Otherwise "".
- cancelled is true only when the source says the event is cancelled.
- hero_kind describes an attached image that is not a flyer: activity_photo (people doing the event's activity, the artworks/equipment, or the session itself), venue_photo (the venue or space itself), personal_portrait (a selfie, portrait or profile picture where a private person is the subject with no activity context), unrelated (stock, meme, screenshot or an image unrelated to the event), or flyer. "" when there is no image.
- title is the event name read from the caption or readable_text. Prefer the headline over slogans and call-to-action lines ("FREE COMMUNITY WORKSHOP — Limited spots!", "Register now", "Book now", "Don't miss"). Write an ALL-CAPS headline in Title Case and drop a trailing "!". When the flyer shows a headline (e.g. "ACOUSTIC MUSIC NIGHT" with performer names) prefer it over promotional caption copy ("Bring your favourite people…") or emoji lines; keep performer names, e.g. "Acoustic Music Night: Peter & Ernest". Do not invent a name for a photo of people.
- When the flyer or caption shows a time range such as "7PM–9PM", time is the start and end_time is the end. If the end clock is earlier than or equal to the start ("20:00–01:00", "22:00–04:00", "9pm–2am"), end_time is the stated end hour (01:00, 04:00, 02:00) and end_date is the next calendar day. Do not treat 01:00 as 13:00 or apply afternoon hours to that overnight end.
- venue_name is only the place's own name exactly as written in the caption or readable_text (for example "Q Coffee Roastery Dalat" or "Socialhouse"): no street, no "at the", no emoji. Never copy a phrase or sentence from the description into venue_name. "" when no place is named.
- street_address is the house number and street (plus ward/city when written) copied from the caption or readable_text, for example "305 Đ. Tô Ngọc Vân, Xuân Hương, Đà Lạt". "" when no street address is written. Do not put the venue name in it.
- location_evidence is the exact substring that names the venue or address.
- JSON keys: is_event, is_event_flyer, image_kind, hero_kind, readable_text, title, date, time, end_date, end_time, venue_name, street_address, price, organizer, cancelled, updates_message_id, from_image, date_evidence, time_evidence, location_evidence, price_evidence, organizer_evidence.`

func buildExtractPrompt(req extractRequest) string {
	now := req.Now
	if now.IsZero() {
		now = time.Now()
	}
	var b strings.Builder
	fmt.Fprintf(&b, "Current time in Asia/Ho_Chi_Minh: %s\nGroup: %s\n\nConversation:\n%s\n",
		now.In(mustLoc()).Format(time.RFC3339), req.GroupName, req.Context)
	if strings.TrimSpace(req.Text) != "" {
		fmt.Fprintf(&b, "\nMessage text:\n%s\n", req.Text)
	}
	n := len(req.Images)
	if n == 0 && len(req.Image) > 0 {
		n = 1
	}
	if n == 1 {
		b.WriteString("\nAn image is attached. Decide whether it is an event flyer with readable event text. Copy only text you can see into readable_text. Do not invent details.\n")
	} else if n > 1 {
		fmt.Fprintf(&b, "\n%d images from the same burst are attached. Decide whether any is an event flyer with readable event text. Copy only text you can see into readable_text. Do not invent details.\n", n)
	}
	return b.String()
}

func requestImages(req extractRequest) [][]byte {
	if len(req.Images) > 0 {
		return req.Images
	}
	if len(req.Image) > 0 {
		return [][]byte{req.Image}
	}
	return nil
}

func mustLoc() *time.Location {
	loc, err := time.LoadLocation(defaultEventLocation)
	if err != nil {
		return time.FixedZone("ICT", 7*3600)
	}
	return loc
}

func parseExtractJSON(raw string) (extractResult, error) {
	text := strings.TrimSpace(raw)
	text = strings.TrimPrefix(text, "```json")
	text = strings.TrimPrefix(text, "```")
	text = strings.TrimSuffix(text, "```")
	text = strings.TrimSpace(text)
	var result extractResult
	if err := json.Unmarshal([]byte(text), &result); err != nil {
		start := strings.Index(text, "{")
		end := strings.LastIndex(text, "}")
		if start < 0 || end <= start {
			return extractResult{}, fmt.Errorf("extractor json: %w", err)
		}
		if err := json.Unmarshal([]byte(text[start:end+1]), &result); err != nil {
			return extractResult{}, fmt.Errorf("extractor json: %w", err)
		}
	}
	return result, nil
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n]
}
