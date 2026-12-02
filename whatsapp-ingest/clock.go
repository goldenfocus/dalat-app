package main

import (
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
)

// clockHit is one clock time (and optional range end) found in text.
type clockHit struct {
	pos           int
	hour, minute  int
	hasEnd        bool
	endHour       int
	endMinute     int
	rank          int  // -1 labeled Time:/When: line, 0 main act, 1 neutral, 2 bar/promo
	ambiguous     bool // 8-11 without am/pm and no morning/evening hint
	meridian      bool // am/pm (or an evening/morning word) was written next to the clock
	paddedHour    bool // "07:30" is already 24-hour; do not shift to 19:30
	paddedEndHour bool // "20:00–01:00": the end is 24-hour 01:00, not 13:00
	hostArrival   bool // "I will be there from 09:30", setup, host doors — not the invite time
}

const clockPart = `(\d{1,2})(?:(:)([0-5]\d)|([hH])([0-5]\d)?)?\s*(am\b|pm\b|a\.m\.|p\.m\.)?`

var (
	// "6pm–10pm", "6-10pm", "18h-22h", "10:00–11:30 AM", "từ 18h đến 22h".
	clockRangeRe = regexp.MustCompile(`(?i)\b` + clockPart + `\s*(?:-|–|—|~|\bto\b|\buntil\b|\btill\b|đến|tới)\s*` + clockPart + `(?:$|[^\d])`)
	// "18:00", "6:30pm", "10:00 AM".
	clockColonRe = regexp.MustCompile(`(?i)\b(\d{1,2}):([0-5]\d)(?:\s*(am\b|pm\b|a\.m\.|p\.m\.))?`)
	// "18h", "18h30", "từ 18h".
	clockHRe = regexp.MustCompile(`\b(\d{1,2})[hH]([0-5]\d)?\b`)
	// "6PM", "6 PM", "FROM 6PM", "8 p.m.".
	clockMeridiemRe = regexp.MustCompile(`(?i)\b(\d{1,2})\s*(am\b|pm\b|a\.m\.|p\.m\.)`)
)

func meridiem(raw string) string {
	switch strings.ToLower(strings.ReplaceAll(raw, ".", "")) {
	case "am":
		return "am"
	case "pm":
		return "pm"
	}
	return ""
}

// to24 applies am/pm to a 12-hour clock. ok is false for impossible times.
func to24(hour int, mer string) (int, bool) {
	switch mer {
	case "am":
		if hour < 1 || hour > 12 {
			return 0, false
		}
		if hour == 12 {
			return 0, true
		}
		return hour, true
	case "pm":
		if hour < 1 || hour > 12 {
			return 0, false
		}
		if hour == 12 {
			return 12, true
		}
		return hour + 12, true
	}
	return hour, hour >= 0 && hour <= 23
}

func atoi(s string) int {
	n, _ := strconv.Atoi(s)
	return n
}

func hourTokenPadded(raw string) bool {
	return len(raw) >= 2 && raw[0] == '0'
}

// dateSeparatorBefore is true when the match continues a date such as
// "05/09" or "9.10", so "09 - 10pm" inside "05/09 - 10pm" is not a range.
func dateSeparatorBefore(text string, pos int) bool {
	if pos == 0 {
		return false
	}
	return strings.ContainsRune("/.-:", rune(text[pos-1]))
}

// findClock returns the first clock time in text, with a range end when the
// text gives one. Bare numbers never count: a clock needs ":", "h", am/pm or
// "giờ".
func findClock(text string) (clockHit, bool) {
	var hits []clockHit
	for _, m := range rangeMatches(text) {
		if dateSeparatorBefore(text, m[0]) || promoCountBefore(text, m[0]) {
			continue
		}
		if rangeChainAfter.MatchString(text[m[15]:]) {
			continue // "BUY 2 GET 1 - 5pm to 7pm": "1 - 5pm" is not a range, "5pm to 7pm" is
		}
		g := func(i int) string {
			if m[2*i] < 0 {
				return ""
			}
			return text[m[2*i]:m[2*i+1]]
		}
		// groups: 1 h, 2 ":", 3 mm, 4 "h", 5 mm, 6 mer | 7 h, 8 ":", 9 mm, 10 "h", 11 mm, 12 mer
		startMarked := g(2) != "" || g(4) != "" || g(6) != ""
		endMarked := g(8) != "" || g(10) != "" || g(12) != ""
		if !endMarked {
			continue // "7-9", "07:30 - 150.000đ": the end must look like a clock
		}
		sm := atoi(firstNonEmpty(g(3), g(5)))
		em := atoi(firstNonEmpty(g(9), g(11)))
		startMer, endMer := meridiem(g(6)), meridiem(g(12))
		eh, ok := to24(atoi(g(7)), endMer)
		if !ok {
			continue
		}
		sh := atoi(g(1))
		switch {
		case startMer != "":
			v, ok := to24(sh, startMer)
			if !ok {
				continue
			}
			sh = v
		case endMer != "":
			// "6-10pm", "10:00–11:30 AM": the end's am/pm covers the start
			// unless that would put the start after the end ("11-1pm").
			if h, ok := to24(sh, endMer); ok && (h < eh || (h == eh && sm < em)) {
				sh = h
			} else if h, ok := to24(sh, "am"); ok {
				sh = h
			} else {
				continue
			}
		case !startMarked && sh >= eh:
			continue // "18-14h" is not a range
		}
		if sh > 23 || eh > 23 {
			continue
		}
		hits = append(hits, clockHit{pos: m[0], hour: sh, minute: sm, hasEnd: true, endHour: eh, endMinute: em, meridian: startMer != "" || endMer != "", paddedHour: hourTokenPadded(g(1)), paddedEndHour: hourTokenPadded(g(7))})
	}
	for _, m := range clockColonRe.FindAllStringSubmatchIndex(text, -1) {
		if dateSeparatorBefore(text, m[0]) {
			continue
		}
		mer := ""
		if m[6] >= 0 {
			mer = meridiem(text[m[6]:m[7]])
		}
		h, ok := to24(atoi(text[m[2]:m[3]]), mer)
		if !ok {
			continue
		}
		hits = append(hits, clockHit{pos: m[0], hour: h, minute: atoi(text[m[4]:m[5]]), meridian: mer != "", paddedHour: hourTokenPadded(text[m[2]:m[3]])})
	}
	for _, m := range clockHRe.FindAllStringSubmatchIndex(text, -1) {
		if dateSeparatorBefore(text, m[0]) {
			continue
		}
		h := atoi(text[m[2]:m[3]])
		if h > 23 {
			continue
		}
		mm := 0
		if m[4] >= 0 {
			mm = atoi(text[m[4]:m[5]])
		}
		hits = append(hits, clockHit{pos: m[0], hour: h, minute: mm})
	}
	for _, m := range clockMeridiemRe.FindAllStringSubmatchIndex(text, -1) {
		if dateSeparatorBefore(text, m[0]) {
			continue
		}
		h, ok := to24(atoi(text[m[2]:m[3]]), meridiem(text[m[4]:m[5]]))
		if !ok {
			continue
		}
		hits = append(hits, clockHit{pos: m[0], hour: h, meridian: true})
	}
	for _, m := range vietHourRe.FindAllStringSubmatchIndex(text, -1) {
		h := atoi(text[m[2]:m[3]])
		if m[4] >= 0 {
			switch strings.ToLower(text[m[4]:m[5]]) {
			case "tối", "đêm", "chiều":
				if h < 12 {
					h += 12
				}
			case "sáng":
				if h == 12 {
					h = 0
				}
			}
		}
		if h > 23 {
			continue
		}
		hits = append(hits, clockHit{pos: m[0], hour: h, meridian: m[4] >= 0})
	}
	hits = append(hits, atClockHits(text, hits)...)
	if len(hits) == 0 {
		return clockHit{}, false
	}
	for i := range hits {
		hits[i].rank = lineRank(text, hits[i].pos)
		applyBareClock(&hits[i], lineAt(text, hits[i].pos))
		hits[i].hostArrival = isHostArrivalClock(text, hits[i].pos)
	}
	// Host arrival / setup never beats the invite time, even when the
	// arrival clock is firmer ("09:30") than a bare "at 10:00". Then prefer
	// a firm clock over an ambiguous one, a labeled Time:/When: line over
	// prose, a range over a later single agenda time, then earlier text.
	sort.SliceStable(hits, func(i, j int) bool {
		if hits[i].hostArrival != hits[j].hostArrival {
			return !hits[i].hostArrival
		}
		if hits[i].ambiguous != hits[j].ambiguous {
			return !hits[i].ambiguous
		}
		if hits[i].rank != hits[j].rank {
			return hits[i].rank < hits[j].rank
		}
		if hits[i].hasEnd != hits[j].hasEnd {
			return hits[i].hasEnd
		}
		return hits[i].pos < hits[j].pos
	})
	return hits[0], true
}

var atClockRe = regexp.MustCompile(`(?i)\bat\s+(\d{1,2})(?::([0-5]\d))?\b`)

func alreadyHit(hits []clockHit, pos int) bool {
	for _, h := range hits {
		if h.pos == pos || (pos >= h.pos && pos <= h.pos+4) {
			return true
		}
	}
	return false
}

// atClockHits reads "at 2" / "at 2:00" when that span is not already a clock.
func atClockHits(text string, existing []clockHit) []clockHit {
	var extra []clockHit
	for _, m := range atClockRe.FindAllStringSubmatchIndex(text, -1) {
		if alreadyHit(existing, m[0]) {
			continue
		}
		rest := text[m[1]:]
		if len(rest) > 0 && (strings.HasPrefix(strings.ToLower(strings.TrimLeft(rest, " ")), "am") || strings.HasPrefix(strings.ToLower(strings.TrimLeft(rest, " ")), "pm") || strings.HasPrefix(strings.ToLower(strings.TrimLeft(rest, " ")), "a.m") || strings.HasPrefix(strings.ToLower(strings.TrimLeft(rest, " ")), "p.m")) {
			continue
		}
		h := atoi(text[m[2]:m[3]])
		mm := 0
		if m[4] >= 0 {
			mm = atoi(text[m[4]:m[5]])
		}
		if h > 23 {
			continue
		}
		extra = append(extra, clockHit{pos: m[0], hour: h, minute: mm})
	}
	return extra
}

func lineAt(text string, pos int) string {
	if pos < 0 || pos > len(text) {
		return text
	}
	if pos == len(text) {
		pos--
	}
	if pos < 0 {
		return text
	}
	ls := strings.LastIndexByte(text[:pos], '\n') + 1
	le := strings.IndexByte(text[pos:], '\n')
	if le < 0 {
		return text[ls:]
	}
	return text[ls : pos+le]
}

var timeLabelLineRe = regexp.MustCompile(`(?i)^(?:time|times|when|schedule|hours?|thời gian|giờ)\s*[:：–-]|🗓️|⏰`)

// applyBareClock defaults a 1-7 hour with no am/pm to the afternoon (14:00
// for "2:00") and flags 8-11 without am/pm as ambiguous unless the line
// itself says morning or evening. An end clock in a range is different:
// if shifting it to PM still leaves it earlier than or equal to the start
// ("20:00–01:00", "22:00–4:00"), keep the stated hour; extractSchedule will
// roll that end to the next day. Do not treat 01:00 as 13:00 just because
// 1–7 usually means PM.
func applyBareClock(c *clockHit, line string) {
	if c.meridian {
		return
	}
	shift := func(h int, padded bool) (int, bool, bool) { // hour, ambiguous, ok
		if padded || h >= 13 && h <= 23 {
			return h, false, true
		}
		if h >= 1 && h <= 7 {
			return h + 12, false, true
		}
		if h == 0 || h == 12 {
			return h, false, true
		}
		// 8-11
		low := strings.ToLower(line)
		if hasMorningHint(low) {
			return h, false, true
		}
		if hasEveningHint(low) {
			return h + 12, false, true
		}
		return h, true, true
	}
	h, amb, ok := shift(c.hour, c.paddedHour)
	if !ok {
		return
	}
	c.hour, c.ambiguous = h, amb
	if c.hasEnd {
		stated := c.endHour
		shifted, eamb, eok := shift(c.endHour, c.paddedEndHour)
		startMin := c.hour*60 + c.minute
		if eok && shifted*60+c.endMinute > startMin {
			c.endHour = shifted
			c.ambiguous = c.ambiguous || eamb
		} else {
			// Overnight (or equal): keep the hour as written (01:00, 4:00).
			c.endHour = stated
		}
	}
}

// hostArrivalRe matches first-person arrival or setup copy, not the invite
// time ("I invite you at 10:00"). "doors" alone is already ancillary.
var hostArrivalRe = regexp.MustCompile(`(?i)\b(?:i(?:'m|'ll| am| will)\s+(?:be\s+there|arrive|be\s+arriving|get\s+there|come\s+early)|i\s+will\s+be\s+there|i'll\s+be\s+there|setup\s+at|set\s+up\s+at|setting\s+up\s+at|doors?\s+for\s+(?:the\s+)?host|host\s+(?:arrives?|arrival|setup))\b`)

func isHostArrivalLine(line string) bool {
	low := strings.ToLower(strings.NewReplacer("’", "'", "‘", "'").Replace(line))
	return hostArrivalRe.MatchString(low)
}

// isHostArrivalClock looks at the sentence holding the clock, not the whole
// line, so "I invite you at 10:00. I will be there from 09:30." keeps 10:00
// as the invite time.
func isHostArrivalClock(text string, pos int) bool {
	line := lineAt(text, pos)
	rel := pos
	if ls := strings.LastIndexByte(text[:min(pos, len(text))], '\n'); ls >= 0 {
		rel = pos - (ls + 1)
	}
	if rel < 0 {
		rel = 0
	}
	if rel > len(line) {
		rel = len(line)
	}
	start := 0
	for i, r := range line {
		if i >= rel {
			break
		}
		if r == '.' || r == '!' || r == '?' {
			start = i + 1
		}
	}
	end := len(line)
	for i, r := range line[rel:] {
		if r == '.' || r == '!' || r == '?' {
			end = rel + i
			break
		}
	}
	return isHostArrivalLine(line[start:end])
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func hasMorningHint(low string) bool {
	for _, w := range []string{"morning", "sunrise", "breakfast", "sáng"} {
		if strings.Contains(low, w) {
			return true
		}
	}
	return false
}

// clockAmbiguous reports that the only clocks in the texts are bare 8-11
// hours with no am/pm.
func clockAmbiguous(sources ...string) bool {
	saw := false
	for _, src := range sources {
		if c, ok := findClock(src); ok {
			if !c.ambiguous {
				return false
			}
			saw = true
		}
	}
	return saw
}

var (
	// The rest of the text right after a range's end clock: another
	// connector and clock means the range's start was not a clock.
	rangeChainAfter = regexp.MustCompile(`(?i)^\s*(?:-|–|—|~|to\b|until\b|till\b|đến|tới)\s*\d`)
	promoCountRe    = regexp.MustCompile(`(?i)(?:^|[^\p{L}])(?:buy|get|mua|tặng|x)\s*$`)
	mainActLineRe   = regexp.MustCompile(`(?i)(?:^|[^\p{L}])(?:djs?|music|live|show|perform\w*|concert|band|line-?up|set|gig|act|nhạc|biểu diễn|trình diễn)(?:[^\p{L}]|$)|🎧|🎶|🎵|🎤|🎸|🎷|🎹|🥁|🎭|💃`)
	ancillaryLineRe = regexp.MustCompile(`(?i)happy\s*h?our|bar\s+open|opens?\s+at|closes?\b|close\s+at|doors?\b|mở cửa|đóng cửa|buy\s*\d|giảm giá|discount|promo|🍺|🍻|🍹`)
)

// rangeMatches is FindAllStringSubmatchIndex for clockRangeRe, but it rescans
// from each match's end clock so "1 - 5pm to 7pm" also yields "5pm to 7pm".
func rangeMatches(text string) [][]int {
	var out [][]int
	for off := 0; off < len(text); {
		m := clockRangeRe.FindStringSubmatchIndex(text[off:])
		if m == nil {
			break
		}
		for i := range m {
			if m[i] >= 0 {
				m[i] += off
			}
		}
		if off == 0 || !isWordByte(text[off-1]) || m[0] > off {
			out = append(out, m)
		}
		next := m[14] // start of the end clock
		if next <= off {
			next = m[1]
		}
		off = next
	}
	return out
}

func isWordByte(b byte) bool {
	return b == '_' || (b >= '0' && b <= '9') || (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z')
}

// promoCountBefore is true for "GET 1 - 5pm": the number is a quantity.
func promoCountBefore(text string, pos int) bool {
	start := pos - 12
	if start < 0 {
		start = 0
	}
	for start > 0 && start < pos && text[start]&0xC0 == 0x80 {
		start--
	}
	return promoCountRe.MatchString(text[start:pos])
}

// lineRank classifies the line holding pos: 0 main act, 2 bar hours /
// happy hour / promo, 1 anything else.
func lineRank(text string, pos int) int {
	ls := strings.LastIndexByte(text[:pos], '\n') + 1
	le := strings.IndexByte(text[pos:], '\n')
	if le < 0 {
		le = len(text)
	} else {
		le += pos
	}
	line := text[ls:le]
	switch {
	case timeLabelLineRe.MatchString(strings.TrimSpace(trimLeadingSymbols(stripEmoji(line)))) || timeLabelLineRe.MatchString(line):
		return -1
	case ancillaryLineRe.MatchString(line):
		return 2
	case mainActLineRe.MatchString(line):
		return 0
	}
	return 1
}

// parseClock returns the first clock time in text.
func parseClock(text string) (hour, min int, ok bool) {
	c, ok := findClock(text)
	return c.hour, c.minute, ok
}

// extractStartTime finds a date in text, combines it with the first clock
// time, and interprets the calendar day-first in loc. See extractSchedule.
func extractStartTime(text string, loc *time.Location, ref time.Time) (time.Time, bool, error) {
	start, _, inferred, err := extractSchedule([]string{text}, loc, ref)
	return start, inferred, err
}

// extractSchedule combines the date and the clock time from several texts
// (the caption first, then the flyer's readable text). "Tomorrow" in the
// caption and "FROM 6PM" on the flyer give tomorrow 18:00, not midnight.
//
// Date order: a calendar date or today/tonight/tomorrow in any source (in
// source order), then a weekday. Relative days resolve against ref in loc.
// Year-less dates roll forward to their next occurrence. The clock is the
// first one found in any source; a range sets the end. Without any clock the
// start is midnight and flagged as inferred.
func extractSchedule(sources []string, loc *time.Location, ref time.Time) (time.Time, *time.Time, bool, error) {
	ref = ref.In(loc)
	var clock, ambiguousClock *clockHit
	for _, src := range sources {
		if c, ok := findClock(src); ok {
			cc := c
			if c.ambiguous {
				if ambiguousClock == nil {
					ambiguousClock = &cc
				}
				continue
			}
			clock = &cc
			break
		}
	}
	if clock == nil {
		clock = ambiguousClock
	}

	// "Wednesday, 7pm" in the caption and "7PM–9PM" on the flyer: keep the
	// caption's start and take the end from a range that starts at the same time.
	if clock != nil && !clock.hasEnd {
		for _, src := range sources {
			if c, ok := findClock(src); ok && c.hasEnd && c.hour == clock.hour && c.minute == clock.minute {
				clock.hasEnd, clock.endHour, clock.endMinute = true, c.endHour, c.endMinute
				break
			}
		}
	}

	var day time.Time
	found, _, kind, yearExplicit := false, false, "", false
	for _, src := range sources {
		if strings.TrimSpace(src) == "" {
			continue
		}
		if y, mo, d, ok := explicitCalendarDate(src, ref); ok {
			day = time.Date(y, mo, d, 0, 0, 0, 0, loc)
			found, kind, yearExplicit = true, "calendar", yearWasExplicit(src)
			break
		}
		if rel, ok := relativeDay(src, ref, loc); ok {
			day = time.Date(rel.year, rel.month, rel.day, 0, 0, 0, 0, loc)
			found, kind = true, "relative"
			break
		}
	}
	if !found {
		for _, src := range sources {
			if wd, mode, ok := weekdayMention(src); ok {
				day = upcomingWeekday(ref, wd, mode)
				found, kind = true, "weekday"
				break
			}
		}
	}
	if !found {
		return time.Time{}, nil, false, fmt.Errorf("no date found in message")
	}

	hour, minute, inferred := 0, 0, true
	if clock != nil {
		hour, minute, inferred = clock.hour, clock.minute, false
	}
	// A missing clock stays midnight and inferred; never invent 20:00 for
	// "tonight" or other evening words when the text wrote no time.
	start := time.Date(day.Year(), day.Month(), day.Day(), hour, minute, 0, 0, loc)
	switch kind {
	case "calendar":
		start = rollYear(start, ref, yearExplicit)
	case "weekday":
		if start.Before(ref.Add(-6 * time.Hour)) {
			start = start.AddDate(0, 0, 7)
		}
	}
	var end *time.Time
	if clock != nil && clock.hasEnd {
		e := time.Date(start.Year(), start.Month(), start.Day(), clock.endHour, clock.endMinute, 0, 0, loc)
		// Explicit end earlier than or equal to start (20:00–01:00) is the
		// next morning, at the stated hour — already decided by applyBareClock.
		if !e.After(start) {
			e = e.AddDate(0, 0, 1)
		}
		end = &e
	}
	return start, end, inferred, nil
}
