package main

import (
	"regexp"
	"strings"
	"unicode"
)

// greetingRe matches salutation lines ("Hey everyone!", "Hi all", "Xin chào",
// "Chào mọi người 👋") that open a post but are never the event name.
var greetingRe = regexp.MustCompile(`(?i)^(hey|hi|hello|hiya|howdy|greetings|good (morning|afternoon|evening|day)|dear|xin chào|xin chao|chào|chao|kính chào|alo|yo)\b[\s,!.]*((?:\p{L}+\s+){0,2}(every(one|body)|all|y'?all|guys|folks|friends|fam|family|lovely people|people|community|team|mọi người|moi nguoi|cả nhà|ca nha|các bạn|cac ban|bạn|ban|nhé|nhe))?[\s,!.]*(of [\p{L} ]{0,30})?[\s!.,]*$`)

// greetingOpenerRe is the lead-in of a salutation that addresses an audience
// ("Hey artists and art enthusiasts!", "Calling all photographers,",
// "Attention Dalat", "Good morning…", "Hi cả nhà").
var greetingOpenerRe = regexp.MustCompile(`(?i)^(hey|hi|hello|hiya|howdy|greetings|dear|yo|alo|calling all|attention(?:\s*:)?|good (morning|afternoon|evening|day)|xin chào|xin chao|chào|chao|kính chào)\b`)

// isGreeting reports a salutation line, emoji ignored. Short "Hey everyone!"
// forms and longer audience openers that end in ! or a comma are never titles.
func isGreeting(line string) bool {
	core := strings.TrimSpace(stripEmoji(line))
	if core == "" {
		return false
	}
	if isGreetingOpener(core) {
		return true
	}
	stripped := strings.TrimFunc(core, func(r rune) bool { return unicode.IsSpace(r) || unicode.IsPunct(r) && r != '\'' })
	return stripped != "" && greetingRe.MatchString(stripped)
}

// isGreetingOpener reports "Hey …!" / "Calling all …" / "Dear friends," style
// openers. Event names that merely start with Hello/Hi/Chào and have no
// trailing salutation mark ("Hello Kitty Party", "Hi-Fi Listening Night",
// "Chào Xuân 2027 Festival") are left alone.
func isGreetingOpener(line string) bool {
	core := strings.TrimSpace(stripEmoji(cleanLine(line)))
	if core == "" || !greetingOpenerRe.MatchString(core) {
		return false
	}
	ends := strings.HasSuffix(core, "!") || strings.HasSuffix(core, "！") || strings.HasSuffix(core, ",")
	low := strings.ToLower(core)
	calling := strings.HasPrefix(low, "calling all") || strings.HasPrefix(low, "attention")
	if !ends && !calling {
		return false
	}
	// A headline-style event name that happens to start with a greeting word
	// ("Hello Festival Night!") keeps its title when it names the event.
	rest := strings.TrimSpace(greetingOpenerRe.ReplaceAllString(core, ""))
	rest = strings.Trim(rest, "!,，！ ")
	if rest == "" {
		return true
	}
	if hasEventNoun(rest) && isHeadlineCase(rest) && !calling {
		return false
	}
	return true
}

// eventNouns mark a line (or phrase) that names the event itself.
var eventNouns = `workshop|class|classes|night|festival|concert|party|session|show|meetup|meet-up|market|fair|tour|retreat|jam|exhibition|screening|talk|seminar|course|lesson|performance|gig|open mic|quiz|tournament|yoga|ceremony|celebration|đêm nhạc|lễ hội|hội chợ|triển lãm|lớp học|buổi`

// eventPhraseNouns add walk/hike/outing/trek, which name events in a
// capitalised phrase ("Nature walks in Cau Dat, Da Lat") but also appear in
// body copy ("The hike will start…"), so they are not in eventNouns.
var eventPhraseNouns = eventNouns + `|walks|walk|hikes|hike|outing|trek|trekking`

var eventNounRe = regexp.MustCompile(`(?i)(^|[^\p{L}])(` + eventNouns + `)([^\p{L}]|$)`)

// eventPhraseRe pulls a capitalised name ending in an event noun out of a
// sentence: "Matt and I are hosting a Kids’ Dance Workshop tonight" → "Kids’ Dance Workshop".
// An optional " in Place, Place" suffix keeps "Nature walks in Cau Dat, Da Lat".
var eventPhraseRe = regexp.MustCompile(`((?:\p{Lu}[\p{L}’'&.-]*\s+){1,5}(?i:` + eventPhraseNouns + `)(?:\s+in\s+\p{Lu}[\p{L}’'&.-]*(?:[,\s]+\p{Lu}[\p{L}’'&.-]*)*)?)\b`)

func hasEventNoun(line string) bool { return eventNounRe.MatchString(line) }

// promoCues are sentence openers and phrases that mark caption copy as
// promotional chatter rather than an event name.
var promoCues = []string{
	"bring your", "order another", "make your night", "make a night of it",
	"don't miss", "dont miss", "do not miss", "join us", "come and", "come join",
	"come along", "grab your", "treat yourself", "see you there", "see you",
	"tag your", "who's coming", "who is coming", "ready for", "are you ready",
	"let's", "lets ", "you won't want", "you wont want", "your favourite", "your favorite",
	"đừng bỏ lỡ", "hãy đến", "cùng nhau", "rủ ngay", "còn chờ gì",
}

// letterShare is the share of non-space runes that are letters or digits.
func letterShare(line string) float64 {
	total, letters := 0, 0
	for _, r := range line {
		if unicode.IsSpace(r) {
			continue
		}
		total++
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			letters++
		}
	}
	if total == 0 {
		return 0
	}
	return float64(letters) / float64(total)
}

// isFluffTitle reports a caption line that should not be an event title:
// mostly emoji/symbols, or a promotional sentence ("Bring your favourite
// people, order another round and make your night of it!").
func isFluffTitle(line string) bool {
	line = strings.TrimSpace(line)
	if line == "" {
		return true
	}
	if letterShare(line) < 0.6 || isGreeting(line) {
		return true
	}
	core := strings.TrimSpace(stripEmoji(line))
	low := strings.ToLower(core)
	for _, cue := range promoCues {
		if strings.Contains(low, cue) {
			return true
		}
	}
	words := len(strings.Fields(core))
	// A long sentence with a comma and an exclamation reads as copy, not a name.
	if words >= 10 && strings.Contains(core, ",") && strings.ContainsAny(core, "!?") {
		return true
	}
	return false
}

// flyerHeadline is the first plausible title line of the flyer's readable text.
func flyerHeadline(readable string) string {
	for line := range strings.Lines(readable) {
		line = cleanLine(line)
		if skipTitleLine(line) || len([]rune(line)) < 4 {
			continue
		}
		return truncateTitle(line, 100)
	}
	return ""
}

// firstSubstantiveLine is firstLine but skips emoji/promo fluff lines.
func firstSubstantiveLine(text string) string {
	for line := range strings.Lines(text) {
		line = strings.TrimSpace(line)
		if line == "" || isDateOrTimeOnly(line) || isFluffTitle(line) {
			continue
		}
		if len(line) > 100 {
			line = strings.TrimSpace(line[:100])
		}
		return line
	}
	return ""
}

const shortTitle = 60

var invisibleRe = regexp.MustCompile("[\u200b\u200c\u200d\u2060\ufeff\u00ad]")

// cleanLine strips zero-width characters WhatsApp/Telegram copy-paste leaves in.
func cleanLine(s string) string { return strings.TrimSpace(invisibleRe.ReplaceAllString(s, "")) }

// labelRe matches "Price: …", "When - …", "Giá: …", "Địa điểm: …" detail lines.
var labelRe = regexp.MustCompile(`(?i)^\s*(price|prices|time|times|when|where|date|dates|venue|location|address|entry|admission|fee|fees|cost|ticket|tickets|rsvp|contact|booking|register|registration|dress code|age|ages|title|event|event details|food(?:\s*&\s*|\s+and\s+)drinks|schedule|agenda|details|how to book|what to bring|about|highlights|menu|giá|giá vé|vé|phí|thời gian|địa điểm|địa chỉ|ngày|giờ|liên hệ|đăng ký|chi tiết|thông tin|lịch trình)\s*[:：–-]`)

// sectionHeaderNames are standalone heading lines. They label a block; they
// are never the event title or the venue ("Food & Drinks", "Event Details").
var sectionHeaderNames = map[string]bool{
	"event details": true, "food & drinks": true, "food and drinks": true,
	"food & drink": true, "food and drink": true, "schedule": true, "agenda": true,
	"location": true, "when": true, "where": true, "details": true, "tickets": true,
	"ticket": true, "time": true, "times": true, "date": true, "dates": true,
	"venue": true, "address": true, "price": true, "prices": true, "entry": true,
	"admission": true, "fee": true, "fees": true, "cost": true, "rsvp": true,
	"contact": true, "booking": true, "register": true, "registration": true,
	"how to book": true, "what to bring": true, "about": true, "highlights": true,
	"menu": true, "info": true, "information": true, "chi tiết": true,
	"thông tin": true, "thời gian": true, "địa điểm": true, "địa chỉ": true,
	"lịch trình": true, "giá vé": true, "vé": true, "đăng ký": true,
	"full description": true, "map link": true, "more info": true,
	"more information": true, "sign up": true, "sign-up": true, "link": true,
	"full description and map link": true, "details and map link": true,
}

var headerPunctRe = regexp.MustCompile(`^[\s*•\-–—:：.]+|[\s*•\-–—:：.]+$`)

func headerKey(line string) string {
	core := strings.ToLower(strings.Join(strings.Fields(stripEmoji(cleanLine(line))), " "))
	core = strings.TrimSpace(trimLeadingSymbols(core))
	core = headerPunctRe.ReplaceAllString(core, "")
	core = strings.NewReplacer("&", "and", "’", "'").Replace(core)
	return strings.Join(strings.Fields(core), " ")
}

// isSectionHeader reports a known heading used as a section label, with or
// without emoji or a trailing colon. "Food & Drinks" and "📍 EVENT DETAILS"
// are headers; "Food & Drinks Festival" is not. A line made only of header
// phrases joined by "and" ("Full description and map link") also counts.
func isSectionHeader(line string) bool {
	key := headerKey(line)
	return sectionHeaderNames[key] || isHeaderPhraseLine(key)
}

// isHeaderPhraseLine is true when every "and"-separated part of the line is
// a known header phrase, e.g. "Full description and map link".
func isHeaderPhraseLine(key string) bool {
	if key == "" {
		return false
	}
	parts := headerAndSplitter.Split(key, -1)
	ok := false
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		if !sectionHeaderNames[part] {
			return false
		}
		ok = true
	}
	return ok
}

var headerAndSplitter = regexp.MustCompile(`\s+(?:and|&)\s+`)

// endsWithColon reports a line that is itself a label because it ends in a
// colon, e.g. "Full description and map link:".
func endsWithColon(line string) bool {
	core := strings.TrimSpace(trimLeadingSymbols(stripEmoji(cleanLine(line))))
	if core == "" {
		return false
	}
	return strings.HasSuffix(core, ":") || strings.HasSuffix(core, "：")
}

func isLabelLine(line string) bool {
	core := trimLeadingSymbols(stripEmoji(cleanLine(line)))
	if isSectionHeader(core) || endsWithColon(core) {
		return true
	}
	return labelRe.MatchString(core)
}

// labelValue splits a "Label: value" line. ok is true when the line is a
// known label and value is the rest (which may be empty).
func labelValue(line string) (label, value string, ok bool) {
	core := trimLeadingSymbols(stripEmoji(cleanLine(line)))
	m := labelRe.FindStringSubmatch(core)
	if m == nil {
		return "", "", false
	}
	return strings.ToLower(strings.TrimSpace(m[1])), strings.TrimSpace(core[len(m[0]):]), true
}

var urlInTextRe = regexp.MustCompile(`(?i)https?://|\bwww\.|wa\.me/|facebook\.com/|fb\.me/|instagram\.com/|maps\.app\.goo\.gl/`)

func containsURL(s string) bool { return urlInTextRe.MatchString(s) }

var ctaTitleRe = regexp.MustCompile(`(?i)^(details here|detail here|see more|see here|more (info|information|details)|click here|tap here|link|sign up here|book here|info here|full (info|details)|xem (thêm|chi tiết|thông tin)|đăng ký tại đây)\b`)

// ctaUrgencyRe marks slogan/urgency lines ("Limited spots!", "Register now").
// Kept in step with CTA_URGENCY_RE in lib/import/review-gate.ts.
var ctaUrgencyRe = regexp.MustCompile(`(?i)\b(limited (spots|seats|places|space|slots|tickets)|spots? (are )?limited|few (spots|seats|places) left|register now|sign up now|book now|reserve now|rsvp now|buy (your )?tickets? now|get (your )?tickets? now|grab your (spot|seat|ticket)s?|don'?t miss( out| it)?|do not miss|hurry|last chance|first come,? first served|đăng ký ngay|số lượng có hạn|nhanh tay)\b`)

func hasCTAUrgency(line string) bool { return ctaUrgencyRe.MatchString(line) }

// stripCTASegment drops a trailing " — Limited spots!" style segment, keeping
// the name part when one remains ("FREE COMMUNITY WORKSHOP").
func stripCTASegment(line string) string {
	core := strings.TrimSpace(trimLeadingSymbols(stripEmoji(cleanLine(line))))
	for _, sep := range []string{" — ", " – ", " - ", " | ", ": ", "! "} {
		if i := strings.Index(core, sep); i > 0 && hasCTAUrgency(core[i:]) && !hasCTAUrgency(core[:i]) {
			return strings.TrimSpace(strings.TrimRight(core[:i], "!-–— "))
		}
	}
	return ""
}

func isCTATitle(line string) bool {
	if hasCTAUrgency(line) {
		return true
	}
	core := trimLeadingSymbols(stripEmoji(cleanLine(line)))
	if _, value, ok := labelValue(core); ok {
		if containsURL(value) || strings.TrimSpace(value) == "" {
			return true
		}
		core = value
	}
	return ctaTitleRe.MatchString(core) || containsURL(core)
}

func isRejectedTitle(line string) bool {
	return isSectionHeader(line) || endsWithColon(line) || isGreeting(line) || isCTATitle(line) || containsURL(line)
}

func isNameLabel(label string) bool {
	switch strings.ToLower(strings.TrimSpace(label)) {
	case "title", "event", "event name", "name", "show", "workshop":
		return true
	}
	return false
}

// truncateTitle cuts at a word boundary, never mid-word, and drops a dangling
// separator.
func truncateTitle(s string, max int) string {
	s = cleanLine(s)
	if len([]rune(s)) <= max {
		return s
	}
	r := []rune(s)[:max+1]
	cut := strings.LastIndexFunc(string(r), unicode.IsSpace)
	out := string(r)
	if cut > 0 {
		out = out[:cut]
	} else {
		out = string(r[:max])
	}
	return strings.TrimRightFunc(out, func(r rune) bool { return unicode.IsSpace(r) || strings.ContainsRune(",;:-–—·|/&(", r) })
}

// dateWordRe covers weekday/month names (en + vi) and clock words that,
// with digits and separators, make up a schedule line.
var dateWordRe = regexp.MustCompile(`(?i)(^|[^\p{L}])(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|am|pm|a\.m\.|p\.m\.|st|nd|rd|th|from|to|until|till|tonight|today|tomorrow|thứ|chủ nhật|cn|hai|ba|tư|năm|sáu|bảy|tháng|ngày|giờ|lúc|đến|sáng|chiều|tối|h)([^\p{L}]|$)`)

// isDateLine: a line made only of dates, times, weekday/month names and
// separators ("📅 Sunday, October 25 | 10:00–11:30 AM"). Never a title.
func isDateLine(line string) bool {
	core := cleanLine(stripEmoji(line))
	if core == "" || !strings.ContainsFunc(core, unicode.IsDigit) && !dateWordRe.MatchString(core) {
		return false
	}
	rest := core
	for i := 0; i < 3; i++ { // adjacent words share a boundary rune
		rest = dateWordRe.ReplaceAllString(rest, "$1 $3")
	}
	rest = strings.Map(func(r rune) rune {
		if unicode.IsDigit(r) || unicode.IsSpace(r) || unicode.IsPunct(r) || unicode.IsSymbol(r) {
			return -1
		}
		return r
	}, rest)
	return rest == ""
}

func isSentence(line string) bool {
	core := cleanLine(stripEmoji(line))
	// A Title-Case heading with a colon or commas is still a heading, and so
	// is an ALL-CAPS headline that ends in "!" ("A FREE ART WORKSHOP — PAINT WITH …!").
	if bare := strings.TrimRight(core, "! "); !strings.ContainsAny(bare, ".!?") && len([]rune(bare)) <= 90 && isHeadlineCase(bare) {
		return false
	}
	if len([]rune(core)) > shortTitle {
		return true
	}
	return len(strings.Fields(core)) >= 7 && strings.ContainsAny(core, ".?!,")
}

// isHeadlineCase: ALL CAPS ("THURSDAY GAME NIGHT") or Title Case ("Weekend Sketch Club").
func isHeadlineCase(line string) bool {
	words := strings.Fields(line)
	if len(words) == 0 || len(words) > 12 {
		return false
	}
	letters, upper, capWords, lexical := 0, 0, 0, 0
	small := map[string]bool{"a": true, "an": true, "the": true, "and": true, "of": true, "at": true, "in": true, "on": true, "for": true, "with": true, "to": true, "&": true, "x": true, "by": true}
	for _, w := range words {
		rs := []rune(w)
		first := -1
		for i, r := range rs {
			if unicode.IsLetter(r) {
				letters++
				if unicode.IsUpper(r) {
					upper++
				}
				if first < 0 {
					first = i
				}
			}
		}
		if first < 0 {
			continue
		}
		if small[strings.ToLower(w)] {
			continue
		}
		lexical++
		if unicode.IsUpper(rs[first]) {
			capWords++
		}
	}
	if letters == 0 || lexical == 0 {
		return false
	}
	if float64(upper)/float64(letters) > 0.8 {
		return true
	}
	return lexical >= 2 && capWords == lexical
}

func skipTitleLine(line string) bool {
	return line == "" || isDateOrTimeOnly(line) || isDateLine(line) || isLabelLine(line) || isSectionHeader(line) || isRejectedTitle(line) || isFluffTitle(line) || isFragmentTitle(line) || isChatSentenceTitle(line) || isScheduleLine(line)
}

var fragmentLead = map[string]bool{
	"the": true, "a": true, "an": true, "this": true, "that": true, "these": true, "those": true,
	"it": true, "its": true, "he": true, "she": true, "they": true, "we": true, "our": true,
	"you": true, "your": true, "his": true, "her": true, "their": true, "my": true, "i": true,
	"there": true, "here": true, "which": true, "who": true,
}

// isFragmentTitle refuses "The performance", "It", "Our event": under three
// meaningful words led by an article or pronoun.
func isFragmentTitle(line string) bool {
	words := strings.Fields(strings.TrimSpace(trimLeadingSymbols(stripEmoji(cleanLine(line)))))
	if len(words) == 0 {
		return false
	}
	if !fragmentLead[strings.ToLower(strings.Trim(words[0], ".,:;!?'’\""))] {
		return false
	}
	// "The Symbiotic Circle: …" is a heading, not a fragment.
	if strings.Contains(strings.Join(words, " "), ":") {
		return false
	}
	meaningful := 0
	for _, w := range words {
		w = strings.ToLower(strings.Trim(w, ".,:;!?'’\""))
		if w == "" || fragmentLead[w] {
			continue
		}
		meaningful++
	}
	return meaningful < 3
}

// chooseTitle picks the event title: the flyer's own title/headline first,
// then a short caption first line, then the caption heuristics.
func chooseTitle(caption, llmTitle, readable string, flyer bool) string {
	return normalizeHeadline(normalizePossessiveWeekday(pickTitle(caption, llmTitle, readable, flyer)))
}

func pickTitle(caption, llmTitle, readable string, flyer bool) string {
	llmTitle = cleanLine(llmTitle)
	if flyer && llmTitle != "" && !isFluffTitle(llmTitle) && !isLabelLine(llmTitle) && !isFragmentTitle(llmTitle) && !isChatSentenceTitle(llmTitle) {
		return truncateTitle(llmTitle, 100)
	}
	if flyer {
		if h := flyerHeadline(readable); h != "" {
			return h
		}
	}
	first := cleanLine(firstLine(caption))
	if first != "" && !skipTitleLine(first) && !isSentence(first) {
		return truncateTitle(strings.TrimSpace(stripEmoji(first)), 100)
	}
	if s := heuristicTitle(caption); s != "" {
		return s
	}
	if llmTitle != "" && !isChatSentenceTitle(llmTitle) {
		return truncateTitle(llmTitle, 100)
	}
	// Never publish a cut-off chat sentence: the caller marks the title for review.
	if t := truncateTitle(first, shortTitle); t != "" && !skipTitleLine(t) && !isSentence(first) {
		return t
	}
	return ""
}

// heuristicTitle picks a title from caption text alone (no vision), skipping
// greeting, promo, emoji and label lines. Preference: a short line naming
// the event; a capitalised event phrase inside a sentence ("Kids’ Dance
// Workshop"); a short ALL-CAPS / Title-Case line; any short line; then the first
// substantive line cut at a word boundary.
func heuristicTitle(text string) string {
	return normalizeHeadline(normalizePossessiveWeekday(pickHeuristicTitle(text)))
}

func pickHeuristicTitle(text string) string {
	var lines []string
	for line := range strings.Lines(text) {
		line = cleanLine(line)
		if skipTitleLine(line) {
			continue
		}
		lines = append(lines, strings.TrimSpace(trimLeadingSymbols(stripEmoji(line))))
	}
	for _, l := range lines {
		if hasEventNoun(l) && !isSentence(l) && !strings.ContainsAny(l, "📅⏰📍") {
			return l
		}
	}
	for line := range strings.Lines(text) {
		line = cleanLine(line)
		if isGreeting(line) || isLabelLine(line) {
			continue
		}
		if m := eventPhraseRe.FindStringSubmatch(stripEmoji(line)); m != nil {
			phrase := strings.TrimSpace(m[1])
			if len(strings.Fields(phrase)) >= 2 && !isFragmentTitle(phrase) {
				return phrase
			}
		}
	}
	for line := range strings.Lines(text) {
		if phrase := colonTitle(line); phrase != "" {
			return phrase
		}
	}
	for _, l := range lines {
		if !isSentence(l) && isHeadlineCase(l) {
			return l
		}
	}
	for _, l := range lines {
		if !isSentence(l) && len(strings.Fields(l)) >= 2 {
			return l
		}
	}
	// Last resort: the name part of a slogan/CTA line ("FREE COMMUNITY
	// WORKSHOP — Limited spots!" → "FREE COMMUNITY WORKSHOP").
	for line := range strings.Lines(text) {
		if name := stripCTASegment(line); len(strings.Fields(name)) >= 2 && !skipTitleLine(name) {
			return name
		}
	}
	return ""
}

func trimWrappingQuotes(s string) string {
	return strings.TrimFunc(s, func(r rune) bool {
		switch r {
		case 0x22, 0x27, 0x60, 0x201C, 0x201D, 0x2018, 0x2019:
			return true
		}
		return false
	})
}

// colonTitle reads a short event name after a colon ("workshop: Paint With BRIGHT WATER!").
func colonTitle(line string) string {
	line = cleanLine(stripEmoji(line))
	if line == "" || !strings.Contains(line, ":") {
		return ""
	}
	if label, value, ok := labelValue(line); ok {
		// Only "Title:" / "Event:" style labels can yield a title; "Price: free" cannot.
		if !isNameLabel(label) {
			return ""
		}
		value = strings.TrimSpace(trimWrappingQuotes(value))
		if value != "" && !skipTitleLine(value) && !isSentence(value) && !isRejectedTitle(value) {
			return truncateTitle(value, 100)
		}
		return ""
	}
	_, rest, ok := strings.Cut(line, ":")
	if !ok {
		return ""
	}
	rest = strings.TrimSpace(trimWrappingQuotes(rest))
	// Keep only the first sentence of the value.
	if i := strings.IndexAny(rest, "\n"); i >= 0 {
		rest = strings.TrimSpace(rest[:i])
	}
	if rest == "" || skipTitleLine(rest) || isSentence(rest) || isRejectedTitle(rest) {
		return ""
	}
	if hasEventNoun(line) && (isHeadlineCase(rest) || hasEventNoun(rest) || strings.HasSuffix(rest, "!")) && len(strings.Fields(rest)) >= 2 && len([]rune(rest)) <= 80 {
		return truncateTitle(rest, 100)
	}
	return ""
}

// detectLocale guesses the post's language from its text: Vietnamese when
// Vietnamese-only letters/diacritics make up a meaningful share, else English.
func detectLocale(text string) string {
	text = stripCommunity(text)
	letters, vi := 0, 0
	for _, r := range text {
		if !unicode.IsLetter(r) {
			continue
		}
		letters++
		if strings.ContainsRune("ăâđêôơưĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵÀÁẢÃẠẰẮẲẴẶẦẤẨẪẬÈÉẺẼẸỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌỒỐỔỖỘỜỚỞỠỢÙÚỦŨỤỪỨỬỮỰỲÝỶỸỴ", r) {
			vi++
		}
	}
	if letters == 0 {
		return "vi"
	}
	// Vietnamese prose runs ~20–40% marked letters; an English post that names
	// "Đà Lạt" or a venue stays below 15%.
	if float64(vi)/float64(letters) >= 0.15 {
		return "vi"
	}
	return "en"
}
