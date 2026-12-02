package main

import (
	"strings"
	"unicode"
)

// keepUpper are short tokens that stay upper case when an ALL-CAPS headline
// is converted to Title Case.
var keepUpper = map[string]bool{
	"DJ": true, "DJS": true, "MC": true, "BBQ": true, "TV": true, "UK": true, "USA": true, "US": true,
	"VR": true, "AI": true, "NYE": true, "HCMC": true, "LGBT": true, "LGBTQ": true, "LGBTQ+": true,
	"Q&A": true, "EDM": true, "R&B": true, "UFC": true, "NBA": true, "F1": true, "II": true, "III": true, "IV": true,
}

var titleSmall = map[string]bool{
	"a": true, "an": true, "the": true, "and": true, "or": true, "of": true, "at": true, "in": true,
	"on": true, "for": true, "with": true, "to": true, "by": true, "x": true, "vs": true, "from": true,
}

// normalizeHeadline tidies a chosen title: drops a trailing "!" and, for an
// ALL-CAPS headline, converts to Title Case and drops a leading "A"/"An"
// ("A FREE COMMUNITY ART WORKSHOP — PAINT WITH ARTIST HÀ MINH!" →
// "Free Community Art Workshop — Paint with Artist Hà Minh").
func normalizeHeadline(title string) string {
	t := strings.TrimSpace(title)
	if t == "" {
		return t
	}
	t = strings.TrimSpace(strings.TrimRight(t, "!！ "))
	if !isMostlyUpper(t) {
		return t
	}
	words := strings.Fields(t)
	if len(words) > 2 && (words[0] == "A" || words[0] == "AN") {
		words = words[1:]
	}
	startOfPhrase := true
	for i, w := range words {
		if keepUpper[strings.Trim(w, ",.:;()\"'")] {
			startOfPhrase = false
			continue
		}
		lower := strings.ToLower(w)
		if !startOfPhrase && titleSmall[strings.Trim(lower, ",.:;()\"'")] {
			words[i] = lower
		} else {
			words[i] = capitalizeWord(lower)
		}
		startOfPhrase = strings.ContainsAny(w, ":—–|") && len([]rune(strings.Trim(w, ":—–|"))) == 0 || strings.HasSuffix(w, ":")
	}
	return strings.Join(words, " ")
}

func capitalizeWord(w string) string {
	rs := []rune(w)
	for i, r := range rs {
		if unicode.IsLetter(r) {
			rs[i] = unicode.ToUpper(r)
			break
		}
	}
	// Hyphenated parts: "SING-ALONG" → "Sing-Along".
	for i := 1; i < len(rs); i++ {
		if rs[i-1] == '-' && unicode.IsLetter(rs[i]) {
			rs[i] = unicode.ToUpper(rs[i])
		}
	}
	return string(rs)
}

func isMostlyUpper(s string) bool {
	letters, upper := 0, 0
	for _, r := range s {
		if unicode.IsLetter(r) {
			letters++
			if unicode.IsUpper(r) {
				upper++
			}
		}
	}
	return letters >= 6 && float64(upper)/float64(letters) > 0.8
}
