# How the best event pages work on a phone — outside research

Research date: 2026-12-01. Scope: the public, mobile event detail page. Feeds the dalat.app event page redesign.

## 0. How to read this report

Every claim carries one of three evidence tags:

- **[D] Direct observation.** I fetched the live public page signed out, with an iPhone Safari user-agent, and read the server-rendered HTML, the embedded page data and the stylesheets. I did **not** run JavaScript or take screenshots. So "first screen" means *DOM order plus CSS rules*, not measured pixels. Anything a site renders only in the browser is invisible to this method and is listed under "Unverified".
- **[A] Article or help doc.** I opened the page and the claim is in it.
- **[S] Search snippet only.** A search engine summary attributed the claim to that URL, but I could not open the page itself (blocked, paywalled or unreachable). Treat as a lead, not a fact.

Signed-in and RSVP'd states were never observed directly (no accounts used). Everything about those states is [A] or [S].

Coverage in one line: **direct** for Luma, Partiful, DICE, Eventbrite, Fever, Airbnb Experiences; **partly direct** for Meetup, Ticketbox, Timeleft, Pie; **articles only** for Facebook Events, Peatix, Posh, Resident Advisor, Bandsintown; **nothing found** for Zalo mini-app event pages.

Pages observed directly:

| Platform | URL observed |
|---|---|
| Luma | https://luma.com/dq4cfzjj (guest list on, approval required, address gated) and https://luma.com/8qysrc14 (guest list off) |
| Partiful | https://partiful.com/e/19X5mEWi64uKN3TqlFBh and https://partiful.com/e/3xW6W3LLCr1IMYK4DCgX |
| DICE | https://dice.fm/event/ryk9nv-headache-1st-dec-outernet-live-london-tickets |
| Eventbrite | https://www.eventbrite.com/e/chelsea-baila-social-club-tickets-2000206397178 |
| Fever | https://feverup.com/m/100852 |
| Airbnb Experiences | https://www.airbnb.com/experiences/329331 |
| Meetup | https://www.meetup.com/greenspeakers/events/317462226/ and https://www.meetup.com/a11ynyc/events/317258694/ |
| Ticketbox | https://ticketbox.vn/playleague-let-the-beat-drop-26841 |
| Timeleft | https://timeleft.com/bangkok/ (city page; it has no public per-event page) |
| Pie | https://www.getpie.app/ (landing page; plans live in the app) |

---

## 1. Summary table

| Platform | Hero at top | Order of the top block | Primary action on a phone | Guest list for a signed-out visitor | Evidence |
|---|---|---|---|---|---|
| Luma | Square 1:1 cover with a blurred glow of itself behind | cover → title → host line → when → where → registration card | Inline card above the description. **Not sticky** (no bottom-fixed rule in served CSS) | Count plus a few names and photos ("17 Going · Luke Matich, Christian Schneider and 15 others"). Full list for hosts and approved guests | [D] + [A] |
| Partiful | Poster at native ratio, never cropped (`object-fit:contain`) | "Public Event" badge → **title** → poster → when → host | **Sticky** two-part pill: "RSVP" and "Interested" | Counts ("154 Going · 227 Interested · 19 Maybe") plus anonymous placeholder faces. Names behind "RSVP for access" | [D] |
| DICE | Square 1:1 artwork | artwork → title → venue → date → tags → price | **Fixed bottom sheet** at ≤600 px: price + buy button | None on the web page | [D] |
| Eventbrite | 2:1 banner carousel | banner → title → "By organizer" + Follow → venue → date | **Fixed bottom bar**: price panel + "Get tickets" | Two attendee slots exist in the layout and are empty when signed out | [D] |
| Fever | Video/photo gallery | gallery → title → dates → venue → rating → fact rows → price | **Fixed bottom CTA** "Get tickets" (by class name; CSS rule not inspected) | None. Social proof is a rating: "4.6 (8603)" | [D] |
| Airbnb Experiences | Not verified (no image precedes the title in server HTML) | title → one-line pitch → rating → host line → fact rows | Booking bar "From $31 per guest … Show dates" (sticky position not verified) | Opt-in "who's going" with home countries before booking | [D] + [A] |
| Meetup | Not verified | title → "Hosted by" + badge → group card → when → where | Not verified | Count only. The attendee list URL redirects to the login page | [D] + [S] |
| Ticketbox | 16:9 banner | banner → title → venue → address | Not verified (client-rendered) | No social fields exist in the event data at all | [D] |
| Facebook Events | Not observed | Not observed | Not observed | Public events: only friends and hosts see your response | [A] |
| Timeleft | City photo | pitch → next dates → avatar stack + "4M+ people have joined" | "Sign up now" | People are revealed only after booking, on the day | [D] + [S] |
| Pie | n/a | n/a | "get the app" | Friends and friends-of-friends, in the app | [D] + [A] |
| Posh / RA / Bandsintown / Peatix | Not observed | Not observed | Not observed | See section 2 | [A] / [S] |

---

## 2. Platform by platform

### 2.1 Luma (lu.ma / luma.com) — direct

**First screen.** [D]
- Top bar: "Discover Events" link and a "Sign In" button.
- Cover image is square. Markup: `<div style="…padding-bottom:100.0%" class="img-aspect-ratio cover-image …">`, served at `width=400,height=400`. On a phone the cover column is 330 px wide: `@media (max-width:450px){.event-page-left{width:330px}}`. So on a 390 px phone the cover is roughly 330 × 330 px, centred, not full bleed.
- The cover is rendered **twice**. The copy underneath is a blurred glow: `.cover-with-glow .cover-image-under{opacity:.2;filter:brightness(.8)blur(24px)saturate(1.2);mix-blend-mode:multiply;position:absolute;top:1rem}` (dark mode: `opacity:.3`).
- Then: "Featured in Washington, DC" chip → `<h1>` title → calendar/host line ("Compute Desk") → date and time (rendered in the browser, absent from server text) → location row. On the gated event the location row reads "Register to See Address / Washington, DC".

**Primary action.** [D] An inline card directly under the fact block, before any description:
> "Registration" / "Approval Required" / "Your registration is subject to host approval." / "Welcome! To join the event, please register below." / button "Request to Join"

It is not sticky. The only `position:fixed` rules in the served CSS belong to the skip link, the top nav and the full-screen background layers. No `position:sticky` rule exists in the page or its two external stylesheets. (A script could still add one; see "Unverified".)

**Section order on a phone.** [D] The markup holds two copies of the host and guest block: one inside `.event-page-desktop-only` under the cover, one inside `.event-page-mobile-only` at the end. CSS shows the mobile copy only at `@media (max-width:650px)`. Resulting phone order:
1. Cover
2. Title, host line, when, where
3. Registration card
4. "About Event"
5. "Location" ("Please register to see the exact location of this event." plus a maps link)
6. "Presented by" — calendar avatar, name, "Follow" button, one-line bio, social links
7. "Hosted By" — each host's name linking to `/user/<name>`, with social icons
8. "17 Going" — then "Luke Matich, Christian Schneider and 15 others"
9. "Contact the Host", "Report Event", category tag ("Tech")

Note that on a phone **Luma puts "who's going" at the bottom**, below the description. On desktop it sits directly under the poster.

**Guest list by viewer.**
- Signed out: [A] "Anyone viewing the event page sees the number of guests going and the names and photos of a few of them." [D] confirms it: `guest_count: 17` and a `featured_guests` array arrive in the signed-out page data.
- Approved guests and hosts: [A] "Hosts and approved guests can open the full list of guests."
- Never shown: [A] "Guest emails are never shown on the guest list — only names and profile photos."
- Host switch: [A] "When the guest list is hidden, the guest count and guest names are hidden from everyone except the event's hosts." [D] confirms: on the second event `show_guest_list: false`, and the public data carries `guest_count: 0` and `featured_guests: []`.
- **Privacy caution.** [D] Each `featured_guests` entry sent to a signed-out visitor contains `name`, `avatar_url`, `bio_short`, and social handles (`linkedin_handle`, `twitter_handle`, `instagram_handle`, …). The visible page shows only names and avatars, but the profile links are one tap away. This suits professional networking. It is more exposure than a small-town social app should copy.
- Source: https://help.luma.com/p/event-guest-list.md

**Host presentation.** [D] Two levels: "Presented by" (the calendar or brand, with Follow) and "Hosted By" (people, each with a profile link and socials). Host bios are one line (`bio_short`: "Founder | Compute Desk").

**Distinctive interactions.** [D]
- **Poster-derived ambient colour.** Page data holds `cover_image.colors` (four hex values) and `cover_image.palette` split into `neutral` and `vibrant` with percentages, plus `tint_color`, `theme_meta.theme` (`"ascii-light"`, `"legacy"`) and `font_title` (`"futura"`, `"geist-mono"`). The browser chrome colour changes per event: `<meta name="theme-color" content="#effaf3">` on one page, `#feedee` on the other. Fixed full-viewport layers `.background`, `.background-glow`, `.tint-overlay` carry the tint.
- **Location gate.** `geo_address_visibility: "guests-only"`, `geo_address_info.mode: "obfuscated"`. City stays public, street address unlocks on registration.
- **Approval gate.** `ticket_info.require_approval: true` changes the button to "Request to Join".
- **Scarcity fields.** `ticket_info.spots_remaining: 33`, `is_near_capacity`, `is_sold_out`.
- **Separate share image.** The link preview uses a different 800 × 420 image (`og:image` under `/event-social/`), not the square cover.

**Published guidance.** [A]
- "Event cover images should be **square (1:1 ratio)** for optimal display across all platforms." "We recommend uploading images that are **at least 800px by 800px**." "Avoid adding too much text to your cover image." — https://help.luma.com/p/event-cover-images.md
- Themes tint the page from one chosen colour; "Luma adjusts background and text colors for readability, so choosing black won't give you a solid black background." Custom background images are not supported. — https://help.luma.com/p/event-themes-and-customization.md
- Registration friction: guests "register with just a name and email" and can "RSVP with email alone." — https://help.luma.com/p/luma-vs-eventbrite.md

### 2.2 Partiful — direct

**First screen.** [D] In DOM order: top bar (logo, "Get the app", "Login") → "Public Event" badge → `<h1>` title → poster → date and time with a timezone toggle ("ET" / "GMT") → "Hosted by" with avatar and name.
- **Title sits above the poster.** This is the one platform in the set that leads with words, set in a per-event display font (`displaySettings.titleFont: "goodman"`).
- Poster is shown whole, never cropped: `style="…object-fit:contain"` with `sizes="(min-width: 1440px) 460px, (min-width: 460px) 400px, calc(100vw - 60px)"`. On a 390 px phone that is about 330 px wide at the poster's own ratio. The sample upload was 4688 × 4688.

**Primary action.** [D] A two-part pill, "RSVP" and "Interested", in a container with class `webmEq_rsvpButtonGroup webmEq_sticky`. Rule: `.webmEq_rsvpButtonGroup.webmEq_sticky,.webmEq_currentGuestActions.webmEq_sticky,.webmEq_ticketsToolbar.webmEq_sticky,.webmEq_pastStatus.webmEq_sticky{bottom:calc(var(--spacing-screen-margin-vertical) + var(--bottom-nav-inset));z-index:99!important;position:sticky!important}`. A 150 px blurred fade (`.webmEq_bottomFade`, `backdrop-filter:blur(45px)`) sits under it so page content dissolves into the bar.

The same sticky slot changes with the viewer's state — the class list names four occupants: RSVP buttons, `currentGuestActions`, `ticketsToolbar`, `pastStatus`. **One slot, always the next relevant action.**

**Section order.** [D]
1. "Public Event" badge
2. Title
3. Poster
4. When
5. "Hosted by"
6. Optional link button ("Learn more")
7. Description
8. "Guest List" — "154 Going · 227 Interested · 19 Maybe" — "View all"
9. Three placeholder avatars
10. Sticky "RSVP | Interested"
11. "Trending This Week" (three cards)
12. "Restricted Access" — "Only RSVP'd guests can view event activity & see who's going" — button "RSVP for access" — "Already RSVP'd? Sign in"

**Guest list by viewer.**
- Signed out: [D] real counts by status, but **faces are anonymous placeholders**: stock coloured discs (`assets.partiful.com/avatar/dustyLilac.png`, `eventide.png`, `fuchsia.png`) each with a kaomoji face ("˘◡˘", "°ᴗ°", "◕‿↼"). No names, no photos.
- The gate is stated in plain words with the unlock action beside it: "Only RSVP'd guests can view event activity & see who's going" → "RSVP for access".
- Restricted content is blurred, not removed. Stylesheet rules: `._4lbcaa_restricted{filter:blur(12px);pointer-events:none}`, `.hkplCq_restricted{filter:blur(12px);pointer-events:none}`, `.meqV6q_blurredGrid{filter:blur(6px)}`, `._0PCJhW_blurredPhoto{filter:blur(6px)}`, and the prompt card `.sZyIiq_accessPrompt:before{backdrop-filter:blur(15px)}`.
- RSVP'd guests: [A] "I am able to see who RSVP'd as going and who RSVP'd as maybe, but not who RSVP'd as not going." — https://ixd.prattsi.org/2025/02/design-critique-partiful/
- Host switches present in page data: [D] `showGuestList`, `showGuestCount`, `showHostList`, `allowGuestsToInviteMutuals`, `allowGuestPhotoUpload`, `showActivityTimestamps`, `disableMaybe`, `isCapped`, `atCapacity`.

**Profile intel rule.** [A] Other users see only your "Shared Events" — events "you've both RSVP'd to or hosted". Events you alone attended stay hidden. To hide one, you remove your RSVP. — https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users

**Public versus private events.** [A] "The location is public (viewable to guests before they RSVP)." Comments, photos and text blasts are public too. Guests can mark "Interested", which opts them into reminders. Events are Private by default. — https://help.partiful.com/hc/en-us/articles/36268907474715

**Photos.** [D] Guest photo upload is a per-event flag (`allowGuestPhotoUpload: true`). Photo grids have a blurred variant for non-guests (rules above).

**Distinctive interactions.** [D] Per-event theme delivered as inline CSS variables (`--theme-colors-background-color:#0b2064; --theme-colors-gradient-1:#9F65FF; …`), a named theme and effect (`"theme":"storybloom","effect":"none"`), and an emoji on the RSVP button chosen per event ("❤️" on one, "👍" on the other; data field `rsvpButtonGlyphType`).

**Published criticism.** [A]
- "things I'm not allowed to know until after I RSVP include a) who else is invited or going, and b) where it is." The author calls it "officious withholding". Also: "The aesthetic for all parties is basically the same." — https://worldspiritsockpuppet.substack.com/p/things-i-hate-about-partiful
- A behavioural-design reviewer liked the same gate: "I love that it's hidden before the RSVP." — https://kristenberman.substack.com/p/3-ways-partiful-is-beating-eventbrite

### 2.3 DICE — direct

**First screen.** [D] Square artwork (the page's only `aspect-ratio` rule is `1/1`; the hero `<img class="EventDetailsImage__Image…">` carries `width="100" height="100"`) with two unlabelled action buttons on it (`EventDetailsImage__Actions`; a `EventDetailsShare__Wrapper` class is also present) → `<h1>` title → venue link → "Tue 1 Dec, 7:00 pm" → tags ("Gigs", "London"). Browser chrome is forced black: `<meta name="theme-color" content="#000">`.

**Primary action.** [D] Fixed to the bottom on phones: `@media (max-width: 600px){.fjIhdq{border-radius:10px 10px 0 0;position:fixed;z-index:10;width:100%;bottom:0;…}}` where `.fjIhdq` is `EventDetailsCallToAction__Container`. It holds the price and its promise side by side with the button:
> "From free" / "The price you'll pay. No surprises later."

On desktop the same block becomes a sticky sidebar (`EventDetailsLayout__StickySidebar`, `position:sticky;top:88px` at ≥768 px).

**Section order on a phone** (the `EventDetailsLayout__MobileContent` wrapper). [D] artwork → title block → [fixed price + buy] → "Got a code?" ("For discounts or locked tickets") → "Top track" with a play button (audio preview) → "About" → "Lineup" (artist image, name, "Follow") → "Venue" (name, address, "Open in maps", "Follow", "Doors open 7:00 pm", accessibility link) → "Promoter" (name, "Follow") → "FAQs" (accordion) → "Download the DICE app".

**Guest list.** [D] None on the web page. [A] Friends live in the app: "Follow your friends, see what they're going to and invite them to shows with a couple of taps." — https://apps.apple.com/us/app/dice-live-shows/id898358948

**Host.** [D] The promoter is the second-to-last section: a name and a "Follow" button. DICE treats the artist and venue, not the organiser, as the trust signal.

**Distinctive.** [D] A sound sample on the page ("Top track"). A trust line directly under the artwork: "DICE protects fans and artists from touts. Tickets will be securely stored in the app." [A] A third-party screen library describes the app's event screens the same way: "a sticky bottom bar with ticket price and Buy Now", and a waitlist variant of the same bar. — https://screensdesign.com/apps/dice-live-shows/?vs=90097

### 2.4 Eventbrite — direct

**First screen.** [D] Banner carousel with a fixed 2:1 crop (`.HeroImage…__image{object-fit:cover;aspect-ratio:2;…}`, image `width="1880" height="940"`) → `<h1>` title → "By JukanBaila" + "Follow" → venue (jumps to the location section) → date.

**Primary action.** [D] Fixed bottom bar by default: `.ConversionBar…__wrapper{z-index:490;background-color:#fff;…position:fixed;bottom:0;right:0;box-shadow:0 2px 4px #0000000d}`. It becomes a 410 px sticky side panel only at `@media (min-width:1200px)`. Contents: a price-and-schedule panel plus "Get tickets".

**Section order** (by `data-testid`). [D] `event-hero` → `event-title` → `event-venue` → `event-datetime` → `section-wrapper-seeAttendeesFdtShortcut` → `section-wrapper-overview` (summary, description, "Read more") → `section-wrapper-seeAttendeesFdt` → `section-wrapper-goodToKnow` ("Good to know" / "Highlights" / "In person") → `section-wrapper-location` (address, "How do you want to get there?" with Driving / Public transport / Biking / Walking links, static map, "Show map") → `section-wrapper-faqs` → `section-wrapper-organizerCard` ("Organized by", "Contact", "Follow") → `section-wrapper-reportThisEvent` → "More events from JukanBaila" → "You might also like..." → tags → `conversion-bar`.

**Guest list.** [D] Two attendee slots are built into the layout — a shortcut directly under the date, and a full section after the overview. Both rendered **empty** for a signed-out visitor. What fills them, and for whom, is unverified.

**Host.** [D] Twice: a one-line "By <name> · Follow" in the first screen, and a full "Organized by" card with "Contact" and "Follow" near the bottom.

### 2.5 Fever — direct

**First screen.** [D] Hero gallery opening on a video poster frame (`class="hero-gallery__poster"`) → "Fever exclusive" tag → `<h1>` "Candlelight: The Best of Hans Zimmer" → "5 Dec - 30 Jan" → "Central Hall Westminster" → rating "4.6 (8603)" → five labelled fact rows:
> Duration: 60 minutes · Live music: String quartet · Ambience: Lit by candlelight · Ages: Ages 8 and up · Venue: Indoor · assigned seatin…

→ "From £27.82" → "Get tickets".

**Primary action.** [D] Fixed, judging by class names: `fixed-cta fixed-cta--large-down`, `cta-area__fixed-bar`, `fv-immersive-plan-view-page__cta-sticky`. I did not inspect the CSS rules behind them.

**Section order.** [D] An anchor tab row follows the first screen: "Highlights · Program · Gallery · Overview · On the day · Reviews · Venue · FAQs". Then: promo banner → "Experience highlights — Why you'll love it" (three photo cards, each a short headline and one sentence) → "Program — The music that awaits you" (list, "Read more") → "Performers" → "Gallery" → "In short" → "On the day" → "Reviews" → "User Photo Gallery" → "About the venue" → "FAQs" → "Need help?" → "Select date and session" → "More like this".

**Guest list.** None. Social proof is ratings, reviews and attendee photos.

**Past-edition photos.** [D] Used three ways: official "Gallery", a separate "User Photo Gallery" of attendee photos, and photo cards inside "Why you'll love it".

### 2.6 Airbnb Experiences — direct plus articles

**Hero.** Not verified. The server HTML has no `<img>` before the title; photo URLs are referenced in the page head only, so the photo block is built in the browser.

**Section order.** [D] Breadcrumb ("Greater London · Food tours") → `<h1>` "Explore the hidden pubs of London" → one-line pitch ("Stroll through London's backstreets, pausing for drinks in the city's oldest pubs.") → "4.95 · 2,282 ratings" → badges ("Private groups welcome", "Free cancellation") → "Listing highlights": "Hosted by Dave, John & Alfie (The Dog) / Historic pub tour leaders", then "Greater London, England", "Around 3 hrs 30 mins", "Hosted in English", "Award-winning guide / Author of 'Liquid History'" → "What you'll do": a short paragraph, then five photo steps:
> "Meet at St. Paul's — Outside Exit 2, next to Caffe Nero." · "Walk street of shame" · "Visit historic pubs — Pause for drinks in four historic pubs." · "Discover pub styles" · "End at Covent Garden"

→ ratings and reviews (reviewer first name, home town, how recent) → "Upcoming availability" → "Where we'll meet" → "More experiences in Greater London" → "About me" with "Message <host>" → "Things to know" ("Guest requirements" …) → booking bar "From $31, per guest, previously, $38 … Show dates".

**Guest list.** [A]
- Before booking you see "guests who are already going on that experience, along with where they're from."
- "Only people who choose to share their profile with other guests will show up before you book."
- The announcement graphic shows round face icons and the line "Join guests from United States, France, and South Korea."
- Stated reason: "more than 7 in 10 respondents said they would like to know more about other guests before booking an experience."
- After the event: a "Connections" list of people you met, with a count of trips together.
- Source: https://news.airbnb.com/introducing-social-features-for-airbnb-experiences/
- [S] A press report adds that dismissing the sharing prompt defaults to not sharing, and others then see only a picture and initials. Not confirmed in Airbnb's own post.

**Host.** [D] A one-line role under the name ("Historic pub tour leaders"), credentials as fact rows, a full "About me" lower down, and a direct "Message" action.

### 2.7 Meetup — partly direct

**Order in server HTML.** [D] `<h1>` title → "Hosted by Rich and 5 others" with avatar → "Rich is a Super Organizer" badge → group card (photo + group name) → "Thursday, Dec 3, 6:30 PM to Thursday, Dec 3, 8:30 PM EST" → venue name and address → "Event chat — Attend to join the conversation and connect with other attendees before the event starts" + "Attend event" → "Details" → "Related topics" → "Report event" → "You may also like".

**Guest list.**
- [D] The going count is in the page data (`"goingCount":{"totalCount":38}`) but the attendee section is not in the server HTML.
- [D] The attendee list URL (`…/events/317462226/attendees/`) redirects a signed-out visitor to `https://www.meetup.com/login/?returnUri=…`.
- [S] Help centre: only organisers, leadership and Meetup+ subscribers see the full attendee list and details; others see limited information unless they have previously met the member; the list cannot be hidden. — https://help.meetup.com/hc/en-us/articles/9389668230541 (returned 403 to my fetch)

**Host.** [D] Host name, avatar and a status badge ("Super Organizer") directly under the title, before the date.

**Published rationale.** [A] The 2025 redesign: "Data, photos, and prominent reviews give members a better sense of what to expect before RSVPing." Framed as help for people anxious about unfamiliar social settings. No metrics published. — https://www.meetup.com/blog/new-design-2025/

**Distinctive.** [D] A pre-event chat used as the reason to RSVP ("Attend to join the conversation").

### 2.8 Ticketbox (Vietnam) — partly direct

- [D] Banner is 16:9 (the page's only `aspect-ratio` rule is `16 / 9`). Browser chrome is the brand green on every event: `<meta name="theme-color" content="#2dc275">`.
- [D] Server HTML order: banner → title → venue name → street address → section headings "Giới thiệu" (About) and "Lịch diễn" (Schedule). Everything else renders in the browser.
- [D] The event data model (`infoEvent`, 24 fields) has `bannerURL`, `venue`, `address`, `minTicketPrice`, `startTime`, `endTime`, `orgName`, `orgLogoURL`, `orgDescription`. **It has no attendee, RSVP or social field of any kind.** Vietnam's main ticketing page is a pure storefront.
- The page ships full schema.org Event data (offers with `lowPrice: 299000`, `priceCurrency: VND`, organizer, geo).

### 2.9 Facebook Events — help article only

[A] "How people can see the Facebook events you're interested in or going to":
- Public events: only friends and hosts can see that you're interested or going. You can control the visibility of your response on the event page.
- Private events: everyone invited can see if you're going. People not invited cannot see who's attending, nor the description, discussion, photos or videos.
- To keep interest private you can Save an event instead.
- Source: https://www.facebook.com/help/151154081619755

So even Facebook, the owner's "creepy" reference point, does not show a stranger the names on a public event's guest list.

### 2.10 Timeleft — city page direct, product from articles

- [D] No public per-event page exists. A shared link lands on a city page: city photo → `<h1>` "Make friends in Bangkok" → pitch ("…matches you with compatible strangers for dinners, drinks, and coffee. No swiping, no planning, just show up.") → "Next in Bangkok" with dated rows ("Dinner · Wed 2 Dec, 7:00 pm") → a stack of five round avatars with "4M+ people have joined" → "Sign up now".
- [S] The people are the reveal: "The day of, we reveal your venue and a preview of who you'll meet." — https://apps.apple.com/us/app/id6466442949
- The lesson is the inverse of a guest list: withholding who is coming is the product. It works only because the commitment (a paid booking) comes first.

### 2.11 Pie — landing page direct, product from articles

- [D] Landing page: `<h1>` "make plans with the people you actually like." → "get the app" → proof row "380k+ people on pie · 4.8 app store rating" → a ring of 25 member photos → example plan names ("sunday run club", "dumpling night", "board game potluck").
- [A] "See what your friends and friends-of-friends are up to and who's going to what." "Everyone who's in joins the group chat, and now you're planning the hang." — https://apps.apple.com/us/app/id1509667820
- [A] Founder: "it's almost like you're publishing to your first degree and your second degree connections. So Pie is built on friends of friends." And: "If you're invited to everything, you kind of don't want to go." — https://techcrunch.com/2024/11/19/irl-social-app-pie-is-coming-to-sf-to-make-you-less-lonely

### 2.12 Posh — blocked to direct fetch

- posh.vip returned 403 to a direct request; the page shell exposes only "End of Semester Party | Party @ Hawaii | Fri, Dec 4, 2026 | Artistry Honolulu".
- [A] TechCrunch, 2023: organisers can vet attendees and require RSVPs with social accounts; attendees can "chat and interact with one another before and after the event via the platform"; "Kickback" lets guests invite friends and earn commission; the platform uses "subtle branding" so the organiser is the brand. — https://techcrunch.com/2023/04/27/event-management-ticketing-platform-posh-raises-5-million-seed-round
- [S] Posh docs list a public guest list page that needs no sign-in, a "Hide Number Attending" option, and an activity feed that is off by default and visible only to ticket holders. (docs.posh.vip and academy.posh.vip did not resolve from this session.)

### 2.13 Resident Advisor — blocked to direct fetch

- ra.co returned 403. No layout observation.
- [A] RA's own guidance to promoters: upload artwork as "an A3 file (1:1.414 ratio) to avoid auto-cropping"; tag artists in the lineup; add set times, cost and minimum age. Ranking formula is undisclosed. — https://support.ra.co/article/268-event-ranking-101
- Useful point: club culture's home platform standardises on a **portrait flyer**, the same shape as the specimen poster (4:5).

### 2.14 Bandsintown — blocked to direct fetch

- bandsintown.com returned 403. [S] Older coverage describes "Interested" and "Going" buttons and seeing which friends RSVP'd. Nothing current verified.

### 2.15 Peatix — articles only

- [A] Cover is a wide banner: "Recommended size: 920×450 pixels". "A follow button appears at the bottom of your event page." — https://help-organizer.peatix.com/en/support/solutions/articles/44002663973-tips-for-increasing-customer-attraction
- [A] Title advice: "Max 12 words, 65 characters", "Make the first 6 words count." Describe the event as Who, What, Where, When, Why, How. — https://stories.peatix.com/optimizing-your-event-page-on-peatix-and-why-it-matters/
- [S] Attendee names and headcount are an organiser option, and Peatix shows the account nickname, not the real name.

### 2.16 Zalo mini-app event pages — nothing found

No public example or design write-up of an event detail page inside a Zalo Mini App turned up. Vietnamese marketing articles describe Mini Apps for event registration and QR check-in in general terms only (for example https://www.brandsvietnam.com/congdong/topic/345191-mma-vietnam-x-the-master-channel-toi-uu-trai-nghiem-check-in-su-kien-voi-cong-nghe-ma-qr).

---

## 3. Synthesis

### 3.1 Ten patterns the best pages share

1. **One dominant picture comes first.** Luma (square cover), DICE (square artwork), Eventbrite (2:1 banner), Fever (gallery), Ticketbox (16:9 banner) all open on the image. Partiful differs by one line: title, then poster. Meetup's and Airbnb's image position could not be verified. No page whose picture I could place puts description prose above it. [D]
2. **Title, when and where form one tight block touching the picture.** Every observed page delivers these three before any sentence of description. [D]
3. **Price sits beside the action, stated all-in.** DICE: "From free — The price you'll pay. No surprises later." Fever: "From £27.82" next to "Get tickets". Eventbrite: price panel inside the bar. Baymard's ticketing research names the need as "early clarity, financial predictability, and visual reassurance" (https://baymard.com/research-articles/event-ticketing-ux-research-launch). [D] + [A]
4. **One primary action, kept in reach.** Fixed or sticky at the bottom on DICE, Eventbrite, Fever and Partiful. Luma is the exception: it puts the action inline, but directly under the fact block, above the description. Nobody leaves the action below the prose. [D]
5. **The host appears early as one line, and fully lower down.** Eventbrite ("By X · Follow" up top, "Organized by" card below), Luma (host line under the title, full "Presented by / Hosted By" lower), Meetup (host, avatar and "Super Organizer" badge above the date), Airbnb (role line up top, "About me" below). [D]
6. **Social proof is a number plus a few faces, on one line.** Luma "17 Going · A, B and 15 others". Partiful "154 Going · 227 Interested · 19 Maybe" with three faces. Timeleft five faces and "4M+ people have joined". Where there is no guest list, a rating takes the same slot: Fever "4.6 (8603)", Airbnb "4.95 · 2,282 ratings". [D]
7. **People are disclosed in steps.** A teaser for everyone, the full list after commitment. Luma: a few names for all, full list for approved guests. Partiful: counts for all, names after RSVP. Meetup: count for all, list behind login. Facebook: friends and hosts only. Airbnb: opt-in only. No platform shows nothing, and no platform shows everything. [D] + [A]
8. **Practical facts are rows or chips, not sentences.** Fever's five labelled rows, Airbnb's "Listing highlights", Eventbrite's "Good to know", DICE's "Doors open 7:00 pm". These answer "how does this work" at a glance. [D]
9. **Prose comes after facts and action, and is cut short.** "Read more" on Eventbrite and Fever. Airbnb limits itself to one paragraph, then steps. [D]
10. **Location and onward paths go last.** Map and address sit in the lower half with a deep link out ("Open in maps", four travel modes on Eventbrite). "More from this organiser", "similar events" and "trending" are always the final content before the footer. No page promotes other events above its own content. [D]

### 3.2 Six distinctive patterns worth stealing

Chosen for a small-city community app whose links arrive in chat apps and open signed out in an in-app browser.

1. **The poster colours the whole page (Luma).** Extract a palette from the poster, tint the background and the browser chrome with it, and put a blurred copy of the poster behind the sharp one. In a chat-app browser with its own toolbar, this makes the page feel like the invitation itself. Mechanics observed: `cover_image.palette`, per-event `theme-color`, `.cover-image-under{filter:…blur(24px)…}`. [D]

2. **An honest teaser row for outsiders (Partiful).** Real counts by status, anonymous but friendly faces, and the gate written as a sentence beside its unlock button: "Only RSVP'd guests can view event activity & see who's going" → "RSVP for access". Restricted content is blurred in place, so the visitor sees that something is there. It answers "who else is going?" with "154 people, and here is how to see them" instead of a blank sign-in wall. [D]

3. **Describe the crowd, not the individuals (Airbnb).** "Join guests from United States, France, and South Korea." A group description needs nobody's consent, and it is the most useful single fact for a language exchange. Pair with opt-in: "Only people who choose to share their profile with other guests will show up before you book." Airbnb's stated evidence: more than 7 in 10 surveyed want to know more about other guests before booking. [A]

4. **Shared history only (Partiful, Facebook).** The owner asked for "which other party they went to". Partiful's rule: a profile shows only the events you both attended. Facebook's rule on public events: only friends and hosts see your response. Both give intel that grows with real acquaintance, which is the difference between friendly and creepy. [A]

5. **Say what will happen, in steps with photos (Airbnb, Fever).** Airbnb's "What you'll do" — "Meet at St. Paul's — Outside Exit 2, next to Caffe Nero." → … → "End at Covent Garden". Fever's "On the day" and "Why you'll love it" cards. Each step is a photo, three or four words and one sentence. This is the best observed answer to a first-timer's "how does this work?", and past-edition photos are exactly the right raw material for it. [D]

6. **One sticky slot that changes with your state (Partiful), with a low-commitment second option.** The same bottom slot holds RSVP buttons, then your guest actions, then ticket tools, then the past-event status. The RSVP pill offers "Interested" beside "RSVP", and "Interested" enrols the person in reminders. For a visitor from a chat link who is not ready to commit, "Interested" is a yes that costs nothing. [D] + [A]

Runners-up, also observed: Meetup's pre-event chat as the reason to RSVP; DICE's price promise in the bar; Luma's street-address gate with the city left public; Fever's separate "User Photo Gallery" of attendee photos.

### 3.3 Common anti-patterns

1. **A blank sign-in wall where the guest list should be.** Meetup's attendee URL bounces straight to login. Luma and Partiful both show a teaser instead. [D]
2. **Hiding decision facts until after commitment.** Baymard's ticketing study centres on this; a participant quote: "It doesn't tell you immediately on here how much the tickets are." (https://baymard.com/research-articles/event-ticketing-ux-research-launch). The Partiful critic's phrase for withheld location and guests: "officious withholding". [A]
3. **Showing too much about guests to strangers.** Luma sends guest names, bios and social handles to any signed-out visitor. Fine for conferences, wrong for a town where people recognise each other. [D]
4. **Cropping a portrait poster into a wide banner.** Eventbrite forces 2:1, Ticketbox 16:9, Peatix 920×450. RA tells promoters to upload A3 portrait "to avoid auto-cropping". A 4:5 poster with text loses its top and bottom in a banner. Partiful's `object-fit:contain` avoids it. [D] + [A]
5. **A poster that carries all the information as tiny text.** Luma: "Avoid adding too much text to your cover image." The page must restate date, place and price as real text. [A]
6. **A sticky bar that duplicates a button already on screen.** One test found no lift (−2.9% revenue per visitor) when the bar "appeared on page load and took screen space before shoppers had read about the product" (https://convertibles.dev/blogs/optimization/does-sticky-add-to-cart-increase-conversions). Show the sticky action once the inline one has scrolled away, or make it the only one. [A]
7. **Several competing calls to action.** Baymard guideline 791 on button prominence: competing buttons distract (https://baymard.com/guidelines/791-add-to-cart-button-prominence). [S]
8. **App-only content behind a shared link.** Timeleft and Pie links land on marketing pages; DICE ends with "Download the DICE app". A chat-link visitor gets a pitch, not the event. [D]
9. **Every event looking the same.** "The aesthetic for all parties is basically the same." Per-event colour from the poster is the cheap fix. [A]
10. **Sign-in that cannot complete inside the in-app browser.** Google blocks OAuth from embedded webviews with a `disallowed_useragent` error (https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/). Luma and Partiful sidestep it with email-only and phone-only RSVP. Whether Zalo's in-app browser triggers the block is not verified — test it.

### 3.4 Evidence on poster-first heroes and sticky calls to action

**Bottom line: there is no published experiment on either question for event pages.** What exists is attention research, platform convention, and e-commerce tests of mixed quality.

Attention (the case for putting the most valuable thing first):
- NN/g eye-tracking, 2018, 120 participants, over 130,000 fixations: "users spent about 57% of their page-viewing time above the fold"; "74% of the viewing time was spent in the first two screenfuls"; 81% in the first three. Recommendation: reserve the top for the highest-priority goals, and use cut-off content to signal there is more below. Caveat: desktop screens (1920×1080), not phones. — https://www.nngroup.com/articles/scrolling-and-attention/
- NN/g on big images: "Most sites will do best with a balanced approach: images that support the brand, without obscuring other important content." No numbers. — https://www.nngroup.com/articles/image-focused-design/

Convention (indirect evidence for poster-first): five directly observed pages open on the image (Luma, DICE, Eventbrite, Fever, Ticketbox); Partiful puts one line of title above it; Meetup and Airbnb could not be placed. Luma and RA publish artwork specifications, which shows the image is treated as the primary asset. [D] + [A]

Sticky action — published tests, all e-commerce product pages, none events:

| Source | Result | Quality |
|---|---|---|
| Zipify (vendor) | Sticky footer: "10% lift in mobile users clicking the add to cart button", 9% lift in order conversion, "at a 95% confidence rating" | Sample size and duration not stated. https://zipify.com/mobile-sticky-button-split-test-results/ |
| Blend Commerce (agency) | Apparel store: conversion rate "16.27% increase" | Two weeks, no sample size, no significance. https://blendcommerce.com/blogs/ab-tests-shopify/adding-a-sticky-cta-to-the-product-detail-page |
| The Good (agency) | "The variant produced a 4.09% lift over the control version." | No sample size, duration or significance. https://thegood.com/insights/sticky-add-to-cart/ |
| Clean Commit (agency) | 15 days, 7,948 mobile visitors: conversion rate "-7.7%", add-to-cart rate "+6.8%", revenue per visitor "-22.1%". Verdict "Inconclusive" | Honest negative. https://cleancommit.io/ab-tests/mobile-bottom-sticky-add-to-cart-button/ |
| Convertibles (agency) | Product page, 33 days: revenue per visitor "-2.9%", 42% chance of beating control. Same brand's homepage, bar as a shortcut: conversion "+20.4%" at 95.1% probability | The useful contrast. https://convertibles.dev/blogs/optimization/does-sticky-add-to-cart-increase-conversions |
| GoodUI pattern 41 | "Sticky Call To Action", "Based on 29 Tests" | Effect sizes are paywalled. https://goodui.org/patterns/41/ |

Reading: a sticky action helps when it shortens a long path, and does nothing or harm when it repeats a visible button. An event page with a tall poster, a description and a gallery is a long path. Of the five pages where I could tell, four keep the action persistent (DICE, Eventbrite, Partiful by CSS rule; Fever by class name) and one does not (Luma).

Social proof:
- Airbnb's survey figure (7 in 10) is the only sourced number tied to seeing other guests. [A]
- No published experiment isolates a named guest list's effect on RSVPs. [S] One randomised trial of nudges for workplace events reportedly found a "how many colleagues registered" message was not among the effective arms (https://ojs.tchpc.tcd.ie/index.php/esr/article/view/2909/868 — could not open).

Numbers I found and do **not** recommend quoting: "calls-to-action placed prominently at the top get 304% more clicks" and "the brain processes images 60,000 times faster than text", both third-hand in https://www.ticketfairy.com/blog/the-essentials-of-creating-a-stunning-event-page.md with no primary study behind them.

### 3.5 Page skeletons — six genuinely different philosophies

Each is an observed structure, reduced to an ordered list.

**A. The invitation** (Partiful). The page is a card from a friend.
1. Title in a display font
2. Poster, whole
3. When
4. Hosted by
5. A few lines from the host
6. Guest teaser: counts and faces
7. Sticky: RSVP | Interested
8. Gated activity, photos and names

**B. The poster and the door** (Luma). The page is a poster with a door beside it.
1. Poster with its own glow; page tinted to match
2. Title, host line, when, where
3. Registration card (the door), inline
4. About
5. Location
6. Hosts in full
7. Who's going

**C. The ticket stub** (DICE). The page is the smallest thing that sells a ticket.
1. Square artwork
2. Title, venue, date
3. Fixed bar: price promise + buy
4. Short about
5. Line-up
6. Venue and doors
7. Promoter
8. FAQs

**D. The storefront** (Fever, Airbnb). The page is a product page that removes every doubt.
1. Gallery
2. Title and rating
3. Fact rows
4. Price and action, fixed
5. Anchor tabs
6. Why you'll love it (three photo cards)
7. What happens, step by step
8. Gallery and attendee photos
9. Reviews
10. Venue
11. FAQs

**E. The clubhouse** (Meetup). The page is a door into a group.
1. Title
2. Host with badge, and the group
3. When, where
4. Chat: "Attend to join the conversation"
5. Details
6. Attendees
7. Topics, similar events

**F. The people are the event** (Timeleft, Pie, Airbnb's social layer). The page sells who you will meet.
1. One-line promise
2. Who comes: faces, crowd description, friends-of-friends
3. How it works
4. Next dates
5. Join

### 3.6 Two notes for the designers (my inference, not observation)

**The "four types of people".** [S] The owner's half-remembered frame matches Bernice McCarthy's 4MAT model, whose four questions are *Why?*, *What?*, *How does this work?* and *What if?* (https://us.sagepub.com/en-us/sam/book/teaching-around-4mat%C2%AE-cycle — search snippet; the match to what the owner meant is my guess). The owner named "what's in it for me" (Why) and "how does that work" (How), and added "who else is going", which 4MAT does not contain. The two he forgot are **What** (the plain facts: what, when, where, how much) and **What if** (what could come of this: next dates, the series, people to meet again). The learning-styles theory behind 4MAT is disputed; as a checklist of visitor questions it is still useful. Mapped to observed patterns: Why → poster and "why you'll love it" cards; What → fact block and fact rows; How → step-by-step and "on the day"; Who → teaser row and crowd description; What if → series dates and onward paths.

**Every existing feature needs a slot.** The failed attempt dropped features. None of the six skeletons has a natural home for all of dalat.app's existing pieces (games, reconfirmation, comments, moments, linked past edition, promo gallery, series dates, "more at venue"). A chosen skeleton must be extended on purpose. Observed homes on other platforms: past-edition photos → Fever's gallery and "User Photo Gallery"; comments → Partiful's gated activity and Meetup's event chat; series dates and "more at venue" → the final onward block; reconfirmation → Partiful's state-dependent sticky slot; activities such as games → Airbnb-style steps.

---

## 4. Unverified

- **Pixel layout of any first screen.** Nothing was rendered. Poster sizes on a phone are computed from CSS rules, not measured.
- **Luma sticky action.** None in the served CSS. A script-injected one is possible. Luma's native iOS app uses a different event page (per its help doc) which I did not see.
- **Luma date and time placement.** Rendered in the browser; assumed to sit between host line and location.
- **Partiful mobile order.** Taken from DOM order; a CSS reorder is possible but none was found.
- **DICE mobile order.** Markup contains separate mobile and tablet wrappers; I read the mobile wrapper but did not confirm which copies are hidden.
- **Eventbrite attendee slots.** Present and empty when signed out. Contents, audience and the meaning of the "Fdt" suffix are unknown.
- **Airbnb booking bar.** Present at the end of the markup; fixed positioning not confirmed. The "who's going" row was not visible on the signed-out listing I fetched.
- **Meetup.** Hero photo placement, attendee section design, and any sticky bar are client-rendered and unseen. The help-centre visibility rules are from a search snippet; the article returned 403.
- **Ticketbox.** Buy button label, placement and stickiness, and the organiser section are client-rendered and unseen.
- **Posh, Resident Advisor, Bandsintown.** All refused direct requests (403). No layout facts. docs.posh.vip, academy.posh.vip and ojs.tchpc.tcd.ie did not resolve from this session and would need to be allowed in its network settings.
- **Peatix event page.** No public event URL found; all claims are from Peatix's own guides.
- **Facebook Events layout.** Only the privacy help article was read.
- **Zalo.** No event Mini App example found. No official Zalo specification for link-preview images found; one Vietnamese vendor guide suggests 1200×630 JPG (https://helpv3.ladipage.vn/cac-tinh-nang-mo-rong/sua-loi-chia-se-tren-facebook-va-zalo). Whether Zalo's in-app browser is blocked from Google sign-in is untested.
- **Signed-in and RSVP'd views on every platform.** Not observed.
- **Any conversion data specific to event pages** for poster-first layouts, sticky actions or visible guest lists. None found.

## 5. Sources

Direct observations (fetched 2026-12-01)
- https://luma.com/dq4cfzjj · https://luma.com/8qysrc14
- https://partiful.com/e/19X5mEWi64uKN3TqlFBh · https://partiful.com/e/3xW6W3LLCr1IMYK4DCgX
- https://dice.fm/event/ryk9nv-headache-1st-dec-outernet-live-london-tickets
- https://www.eventbrite.com/e/chelsea-baila-social-club-tickets-2000206397178
- https://feverup.com/m/100852
- https://www.airbnb.com/experiences/329331
- https://www.meetup.com/greenspeakers/events/317462226/ · https://www.meetup.com/a11ynyc/events/317258694/
- https://ticketbox.vn/playleague-let-the-beat-drop-26841
- https://timeleft.com/bangkok/
- https://www.getpie.app/

Help docs and first-party posts
- https://help.luma.com/p/event-guest-list.md
- https://help.luma.com/p/event-cover-images.md
- https://help.luma.com/p/event-themes-and-customization.md
- https://help.luma.com/p/luma-vs-eventbrite.md
- https://help.luma.com/p/managing-your-guest-list.md
- https://help.partiful.com/hc/en-us/articles/36268907474715
- https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users
- https://www.facebook.com/help/151154081619755
- https://news.airbnb.com/introducing-social-features-for-airbnb-experiences/
- https://www.meetup.com/blog/new-design-2025/
- https://help.meetup.com/hc/en-us/articles/9389668230541 (snippet only)
- https://support.ra.co/article/268-event-ranking-101
- https://help-organizer.peatix.com/en/support/solutions/articles/44002663973-tips-for-increasing-customer-attraction
- https://stories.peatix.com/optimizing-your-event-page-on-peatix-and-why-it-matters/
- https://apps.apple.com/us/app/dice-live-shows/id898358948
- https://apps.apple.com/us/app/id1509667820
- https://apps.apple.com/us/app/id6466442949 (snippet only)
- https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/

Research and tests
- https://www.nngroup.com/articles/scrolling-and-attention/
- https://www.nngroup.com/articles/image-focused-design/
- https://baymard.com/research-articles/event-ticketing-ux-research-launch
- https://baymard.com/guidelines/791-add-to-cart-button-prominence (snippet only)
- https://zipify.com/mobile-sticky-button-split-test-results/
- https://blendcommerce.com/blogs/ab-tests-shopify/adding-a-sticky-cta-to-the-product-detail-page
- https://thegood.com/insights/sticky-add-to-cart/
- https://cleancommit.io/ab-tests/mobile-bottom-sticky-add-to-cart-button/
- https://convertibles.dev/blogs/optimization/does-sticky-add-to-cart-increase-conversions
- https://goodui.org/patterns/41/

Commentary and press
- https://ixd.prattsi.org/2025/02/design-critique-partiful/
- https://worldspiritsockpuppet.substack.com/p/things-i-hate-about-partiful
- https://kristenberman.substack.com/p/3-ways-partiful-is-beating-eventbrite
- https://techcrunch.com/2023/04/27/event-management-ticketing-platform-posh-raises-5-million-seed-round
- https://techcrunch.com/2024/11/19/irl-social-app-pie-is-coming-to-sf-to-make-you-less-lonely
- https://screensdesign.com/apps/dice-live-shows/?vs=90097
- https://www.ticketfairy.com/blog/the-essentials-of-creating-a-stunning-event-page.md
- https://us.sagepub.com/en-us/sam/book/teaching-around-4mat%C2%AE-cycle (snippet only)
- https://helpv3.ladipage.vn/cac-tinh-nang-mo-rong/sua-loi-chia-se-tren-facebook-va-zalo (snippet only)
