# Current event page: forensic UX audit

Specimen: `https://dalat.app/events/bonfire-night-at-amis-20261202` ("Bonfire Night + Language Exchange and Games", tonight, Wed Dec 2, 6-9 PM).
Persona: a complete stranger who tapped a link in Zalo, has never heard of dalat.app, is not signed in.
Evidence only: the nine owner screenshots, the two live captures, `live-text.txt` and `live-links.txt`. No repository code was read.

## 0. Evidence, labels and how the numbers were measured

| Label | File | State |
|---|---|---|
| S1 | `[owner screenshot 1]` | Zalo in-app browser, signed out, scroll 0 |
| S2 | `.../[owner screenshot 2]` | signed out, "Read more", poster, first gallery row |
| S3 | `.../[owner screenshot 3]` | signed out, gallery end, "+6", sign-in link, organizer, "More at" |
| S4 | `.../[owner screenshot 4]` | signed out, page end |
| S5 | `.../[owner screenshot 5]` | Brave, signed in, scroll 0 |
| S6 | `.../[owner screenshot 6]` | signed in, games, add to calendar, description, poster |
| S7 | `.../[owner screenshot 7]` | signed in, gallery, "+6", reconfirmation strip |
| S8 | `.../[owner screenshot 8]` | signed in, "Who's going (11)", comments |
| S9 | `.../[owner screenshot 9]` | signed in, organizer, moments, "More at", footer |
| LF | `[session capture, not kept] live/shots/live-fold.png` | live, signed out, 390 x 664 CSS px |
| LL | `.../live/shots/live-full.png` | live, signed out, 390 x 3326 CSS px |
| LT / LK | `.../live/shots/live-text.txt`, `live-links.txt` | visible text and link targets |

Method: every boundary below was found by pixel analysis (row-difference edge detection and bright-pixel text bands), then checked by eye. Values are accurate to about 1 CSS px on a single screenshot. Positions deep in the document that are chained across several screenshots are marked with "≈" and are good to about ±20 px.

**Scale, and one correction to the brief.** The owner's screenshots are 1320 x 2868 image px. That is a 3x capture of a **440 x 956 pt** screen (iPhone Pro Max class), not a 390-wide phone. So:

- "pt" below = image px ÷ 3 = the real CSS px on the owner's phone.
- "@390" = image px × 0.2955, the pure proportional scaling the brief asked for.
- The live captures are 1170 px wide = exactly 390 CSS px at 3x, so they are the ground truth for a 390 phone.

The site's fixed-size parts (header, tabs, breadcrumb, buttons, card padding) are the same CSS px on both widths. The live 390 capture confirms this: the title starts 184 CSS px down in LL and 184 pt down in S1. Proportional scaling (163) therefore understates the cost on a 390 phone. **Use the pt / live figures for design decisions.**

Viewport heights seen in the evidence:

| Context | Web viewport height | Source |
|---|---|---|
| Zalo in-app browser, owner's phone | 822 pt (image y 301 to 2766) | S1 |
| Brave, toolbars showing | 726 pt (image y 454 to 2631) | S5, S8 |
| Brave, toolbars collapsed | 870 pt (image y 257 to 2868) | S6, S7, S9 |
| Live capture, iPhone 14 | 664 CSS px | LF |

---

## 1. The first screen

### 1.1 Reading order and share of the screen: Zalo, signed out (S1)

Shares are of the full physical screen (2868 image px = 956 pt).

| # | Element (exact visible text) | Image y | Height pt | Share |
|---|---|---|---|---|
| 0 | iOS status bar + Zalo bar: `<` "Bonfire Night + Language Exchan…" `…` | 0-300 | 100 | 10.5% |
| 1 | Site header: "ĐàLạt.app", UK flag, search icon, outlined "Sign in" | 300-471 | 57 | 6.0% |
| 2 | Section tabs: "EVENTS" (active, underlined) "EXPERIENCES" "MOMENTS" "DATING" | 471-606 | 45 | 4.7% |
| 3 | Breadcrumb: "Eve… > Bonfire Night + Language Exchange and …" + share icon | 606-804 | 66 | 6.9% |
| 4 | H1 (2 lines): "Bonfire Night + Language Exchange and Games" + boxed repeat-arrows icon button (44 x 44 pt) | 804-1093 | 96 (text 64) | 10.1% |
| 5 | Venue box: pin icon, "Tiệm Ăn Nhà Làm", "3 Trần Khánh Dư, Lâm Viên - Đà Lạt, Lâm Đồng, Việt Nam" (2 lines), ↗ | 1093-1459 | 122 (box 98) | 12.8% |
| 6 | Date / RSVP card (one bordered card with a gradient) | 1459-2545 | 362 (card 341) | 37.9% |
| 6a | · calendar icon, "Wednesday, December 2, 2026", "6:00 PM - 9:00 PM" | 1483-1700 | 72 | 7.6% |
| 6b | · boxed chip: globe icon + "November 28 Moments" (green) | 1700-1894 | 65 (chip 44) | 6.8% |
| 6c | · rule, then yellow button "SIGN IN TO JOIN" with a yellow glow | 1894-2114 | 73 (button 50) | 7.7% (button 5.2%) |
| 6d | · nested box: gamepad icon "Games at this event", nested chip "Clue Duel  Team captains" | 2114-2506 | 131 (box 106) | 13.7% |
| 7 | Description, muted grey, 3 lines, the third cut in half by the fold: "Join Ami for a cozy evening around the fire. Meet locals and international friends, share stories, and enjoy free grilled sweet potatoes, corn, and rice …" | 2545-2766 | 74 | 7.7% |
| 8 | Zalo bottom bar (blank) | 2766-2868 | 34 | 3.6% |

What the totals say:

- Browser chrome: 14.1% of the screen. Site navigation (header, tabs, breadcrumb): 17.6%. **31.7% of the screen carries no fact about the event.**
- **Photographs: 0%. People: 0%. Price: 0%.**
- The "Games at this event" box (11.1%) is twice the size of the call-to-action button (5.2%) and larger than the title text (6.7%).
- The venue box (10.3%) is larger than the date and time (7.6%).

### 1.2 Reading order and share: 390 x 664, signed out (LF)

| # | Element | CSS px | Share of 664 |
|---|---|---|---|
| 1 | Site header | 0-57 | 8.6% |
| 2 | Section tabs | 57-102 | 6.8% |
| 3 | Breadcrumb: "Ev… > Bonfire Night + Language Exchange…" + share | 102-168 | 9.9% |
| 4 | H1, now **3 lines** ("Bonfire Night + / Language Exchange / and Games") | 168-300 (text 184-281) | 19.9% |
| 5 | Venue box | 300-426 (box 319-418) | 19.0% |
| 6 | Date card, top part only: date 454-489, chip ≈511-555, rule 571, button 587-637 | 426-664 | 35.8% |
| - | Top border of the games box peeking at 652 | | |

- Navigation takes **25.3%** of the viewport (168 of 664 px).
- The title wraps to a third line because the 44 px repeat-icon button sits in the title row and takes about 60 px of line width. Line 1, "Bonfire Night + Language", measures 343 px in S1. The full 358 px column would hold it; the column minus the button (about 298 px) does not.
- The fold lands 27 px under the yellow button. Nothing but a thin box border signals that anything lies below. It is a **false floor**: the page looks finished at the button.
- Description, poster, photos, host, people: all below the fold.

### 1.3 CSS px spent before the event title

Signed out, Zalo (S1):

| Layer | Image y | Image px | @390 (× 0.2955) | Real pt on the owner's phone | Same layer in the live 390 capture |
|---|---|---|---|---|---|
| iOS status bar + Zalo title bar | 0-300 | 300 | 89 | 100 | n/a (no browser chrome in capture) |
| Site header | 300-471 | 171 | 51 | 57 | 57 |
| Section tabs | 471-606 | 135 | 40 | 45 | 45 |
| Breadcrumb row and padding down to the title | 606-853 | 247 | 73 | 82 | 82 |
| **Total before the first pixel of the title** | 0-853 | 853 | **252** | **284** | - |
| of which site-owned | 300-853 | 553 | 163 | **184** | **184** |

Signed in, Brave (S5):

| Layer | Image y | Real pt |
|---|---|---|
| iOS status bar + Brave address bar + tab strip | 0-453 | 151 |
| Site header | 454-622 | 56 |
| Section tabs | 622-757 | 45 |
| "← Back" bar (not present in S1) | 757-892 | 45 |
| Breadcrumb row and padding | 892-1140 | 83 |
| **Total before the title** | 0-1140 | **380** (39.7% of the screen) |
| of which site-owned | | **229** |
| Brave bottom toolbar | 2631-2868 | 79 |

In Brave, browser chrome (24.1%) plus site navigation (23.9%) take **48% of the physical screen**.

### 1.4 Where the poster starts

| Context | Poster top | Poster size | Screenful | Evidence |
|---|---|---|---|---|
| Zalo, signed out, owner's phone | ≈899 pt from the top of the page | 395 x 493 pt | Screen 2. It starts **77 pt below the first fold** (1.09 screens). Not one pixel is on screen 1. | S1 + S2 (poster at image x 68-1252, y 532-2011 in S2) |
| 390 x 664, signed out | ≈940 CSS px (estimate) | ≈319 x 398 (estimate) | Screen 2, about 275 px into it (≈1.4 screens) | LL: the band 897-1367 is reserved for it |
| Brave, signed in | ≈1078 pt | 408 x 510 pt | Screen 2 (1.24 to 1.49 screens depending on toolbars) | S5 + S6 (poster at image x 48-1272, y 1253-2783 in S6) |

Details that matter:

- In reading order the poster is the **9th block** (after header, tabs, breadcrumb, title, venue, date card, description, "Read more").
- To see the whole poster, the Zalo visitor must scroll at least 570 pt (0.7 screen).
- In LL the poster did not render. The band from y 897 to 1367 is one flat colour, rgb(10,21,19), with no placeholder, skeleton or blur. The gallery tiles in the same capture do show grey placeholders. Whether real visitors see this void while the image loads is unverified (section 9).
- The poster is narrower in Zalo (395 pt) than the 408 pt content column, but full width in Brave. Its Zalo height, 493 pt, is exactly 60% of the 822 pt viewport. That is consistent with a height cap of 60% of the viewport (inferred from measurement, not read from code). On a 664 px viewport the same cap would shrink the poster to about 319 x 398 px.

### 1.5 Where "who is going" appears

| State | What appears | Where | Screens down |
|---|---|---|---|
| Signed out, Zalo | No count, no faces, no names anywhere. One underlined text link: "Sign in to see who's attending" | ≈2766 pt (S3 image y 1457-1502; S4 y 563-608) | 3.4 (screen 4 of 4.3) |
| Signed out, 390 x 664 | Same link | 2592 CSS px (LL) | 3.9 (bottom of screen 4 of 5) |
| Signed in | Count line "11 going · 1 interested" inside the date card | 519 pt (S5 image y 2012-2063) | Screen 1, 72% down |
| Signed in | "Who's going (11)" card with 11 name chips, then "Interested (1)" with 1 dashed chip | ≈3032 pt (S7 y 2689; S8 y 588-1614) | 3.5 (toolbars collapsed) to 4.2 (toolbars showing) |

The attendee list sits after the description, the poster, eight gallery photos with eight action bars, the "+6" tile, and (signed in) the reconfirmation strip.

In the 390 capture the sign-in link occupies 15 of 3326 px: **0.5% of the page**. The gallery's icon bars alone take 216 px, 13 times more.

### 1.6 Word count before the first image

| Count | Words |
|---|---|
| Visible words before the poster, owner's phone (Zalo) | **85**: 58 interface and fact words + 25 description words + "Read more" |
| Visible words before the poster, 390 wide | 81 (57 + 22 + 2) |
| Words in the page text before the poster, full description included (LT lines 1-28) | 112 (110 without the hidden "Share event" label) |
| Visible words on screen 1, Zalo | 83, with zero photographs |
| Visible words on screen 1, 390 x 664 | 49, with zero photographs |
| Extra: the Zalo title bar repeats the title | + 4 words |

Breakdown of the 58 interface words (S1): header 3, tabs 4, breadcrumb 6, title 6, venue name 4, address 12, date 4, time 4, "November 28 Moments" 3, "SIGN IN TO JOIN" 4, "Games at this event" 4, "Clue Duel" 2, "Team captains" 2.

### 1.7 Boxes, rules, icons, accents and tap targets on screen one (S1)

**Rectangles: 8** (7 outlined + 1 filled), nested up to 3 deep.

1. "Sign in" (header, outlined, 32 pt tall)
2. Repeat-arrows icon button beside the title (outlined, 44 x 44 pt)
3. Venue box (outlined)
4. Date / RSVP card (outlined, gradient fill)
5. "November 28 Moments" chip (outlined, inside 4)
6. "SIGN IN TO JOIN" (filled yellow, glowing, inside 4)
7. "Games at this event" box (outlined, inside 4)
8. "Clue Duel  Team captains" chip (outlined, inside 7, inside 4)

At 390 x 664 it is 6 outlined + 1 filled (the games box only shows its top edge).

**Horizontal rules: 4.** Header bottom border, tab bar bottom border, active-tab underline, the rule above the button.

**Icons and glyphs: 10.** UK flag, search, breadcrumb chevron, share, repeat arrows, map pin, ↗ arrow, calendar, globe, gamepad. None is a photograph.

**Accents competing for the eye:**

| Accent | Colour (sampled) | Where |
|---|---|---|
| Yellow | #F6C13C + yellow glow | "SIGN IN TO JOIN" |
| Mint green | #65BD95 | map pin, globe icon, "November 28 Moments" link text |
| Near-white underline | #EAF1ED | active "EVENTS" tab |
| Red, white, blue | flag | header |
| Green-tinted fill | about #12231F at the top of the card | date card background |

Signed in, a second green appears: "You're going!" is #16A34A, different from the link green.

**Text treatments: at least 12** on one screen (logo, button label, tracked uppercase tabs, muted crumb, white crumb, display title, white medium label, muted small label, green link, tracked uppercase dark-on-yellow, box heading, muted body).

**Tap targets: 15** on screen one, excluding Zalo's own two. Logo, flag, search, "Sign in", four tabs, breadcrumb "Eve…", share, repeat-icon button, venue box, "November 28 Moments", the yellow button, "Clue Duel". One of the fifteen is the primary action. Two say "sign in".

### 1.8 What a stranger actually gets in three seconds

The only large saturated area on the screen is the yellow button, so the eye lands there first, then on the largest text (the title). After three seconds the stranger has:

- "Bonfire Night + Language Exchange and Games"
- "SIGN IN TO JOIN"
- possibly a Vietnamese venue name and a date

The stranger does not have: a picture, that it is tonight, that it is free, who runs it, whether anyone is going, or what to do other than hand over an identity. The first instruction the page gives is a demand, before it has offered anything.

---

## 2. Full page map

Signed out. Left: owner's phone in Zalo (pt from the top of the page, 822 pt per screen). Right: live 390 capture (CSS px, 664 per screen).

| Block | Zalo 440 pt | Screen | Live 390 px | Screen |
|---|---|---|---|---|
| Header, tabs, breadcrumb | 0-184 | 1 | 0-184 | 1 |
| Title | 184-248 (2 lines) | 1 | 184-281 (3 lines) | 1 |
| Venue box | 280-378 | 1 | 319-418 | 1 |
| Date / RSVP card | 394-735 | 1 | 434-775 | 1-2 |
| · yellow button | 547-597 | 1 | 587-637 | 1 |
| · games box | 612-718 | 1 | 652-758 | 1-2 (cut) |
| Description (clamped to 3 lines) | 761-824 | 1 (cut) | 801-864 | 2 |
| "Read more" | ≈848-858 | 2 | 887-897 | 2 |
| Poster | ≈899-1392 | 2 | ≈940-1340 (in the 897-1367 band) | 2-3 |
| Gallery: 8 tiles, 8 icon bars, "+6" tile | ≈1416-2726 | 2-4 | 1367-2552 | 3-4 |
| "Sign in to see who's attending" | ≈2766-2781 | 4 | 2592-2607 | 4 |
| "Organized by / Ami" card | ≈2826-2928 | 4 | 2652-2754 | 4-5 |
| "More at Tiệm Ăn Nhà Làm" card | ≈2944-3310 | 4-5 | 2770-3136 | 5 |
| Bottom nav "MAP CALENDAR RENTALS MORE" (in the page flow, not fixed) | ≈3342-3408 | 5 | 3168-3234 | 5 |
| Footer | to ≈3500 | 5 | 3253-3326 | 5-6 |
| **Total length** | ≈3500 pt = **4.3 screens** | | 3326 px = **5.0 screens** | |

Signed in (Brave, pt, ≈ beyond screen 1): header 0-56, tabs 56-101, Back bar 101-146, breadcrumb 146-229, title 229-293, venue 325-423, date card 439-896 (date 459-495, "11 going · 1 interested" 519-536, chip ≈555-600, "You're going!" 637-650, "Change RSVP" 681-694, games ≈725-831, "Add to calendar" ≈848-880), description ≈922-985, "Read more" ≈1009, poster ≈1078-1588, gallery ≈1612-2922, reconfirmation strip ≈2946-3007, "Who's going (11)" ≈3032-3374, comments ≈3399-3700, organizer ≈3748-3850, moments card ≈3866-3956, "More at" ≈3972-4338, bottom nav ≈4370-4436, end ≈4528. **About 5.2 screens (collapsed toolbars) to 6.2 (toolbars showing).** The signed-in page is about 1000 pt longer than the signed-out one.

Share of the signed-out page by content type (LL, 3326 px):

| Content | px | Share |
|---|---|---|
| Gallery (photos from another night) | 1185 | 35.6% |
| · of which icon bars | 216 | 6.5% |
| · of which the empty "+6" row | 173 | 5.2% |
| Poster band | 470 | 14.1% |
| Venue + date card | 456 | 13.7% |
| "More at" list (three identical rows) | 366 | 11.0% |
| Navigation above the title | 184 | 5.5% |
| Bottom nav + footer | 158 | 4.8% |
| Organizer | 102 | 3.1% |
| Description (clamped) | 96 | 2.9% |
| Who is going | 15 | 0.5% |
| Price, how it works | 0 | 0% |

Nothing on the page is sticky. The site header and tabs scroll away (absent in S2-S4 and S6-S9), the "← Back" bar scrolls away, and the bottom nav sits in the page flow at the very end (S4, S9, LL 3168-3234; absent at the bottom of S1, S2, S3, LF). That frees space for content while scrolling, but it also means no action follows the reader.

The gallery has no heading. Sections with a visible heading: "Games at this event", "Organized by", "More at Tiệm Ăn Nhà Làm", and signed in "Who's going (11)", "Comments", "Moments". The description, poster and gallery have none, so a scroller gets no signposts through the longest stretch of the page.

---

## 3. Time to answer, question by question

"Scroll" figures are screens of the visitor's own viewport.

| Question | Signed out (the stranger) | Signed in | Verdict |
|---|---|---|---|
| **What is this?** | Title on screen 1, 184 px down, after four layers of chrome. Text only. The visual answer (poster: "An international get-together") needs a scroll of 0.7-1.4 screens. "What is ĐàLạt.app?" is never answered: logo only, no tagline, and Zalo's bar does not show the domain. | Same, title 229 pt down. | Slow. Words before picture. |
| **Is it for me? Why go?** | First sentence of the description is the last thing on screen 1 in Zalo (third line cut) and below the fold at 390 (801 px). "All levels are welcome" and "Everyone is welcome" are hidden behind "Read more" on screen 2. "All ages welcome" is in the poster, screen 2. | Same, lower (description ≈922 pt, screen 2). | Scroll 0.3-1 screen, then tap, then read. |
| **When and where?** | Screen 1, no action: venue 280 pt, date 414 pt. | Screen 1. | Answered, with flaws: no "Tonight", where comes before when, no area name or map ("CENTRAL ĐÀ LẠT" exists only inside the poster), year and country are noise. |
| **How much?** | **No price field anywhere.** "Entry is free." is words 44-46 of the 49-word description. The clamp shows the first 22-25 words. Path: scroll to screen 2, tap "Read more", read to the last paragraph. The poster only says the food is free. | Same. | Effectively unanswered. |
| **How does it work? What do I do?** | Never answered. Three cues conflict: poster "DM to reserve and get the address"; button "SIGN IN TO JOIN"; expanded description "Everyone is welcome. Entry is free. Wear something warm." "Games at this event / Clue Duel / Team captains" raises a new question and answers none. | After RSVP: "You're going!" and "Add to calendar". Still nothing about what happens on the night. | Unanswered. |
| **Who is hosting?** | "Join Ami…" in muted text at the bottom of screen 1. The "Organized by / Ami" card is ≈3.4 screens down (Zalo) or 4.0 (390). It shows a default flower avatar and a name. No bio, no track record, no contact. | Card ≈4.3-5.2 screens down. | A name, no person. |
| **Who else is going?** | No number, no faces. A text link ≈3.4-3.9 screens down. Path: scroll, tap, sign in (steps unknown), return. | Count on screen 1. Names ≈3.5-4.2 screens down. Names only; 8 of 11 have a blank placeholder avatar. | The owner's number-two priority gets 0.5% of the page. |
| **What do I tap?** | The yellow button is unmistakable and on screen 1. But it reads as a cost, it is one of 15 targets, and it exists only on screen 1. Screens 2-5 have no primary action and nothing sticky. | "You're going!" replaces it. | Findable once, then gone. |

**When do I scroll?** At 390 x 664 nothing invites it (false floor under the button). In Zalo the half-cut description line is an accidental cue. There are no anchors or jump links to photos, people or host.

---

## 4. Contradictions and trust breakers

1. **Poster says "DM to reserve and get the address"; the page prints the address and offers an RSVP button.** S2 poster panel versus S1 venue box "3 Trần Khánh Dư, Lâm Viên - Đà Lạt, Lâm Đồng, Việt Nam" and "SIGN IN TO JOIN". The stranger now has two incompatible instructions and no idea whom to DM or where: there is no message button and no host contact on the page.
2. **The most button-like thing on screen 2 is not a button.** The poster's orange rounded panel with an arrow ("DM to reserve and get the address →") is part of a flat image. On S2 no real primary action is visible at all.
3. **Poster says "Limited spots"; the page shows no capacity, no spots left, no waitlist.** Signed in it shows "11 going" with no limit.
4. **"SIGN IN TO JOIN" explains nothing.** Not what "join" means (RSVP, reserve, pay), not what signing in involves (which method, how long, what is shared), not why it is needed for a free bonfire. "Sign in" also sits in the header, so the same ask appears twice on screen 1.
5. **"Sign in to see who's attending" (S3, S4).** A gate with no preview: no count, no avatars. With nothing shown, a stranger cannot tell 11 people from 0. An event that hides its attendance reads as empty.
6. **Privacy posture is inverted.** The signed-out page shows close-up face photos of past guests and offers a share and a "Save to Photos" control on each (LK lists nine `/api/events/…/promo/<id>/download` links), yet first names of people going are locked. The less sensitive item is gated, the more sensitive one is open. Whether the download link then asks for sign-in was not tested.
7. **A second date inside the date card.** Directly under "Wednesday, December 2, 2026 / 6:00 PM - 9:00 PM" sits a chip "November 28 Moments" with a globe icon (S1 image y 1714-1846). A stranger reads two dates. Nothing says it means "photos from last week's edition". A globe suggests a website or a language, not photos.
8. **Gallery photos are from a different night and nothing says so.** The grid starts straight under the poster with no heading or caption (S2, S7). LK shows the tiles link into this event's own moments path (`/events/bonfire-night-at-amis-20261202/moments/<id>`), while CONTEXT.md states they are from the Nov 28 edition.
9. **"Be the first to share a moment from this event!" (S9) while the page links nine moments of this event** (LK) and shows 14 photos above. The word "Moments" means three different things on one page: a site section (tab), a link to another event's album (chip), and a per-photo action (icon).
10. **The three "Bonfire Night" rows use one AI-generated image, with no visible disclosure.** S3, S4, S9: Dec 9, Dec 16, Dec 23 all show the same thumbnail, a centre crop of `ritual/img/series-hero-ai.jpg`. It depicts an open hilltop with a valley view at dusk. The real venue, as the gallery shows, is a covered garden restaurant with sail canopies and string lights. A visitor who has just seen the real photos meets a picture of a place that does not exist. The project's own rule (AGENTS.md, visual truth standard) requires AI imagery to be disclosed.
11. **The series is mislabelled as venue inventory.** The list is headed "More at Tiệm Ăn Nhà Làm" but contains only the same weekly event. The words "weekly", "every Wednesday" or "series" appear nowhere visible. The only hint is an unlabelled repeat-arrows icon beside the title (LK: "Part of Bonfire Night -> /series/bonfire-night-at-amis", an accessible label only).
12. **Four different names for one event.** Title: "Bonfire Night + Language Exchange and Games". Poster: "Bonfire Night / An international get-together". List rows: "Bonfire Night". Zalo bar: "Bonfire Night + Language Exchan…".
13. **Four different descriptions of the activity.** Title: "Language Exchange and Games". Poster: "English quizzes, team games & puzzles". Description: "casual Vietnamese–English language games". Games box: "Clue Duel / Team captains".
14. **The host looks unfinished.** "Organized by / Ami" with the default flower avatar, no bio, no "hosted N nights", no link affordance (S3, S9). It is the only identity a signed-out stranger is offered.
15. **Signed in, most attendees look like blank accounts.** 8 of 11 "Who's going" chips (eight guests (names withheld)) and the interested chip ([guest]) carry the generic person icon; one name is cut off ("[guest]") (S8).
16. **"0/11 confirmed" on the day of the event (S7).** With an empty progress bar. Read cold, it says nobody is really coming. Who can see this strip is unverified.
17. **Two "be the first" empty states.** "No comments yet. Be the first to comment!" with a large empty icon taking about 30% of a screen (S8), and the moments line (S9). Each one advertises emptiness.
18. **The empty "+6" tile.** A blank grey square the size of a photo, alone on its row with the right half empty (S3, S7, LL y 2379-2552). It looks like an image that failed to load.
19. **Unlabelled icons, repeated.** Each gallery photo has a bordered bar of three bare icons (share, download, stacked-pictures). 8 bars, 24 icon buttons, no labels (S2, S3, S7, LL).
20. **"DATING" is one of four top tabs on a stranger's first view** of a community bonfire (S1, LF). It frames the app, and the invitation, before the event has introduced itself. The owner has said dating is out of scope for now.
21. **"Free" food versus free entry.** The visible first lines and the poster both say the food is free. Only the hidden last paragraph says entry is free.

---

## 5. Redundancy

| Repeated thing | Count | Where |
|---|---|---|
| Event title | 3 on screen 1 | Zalo bar, breadcrumb, H1 (S1). Plus the poster and three list rows further down |
| "Events" | 2 on screen 1 | Active tab "EVENTS" and breadcrumb parent, which is truncated to "Eve…" / "Ev…" / "E…" to make room for the repeated title |
| "Sign in" | 2 on screen 1, 3 on the page | Header, yellow button, attendee link |
| Venue name "Tiệm Ăn Nhà Làm" | 5 | Venue box, "More at Tiệm Ăn Nhà Làm", and again on each of the three rows ("Dec 9 · Tiệm Ăn Nhà Làm") |
| "Bonfire Night" row with the same thumbnail | 3 | Only the date differs |
| Share control | 1 + 8 visible (9 in LT) | Breadcrumb share plus one per gallery tile |
| "Save to Photos", "Moments" per photo | 9 each in LT / LK | 8 visible bars |
| "Moments" | 12 or more | Tab, chip, 9 per-photo actions, signed-in card |
| Navigation systems | 4 signed out, 5 signed in | Top tabs, breadcrumb, bottom nav, footer links, plus "← Back" signed in |
| "Rentals" link | 3 in LK, 2 visible on the phone | Bottom nav and footer; the third is in the link list near the top but not on screen |
| Date and time | 2 | Date card and poster (harmless) |
| Calendar icon | 4 | Date card and three list rows |
| Region and country | 1, but costly | "Lâm Đồng, Việt Nam" forces the address to a second line for someone already in Đà Lạt |
| Year | 1 | "2026" on an event that is tonight |
| Near-duplicate photo | 2 tiles | Two almost identical selfies of the same two guests fill one whole gallery row (S7) |

---

## 6. Signed-in differences (S5-S9 against S1-S4)

| # | Difference | Evidence |
|---|---|---|
| 1 | Header: "Sign in" is replaced by a "+" (create), a bell with badge "2", and the avatar | S5 |
| 2 | A "← Back" bar (45 pt) appears under the tabs and scrolls away with the page | S5; absent in S1 |
| 3 | Breadcrumb row gains three icons: boxed person-plus, gear, "…". The crumb shrinks to "E… > Bonfire Night + Language …" | S5 |
| 4 | "11 going · 1 interested" appears under the time | S5 |
| 5 | The yellow button is replaced by "You're going!" (green text) and "Change RSVP" (muted text). No yellow remains on the screen | S5 |
| 6 | "Add to calendar" outlined button appears under the games box | S6 |
| 7 | Reconfirmation strip, dashed border: "0/11 confirmed / View reconfirmation" + empty progress bar | S7 |
| 8 | "Who's going (11)": the host and ten guests (names withheld) as solid chips; "Interested (1)": [guest] as a dashed chip | S8 |
| 9 | Comments: input "Write a comment…", send button, empty state | S8 |
| 10 | Moments card: "Be the first to share a moment from this event!" with a chevron | S9 |
| 11 | Page grows from ≈3500 to ≈4528 pt | section 2 |

Unchanged by signing in: no price, no "how it works", no host bio, no context on attendees (no "also went to", no profile snippet), no map, poster still on screen 2, attendee list still after the whole gallery. Signed in, screen 1 still has zero photographs.

Not in evidence: what a signed-in visitor who has not yet RSVPed sees.

---

## 7. What is genuinely good and must be kept

**Content and data**

1. **The poster.** A real photo of real guests at the real venue, with what, when and what is included in one image. Shown uncropped at 4:5 and nearly full width. It only needs to move.
2. **Real photos of the last edition (14).** The strongest proof on the page that this happens and what it feels like: venue, fire, crowd, faces. Keep the photos; fix the labelling and the chrome.
3. **Venue box: name, full address, one tap to directions.** LK: `google.com/maps/dir/?api=1&destination=11.9585328,108.4397441`. The ↗ signals that it leaves the page.
4. **Unambiguous date and time.** Full weekday, date, start and end.
5. **The address is not gated.** A signed-out stranger can physically get there.
6. **Next dates.** Dec 9, 16, 23 give a "can't tonight, come next week" path. Keep the function, reframe the label.
7. **Games tied to the event.** "Clue Duel" links to a playable game with the event attached (LK: `/games/clue-duel?mode=teams&event=…`). A distinctive feature; it needs explaining, not removing.
8. **"November 28 Moments" link.** Proof of a previous edition is valuable. Wrong place, wrong label.
9. **Organizer links to a profile** (`/ami`).

**Behaviour**

10. **One yellow thing.** The yellow is used once, for the primary action, and vanishes when the action is done (S5). The discipline is right.
11. **The button is above the fold** on both 390 x 664 and the owner's phone.
12. **RSVP feedback.** "You're going!", "Change RSVP", "Add to calendar" appear right where the button was.
13. **Count beside the date.** "11 going · 1 interested" on screen 1 is the right fact in the right place. It only needs to be public.
14. **Going versus interested as solid versus dashed chips.** A clear, cheap visual language (S8).
15. **Sign-in returns you where you were.** LK: `/auth/login?next=…%23attendees`.
16. **No pop-up on landing.** No cookie wall, no install prompt, no interstitial in S1 or LF.
17. **Share at the top; per-photo share and save.** Useful to guests after the event. Keep the functions, demote the chrome.
18. **Reconfirmation, comments, moments.** Real community and host tools. Keep them; decide who sees them and when.
19. **12 languages linked** (LK).

**Craft**

20. **Contrast.** Every text sample passes WCAG AA comfortably: primary #EAF1ED on #0A1513 is 16.2:1; muted #A2B4AD is 7.5-8.6:1; link green #65BD95 is 7.0:1; "You're going!" is 5.1:1; button text on yellow is about 10:1.
21. **The title typeface** is distinctive and legible.
22. **Consistent 16 px side gutters**, and most controls are 44 pt or taller (tabs 45, chip 44, icon button 44, yellow button 50). Exceptions: the header "Sign in" (32 pt) and the attendee text link (15 pt).
23. **The poster's space is reserved**, so the page does not jump when it loads (LL).

---

## 8. The twelve most damaging problems, ranked

| # | Problem | Evidence | Principle violated |
|---|---|---|---|
| 1 | **The poster is on screen 2; screen 1 has no image at all.** The page's best asset is the 9th block, starting 77 pt under the fold in Zalo and about 275 px into screen 2 at 390 x 664. Screen 1 is 83 words and 10 icons. At 390 the fold lands just under the button, so nothing even hints the poster exists. | S1 (no image, y 0-2766); S2 (poster y 532-2011); LL band 897-1367; LF bottom edge | Most valuable content in the most valuable position. Pictures are understood faster than words. |
| 2 | **"Who else is going" is invisible to a stranger.** Signed out: no count, no faces, one text link 3.4-3.9 screens down, 0.5% of the page. Signed in: names 3.5-4.2 screens down, after the whole gallery, with no context on anyone. | S3 y 1457-1502; S4 y 563-608; LL 2592-2607; S8 | Social proof. Give before you ask. |
| 3 | **The one primary action states a cost, not a benefit, and explains nothing.** "SIGN IN TO JOIN" is the first thing the eye hits. No word on what joining means, what sign-in involves, or why. "Sign in" appears twice on screen 1. | S1 y 1942-2092 and header y 337-433; LF 587-637 | Value before commitment. Label the action by its outcome. |
| 4 | **The poster contradicts the page.** "DM to reserve and get the address" and "Limited spots" versus a printed address, a directions link and an RSVP button, with no way to DM anyone. The poster's fake button is the most clickable-looking thing on screen 2. | S2 poster panel versus S1 venue box and button | Consistency, one source of truth. No false affordances. |
| 5 | **"How does it work" is never answered, and three cryptic objects hold prime positions instead.** "November 28 Moments" with a globe, inside the date card, above the button. "Games at this event / Clue Duel / Team captains", larger than the button. An unlabelled repeat icon beside the title. | S1 y 1714-1846, 2137-2455, 835-967 | Speak the visitor's language. Every element must answer a question the visitor has. |
| 6 | **Price is not a fact on the page.** "Entry is free." is words 44-46 of 49, behind "Read more" on screen 2. The single most persuasive fact about a free event is the hardest to find. | LT lines 23-28; S1; S2 "Read more" y 378-408 | Decision-critical facts must be scannable, not buried in prose. |
| 7 | **184 px of navigation before the title; 284 pt with Zalo's bar; 380 pt in Brave.** A quarter to a third of the screen is spent on header, tabs and a breadcrumb that repeats the title already shown above and below it. A deep-linked stranger needs none of it first. | S1 y 0-853; S5 y 0-1140; LL 0-184 | Content first. A landing from a shared link is not app navigation. |
| 8 | **Box soup, no hierarchy.** 8 rectangles nested 3 deep, 4 rules, 10 icons, 12 text treatments, 15 tap targets on one screen. The venue box outweighs the date. The games box outweighs the button. Where is listed before when. | S1 whole screen; section 1.7 | One focal point per screen. When everything is boxed, nothing is grouped. |
| 9 | **The pitch, "what's in it for me", is the weakest text on the page.** Muted grey, last on screen 1 in Zalo with a line cut in half, entirely below the fold at 390, clamped to 3 lines behind a generic "Read more". "Free food, new friends, all levels welcome" never becomes a headline. | S1 y 2583-2766; LL 801-897 | Lead with the benefit. Inverted pyramid. |
| 10 | **The button disappears after screen 1.** Screens 2-5 have no primary action and nothing sticky. A visitor convinced by the poster or photos must scroll back up 1-4 screens. The only nav at the bottom is "MAP CALENDAR RENTALS MORE". | S2, S3, S4 (no action visible); LL 664-3326 | Keep the primary action within reach at the moment of conviction. |
| 11 | **The gallery is long, unlabelled and cluttered, and it pushes people and host out of reach.** 35.6% of the page. Photos of another night with no caption. 24 unlabelled icon buttons in 8 bordered bars. A near-duplicate selfie pair. An empty "+6" square. | S2, S3, S7; LL 1367-2552 | Signal over noise. Label provenance. Hide secondary actions until wanted. |
| 12 | **The bottom third erodes trust.** One undisclosed AI image used three times, showing a place that is not the venue. A weekly series presented as "More at [venue]". A host with a default avatar and no story. Signed in: 8 of 11 blank avatars, "0/11 confirmed", "No comments yet", "Be the first to share a moment" beside links to nine moments. | S3, S4, S9 thumbnails; `series-hero-ai.jpg`; S7 y 2432-2614; S8; S9 | Honesty in imagery (AGENTS.md visual truth standard). Never publish emptiness as if it were content. |

Also damaging, outside the top twelve: no "Tonight" on an event that is tonight; no line saying what ĐàLạt.app is; "DATING" in the first 102 px; the inverted privacy posture (faces public and downloadable, names locked); the false floor at 390 x 664; a 0.7-screen blank band where the poster loads with no placeholder (if it reproduces on real devices).

---

## 9. Unverified

1. **Poster loading.** In LL the poster band is a flat void. This may be an artefact of lazy loading in a headless capture. The owner's S2 and S6 show it loaded. Not tested on a real slow connection.
2. **Poster position at 390 x 664** (≈940 px, ≈319 x 398 px) is an estimate from the reserved band and the 60%-of-viewport pattern measured in S2. The cap itself is inferred from measurement only.
3. **Chained positions** beyond screen 1 for the owner's phone (signed out past the description; signed in past "Change RSVP") are ±20 pt. The signed-in chain assumes the games box top sits at image y ≈2628 in S5, where a box edge meets the Brave toolbar.
4. **"← Back" bar.** Present signed in (S5), absent in Zalo (S1). It may depend on navigation history rather than on being signed in.
5. **Person-plus, gear and "…" icons, and the "0/11 confirmed" strip.** They may be organizer or admin tools. The screenshots come from one account, which appears in the attendee list; its role is not in evidence.
6. **What signing in involves**, and whether it works inside Zalo's in-app browser. Not captured.
7. **The signed-in, not-yet-RSVPed state.** No screenshot.
8. **The ninth "Share / Save to Photos / Moments" set.** LT and LK list nine; eight bars are visible. It may belong to the poster or a hidden tile.
9. **Image alt text.** Whether the AI thumbnail is disclosed in alt text was not checked (no markup read). No disclosure is visible.
10. **Gallery tiles 3 and 4** are not in any owner screenshot and are blank placeholders in LL.
11. **Tap behaviour.** Whether the poster, a gallery tile, "+6", or an attendee chip opens a lightbox or profile was not captured.
12. **Language.** Both owner sessions show English with a UK flag. What a Vietnamese-language Zalo user gets by default is not in evidence.
13. **The data model behind "moments"** (why Nov 28 photos sit under this event's moments path while the card says there are none).
14. **Whether the "Save to Photos" download links work without signing in.** They are present on the signed-out page; the endpoint was not requested.
15. **Sticky behaviour on scroll-up.** No screenshot shows the page while scrolling back up, so a header that reappears on scroll-up cannot be ruled out.

## 10. Appendix: sampled palette

| Role | Colour |
|---|---|
| Page background | #0A1513 |
| Card background | #0D1917 to #12231F |
| Primary text | #EAF1ED |
| Muted text | #A2B4AD |
| Link and icon green | #65BD95 |
| Success green ("You're going!") | #16A34A |
| Primary action yellow | #F6C13C |
| Text on yellow | ≈#241B00 |
| Gallery placeholder | #1B2825 |
| Poster's own background (inside the image) | #1C1110 |
