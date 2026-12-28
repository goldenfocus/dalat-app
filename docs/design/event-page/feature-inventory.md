# Event detail page: canonical feature inventory

One merged list of everything the dalat.app event page does today. Built from five research reports (`anatomy-render`, `anatomy-join`, `anatomy-media`, `anatomy-organizer`, `people-privacy`) and checked against the code at commit `5a062609` (2026-11-30). Then two independent auditors tried to prove it incomplete; their findings were verified one by one and applied at `6938df1b` (2026-12-01; that commit adds only `docs/design/`, so every code line reference still holds). Source of truth: `app/[locale]/events/[slug]/page.tsx` (2,015 lines). 142 rows: 123 mounted today, 19 built but not mounted. Rows F136 to F142 come from the audit; what changed, and what was not accepted as stated, is in the Audit log at the end.

The repo's event page contract is `docs/design/event-page/README.md`. It points to `docs/design/event-page/feature-inventory.md`, which is not committed yet: this file is its source.

## 1. How to use this inventory

1. Every row needs a home in any redesign: placed, merged into a named parent, moved to a named sub-page, or removed with the owner's written yes. Nothing is dropped silently.
2. Annotate designs with IDs ("F50 poster"). A design is complete only when every ID that applies to the drawn viewer and event state can be pointed to.
3. Design the hidden and variant states too. "Shown when" plus sections 3 and 4 say who sees a row and in which event state; the bonfire specimen shows only 24 to 31 rows in page flow.
4. Text in "quotes" is the real English label from `messages/en.json` or the code. All visible text must work in 12 locales, with the original text reachable (repo `AGENTS.md`).
5. IDs are stable. When the code changes, update the row and keep the ID; new features take the next free number, wherever the row is placed.
6. Check every design in the light and the dark theme (F136). All evidence so far is dark.
7. Design for a page that changes while it is open (F139): counts update, and at the end time the upcoming layout becomes the past layout without a reload.

### Legend

| Item | Meaning |
|---|---|
| Paths | `P` = `app/[locale]/events/[slug]/page.tsx` · `R/` = `app/[locale]/events/[slug]/` · `E/` = `components/events/` · `C/` = `components/` · `M/` = `supabase/migrations/` · `:12-34` = lines |
| Viewers | ANON signed out · IN signed in, no RSVP · GOING · INT interested · WAIT waitlist · MGR = creator, admin or venue editor (`canManageEvent`, `P:1175`) · CREATOR · ADMIN · STAFF arrival team |
| Specimen | Bonfire Night (`/events/bonfire-night-at-amis-20261202`), English, phone. `both` = signed-out and signed-in going guest · `signed-out` · `going` · `organizer` = only in the owner's manager view · `no`. "on tap" = opens from a visible element; "cond." = depends on device, locale or history |
| Q | Visitor question answered: WHY (what is in it for me) · WHAT (when, where, how much) · HOW (how it works, what do I do) · WHO (who is behind it, who else is going) · NEXT (what else, what after) · TOOL (organizer or system work) · — (site chrome, no event question) |
| Priority | For a stranger from Zalo. critical = cannot understand or act without it · useful = helps decide or act · secondary = may sit low, collapsed or one tap away · organizer-only · system = invisible or automatic, must keep working |

### Current mobile order, by ID

- **Upcoming or live:** [F01 F02 cond.] F03-F09 · F10 cond. · F16+F17 (+F85 F88 F93 for MGR) · F98 · F18 · F19+F20 · F21 · F22 · F23+F24 · **F25** [F26 · F27 · F28 · F29 · F30 · RSVP F31 / F33+F34 / F35+F36 / F37 / F38 · F44 · F45 · F82 · F46] · F47 · F48 · F49 · **F50** (or F52 / F53) +F54 +F55 · F56 · F57 · F58+F59 (+F99; or F62 +F100) · F63 · F101 · F65 or F66+F67 · F78 · F79 · F68 / F70 · then the "sidebar": F72 · F73 · F64 · F74 · F75 · F76 · F77 · F11 · F12 · F14 · F15.
- **Past, no moments:** same, but F25 leaves the top and opens the sidebar (after comments), holding F80 or F81; F83 and F84 follow the poster; F71 appears for ANON where F68 would be.
- **Past with moments:** F19 · F21 · F20 · F22 · F23 · F47 · **F83** (hero) · F84 · F50 · F48 · F49 · then F56 onward as above; F25 opens the sidebar.
- Measured on the specimen, signed out, 390 x 664 px: content starts at 178 px; "SIGN IN TO JOIN" at 588 px; **poster at 939 px (1.41 screens)**; gallery 1,367 to 2,552 px; "Sign in to see who's attending" at 2,576 px (3.88 screens); page 3,326 px. Nothing is sticky at rest (F113).
- **Outside the flow:** F13 notices land above F03, at the very top of the document. F137 floats at the top centre during a moment upload (signed in only): the one floating notice this page allows. F138 replaces everything between header and footer after a failure. F136 is a rendering mode (light, dark or one of seven other themes), not an element. F139 to F141 are automatic.

## 2. The inventory

### Global chrome

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F01 | Language mismatch card | Flag, "This page is in a different language.", "View in English" (in the browser's language), X dismisses forever. In page flow above the header | `C/locale-mismatch-banner.tsx:66-133` | Any; browser language differs from URL locale, never dismissed | both, cond. | HOW | secondary |
| F02 | Install app card | "Install the App", "Add ĐàLạt.app to your home screen for the best experience", "Install" / "How to Install", X | `C/pwa/install-app-banner.tsx:18-115` | Mobile, not installed, 3+ visits, not dismissed in 7 days | both, cond. (never on a first visit) | NEXT | secondary |
| F03 | Wordmark | "ĐàLạt.app" → `/` | `C/site-header.tsx:28-37` | Always | both | — | secondary |
| F04 | Language picker | Flag button (aria "Change language (currently English)", hardcoded English) → 12 languages; sets a cookie and switches locale | `C/locale-picker.tsx:39-192` (aria `:128`) | Always | both | HOW | useful |
| F05 | Search | Magnifier (aria "Search Đà Lạt") → full-screen dialog: field "Search Đà Lạt"; filter group "Result type" (All, Rentals, Events, People, Posts, Blog, News, Experiences, Venues); "No results found"; "View all results for "{query}""; close button (aria "Close search") | `C/search/header-search.tsx:9-53`; `C/search/dalat-search.tsx:59-63, 124, 145-155, 197-204` | Always | both | NEXT | secondary |
| F06 | Create menu | "+" → "Add event", "Add rental" | `C/auth/create-event-link.tsx:14-65` | Signed in | going | TOOL | secondary |
| F07 | Notification bell | Bell with unread badge (the number, "9+" above 9) → popover: "Notifications", "Mark all read", the 20 latest items updated live, "Loading...", "No notifications yet". All of these strings, and the aria "Notifications (2 unread)", are hardcoded English. Comment notifications lead back to this page with `?comment=` / `?thread=` (F111) | `C/auth-button-client.tsx:30`; `C/notifications/notification-bell.tsx:38, 56-77, 167-229` | Signed in | going (badge "2" in the owner's screenshot 5) | NEXT | secondary |
| F08 | Sign in / avatar menu | ANON: outline "Sign in" → `/auth/login` (no return path). Signed in: avatar → menu: name and @username (→ own profile), "My venues" (venue managers), "Staff desk" (arrival staff; a second way into F98's desk), "Experiences", "Edit profile", "Settings" (where the theme is chosen, F136), "News", "Loyalty" with tier badge and points, "Admin" (admin roles), "Organizer" (verified organizers), "Exit God Mode". The menu has no sign-out item | `C/auth-button-client.tsx:15-41`; `C/user-menu.tsx:55-68, 91-223` | Always | both (variant) | HOW | useful |
| F09 | Section tabs | EVENTS (current) · EXPERIENCES · MOMENTS · DATING (RENTALS and "More" from `lg`; "More" lists Map, Calendar and the same links as F12's sheet) | `C/navigation/content-nav.tsx:13-61` | Always | both | NEXT | secondary |
| F10 | Back / Forward row | "← Back", "Forward →" | `C/navigation/history-controls.tsx:10-46` | Only with in-app history; absent on a fresh landing | both, cond. (in the owner's signed-in screenshot) | NEXT | secondary |
| F11 | Mini audio player | Bar: art, title, artist, lyrics link, volume, download, shuffle, repeat. In page flow here, fixed elsewhere | `C/audio/mini-player.tsx:215-225` | While a track plays | no | NEXT | secondary |
| F12 | Bottom nav | MAP · CALENDAR · RENTALS · MORE (sheet: Venues, News, People, Games, Activity, Loyalty; "People" only while the `NEXT_PUBLIC_PEOPLE_ENABLED` switch is on, as it is in production today). Static at the page end here; the sheet opens upward from it and its dimmed backdrop covers only the nav row (section 9, item 36) | `C/navigation/mobile-bottom-nav.tsx:13-155`; `C/navigation/secondary-links.ts:9` | Mobile | both | NEXT | secondary |
| F13 | Toasts | Notices render as blocks in the page flow, not overlays. The toaster is the first element in the body, so a notice lands above the header at the very top of the document, off screen for anyone who has scrolled. Sources on this page: F76 ("Preorder placed 🎉" + "Sent to {venue} – pay when you arrive.", "Preorder cancelled", "That didn't work. Give it another go?") and the God-mode exit error (F08, F15). Upload notices are the exception and keep floating: F137 | `R/event-page.css:33-62`; `app/[locale]/layout.tsx:138-149`; `C/menu/preorder-panel.tsx:85-105`; `C/user-menu.tsx:85` | When triggered | not observed (no source applies to the specimen) | HOW | system |
| F14 | Footer | "Made with ♥ for Đà Lạt, Vietnam"; About · Blog · News · Discover · Rentals · goldenfocus.io · RSS; hidden links to 12 language versions (group aria "Language selection", hardcoded English; the English link points to `/en/…`, which redirects to the root URL) | `C/global-footer.tsx:28-121` | Always | both | — | secondary |
| F15 | God-mode pill | "Viewing as {name}" + "Exit" (hardcoded English) | `C/god-mode-indicator.tsx:16-68` | Superadmin impersonating | no | TOOL | organizer-only |
| F136 | Colour themes | The whole page renders in the viewer's theme. Default "System": the phone's light or dark setting. Choices in Settings: "Morning Mist" (light), "Evening Café" (dark), "Midnight", "Pine Forest", "Hydrangea", "Golden Hour", "Coffee", "Misty Blue", "Rose Garden", "System". No control on the event page. The Fog skin defines its own colours for light and dark only; the other seven keep their older palettes with Fog's 3 px corners. Every screenshot and capture in this ritual is dark: the light page is undocumented | `app/[locale]/layout.tsx:131-136`; `app/globals.css:34-436, 543, 553, 583`; `C/settings/theme-selector.tsx:10-146`; `app/[locale]/settings/page.tsx:64`; `C/site-header.tsx:39` | Always. Default: the phone's light or dark setting. After a choice in Settings (a signed-in page): that theme, remembered on the device | both (variant: dark in all evidence; light measured once live, page background rgb(235,239,236)) | — | system |
| F137 | Upload status toasts | Floating toast at the top centre, one at a time, with a close button: "Your photos and videos are ready", "Some uploads need attention", "Paused", "Your moments are added" + "Video processing", "Awaiting host review" (second line: the event title); action "View album" → `/events/{slug}/moments` or "Open upload queue" → `/events/{slug}/moments/new`. The screen is kept awake while uploading. The one deliberate exception to F13 and F113 | `C/moments/upload-notifications.tsx:12-77`; `R/event-page.css:33, 43, 53, 57`; `app/[locale]/layout.tsx:171` | Signed in, with a moment upload queued, running or just finished; on any page, this one included | going, cond. (only during an upload) | NEXT | secondary |

Rows F136 and F137 were added by the December 2026 audit (see the Audit log). They sit in this table because they belong to the site shell. F136 has no place in the page order (it is a rendering mode); F137 floats above the page.

### Top row

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F16 | Breadcrumb | "Events" (→ `/events/upcoming`) › current title. Both crumbs truncate, so on a phone the word "Events" is never readable: "Eve…" at 440 px, "Ev…" at 390 px, "E…" in the manager view | `C/navigation/breadcrumbs.tsx:7-29` (truncation `:18-19`); `P:1557-1561` | Always | both ("Eve…" in the owner's screenshot 1) | NEXT | secondary |
| F17 | Share event | Icon-only button (tooltip "Share" / "Copied!"; the server HTML and first paint carry the raw key `invite.share`, see F141; screen-reader text "Share event" is hardcoded English). Native share sheet: "🎉 You're invited!", title, "📅 Wed, Dec 2, 6:00 PM", ~100 characters of description, URL; else copies the link. The URL is always `{origin}/events/{slug}`: the viewer's locale is dropped | `E/event-share-button.tsx:16-69` (URL `:26`); `P:1563-1568` | Always | both | NEXT | useful |
| F18 | Language practice panel | Guest: "Check in at the venue", 8-character code field, "Show my partner", partner + round timer. Host: tables, "Draft groups", "Start this round", "Pause round", "Add 2 minutes", "End round" | `C/practice/event-practice.tsx:27-163`; `P:1599` | Any; `arrival_enabled` and slug `language-exchange-social-house-z8oc-YYYYMMDD` (one hardcoded series) | no | HOW | secondary |

### Title block

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F19 | Title | H1; translated title when one exists | `P:1705-1707` (past with moments `1608-1610`) | Always | both | WHAT | critical |
| F20 | Series link | 44 px icon button (repeat arrows), no text. Coded round, but the Fog skin draws it as a square bordered box with 3 px corners. Aria and tooltip "Part of {seriesName}" → `/series/{slug}` | `P:1709-1719` (`1617-1627`); `app/globals.css:696-698` | Series occurrence | both | NEXT | useful |
| F21 | Original-language title | One muted line with the source-language title | `P:1721-1725` (`1611-1615`) | Translated title differs | both, cond. (non-English locales, e.g. `/vi`) | WHAT | useful |
| F22 | Playlist preview | Card "Listen as playlist", "{n} tracks", play icon → `/events/{slug}/playlist`; up to 3 track titles → `?track={id}` | `P:1232-1264`, placed `1726` / `1628` | Event has a playlist with tracks | no | WHY | useful |
| F23 | Location card | Pin, place name, address (hidden when it equals the name), ↗. Three behaviours: (1) usable coordinates: the whole card opens Google Maps directions in a new tab (aria "{name} · Directions in Google Maps"); (2) no usable coordinates: it opens the saved Google Maps place, an older map URL, or a name + address search (aria "{name} · View on map"); (3) nothing to link: plain pin and text, not tappable. A venue geocoded only to street level has its coordinates dropped and falls into (2). An event-specific meeting pin overrides the venue's name, address and pin | `E/event-location.tsx:6-37`; `lib/events/location.ts:40-44, 55-71, 82-94`; `P:1266-1295` | Has name, address or map link. (3) for online events, locked secret-address events and locations with no map data | both (variant 1: directions to the venue's pin) | WHAT | critical |
| F24 | Secret-address states | Locked: lock icon + "Exact address revealed after you RSVP". Unlocked: address, arrival notes with links, "Only guests can see this address" | `P:1278-1293`, `418-435` | `has_private_details`; unlocked for going guests, host, admins | no | HOW | critical |

### Join card

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F25 | Join card frame | Tinted card (`.event-join-card`) holding F26-F46 and F82 | `P:1306-1488`; placed `1728` or `1892` | Always. Main column when upcoming; top of the sidebar (after comments on a phone) when past | both | HOW | critical |
| F26 | Date and time | Calendar icon, "Wednesday, December 2, 2026", "6:00 PM - 9:00 PM". Multi-day: "Starts" / "Ends" blocks. Unknown time: "TBD". Date-only: no clock line. Always Đà Lạt time with no time-zone label; `events.timezone` is not used here | `P:1310-1356`; `lib/events/event-date-range.ts:22-37` | Always | both | WHAT | critical |
| F27 | Online event row | Video icon, "Online Event"; GOING: "Join meeting ↗"; everyone else: "RSVP to see meeting link" | `P:1359-1383` | `is_online` | no | WHAT | critical |
| F28 | Headcount | "{going}[/{capacity}] going · {n} interested" (past: "went"), "{n} on waitlist". Links to `#attendees` | `P:1178-1180`, `1386-1409` | Signed in only (a page check; the count itself is public) | going ("11 going · 1 interested") | WHO | critical |
| F29 | Link pills | One bordered pill per organizer link: icon or custom image; label = custom name, community name, or platform (Zalo, WhatsApp, Telegram, Facebook, Instagram, YouTube, TikTok, Website); URL shown under the label with 2+ links; new tab; at most 20 links; a custom name is shown as the organizer typed it, in every locale | `E/event-contact-links.tsx:6-25`; `E/event-link-icon.tsx`; `lib/events/contact-links.ts:3, 41`; `P:1411-1412` | Has links; primary link hidden on WhatsApp-sourced events | both ("November 28 Moments") | HOW | useful |
| F30 | Community notice | One bordered line: "Welcome to the community!" / "Request Pending" / "Your RSVP is saved. Please open the community page to retry joining." It appears in two places: (a) inside the join card, above the RSVP control, on return from sign-in with `?communityStatus=`; (b) at the very end of the event content, below the last card and above the bottom nav, straight after an in-page RSVP when the join needs approval or fails. Case (b) uses no URL parameter | `E/community-rsvp.tsx:12-14, 24, 38-52`; `E/rsvp-button.tsx:199-218`; `P:1158-1165`, `1417` | After "I'm going" or "Interested" that also joins the community (F34 ticked, or pre-ticked by `?fromCommunity=`); community is public or request-to-join | no | HOW | secondary |
| F31 | RSVP, signed out | One full-width yellow button "Sign in to join" (uppercase under Fog); "..." while pending; error text below ("Something went wrong. Please try again." when the sign-in step cannot start). No "Interested", no hint when full | `E/rsvp-button.tsx:165-181, 514-523` | ANON; not past | signed-out | HOW | critical |
| F32 | Sign-in round trip (off page) | Login page with the event title, "Continue with Google", email + password, amber warning "Google sign-in doesn't work in Zalo. Please open this page in Safari or Chrome." → "Set your name and username" → back to the event with F42 | `lib/auth/start-intent.ts:7-15`; `app/api/auth/intent/route.ts`; `app/auth/continue/route.ts` | After F31; also signed-in viewers without display name + username | signed-out, on tap | HOW | critical |
| F33 | RSVP, no answer yet | Primary "I'm going" ("Join waitlist" when full) + outline "Interested" | `E/rsvp-button.tsx:634-659` | IN; not past | no (the state before a guest joins) | HOW | critical |
| F34 | "Also join {community}" | Checkbox row above the primary button; joins or requests the hosting community with the RSVP. With "Interested" the join opens the community celebration at once (F42); with "I'm going" it happens silently behind the event celebration; a pending request or a failure prints F30 (a request also unticks the box) | `E/community-rsvp.tsx:29-37`; `E/rsvp-button.tsx:199-218, 242, 298`; `P:1491-1493` | IN or INT; community is public or request; viewer not a member; pre-ticked by `?fromCommunity=` | no | WHO | secondary |
| F35 | RSVP, going | Green "You're going!"; disclosure "Change RSVP" → "Cancel RSVP", "Just interested" | `E/rsvp-button.tsx:526-562` | GOING; not past | going | HOW | useful |
| F36 | Drink action | "✓ Drink selected" + items; "Choose your drink" / "View your drink" → `/prepare` | `C/arrival/event-drink-action.tsx:9-22` | GOING; `arrival_enabled` | no | HOW | secondary |
| F37 | RSVP, waitlist | Orange "You're #{n} on the waitlist", "You'll automatically get a spot when one opens up", "Leave waitlist", "Just interested" | `E/rsvp-button.tsx:565-599` | WAIT | no | HOW | useful |
| F38 | RSVP, interested | Blue "You're interested", F34, "I'm going" / "Join waitlist", "Not interested" | `E/rsvp-button.tsx:602-631` | INT | no | HOW | useful |
| F39 | RSVP pending and errors | "..." or spinner; raw database error text; "Something went wrong. Please try again." when the sign-in or name step cannot start (F31, F33, F38); after 12 s "Could not confirm the update. Please try again." (hardcoded English) | `E/rsvp-button.tsx:154, 165-181, 236, 293, 320, 337` | Any RSVP action | both, on tap | HOW | system |
| F40 | Questionnaire sheet | Bottom sheet (90vh): "A few quick questions", intro (the host's text; the fallback "Help {organizer} prepare the perfect event" is rendered with an empty organizer name), "Let's Go!", "About {n} seconds", one question per screen, "Back", "2 of 5", "Next" / "Submit", "Skip questions"; errors "This field is required", "Failed to submit responses. Please try again." | `E/rsvp-button.tsx:478-495`; `C/questionnaire/QuestionnaireFlow.tsx:100, 152, 165` | Signed in tapping "I'm going"; questionnaire enabled; reopened by `?resumeRsvp=1` | no | HOW | useful |
| F41 | Language preferences sheet | Bottom sheet "Language practice": "I speak" / "I want to practise", "Confirm RSVP"; error "We couldn’t finish that. Your choices are still here. Please try again." | `C/arrival/use-rsvp-languages.tsx:48, 63, 67-82` | `arrival_enabled`; viewer has no saved preferences | no | HOW | secondary |
| F42 | RSVP celebration | Full-screen overlay: confetti (skipped under reduced motion), sound + mute toggle (the choice is remembered on the device; aria "Mute" / "Unmute" hardcoded English), "You're going!", event title, a quote that changes every 3 s (109 phrases); after 1.5 s "Invite your friends!" with "Share" (only where the phone has a share sheet), "Copy link" (copies the link plus the invitation text), WhatsApp and Zalo (below the `md` breakpoint only); "Add to calendar"; "Done". Closes on "Done" or a tap on the backdrop, never by itself. Shared links are `{origin}/events/{slug}` (locale dropped). Community variant: "Welcome to the community!" with the community's link and no calendar | `E/rsvp-celebration.tsx:14, 33-437`; `E/share-buttons.tsx:53-54, 83-93, 115-116`; `E/community-rsvp.tsx:15-25`; `C/tribes/tribe-chip-join-button.tsx:41, 50` | After a going RSVP or `?rsvpStatus=going`; arrival events go to `/prepare` instead. Community variant: after "Interested" with F34 ticked, after F73's join button, or on return with `?rsvpStatus=interested&communityStatus=joined` | both, on trigger (right after joining) | NEXT | useful |
| F43 | Reconfirm / cancel dialog | "✅ You're confirmed! See you there!"; "😢 Sorry you can't make it! Mind telling us why?" with "Schedule conflict", "Not feeling well", "Transportation issue", "Other reason", "Keep RSVP" / "Cancel RSVP"; "👋 No problem! Your RSVP has been cancelled."; "Processing..." while saving; "❌ Something went wrong / Please try again."; close X (aria "Close"), backdrop tap and Escape dismiss; "Cancel RSVP" stays disabled until a reason is picked. All hardcoded English | `E/confirm-attendance-handler.tsx:20-190`; `P:1551-1553` | Reminder links `?confirm=yes`, `?confirm=no`, `?cancel=true` | going, on trigger | HOW | useful |
| F44 | Games at this event | Box: gamepad, "Games at this event", pill "Clue Duel" + "One-on-one" / "Team captains" / "Everyone plays" → `/games/clue-duel?mode={id}&event={slug}` | `E/event-game-plan.tsx:7-34`; `P:1448-1450` | Published; has planned game modes | both ("Clue Duel", "Team captains") | WHY | useful |
| F45 | Check-in button | "Getting ready…" → yellow "Check in" → `/events/{slug}/arrive`; then "✓ You're checked in"; "Try again" | `C/arrival/event-arrival-card.tsx:10-39`; `P:1297-1304, 1453-1455`; `lib/events/participation-visibility.ts:12` | GOING or MGR; `arrival_enabled`; from 6 h before start until the page turns past (end time, or start + 4 h). The coded "2 h after the end" tail never applies on this page | no | HOW | useful |
| F46 | Add to calendar | Outline button → "Google Calendar" (new tab), "Apple / Outlook (.ics)" (download; the file is named after the title). The entry holds the title, the description, then "Location: {map link}" and "Event page: {url}" (both labels hardcoded English), place name + address, the map pin, and lasts 2 h when no end time is stored. The URL is always `https://dalat.app/events/{slug}` (no locale) | `E/add-to-calendar.tsx:42-44, 65-66, 95-135, 142-183`; `P:1468-1485` | Signed in; not past (page check only, no data need) | going | HOW | useful |

### Story and media

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F47 | Translation notice | Robot icon, "Translated from {flag} {language}", "Show original" (reveals original title and description) | `C/ui/translation-badge.tsx:87-114`; `C/ui/original-text.tsx:8-44`; `P:1730-1736` | Content is translated | both, cond. (non-English locales) | WHAT | useful |
| F48 | Description | Muted text, line breaks kept, clamped to 3 lines (8 for Activity Graph), "Read more" / "Show less"; URLs, emails and phone numbers become links | `C/ui/expandable-text.tsx:13-64`; `lib/linkify.tsx`; `P:1737-1742` (`1688-1693`) | Has description | both | WHY | critical |
| F49 | Tags | Up to 5 chips (icon + label) → `/events/tags/{tag}` | `E/clickable-tag-list.tsx:34-61`; `P:1745-1749` | Has valid `ai_tags` | no | NEXT | secondary |
| F50 | Poster | Tappable image (aria "View full flyer"). Phone: 3:4 box capped at 60vh, image fitted inside. From `md`: 16:9, cropped. Expand icon on hover only. Alt = the stored `image_alt` (translated) when the event has one, else the title; AI media gets the prefix "AI-generated illustration; not an actual event photo." A live branch for hero URLs under `/activity-art/` ("fact-art", which `AGENTS.md` bans as a hero): never cropped at any width, on a muted gradient | `E/event-media-display.tsx:29, 63-87`; `P:1754-1771` (`1668-1685`); alt `P:1124, 1765` | Has `image_url` (not a video) | both | WHY | critical |
| F51 | Poster lightbox | Black overlay, full image, close button, "Tap anywhere to close", Escape | `C/ui/image-lightbox.tsx:14-96` | Tap on F50 or F53 | both, on tap | WHY | useful |
| F52 | Cover video | 16:9 video: autoplay, muted, loop, controls; no lightbox | `E/event-media-display.tsx:46-61` | `image_url` ends in .mp4, .webm or .mov | no | WHY | critical |
| F53 | Default image | Stock image, alt "{title} - ĐàLạt.app default event image", aria "View full image" | `E/event-default-image.tsx:30-72`; `P:1772-1776` | No image; not Activity Graph; not the past-with-moments layout | no | — | secondary |
| F54 | Image credit | "© {attribution}" under the hero, linked to the source (e.g. "AI-generated illustrative image by DaLat.app", "Owner-authorized event image") | `E/event-media-display.tsx:89-104`; `P:1055-1065` | Activity Graph events whose hero is the recorded source media | no | WHO | useful |
| F55 | Sponsored ring | Amber ring and glow around the hero; no label | `P:1176`, `1755-1760` | `sponsor_tier > 0` (set by admin) | no | WHO | secondary |
| F56 | Activity quick facts | "Quick answer" / "Plan this activity": When, Where, Booking ("No reservation required" / "Reservation recommended" / "Reservation required"), Access ("Public access confirmed" / "Restricted access" / "TBD"), Price ("Unknown", Lâm Viên TBD notices only) | `E/activity-graph-quick-facts.tsx:417-574`; `P:1811-1826` | `source_platform = activity-graph` | no | WHAT | critical |
| F57 | Sponsors | One: amber card, logo, "♥ Supported by", name, external link. Several: "Supported by" + logo grid | `E/sponsor-display.tsx:12-127`; `P:1829` | Has sponsors | no | WHO | secondary |
| F58 | Promo gallery | No heading. 2 columns (4 from `sm`), up to 8 square thumbnails with play / PDF / music badges, strip "AI-generated illustrative cover" when flagged, then a "+N" tile. With exactly one item: a single column capped at 24rem. Tiles have no accessible name beyond the image alt ("Promo") | `E/promo-media-section.tsx:304-325`, `478-573`; `P:1832-1842` | Has promo items (own, or inherited from the series) | both (8 photos + "+6") | WHY | critical |
| F59 | Per-photo actions | Bar of 3 buttons under every tile: "Share" (the photo's own link `/events/{slug}/moments/{momentId}` when it was imported from a moment, else the album), "Download" / "Save to Photos" on iOS, "Moments" (same target as Share). Icon-only in the grid; with a single item, and in the lightbox, the buttons carry text labels. A status line can appear below: "Preparing your download…", "Couldn't save. Try opening in your browser.", "Download link copied. Paste it into your browser to save.", "Copy the link below and open it in your browser." | `E/promo-media-actions.tsx:28, 32-40, 60, 71, 74-90, 105`; `E/promo-media-section.tsx:313` | Every promo tile; no download for SoundCloud | both (all 8 visible tiles link to a single moment) | NEXT | secondary |
| F60 | Save-to-Photos help panel | Help text, progress % and MB, "Cancel", green "Save to Photos", "Open file", "Copy download link", URL field | `E/promo-media-actions.tsx:91-105` | Tapping download on iOS or in an in-app browser such as Zalo | both, on tap | HOW | secondary |
| F61 | Promo lightbox | Dialog: previous / next, counter "9 / 14", labelled F59 bar; image (caption "AI-generated illustrative cover" when flagged), video (autoplay, closes at the end), YouTube, SoundCloud, PDF; fallback "Media not available" (hardcoded English). No swipe | `E/promo-media-section.tsx:328-354`, `575-638` (caption `587`, fallback `632-637`) | Tap a tile or "+N" | both, on tap | WHY | useful |
| F62 | "Vibes from last time" strip | Icon link (coded round, drawn square under Fog like F20; tooltip "Vibes from last time") + 3-column grid of up to 6 photos from past editions, each → that event's moments | `E/promo-media-section.tsx:387-438`; `P:1147-1155`, `763-868` | No promo items, and past moments exist (pinned picks, else admin-linked past event, else last 3 series events) | no | WHY | useful |
| F63 | Materials | Collapsed row "Materials" + type icons + chevron; opens to: YouTube embeds first; audio card (album art, title, artist, album, duration; lock-screen and background playback controls; resumes after a screen lock); video; PDF row (file size, "Preview" opens a full-screen Google Docs viewer with "Open", "Download" and close); image tile with caption and its own lightbox; document row with file size. "Preview", "Open", "Download", "Document.pdf" and "PDF" are hardcoded English | `E/event-materials.tsx:41-45, 79-284, 307-414, 419-492, 563-584, 592-645`; `P:1845-1847` | Has materials | no | HOW | secondary |
| F64 | Moments preview (upcoming) | Card: camera, "Moments", photo / video counts, chevron → `/events/{slug}/moments`; up to 4 thumbnails + "+N"; empty: "Be the first to share a moment from this event!". Text-only moments show their (translated) text in the tile with the original-text control; video tiles carry a play badge | `C/moments/moments-preview.tsx:25-200` (tile variants `:99-166`); `P:1961-1968` | Not past. Hidden with zero moments when the viewer may not post (always for ANON) | going (empty state, if the host allows posting) | NEXT | secondary |

### People

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F65 | Attendees gate | Underlined link "Sign in to see who's attending" → `/auth/login?next=/events/{slug}#attendees` | `P:1859` | ANON; every state | signed-out | WHO | critical |
| F66 | Who's going | Card `#attendees`: "Who's going ({n})" (past: "Who went ({n})"); chips: 20 px avatar (the photo, else one generic person icon: no initials, because no name is passed to the avatar), name (truncated; drawn in UPPERCASE with wide letter-spacing by the Fog chip rule; fallback "Community member"), "+{n}" plus-ones → `/{username}` | `E/attendee-list.tsx:20-84` (avatar `:44-49`); `C/ui/user-avatar.tsx:21, 44-45, 64-66`; `app/globals.css:701-704`; `P:1860-1865` | Signed in. Hidden when nobody has responded. Rows follow each member's privacy setting | going (11 names; 3 chips show an image: the host's default flower and 2 photos; 8 show the person icon) | WHO | critical |
| F67 | Waitlist and Interested groups | Dividers "Waitlist ({n})" and "Interested ({n})" with dashed, dimmed chips | `E/attendee-list.tsx:86-118` | Signed in; group not empty | going ("Interested (1)") | WHO | useful |

Rules behind this group (verified): names are withheld from signed-out visitors by the database (`M/20261201010000_private_dating.sql:272-285`, test in `supabase/tests/dating-security.sql`); the count is public (`get_event_counts` is granted to `anon`, the signed-out HTML already carries `"goingSpots":11`, and the homepage card prints "11 going"). Showing names signed out needs the owner's decision, a migration and a test change; showing the count needs only a page change.

### Conversation

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F68 | Comments | "Comments" (the count in brackets only above 0), field "Write a comment..." with send; an AI-enhance control appears once text is typed. Threaded list: avatar, name (plain text, not a link; fallback "Anonymous"), relative time (always English, "about 2 hours ago"), "(edited)", "(sending...)" on a just-posted comment, "translating..." spinner, "[deleted]" placeholder, toggle "See original" ↔ "See translation", "Reply" (inline form "Reply to {name}...", cancel X, send; Enter sends, Escape cancels), "View {n} replies" / "Hide replies", "Loading replies...", "Load more comments" ("Loading..."). "…" menu on the viewer's own comments only (the event creator also gets it on other people's, F102): "Delete", "Mute thread". No "Edit": the page passes no edit handler. Spinner on first load; empty: "No comments yet. Be the first to comment!". A failed post disappears without a message. The block has no anchor id | `C/comments/comments-section.tsx:29-393`; `C/comments/comment-item.tsx:122-137, 224-414`; `C/comments/comment-list.tsx:84-146`; `C/comments/comment-form.tsx:74-103`; `C/ui/ai-enhance-textarea.tsx:91`; `P:1880-1887` | GOING, INT, WAIT or MGR; every state | going (empty state: heading "Comments" without a count) | WHO | useful |
| F69 | Comment reactions | Emoji chips with counts + "Add reaction": ❤️ 🔥 😂 😮 🙏 | `C/reactions/reaction-bar.tsx`; `comment-item.tsx:311-322` | Per comment and per reply in F68 | no (no comments yet) | WHO | secondary |
| F70 | Comments invitation, signed in | "Comments", disabled field "Join the conversation...", "Be the first to share your thoughts · RSVP to join the conversation" (plain text) | `C/comments/event-comments-section.tsx:86-105` | IN | no | HOW | secondary |
| F71 | Comments invitation, signed out | "Comments", disabled field "Got thoughts? We'd love to hear them...", "Be the first to share your thoughts" · "Create a free account to join the conversation" → login | `event-comments-section.tsx:62-82`; `C/comments/comment-invitation.tsx:90-98` | ANON; past events only (nothing on upcoming events) | no | HOW | secondary |

### Host and venue

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F72 | Organizer card | "Organized by", 40 px image (organizer logo, owner avatar, initial, or creator avatar; an empty tinted circle when there is no organizer record and no creator avatar), name → `/organizers/{slug}` or `/{username}`. No bio, links, contact details, verified mark, history or follow, although the whole organizer record is fetched (section 7) | `P:334`, `1078-1082`, `1895-1941` | A public name resolves (imported events need an organizer record) | both ("Ami") | WHO | critical |
| F73 | Hosting community | "Hosted by community", chip: cover image, else the community avatar, else an initial on a generated gradient; "Community", name → `/communities/{slug}`; button "Join Community" → "Joining…" → on success the community celebration (F42), then the page refreshes; "Try again" after a failure | `C/tribes/tribe-chip.tsx:24-72`; `C/tribes/tribe-chip-join-button.tsx:26-59`; `P:1946-1958` | Event has a community. Join button: signed in, not a member, public community | no | WHO | useful |
| F74 | More from organizer | Card: logo, "More from {organizer}", verified check; up to 3 upcoming events (thumbnail, title, "Dec 9 · {place}"), "Show original"; "View all events →" | `E/more-from-organizer.tsx:30-124`; `P:1971-1978` | Organizer record with more than one upcoming event | no | NEXT | useful |
| F75 | Venue official links | Card: venue name → `/{venueSlug}` (the unified slug route, not `/venues/…`); pills: website hostname, "TikTok", "Official menu" | `E/event-venue-links.tsx:6-18` (link `:15`); `C/venues/official-links.tsx:10-37`; `P:1981` | Not secret-address; the venue (or the organizer's single venue) has links | no | WHAT | secondary |
| F76 | Preorder card | `#preorder`: "Preorder food & drinks", "Pick what you want now, pay at {venue} when you arrive.", "Your preorder · {total} · Confirmed / Pending"; button "Browse menu & preorder" / "Edit your preorder" → side sheet "Preorder at {venue}": menu sections with prices and "Show original", notice "Some items from your earlier order are no longer available, so we took them out.", "Note for the kitchen" ("Allergies, timing, who it's for…"), "Phone or Zalo (optional)", "{n} items" / "Your order is empty", total, "Place preorder" / "Update preorder", "Pay at the venue – nothing is charged online.", "Cancel preorder"; link "See the full menu". Results arrive as F13 notices | `C/menu/event-preorder-card.tsx:15-108`; `C/menu/preorder-panel.tsx:85-190`; `P:1982-1993` | GOING; not ended; venue has preorders on and a menu; not a members-only community event | no | HOW | secondary |
| F77 | More at venue | Card: pin, "More at {Venue}" (→ `/venues/{slug}`); up to 3 upcoming events (48 px thumbnail, title, "Dec 9 · {venue}"), "Show original"; "All events at this venue →" | `E/more-at-venue.tsx:25-123`; `P:1996-2006` | Venue has other upcoming events, and F74 is not shown | both (Dec 9, Dec 16, Dec 23) | NEXT | useful |
| F78 | Activity source footer | "Source: {hostname} ↗", "Last confirmed: {date}" | `E/activity-source-footer.tsx:4-32`; `P:1867-1873` | Activity Graph with an https source URL | no | WHO | useful |
| F79 | Curator and listing requests | Dalat.app AI credit, claim, correct or request removal | `E/event-attribution.tsx` | Unknown host on discovered listings. Corrections available on all imported events | no | WHO | useful |

### After the event

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F80 | "This event has ended" | One muted line where the RSVP control was | `E/event-feedback.tsx:72-78`; `E/rsvp-button.tsx:498-512` | Past; ANON, IN, INT | no | WHAT | critical |
| F81 | Feedback form | "How was the event?" 🎉 Amazing · 😊 Good · 😐 Okay · 😕 Not great → "Any thoughts to share? (optional)", "Submit feedback"; "I didn't go"; then "Thanks for your feedback!" / "Got it, thanks for letting us know." | `E/event-feedback.tsx:126-196` | Past; viewer was going or waitlisted | no | NEXT | secondary |
| F82 | Feedback badge | "🎉 {n}% positive ({count} reviews)" (👍 from 60%, 😐 below), inside the join card | `E/event-feedback.tsx:200-217`; `P:1458-1465` | Any event with at least 1 feedback | no | WHY | useful |
| F83 | Moments showcase | "Moments", photo / video counts, "View all moments ›"; up to 4 tiles ("+N" on the last) → album. Empty: "No moments yet", "Be the first to share a moment from this event!", "Add moment". With moments: "Add your photos". Text-only moments show their (translated) text with the original-text control; video tiles carry a play badge; with exactly 3 moments the fourth slot is "+N" or, for viewers who may post, an "Add moment" tile; the count fallback "{n} moment(s)" is hardcoded English | `C/moments/past-event-moments-showcase.tsx:59-99, 116-300`; `P:1641-1646` (hero), `1780-1787` | Past. Hidden when empty and the viewer may not post | no | NEXT | critical |
| F84 | Recap "How it went" | `#recap`: "How it went"; "{n} went" · "{n} moments" · "{n}% loved it" (10+ feedback); AI story; "Show original"; "Explore the event moments"; "Created automatically from shared photos and recordings. AI may make mistakes." Pending: spinner + "A recap will appear automatically once the photos and recordings have been analyzed.", and the card refreshes the page every 60 s while the tab is visible. The story renders as Markdown (headings, lists, links) | `E/event-recap-card.tsx:22-110` (refresh `:33-39`, Markdown `:78-83`); `P:1649-1665`, `1790-1806` | Past; published; not secret-address; not members-only; a story or at least 1 moment | no | NEXT | useful |

### Organizer and staff tools

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F85 | Invite guests | Icon button (person+) → dialog "Invite Guests": "Share via" (Share, Copy link, WhatsApp, Zalo), field "Email or @username" (member search, pasted lists), chips, "Send {n} invite(s)", sending animation, results, "Invites sent!"; errors "Daily limit reached. You can send {n} more invites today.", "Couldn't search people right now.", "Please add at least one person to invite", "You don't have permission to send invites", "Failed to send invitations. Please try again.". The shared link is `{origin}/events/{slug}` (locale dropped) | `E/invite-modal.tsx:64-697` (link `:98`; errors `:157, 314, 357-361`); `P:1571-1578` | MGR; upcoming or live | organizer | TOOL | organizer-only |
| F86 | Audience blast | Inside F85: "@everyone" / "@{tag}" with "{count} people"; "Add a personal note" ("Why should they come? (optional)"); result "Everyone here was already invited or reached recently" when nothing was queued | `E/invite-modal.tsx:103-130`, `510-532`, `633-646`, `371` | ADMIN; upcoming only | organizer (admin) | TOOL | organizer-only |
| F87 | Add who was there | Same button on a past event: "Search by name or @username", "Add {n} attendee(s)", "Guest list updated!"; error "Only people with a ĐàLạt.app account can be added — search by name or @username" | `E/invite-modal.tsx:320-323`, `443-452` | MGR sees it; works for CREATOR and ADMIN; past | no | TOOL | organizer-only |
| F88 | Event settings dialog | Gear (aria "Event Settings") → dialog; every control saves itself ("Saving..." → "Saved!") | `E/event-settings-sheet.tsx:32-74`; `E/event-settings-form.tsx:223-238`; `P:1579-1588` | MGR | organizer | TOOL | organizer-only |
| F89 | Settings: Duration | "Duration": "2 hours", "4 hours", "6 hours", "All day", "Multi-day" (+ days), and "Custom" when the stored length matches no preset. Sets the public end time and the moment the page turns "past" | `E/event-settings-form.tsx:240-333` ("Custom" `:255`) | MGR | organizer | TOOL | organizer-only |
| F90 | Settings: Moments rules | "Enable Moments"; "Who can post?" Anyone / RSVPed only / Confirmed only; "Require Approval"; "View moderation queue" + "{n} pending" → `/moderation` (the link shows only while "Enable Moments" and "Require Approval" are both on) | `E/event-settings-form.tsx:335-492` (link gate `:472`) | MGR (queue page: CREATOR only) | organizer | TOOL | organizer-only |
| F91 | Settings: RSVP Questions | "RSVP Questions" / "Ask guests questions when they RSVP" → `/questionnaire` | `E/event-settings-form.tsx:494-511` | MGR (builder page: CREATOR only) | organizer | TOOL | organizer-only |
| F92 | Settings: Regenerate Translations | "Regenerate Translations" / "Re-translate title and description to all 12 languages" → "Translations Regenerated!" | `E/event-settings-form.tsx:513-571` | MGR | organizer | TOOL | organizer-only |
| F93 | Options menu and Edit event | "…" (sr "Event options"); "Edit event" → `/events/{slug}/edit` (full form, "Plan games") | `E/event-actions.tsx:22-135`; `P:1589-1593` | MGR | organizer | TOOL | organizer-only |
| F94 | Menu: Check in (door list) | "Check in" → `/events/{slug}/checkin`: search, "Check in", "Undo check-in", "Mark no-show" | `E/event-actions.tsx:105-108`; `R/checkin/page.tsx` | MGR sees it; page opens for CREATOR and ADMIN (venue editor: 404) | organizer | TOOL | organizer-only |
| F95 | Menu: Manage series | "Manage series" → `/series/{slug}/edit` | `E/event-actions.tsx:113-118` | MGR; series occurrence | organizer | TOOL | organizer-only |
| F96 | Menu: Create similar event | "Create similar event" → `/events/new?copyFrom={id}` | `E/event-actions.tsx:120-123` | MGR | organizer | TOOL | organizer-only |
| F97 | Menu: Delete event | "Delete event" → inline "Delete?" "Yes" / "No" → "Deleting..." → home | `E/event-actions.tsx:47-94`, `125-131` | MGR | organizer | TOOL | organizer-only |
| F98 | Staff desk entry | Tinted card: "Staff desk", "Arrivals · Orders · Team", arrow → `/events/{slug}/host`. Appears after page load | `C/arrival/staff-desk-entry.tsx:11-40`; `P:1598` | `arrival_enabled`; signed-in viewer with welcome, order or manage permission | no | TOOL | organizer-only |
| F99 | Promo manager tools | Above the gallery: tag "From series", "Upload New"; on series events only, "Pick from Past Events" (scope "This event only" / "This and future events" / "All events in series", "Import Selected"); × delete on each tile, visible on hover only and so unreachable on a touch screen; empty box "No promotional media yet" | `E/promo-media-section.tsx:81, 264-301`, `359-384`, `441`, `566`, `641-793` | MGR (the picker: series occurrences only) | organizer | TOOL | organizer-only |
| F100 | Vibe curator | "Curate" → "Pick your vibe moments" (up to 6, "{n}/6 selected", "Save picks") | `E/promo-media-section.tsx:394-407`, `795-911` | MGR; series occurrence; F62 showing | no | TOOL | organizer-only |
| F101 | Reconfirmation strip | Dashed card: "{confirmed}/{total} confirmed", "View reconfirmation", progress bar → `/events/{slug}/reconfirmation` | `E/reconfirmation-badge.tsx:12-52`; `P:1850-1856` | MGR; not past; at least 1 going | organizer ("0/11 confirmed") | TOOL | organizer-only |
| F102 | Comment moderation | "Delete" on other people's comments | `C/comments/comment-item.tsx:123`, `247-279` | CREATOR only | no (no comments yet) | TOOL | organizer-only |
| F103 | Manager passes | Managers comment without an RSVP and get F45 without an RSVP; the creator can always post moments | `event-comments-section.tsx:57-59`; `lib/events/participation-visibility.ts:12`; `P:907-908` | MGR / CREATOR | organizer | TOOL | organizer-only |

### Invisible and system

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F104 | Page metadata | Title `{title} \| ĐàLạt.app` (fallbacks "Event", "Event not found"). The title is visible: it is the only bar that stays on screen in Zalo's in-app browser, cut to "Bonfire Night + Language Exchan…". Description: the recap once one is published; else the first 120 characters + "... — Đà Lạt, Vietnam" (no suffix when the first 130 characters already mention Đà Lạt; "{title} · {date} · at {venue} · in Đà Lạt, Vietnam" when the description has 30 characters or fewer). Keywords: title, venue, "{venue} Đà Lạt" and stock Đà Lạt phrases. Open Graph title, description, URL, site name, type website; Twitter large-image card (both titles without the site suffix). Canonical; hreflang for ready locales; robots index for ready locales, noindex for unready ones | `P:124-297`; `lib/seo/dalat-keywords.ts:176-213, 352-382` | Always | both (title bar visible in the owner's screenshots 1 to 4) | WHAT | useful |
| F105 | Link-preview image | 1200 x 630: poster cropped to fill, dark gradient, title, "{date} · {time} · {venue}", "ĐàLạt.app" tag. Without a poster: cover moment, else a navy card | `R/og-image/route.tsx:25-300` | Whenever the link is shared (the Zalo preview) | both | WHAT | critical |
| F106 | Structured data: event | JSON-LD Event (dates, status, place, organizer, offers with price, series; image as an ImageObject with the stored alt and description when present; when a capacity is set: availability SoldOut / InStock on the offers, maximumAttendeeCapacity and remainingAttendeeCapacity computed from the going count, public to signed-out visitors and crawlers) + BreadcrumbList | `lib/structured-data.tsx:86-285` (capacity `:134-148, 274-278`; image `:224-236`); `P:1194-1214`, `1503-1506` | Always | both | WHAT | system |
| F107 | Structured data: recap and materials | Article `#recap`; audio, video, image and document objects | `P:1507-1549`; `E/event-materials-structured-data.tsx` | Past with a published recap; has materials | no | NEXT | system |
| F108 | Translation auto-refresh | Checks every 5 s (up to 36 times) and refreshes when the localized title or description arrives | `E/event-translation-refresh.tsx`; `P:1496-1501` | Always | both | WHAT | system |
| F109 | Old-slug redirect | Permanent redirect to the current slug, query parameters kept | `P:1032-1048` | Renamed events | no | TOOL | system |
| F110 | Locale routing | English at the root URL, others at `/{locale}/…`; a Vietnamese-language phone is redirected to `/vi/…` (measured) | `app/[locale]/layout.tsx:97-103` | Always | both | HOW | system |
| F111 | Deep links and anchors | Handled: `?rsvpStatus=going` (F42); `?rsvpStatus=interested` together with `?communityStatus=joined` (community celebration); `?resumeRsvp=1`; `?communityStatus=`; `?fromCommunity=`; `?confirm=`; `?cancel=`; `#attendees`, `#recap`, `#preorder`, `#practice`, `#ticket=`. Sent but not handled: `?comment={id}` and `?thread={id}` from the comment, reply and thread notifications (in-app and push). No code reads them and the comments block has no id, so the member lands at the top of the page. Also unhandled: `?rsvpStatus=interested` alone and `?rsvpStatus=waitlist` after sign-in, which stay in the URL. Heading ids present but never linked: `event-game-plan`, `recap-heading` | `E/rsvp-button.tsx:421-438`; `E/community-rsvp.tsx:15-22`; `app/auth/continue/route.ts:57-59`; `lib/notifications/templates.ts:901, 950, 977`; `P:1158-1165`, `1493` | As linked from notifications and sign-in | both | HOW | system |
| F112 | RSVP side effects | Confirmation and reminders (7 days, 24 h, 2 h, +15 min, feedback request), organizer notified, waitlist promotion, loyalty points | `E/rsvp-button.tsx:259-263`, `302-316`, `344-351`; `app/api/notifications/` | On RSVP changes | both, after joining | NEXT | system |
| F113 | No-floating rule | On event routes everything tagged as floating chrome (the header, F01, F02, F11, F12, F15) and the default toaster (F13) sit in the page flow; the upload button is hidden; nothing is sticky at rest. One exception by design: upload status toasts keep floating (F137). Side effect: F12's "More" sheet dims only the nav row (section 9, item 36) | `R/layout.tsx:1-7`; `R/event-page.css:2-62` | Always | both | TOOL | system |
| F114 | Loading skeleton | 16:9 image, title, 3 text lines, 5 avatar circles, RSVP card, organizer card | `R/loading.tsx:4-83` | While the route loads | both | — | system |
| F115 | Not found | Generic 404 (no event-specific page) for unknown slugs and for drafts, cancelled and members-only events the viewer may not see | `P:1028-1030`; `app/[locale]/not-found.tsx` | See section 4 | no | — | system |
| F116 | Single sign-on probe and account sync | Signed out, first visit in the browser session: the page asks `/api/deovia/status` and, when enabled and the visitor has not tapped or typed, reloads through `/auth/deovia/start?next=…`, which leaves dalat.app for ezviet.org and comes back (measured once: status at 2.3 s, start at 2.7 s, ezviet.org at 3.2 s, the event page again at 3.6 s; no delay is coded). Skipped on the hardcoded language-exchange slugs and after an explicit sign-out. Signed in: one silent `POST /api/deovia/sync` per browser session, no reload | `C/deovia/AccountBridge.tsx:9-38`; `lib/deovia/policy.ts:3` | ANON without the probe marker; signed in, once per session | both (variant: reload signed out, silent sync signed in) | — | system |
| F117 | Background behaviours | Push-permission dialog 1.5 s after load (signed in, once); heartbeat every 60 s (signed in); Chrome prerender of event links; web-vitals logging; haptics on tag, share, nav and comment taps; scroll position restored on Back / Forward; on iPhone and iPad a 1 px scroll nudge after the keyboard closes or a video leaves fullscreen; the app icon badge is cleared whenever the page becomes visible. Live refresh and the app-update reload have their own rows (F139, F140) | `C/notification-prompt.tsx:15-53`; `C/heartbeat.tsx`; `app/[locale]/layout.tsx:39-55`; `lib/contexts/scroll-restoration-context.tsx:38-60`; `C/ios-viewport-anchor.tsx:23-113`; `C/badge-clearer.tsx:9-34` | As stated | both (variant) | — | system |
| F138 | Error screens | A crash, or a refresh cut off mid-stream, replaces the event content (header and footer stay) with a centred spinner while the page retries by itself, then a warning icon, "Sorry, something went wrong.", "An unexpected error occurred. Please try refreshing the page.", buttons "Try again" and "Refresh page". Failures above the layout get a full-screen version: spinner, one soft retry, one reload, then the same labels | `C/error-boundary.tsx:45-185`; `app/[locale]/layout.tsx:164-166`; `app/error.tsx:15-17`; `app/global-error.tsx`; `C/errors/root-error-screen.tsx:29-105` | Any viewer; a render error, a connection lost during navigation or refresh, or a tab older than the current build | both, on failure | — | system |
| F139 | Live refresh | The open page re-fetches itself without a reload. Checked every 60 s while the tab is visible, on return to the tab or the installed app, when the connection returns, on back / forward-cache restore, 1 s after an installed-app launch, and when a moment upload finishes. A re-fetch happens only when the server holds a newer copy, or at most every 5 minutes on routes rendered per request. Counts change, and at the end time the page flips from the upcoming layout to the past layout (F25 moves, F83 and F84 appear) while someone is reading it | `C/app-freshness-handler.tsx:8-11, 24-35, 85-193`; `app/[locale]/layout.tsx:158` | Any viewer, tab visible. Not on edit, check-in, moderation and similar sub-pages | both | — | system |
| F140 | App-update reload | When a new app version's service worker takes over, the page does a full reload. Update check every 5 minutes and on return to the tab. Never on a first visit; held back while a moment upload runs | `C/sw-update-handler.tsx:13-104`; `app/[locale]/layout.tsx:157` | Returning visitors who already have the service worker, after a deploy | both, cond. | — | system |
| F141 | Late-loading interface text | Only the "core" message sets ship with the page. The sets for invite, celebration, comments, attendees, calendar, event actions, tags, feedback, promo, questionnaire, event settings, people, recap and preorder load after first paint; until then client components print the raw key. Verified for F17: the server HTML carries `title="invite.share"` and the hydrated page shows "Share". Crawlers and link-preview bots read the raw keys | `C/progressive-intl-provider.tsx:78-123`; `lib/i18n/client-namespaces.ts:6-31`; `lib/i18n/route-message-islands.ts:111-143` | Every first load; visible for a moment on slow phones | both | — | system |

Rows F138 to F141 were added by the December 2026 audit (see the Audit log).

### Built but not mounted

Code that exists and is not rendered on the event page today. Decisions are listed in section 6.

| ID | Feature | Sees and can do (real labels) | Component | Shown when (viewer; event) | Specimen | Q | Priority |
|---|---|---|---|---|---|---|---|
| F118 | Floating RSVP bar | Sticky bar: status text + one action ("Sign in to join" / "I'm going" / "Cancel RSVP" / "Choose your drink"); hides while F25 is on screen | `E/floating-rsvp-bar.tsx` (tests only); leftover `RsvpCardObserver` at `P:1418` | Never | no | HOW | useful |
| F119 | Live / Ended badge | Red pulsing "Live", grey "Ended" | `E/event-lifecycle-badge.tsx` (no importer) | Never | no | WHAT | useful |
| F120 | Recurrence label | "Weekly on Tuesday" | `E/series-badge.tsx` (cards only); `rrule` fetched at `P:334` | Never | no | WHAT | useful |
| F121 | Series RSVP | Dialog: "Just this event" / "RSVP to all future events" / "Add series to calendar" | `E/series-rsvp-modal.tsx` (no importer); `POST /api/series/{slug}/rsvp` | Never | no | HOW | secondary |
| F122 | Add entire series to calendar | Extra item in F46's menu | `E/add-to-calendar.tsx:166-179`; `seriesSlug` not passed at `P:1469-1484` | Never | no | HOW | secondary |
| F123 | Friends going | Avatar stack + "{name} + N others you follow"; followed people first and highlighted in F66 | `E/friends-attending.tsx` (cards only); `E/attendee-list.tsx:17, 66-72` (`followedUserIds` not passed) | Never | no | WHO | useful |
| F124 | Meet people at this event | Opt-in "Share my Meet People profile here" and a People section among going guests | `C/people/event-people.tsx`, `event-people-toggle.tsx` (removed from the page 2026-11-01) | Never | no | WHO | secondary |
| F125 | Plus-ones | "Bring a friend" input; chips already render "+N" | strings `plusOnes.*`; `E/rsvp-button.tsx:231` always sends 0 | Never | no | HOW | secondary |
| F126 | Watch Live / Go Live | Pulsing "Watch Live" + viewer count; "Go Live" for the creator. Routes `/live` and `/live/broadcast` work | `C/streaming/WatchLiveButton.tsx`, `GoLiveModal.tsx` (no importer) | Never | no | WHAT | secondary |
| F127 | Poker table clock | `/events/{slug}/table`: full-screen blind clock | `R/table/page.tsx` (no link anywhere) | Never | no | TOOL | organizer-only |
| F128 | Comment social proof | "Join {names} + N others" and the comment count in F70 / F71 | `event-comments-section.tsx:24-30` (props not passed at `P:1880-1887`) | Never | no | WHO | secondary |
| F129 | Card-only social proof | "{went} went · {photos} photos last time", "Popular", "(Full)", "{count} spots" | `E/event-list-card.tsx:165-177`; `E/event-card.tsx:162, 328` | Event cards only | no | WHO | useful |
| F130 | "Interested" for signed-out visitors | The sign-up intent already accepts `eventAction: "interested"` | `E/rsvp-button.tsx:282-285`; one-button rule locked by `E/guest-join.test.tsx:21` | Never | no | HOW | useful |
| F131 | Invites by ordinary guests | API and quota allow any signed-in user (5 a day); the dialog is rendered for managers only | `M/20260414_001_open_invitations.sql`; `P:1569` | Never | no | WHO | secondary |
| F132 | Attach event to a community | "Add to a community", "Change community", "Pick a community" | `PATCH /api/events/{slug}/tribe` + strings; no component | Never | no | TOOL | organizer-only |
| F133 | Quick-facts attribution row | "Last confirmed" and "Official source" inside F56 | `E/activity-graph-quick-facts.tsx:546-571`; `showAttribution={false}` at `P:1813` | Never (F78 carries it) | no | WHO | secondary |
| F134 | Copy address | Copy-to-clipboard for the address | `E/copy-address.tsx` (not used on this page) | Never | no | HOW | useful |
| F135 | Questionnaire completion screen | "You're all set! / See you at the event!" | `C/questionnaire/QuestionnaireComplete.tsx`; the sheet closes on submit (`E/rsvp-button.tsx:441-444`) | Probably never seen | no | HOW | secondary |
| F142 | Signed-out hamburger menu | Menu button (aria "Open menu"), slide-out panel with "Blog" and "About", footer link "Built by goldenfocus.io" | `C/navigation/mobile-menu.tsx:15-126` (no importer) | Never | no | NEXT | secondary |

Row F142 was added by the December 2026 audit.

## 3. Viewer-state matrix

**Public base** (any viewer, when the event provides it): F01-F05, F09-F14, F16-F27, F29, F44, F47-F63, F72-F75, F77-F79, F82-F84, F104-F115, F117, F136, F138-F141. F64 and F83 are public when moments exist. F116 runs for every viewer, in two variants (below).

| Viewer | Adds to the base | Hidden | Variants |
|---|---|---|---|
| Anonymous | F08 "Sign in", F31, F32, F65, F116 (probe and reload); past: F71, F80 | F06, F07, F15, F28, F33-F38, F40, F41, F45, F46, F66-F70, F76, F81, F85-F103, F137 | F24 lock hint · F27 "RSVP to see meeting link" · F73 without the join button · F64 / F83 only when moments exist · F42 only after the sign-in round trip · F43 opens but cannot save (section 9, item 13) · F136 follows the phone's light or dark setting · F106 still gives capacity and remaining spots in the page source |
| Signed in, not going | F06, F07, F08 avatar, F28, F33, F34, F46, F66, F67, F70; past: F80; on tap F39, F40, F41, F42; during a moment upload F137 (true for every signed-in row) | F31, F65, F71, F35-F38, F45, F68, F69, F76, F81, F85-F103 | F73 with "Join Community" (public community) · F64 / F83 empty state when the host allows "Anyone" · without display name + username, F33 leads to the name step of F32 · F24, F27 locked · F116 is only a silent account sync, no reload (every signed-in row) · F136: the theme picked in Settings · "Interested" with F34 ticked opens the community variant of F42 at once |
| Going | As above, with F33, F34, F70 replaced by F35, F68, F69; plus F36, F43, F45, F76; past: F81 | F31, F65, F71, F33, F34, F37, F38, F70, F80, F85-F103 | F24 unlocked · F27 "Join meeting ↗" · may post moments under every host setting except "off" · the "…" comment menu (Delete, Mute thread) shows on the guest's own comments only · F13 can fire only from F76 |
| Interested or waitlist | Interested: F38 (keeps F34), F68, F69; past: F80. Waitlist: F37, F68, F69; past: F81 | F33, F35, F36, F45, F70, F76, F85-F103 | F24 and F27 stay locked · waitlist exists only on capacity events |
| Organizer or co-host (MGR: creator, venue editor) | Own RSVP state plus F85 (F87 when past), F88-F97 (F95 on series), F99, F100, F101, F103; F98 with arrival rights; F102 creator only | — | F68 and F45 without an RSVP · F24: host sees the address · F27 still "RSVP to see meeting link" unless going · venue editor is refused at `/checkin` (404), `/reconfirmation`, F87 (403) · in F99, "Pick from Past Events" only on series events and the tile delete × needs a hover · in F90, "View moderation queue" only while approval is on · F45 only until the page turns past |
| Admin or staff | Admin: everything MGR has on every event, plus F86. Superadmin impersonating: F15. Arrival staff: F98 only | Staff who are not managers: F85-F97, F99-F103 | Admin is refused at `/moderation`, `/questionnaire`, `/responses`, re-ping (403), `/live/broadcast` · moderators are not managers |

## 4. Event states

| State | Decided by | What appears, disappears or changes |
|---|---|---|
| Draft | `status = 'draft'` (imports, spam check; hand-made events start published) | F115 for everyone except creator, admin, venue editor. They see the normal page with no draft badge or publish button; F44 hidden; no F84; browser title "Event not found" (F104); no F105; RSVP fails with raw `event_not_published` (F39) |
| Upcoming | `isPast` false (`P:1183-1191`) | Baseline. F25 under F23; RSVP by viewer (F31 / F33 / F35 / F37 / F38); F46, F64, F76, F101 available; no F80, F81, F83, F84 |
| Live now, starting soon | No such state in the page | Identical to upcoming until `ends_at` (or start + 4 h). F45 from 6 h before start on arrival events. No "Live", "Tonight" or countdown (F119 unmounted); no link to `/live` (F126). The specimen, tonight, renders like an event weeks away |
| Turns past while open | F139 re-fetches after `ends_at` (or start + 4 h); F84 refreshes every 60 s while its recap is pending | No reload: the layout flips from upcoming to past under the reader. F25 leaves the top for the sidebar, the RSVP control becomes F80 or F81, F46, F45, F64, F76 and F101 vanish, F83 and F84 appear; with moments the page reorders around F83 |
| Past, no moments | `isPast`, zero moments | F25 moves to the sidebar (after F68 / F71 on a phone); RSVP becomes F80 or F81; F28 says "went", F66 "Who went ({n})"; F83 empty state and F84 after the poster; F71 appears for ANON; F85 becomes F87; F46, F45, F64, F76, F101 disappear; F107 Article and recap meta description when published |
| Past with moments | `isPast && momentsPreview.length > 0` (`P:1604`) | New order: F19, F21, F20 (under the title), F22, F23, F47, F83 as hero, F84, F50 (no F53 fallback), F48, F49; rest as past |
| Cancelled | `status = 'cancelled'`, or `exception_type = 'cancelled'` on an occurrence | F115 for the public; managers see the normal page, no banner, RSVP buttons still render. F106 says EventCancelled and drops offers. A published occurrence flagged cancelled looks normal |
| Time TBA | `startTimeMode() = "tbd"` (`lib/events/schedule-time-display.ts:61-75`) | F26 shows "TBD", no end time; F104 / F105 "· TBD"; F106 date without time; F56 "When: … · TBD". F17 and F46 still use the stored 23:59 |
| Date only, multi-day | `time_precision = "date_only"`; `spansMultipleDays` | Date only: F26 has no clock line. Multi-day: F26 shows "Starts" and "Ends" blocks |
| Secret address | `has_private_details` | F23 shows only the public label, no map link; F24; venue is nulled so no F75, F76, F77; never F84; the private address reaches F42 and F46 only for authorized viewers |
| Online | `is_online` | F27 appears; F23 loses the map link; meeting link never in F106 |
| No precise map data | No usable coordinates; venue geocoded to street level only (`geocode_source = "osm_street"`); no map URL | F23 opens a map, place or search link labelled "View on map" instead of directions; with nothing to link it is plain text. An event-specific meeting pin wins over the venue's pin |
| No image | `image_url` null | F53 for hand-made events (not in the past-with-moments layout); nothing for Activity Graph (a publication blocker per `AGENTS.md`); F105 falls back to a moment, then a navy card |
| Video cover | `image_url` is a video | F52 replaces F50; no F51 |
| Single promo item | Exactly one promo item | F58 becomes one column capped at 24rem; F59 shows text labels instead of icons |
| Series occurrence | `series_id` | F20; F95; F23 may use the series venue; F58 may be inherited ("From series" in F99); F62 and F100 draw on the last 3 occurrences; `superEvent` in F106. Not shown: F120, F121, F122, next dates (only by chance in F77) |
| Capacity and waitlist | `capacity` set; full when `going_spots >= capacity` | Signed in: F28 "{going}/{capacity} going" and "{n} on waitlist"; F33 / F38 primary becomes "Join waitlist"; F37; "Waitlist ({n})" in F67. ANON: nothing visible, same F31 label when full; the page source still says SoldOut / InStock and gives the remaining capacity (F106) |
| Ticketed or paid | `price_type`, `ticket_tiers` | Nothing visible. F106 offers only (free → price 0 VND). "Price: Unknown" in F56 for Lâm Viên TBD notices |
| Questionnaire | Enabled with at least one question | F40 opens before the RSVP is saved; after sign-in `?resumeRsvp=1` reopens it; "Interested" is not gated; organizer side F91 |
| Arrival and check-in | `arrival_enabled` | F98; F41 before the RSVP; redirect to `/prepare` instead of F42; F36; F45 from 6 h before start until the page turns past; F18 for the one hardcoded series |
| Tribe or community event | `tribe_id`; `tribe_visibility` | F73; F34; F30; the community variant of F42. Members-only: F115 for non-members; no F84, F76, F98; venue editors lose edit rights |
| Activity Graph sourced | `source_platform = "activity-graph"` | F48 clamps at 8 lines; F54; F56; F78; AI alt prefix on F50; F72 only with an organizer record; no F53. Visual truth rules in `AGENTS.md` apply; a hero stored under `/activity-art/` still takes F50's uncropped fact-art branch, which those rules ban |
| WhatsApp sourced | `source_platform = "whatsapp"` | Primary link hidden in F29; F79; F72 fallback suppressed |
| Scout or review import | `source_platform` scout / canary | No page branch; F72 fallback suppressed; no source credit |
| Festival-linked | `festival_events` rows | Nothing: the word "festival" does not occur in `P` |
| Sponsored tier, sponsors | `sponsor_tier > 0`; `event_sponsors` | F55; F57 |
| Translated | Locale differs and translations exist | F21, F47; "Show original" inside F74, F77, F84, F76; "See original" / "See translation" in F68; translated text moments in F64 and F83. Not translated: organizer link names in F29, relative times in F68, and the strings in section 9, item 11 |

## 5. Sub-routes reachable from the page

| Route | Linked from | Who | What it is |
|---|---|---|---|
| `/events/{slug}/moments` (`?view=cinema`) | F64, F83, F84, F59, F137 | all | Album: filter, "Download all", "Select", "Listen as playlist", "Cinema" slideshow |
| `/events/{slug}/moments/{momentId}` | F59, F61 ("Share" and "Moments" on a photo imported from a moment: all 8 visible tiles on the specimen) | all | One moment: media, author, reactions, comments. Redirects to the URL of the event the moment belongs to (the specimen's photos land under `/events/bonfire-night-20261128/…`); its page title names the photographer, signed out too. The older `/moments/{id}` only redirects to this route and is not linked from the page |
| `/moments/new` (`/moments/pro-upload` redirects here) | F64, F83, F137 ("Open upload queue") | per F90 | Upload a moment |
| `/playlist` (`?track=`, `?karaoke=theater` / `hero`) | F22, F11 | all | Player and track list |
| `/karaoke/{trackId}`, `/lyrics/{trackId}`, `/download/{trackId}` | `/playlist` | all | Karaoke, lyrics, download |
| `/prepare` | F36; automatic after "I'm going" on arrival events | going | Languages and drink reservation |
| `/arrive` (`?door={key}`) | F45; door QR from `/host` | anyone, no account needed | Guest check-in and receipt |
| `/play` (`#ticket=`) | Staff ticket links | public | Practice table cards |
| `/host` | F98 | event team | Staff desk: Check-in, Tables, Orders, EZViet, Team |
| `/checkin` | F94 | creator, admin | Door list |
| `/edit` (`/settings` redirects here) | F93 | creator, admin, venue editor | Full event form, "Plan games", admin-only "Moments from a past event" picker (feeds F62) |
| `/reconfirmation` | F101 | creator, admin | Dashboard, "Re-ping {n} pending" (creator only) |
| `/moderation` | F90 | creator | Pending moments: "Approve" / "Reject" / "Remove" |
| `/questionnaire`, then `/responses` | F91 | creator | Question builder; responses, "Export CSV" |
| `/live`, `/live/broadcast` | nothing (F126) | public; creator | Stream viewer with chat; broadcaster |
| `/table` | nothing (F127) | public | Poker blind clock |
| `/og-image`, `/moments/og-image` | F105 | system | Share images |
| `/series/{slug}`; `/series/{slug}/edit` | F20; F95 | all; series editor | Series page with upcoming dates; series form |
| `/games/clue-duel?mode=&event=` | F44 | all | Game in an external frame; no link back to the event |
| `/events/tags/{tag}`, `/events/upcoming`, `/events/new?copyFrom=` | F49, F16, F96 | all; MGR | Tag list, event list, copy form |
| `/organizers/{slug}`, `/{username}` | F72, F74, F66, F67 | all | Organizer or member profile |
| `/communities/{slug}` | F73, F29, F42 (community variant shares it) | all | Community page |
| `/venues/{slug}`; `/venues/{slug}/menu`; `/{venueSlug}` | F77; F76; F75 (the unified slug route) | all | Venue page; menu; the venue page reached by its bare slug |
| `/auth/login?next=…`; `/auth/login` | F65, F71; F08 (no return path) | ANON | Sign in. F76's "Sign in to preorder" link exists in the code but cannot render here: the card is mounted for going guests only |
| `/@{username}`, `/settings/profile`, `/settings` (theme, F136), `/experiences`, `/news`, `/loyalty`, `/venues/manage`, `/staff`, `/admin`, `/organizer` | F08 avatar menu | signed in; role-gated items as in F08 | Account and site destinations. "Staff desk" goes straight to `/events/{slug}/host` when the member staffs exactly one event |
| Inbound: `/events/{slug}?comment={id}`, `?thread={id}` | Comment, reply and thread notifications (F07 bell and push) | signed-in members | The event page itself; the parameters are ignored (F111) |
| `/auth/continue?intent=` → `/auth/login?intent=` → `/onboarding/event-profile` | F31, F33, F38 (F32) | ANON; no public profile | Join round trip |
| `/invite/{token}` | Invitation messages sent by F85 | invitee, no account | "Going" / "Maybe" / "Can't go" |
| External | F23 Google Maps · F27 meeting · F29 organizer links · F54, F78 source · F57 sponsors · F79 WhatsApp · F42, F85 `wa.me` · F63 YouTube and the Google Docs PDF viewer (embedded) · F116 ezviet.org (automatic round trip in the same tab) | — | New tab unless noted |

## 6. Built but not mounted: decisions needed

| ID | Decision for the redesign |
|---|---|
| F118 | Bring back a persistent join action or keep "one page scroll"? Requires changing F113 on purpose |
| F119 | Show "Live" / "Ended" (and a "Tonight" state)? Today the page has only upcoming and past |
| F120, F121, F122 | How much of the series to show on an occurrence: cadence label, next dates, "RSVP to all future events", series calendar |
| F123 | Wire "people you follow" into the attendee area for signed-in viewers (no backend work) |
| F124 | Restore the opt-in Meet People share for going guests, or keep it off the page |
| F125 | Offer plus-ones at RSVP or retire the strings |
| F126, F127 | Give live streaming and the table clock an entry point, or leave them URL-only |
| F128 | Pass comment counts and recent commenters so invitations stop saying "Be the first" when comments exist |
| F129 | Reuse the homepage rules on the detail page: counts shown from 3 up (`lib/events/social-proof.ts:17`), "N went last time", "Full", spots left |
| F130 | Keep the single sign-in button for strangers (test-locked) or add "Interested" |
| F131 | Let ordinary guests invite by name, or keep share-only |
| F132 | Add a control to attach an event to a community |
| F133 | Keep the attribution in F78 only, or move it into F56 |
| F134 | Add copy-address next to the Maps link |
| F135 | Show the completion screen or delete it |
| F142 | Mount the signed-out menu (Blog, About) or delete it; the footer (F14) already carries both links |

Also unused and worth a line in any cleanup: `E/tag-badge.tsx` (no importer); `E/promo-manager.tsx` (edit form only); `E/immersive-image.tsx` and `E/lazy-video-cover.tsx` (cards only); post-creation celebration (create form only); `profiles.discoverable` and `tribe_members.show_on_profile` (no setting found); `C/theme-toggle.tsx` (no importer: the theme choice lives in Settings). String sets in `messages/en.json` with no component: `recap.generate` / `publish` / `draftNotice` ("Draft — only moderators can see this"), `translations.autoTranslatedFrom` / `reviewedFrom` / `mayContainErrors`, `events.sponsored` ("Featured"), `events.moreInfo`, `events.eventFlyer`, `events.visitSponsor`.

## 7. Data present but never shown

| Data | Where it is | On the page today |
|---|---|---|
| Price and ticket tiers (`price_type`, `ticket_tiers`) | Event form; F106 | Never. The specimen's "free" is only in the clamped description, on the poster and in JSON-LD |
| Recurrence rule (`event_series.rrule`) | Fetched at `P:334` | Never |
| Next dates of the series | Series page | Only by chance in F77 |
| Going, interested and waitlist counts for signed-out visitors | Fetched for everyone (`P:1107`); `"goingSpots":11` in the signed-out HTML | Hidden by `P:1386` |
| Capacity, spots left, "Full" | `events.capacity`; `spotsText` at `P:1178` | On the page: signed in only, as a fraction; never "full" or "spots left". In the page source, for everyone including crawlers: availability SoldOut / InStock, maximum and remaining capacity (F106; `lib/structured-data.tsx:134-148, 274-278`) |
| Event status (draft, cancelled, rescheduled), `exception_type` | `events.status` | F106 only |
| Poster options (`title_position`, `image_fit`, `focal_point`) | Flyer builder; cards | Ignored by F50 |
| Poster text | Inside the image; `events.image_alt` when the flyer or AI image flow stored one | Not shown as text. The alt is `image_alt` (translated) when present, else the title (`P:1124, 1765`) |
| Poster description (`events.image_description`, translated into the 12 locales) | Fetched and translated at `P:997-1008`, `1125-1126`; `lib/translations/registry.ts:99` | Never on the page; only in the JSON-LD ImageObject (`P:1198-1201`; `lib/structured-data.tsx:224-236`) |
| Promo `title`, `caption`, source event and date | `promo_media` | Only scanned for "AI-generated"; photos from Nov 28 carry no label |
| "N went last time" (`last_occurrence_went`) | Cards | Never (null for the specimen) |
| Festival link | `festival_events` | Never |
| Meaning of the sponsored tier | `sponsor_tier` | Ring without a label (F55) |
| Organizer bio, earlier events, follower counts; the organizer record's description, website, Facebook, Instagram, Zalo, contact email and phone, organizer type and verified flag | Profile page (`get_profile_events`); `organizers(*)` fetched for every event at `P:334` (`lib/types/index.ts:225-245`) | F72 shows name and image only. The verified check appears only in F74's header (`E/more-from-organizer.tsx:75-77`) |
| Time zone (`events.timezone`) | `lib/types/index.ts:583` | Never stated. F26 always formats in Đà Lạt time with no zone label (`lib/events/event-date-range.ts:22-37`); only F56 reads the field (`P:1817`). A visitor opening the link from another time zone gets no hint |
| Venue page link from the location | `venue` prop passed at `P:1273` | Ignored by `E/event-location.tsx:6`; F23 links to Google Maps only |
| A guest's own reconfirmation state | `rsvps.confirmed_at` | Never; guests confirm only through reminder links (F43) |
| Meeting link for the host | `online_link` | Hidden unless the host RSVPs going |
| Reservation and public-access facts | `reservation_requirement`, `public_access` | Activity Graph events only (F56) |
| Loyalty points for RSVP | `awardPoints` | Silent |
| Member since, Meet People profile, communities per attendee | `profiles.created_at`, `people_profiles`, `get_user_public_tribes` | Never on the event page; some are members-only by rule (see `people-privacy.md`) |

## 8. The bonfire specimen: ordered ID lists

English, phone, fresh landing, dark theme (F136: a phone set to light gets the light page; the ritual holds no capture of it). On `/vi` add F21 and F47 after the title and before the description.

**Signed out**
- In page flow, top to bottom (24): F03, F04, F05, F08, F09, F16, F17, F19, F20, F23, F25, F26, F29, F31, F44, F48, F50, F58, F59, F65, F72, F77, F12, F14.
- On tap or trigger (6): F32, F39, F42, F51, F60, F61.
- Conditional (6): F01, F02, F10, F21, F47, F138 (only after a failure).
- System and off-page (14): F104 (its title is the bar that stays visible in Zalo), F105 (the Zalo preview, seen before the page), F106, F108, F110, F111, F113, F114, F116, F117, F136, F139, F140, F141.

**Signed in and going (guest, not organizer)**
- In page flow, top to bottom (31): F03, F04, F05, F06, F07, F08, F09, F16, F17, F19, F20, F23, F25, F26, F28, F29, F35, F44, F46, F48, F50, F58, F59, F66, F67, F68, F72, F64, F77, F12, F14.
- On tap or trigger (6): F39, F42, F43, F51, F60, F61.
- Conditional (7): F01, F02, F10 (present in the owner's screenshot), F21, F47, F137 (only during a moment upload), F138 (only after a failure).
- System (15): F104, F105, F106, F108, F110, F111, F112, F113, F114, F116 (silent account sync only), F117, F136, F139, F140, F141.

**Extra in the owner's manager view:** F85, F86, F88-F97, F99, F101, F103 (F102 for the creator once comments exist).

**Either viewer, only when a notice fires:** F13. It has no source on the specimen (its sources are F76, absent here, and the God-mode exit error), so it was not observed.

Not on the specimen at all: F11, F15, F18, F22, F24, F27, F30, F33, F34, F36-F38, F40, F41, F45, F49, F52-F57, F62, F63, F69-F71, F73-F76, F78-F84, F87, F98, F100, F107, F109, F115, F118-F135, F142.

## 9. Known defects worth fixing during a redesign

1. **Poster buried.** Rendered after title, location, join card, description and tags; 939 px down a 664 px screen. `P:1754`.
2. **Count hidden from strangers by one page check** while the homepage card prints "11 going" for the same event. `P:1386`.
3. **Zalo join path breaks.** The login warning tells Zalo visitors to open Safari or Chrome; the join intent cookie stays in Zalo. `C/auth/in-app-browser-warning.tsx`; `app/auth/continue/route.ts:31`.
4. **Sign-in loses the event.** Header "Sign in" has no return path; login "← Back to events" goes home. `C/auth-button-client.tsx:23`.
5. **Silent reload for first-time visitors** about 3 s after load (measured; no delay is coded), through ezviet.org and back (F116). `C/deovia/AccountBridge.tsx:21-38`; `lib/deovia/policy.ts:3`.
6. **No cancelled, draft, live or "tonight" state** on the page. `P:1183-1191` is the only lifecycle switch.
7. **Price is never shown.** `lib/structured-data.tsx:141-176` is its only consumer.
8. **Series is an unlabeled icon;** the recurrence rule is fetched and unused. `P:1709-1719`, `P:334`.
9. **Gallery:** no heading, alt text "Promo", photos from another night unlabelled, 24 icon buttons for 8 photos, 36% of page height, lightbox has no swipe, tiles and the "+6" tile have no accessible name, and the manager's delete × shows on hover only (unreachable by touch). `E/promo-media-section.tsx:304-354`, `510`, `566`; `E/promo-media-actions.tsx:84-90`.
10. **AI-image disclosure is uneven.** Hero credit only for Activity Graph (`P:1055-1060`); related-event thumbnails show the AI series cover with `alt=""` (`E/more-at-venue.tsx:90-95`, `E/more-from-organizer.tsx:90-95`), against `AGENTS.md`.
11. **Hardcoded English** in a 12-locale product: "TBD" (`P:1327`), "View full flyer" (`E/event-media-display.tsx:69`), "Share event" (`E/event-share-button.tsx:66`), the whole F43 dialog (`E/confirm-attendance-handler.tsx:13-185`), "RSVP Questions" (`E/rsvp-button.tsx:482`), "Tap anywhere to close", "Promo", "Media not available", F15. Found by the audit: the bell and its popover (`C/notifications/notification-bell.tsx:177-214`); "Change language (currently …)" (`C/locale-picker.tsx:128`); "Language selection" (`C/global-footer.tsx:106`); "Loading" (`C/auth-button-client.tsx:19`); "Mute" / "Unmute" (`E/rsvp-celebration.tsx:351`); calendar labels "Event page" / "Location" (`E/add-to-calendar.tsx:65`); in comments "(sending...)", "Loading replies...", "Loading...", "Anonymous", "Someone" and English-only relative times (`C/comments/comment-item.tsx:126, 135, 235, 413`; `comment-list.tsx:143`; `event-comments-section.tsx:141`); in materials "Preview", "Open", "Download", "Document.pdf", "PDF" (`E/event-materials.tsx:325-386`); "moment" / "moments" (`C/moments/past-event-moments-showcase.tsx:170`); alts "Video thumbnail", "Moment thumbnail" (`C/moments/moments-preview.tsx:144, 175`), "YouTube video", "PDF Document" (`E/promo-media-section.tsx:517, 627`); "TBD" in F56 (`E/activity-graph-quick-facts.tsx:459`).
12. **Vietnamese date reads "Thứ Tư, tháng 12 2, 2026".** `lib/events/event-date-range.ts:29`.
13. **`?confirm=yes` while signed out** can show "You're confirmed!" with nothing saved. `E/confirm-attendance-handler.tsx:64-79` (production grant unverified).
14. **Two "going" numbers.** F28 counts spots including plus-ones (`P:1178-1180`); F66 counts visible rows (`E/attendee-list.tsx:78`). They can differ; do not label the gap.
15. **"Skip questions" abandons the RSVP.** `E/rsvp-button.tsx:446-448`.
16. **Primary colour is inconsistent.** Yellow on "Sign in to join" and "Check in", default on "I'm going". `E/rsvp-button.tsx:517`, `641-647`.
17. **Time-TBA leaks 23:59** into share text and calendar export. `E/event-share-button.tsx:28-36`; `E/add-to-calendar.tsx`.
18. **Past events on a phone:** date, "went" and feedback sit after comments. `P:1892`. The attendee gate keeps the present tense ("who's attending"). `P:1859`.
19. **Comment invitations:** "RSVP to join the conversation" is not a link; the text always says "Be the first" (F128); past comments are unreadable signed out. `C/comments/event-comments-section.tsx:62-105`.
20. **Link preview crops the 4:5 poster to 1.9:1** and its text has no date, place or price. `R/og-image/route.tsx:93-175`; `P:218-229`.
21. **Poster box ignores the image ratio:** letterboxed on phones unless 3:4, cropped to 16:9 on desktop. `E/event-media-display.tsx:68, 77`.
22. **Loading skeleton shows a different page** (image first, attendee circles). `R/loading.tsx:11-32`.
23. **Attendee over-fetch.** `select("*, profiles(*)")` goes to a client component; define a minimal attendee shape and exclude `is_ghost` profiles from any per-person display. `P:532`; `M/20260926_001_ghost_boost.sql`.
24. **Manager menu leads to refusals** for some managers (F94 for venue editors; `/moderation`, `/questionnaire` for admins). `R/checkin/page.tsx:41-53`; `R/moderation/page.tsx:43-46`.
25. **Four default durations:** past = start + 4 h (`P:1189`), calendar + 2 h (`E/add-to-calendar.tsx:42-44`), check-in and preorder + 6 h (`P:1303`; `C/menu/event-preorder-card.tsx:31`).
26. **Leftovers not to copy:** `RsvpCardObserver` (`P:1418`), the hardcoded slug test (`P:1599`), no attendee empty state (`E/attendee-list.tsx:63`), hosts cannot see their own meeting link (`P:1366`).
27. **Specimen content mismatch:** the poster says "DM to reserve and get the address" and "Limited spots"; the page shows the address and has no capacity.

Added by the audit (verified at `6938df1b`):

28. **Comment notifications land nowhere.** `?comment={id}` and `?thread={id}` are sent by three notification templates and read by no code; the comments block has no id and loads after paint, so the member arrives at the top of the page with the comment far below. `lib/notifications/templates.ts:901, 950, 977`; `C/comments/comments-section.tsx:330`.
29. **The page changes under the reader.** F139 (and F84 while a recap is pending) re-render the open page; at the end time the layout flips from upcoming to past. A design has to survive that switch without losing the reader's place. `C/app-freshness-handler.tsx:85-193`; `E/event-recap-card.tsx:33-39`.
30. **Raw message keys at first paint.** Late-loading message sets print `namespace.key` in the server HTML: the share button ships `title="invite.share"`. Crawlers and link-preview bots read that (F141). `C/progressive-intl-provider.tsx:121-123`; `lib/i18n/route-message-islands.ts:111-143`.
31. **Shared and exported links drop the locale,** and the calendar entry's labels are English. F17, F42, F85 share `{origin}/events/{slug}`; F46 writes `https://dalat.app/events/{slug}`. `E/event-share-button.tsx:26`; `E/rsvp-button.tsx:451-453`; `E/invite-modal.tsx:98`; `P:1483`; `E/add-to-calendar.tsx:65-66`.
32. **A community join made in-page reports at the very end of the event content,** far from the control that caused it; "Interested" celebrates the join, "I'm going" joins silently. `E/community-rsvp.tsx:24`; `E/rsvp-button.tsx:203-207, 242, 298`.
33. **Sign-in return leaves `?rsvpStatus=` in the URL** for "interested" (alone) and "waitlist": only "going", and "interested" with a community join, are handled. `app/auth/continue/route.ts:59`; `E/rsvp-button.tsx:430-438`; `E/community-rsvp.tsx:15-22`.
34. **Comments:** a failed post vanishes with no message; relative times are English only; author names are not profile links; an ordinary guest cannot mute someone else's thread, because the "…" menu shows only on one's own comments; there is no edit. `C/comments/comments-section.tsx:168-188, 368-390`; `C/comments/comment-item.tsx:122-137, 224, 247-281`.
35. **Attendee chips have no initials fallback** (8 of the specimen's 11 show the same person icon), and names are forced to uppercase by the Fog chip rule. `E/attendee-list.tsx:44-49`; `C/ui/user-avatar.tsx:44-45, 64-66`; `app/globals.css:701-704`.
36. **The "More" sheet dims only the nav row on event routes** (measured live by the second auditor: backdrop 390 x 64 px, sheet 390 x 305 px above it). The nav is static here but keeps `.fixed { contain: layout style }`, which makes it the containing block of its own `fixed inset-0` backdrop. `app/globals.css:941-942`; `C/navigation/mobile-bottom-nav.tsx:49-58, 71-75`.
37. **In-flow notices appear above the header,** at the very top of the document: off screen for anyone who has scrolled (F13). `app/[locale]/layout.tsx:138-149`; `R/event-page.css:33-41`.
38. **The breadcrumb's parent is unreadable on phones** ("Eve…", "Ev…", "E…"). `C/navigation/breadcrumbs.tsx:18-19`.
39. **The check-in window comment is wrong for this page:** the coded "2 h after the end" tail can never apply, because F45 also requires the page not to be past. `P:1301-1304, 1453`; `lib/events/participation-visibility.ts:12`.
40. **The fact-art branch is live code** although `AGENTS.md` bans fact-art as a hero. `E/event-media-display.tsx:29, 77`.
41. **Light and the seven named themes are undocumented:** every screenshot and capture is dark; the Fog skin defines colours for light and dark only (F136). `app/globals.css:553, 583`.
42. **Accessibility:** the header tabs and the bottom nav are both `nav aria-label="Primary"`; gallery tiles have no accessible name beyond the alt "Promo". `C/navigation/content-nav.tsx:24`; `C/navigation/mobile-bottom-nav.tsx:75`; `E/promo-media-section.tsx:502-512`.
43. **The questionnaire's default intro loses the host's name:** the code passes an empty organizer, so the fallback line reads "Help  prepare the perfect event". `C/questionnaire/QuestionnaireFlow.tsx:165`.
44. **The page source gives away what the page hides:** remaining capacity and sold-out status are public in the JSON-LD while signed-out visitors see no count at all. Decide once, for both. `lib/structured-data.tsx:134-148, 274-278`; `P:1386`.
45. **No time zone anywhere.** Dates and times are Đà Lạt time with no label; `events.timezone` is ignored outside F56. `lib/events/event-date-range.ts:22-37`.
46. **The footer's hidden English link points to `/en/events/…`,** which redirects to the root URL. `C/global-footer.tsx:106`; `live/shots/live-links.txt:46`.
47. **On `/vi`** (live check by the second auditor, not re-run): the organizer's link name ("November 28 Moments") and the time ("6:00 PM - 9:00 PM") read as in English, and "Share event" stays English.

## Appendix: where the reports disagreed, and what the code says

| Topic | Disagreement | Verified |
|---|---|---|
| Can signed-out callers read attendee rows? | `anatomy-render` and `anatomy-organizer`: yes, hiding is UI only. `anatomy-join` and `people-privacy`: no | No. `dating_private.can_view_activity` returns false without a session and backs the RESTRICTIVE policy `dating_rsvp_privacy` (`M/20261201010000_private_dating.sql:272-285`); no later migration drops it; `supabase/tests/dating-security.sql` asserts it. Only the count gate is UI-only |
| Poster position | 939 px (`anatomy-render`) vs about 866 px (`anatomy-media`) | 939 px, measured in a 664 px viewport. The 866 px figure came from a full-page capture where the 60vh cap does not apply |
| Feedback badge thresholds | "👍 from 60%" vs "🎉 from 80, 👍 from 60" | 🎉 ≥ 80, 👍 ≥ 60, else 😐 (`E/event-feedback.tsx`, `FeedbackBadge`) |
| Preorder card title | "Preorder food & drinks" vs "Preorder from the menu" | "Preorder food & drinks" (`messages/en.json:4178`); the other is a code comment |
| Who can open a draft | Unverified vs creator, admin, venue editor | Creator by `events_select_visible` (`M/20260130_001_tribes_v2.sql:286-290`); admin and venue-editor policies as cited in `anatomy-organizer` |
| Community join button | "public community" vs "signed-in non-members" | Both: signed in, not a member, and `access_type === "public"` (`C/tribes/tribe-chip.tsx:67`; `P:1954`) |
| Specimen guests with a photo | First inventory: "2 have a photo". Committed contract: "8 of 11 have no photo" | Both describe the same screen: 3 chips show an image (the host's default flower avatar and 2 uploaded photos), 8 show the generic person icon (owner's screenshot 8) |
| Check-in window (F45) | The row said "6 h before start to 2 h after end"; section 4 said it disappears when the event is past | Until the page turns past (`lib/events/participation-visibility.ts:12`; `P:1453`) |
| Shape of the series link (F20) | The code says round; the first inventory repeated it | A square with 3 px corners under Fog (`app/globals.css:696-698`; owner's screenshots 1 and 5) |
| How often the open page refreshes (F139) | Auditor 1: "about once a minute when the server copy is newer". Auditor 2: "checked every 60 s" | Checked every 60 s; re-fetched when a prerendered copy is newer, or at most every 5 minutes on routes rendered per request (`C/app-freshness-handler.tsx:8-11, 120-133`) |
| Single-moment route | First inventory: `/moments/{id}`. Auditor 2: `/events/{slug}/moments/{momentId}` | The second (`E/promo-media-actions.tsx:28`); `/moments/{id}` is a legacy redirect (`app/[locale]/moments/[id]/page.tsx`) |

## Unverified

- Production database state: every policy and grant above is read from migration files.
- Signed-in rendering: taken from the owner's screenshots and the code; no signed-in capture was made.
- Whether a going guest who is not the creator sees F64 on the specimen: it depends on the host's moments setting.
- Timings for F116 and the redirect for F110: one measured run each.
- Internals of the questionnaire, preorder sheet, user menu and search dialog: labels checked, not every line.
- Strings were checked in `messages/en.json`; other locales were not.
- Taken from the second auditor's read-only live run on 2026-12-01 and not re-run here: the light-theme background colour (F136), the request timings in F116, the 390 x 64 px backdrop in section 9 item 36, the `/vi` strings in item 47, the redirect of a per-photo moment link, and the order of the search filters in F05. Each agrees with the code as far as the code can show it.
- Which branch of F139 the event page takes (newer prerendered copy, or the 5-minute rule for per-request routes): the code decides from a response header. The route sets no `revalidate` and reads the viewer's session, so the 5-minute rule is expected; not measured.
- F141 was confirmed in the server HTML for one string (`invite.share`). The other late-loading sets follow the same mechanism and were not checked one by one; signed-in server HTML was not captured.
- Session memory holds one note (`feedback_redesign_process.md`, saved 2026-12-01): the owner's redesign process (design ritual before code, a reference site is inspiration only, every existing feature keeps a home). It agrees with `CONTEXT.md`. No fact in this file comes from it.

## Audit log

**2026-12-01.** Two auditors tried to prove the first version incomplete: auditor 1 from the code (every import and branch of the page, one level in), auditor 2 from the owner's screenshots and a read-only live run. Each finding was re-checked here against the code at `6938df1b`, and against the screenshots where the claim was visual, before anything was changed.

**Result.** 41 "missing" findings (27 + 14; six were the same thing found by both) and 20 "wrong" findings (13 + 7; two found by both), plus the smaller points in both auditors' notes. Every one was true in substance and has been applied. None was rejected outright; seven were corrected or resolved while being applied (see "Rejected or corrected" below). The first version was complete at the top level: every component the page renders had a row. The gaps were one level down: deep links, states, variants, automatic behaviours, stored data and site chrome.

### New rows

| ID | Row | From |
|---|---|---|
| F136 | Colour themes | Auditor 1 missing 26; auditor 2 missing 1 |
| F137 | Upload status toasts | Auditor 1 missing 7, wrong 3; auditor 2 missing 4, wrong 6 |
| F138 | Error screens | Auditor 1 missing 8; auditor 2 missing 5 |
| F139 | Live refresh | Auditor 1 missing 5; auditor 2 missing 2 |
| F140 | App-update reload | Auditor 1 missing 6; auditor 2 missing 3 |
| F141 | Late-loading interface text | Auditor 2 missing 6 |
| F142 | Signed-out hamburger menu (not mounted) | Auditor 2 missing 14 |

### Folded into existing rows and sections

| Finding | Applied to |
|---|---|
| Comment notification links `?comment=` / `?thread=` are sent and ignored | F111, F07, section 5 (inbound row), section 9 item 28 |
| `?rsvpStatus=interested` + `?communityStatus=joined`; other statuses left in the URL | F111, F42, section 9 item 33 |
| Community join result with no URL parameter, printed at the end of the event content | F30, F34, F42, section 9 item 32 |
| Location card has three behaviours | F23, section 4 ("No precise map data") |
| Fact-art hero branch | F50, section 4 (Activity Graph), section 9 item 40 |
| `image_alt`, `image_description` | F50, F106, section 7 (two rows) |
| Organizer record fields never shown; empty-circle fallback | F72, section 7 |
| Time zone never stated | F26, section 7, section 9 item 45 |
| Shared links drop the locale; calendar entry content | F17, F42, F46, F85, section 9 item 31 |
| Comment row states; no "Edit"; heading count; AI enhance only after typing | F68, F69, section 9 item 34 |
| Preorder flow and its notices | F76, F13 |
| Reconfirm dialog states | F43 |
| Materials content | F63 |
| Community chip join states and image fallback | F73 |
| Promo gallery: single item, status lines, hover-only delete, series-only picker, lightbox caption and fallback | F58, F59, F61, F99, section 4 ("Single promo item"), section 9 item 9 |
| Moments tile variants | F64, F83 |
| Recap refresh and Markdown | F84 |
| Celebration details | F42 |
| Join-flow error texts | F31, F39, F40, F41 |
| Metadata fields; title visible in Zalo | F104 (priority raised from system to useful) |
| Structured data exposes capacity | F106, section 7, section 4 (Capacity), section 9 item 44 |
| Organizer-tool details | F85, F86, F87, F89, F90 |
| Check-in window | F45, section 4, section 9 item 39 |
| Avatar size, no initials, uppercase names, photo count | F66, appendix, section 9 item 35 |
| Series link and "Vibes" icon are square under Fog | F20, F62, appendix |
| Breadcrumb parent truncated | F16, section 9 item 38 |
| What search, the bell and the avatar open | F05, F07, F08, section 5 |
| Bottom nav "People" switch; "More" backdrop | F09, F12, section 9 item 36 |
| Toasts land above the header | F13, section 9 item 37 |
| Scroll restoration, iOS nudge, badge clearing | F117 |
| Account sync when signed in; the ezviet.org hop | F116, sections 3 and 5 |
| Single-moment route; venue routes; unreachable "Sign in to preorder" | Section 5, F59, F75 |
| At most 20 link pills; link names untranslated | F29 |
| Signed-out comment invitation label | F71 |
| Unused strings; unmounted theme toggle | Section 6 |
| More hardcoded English | Section 9 item 11 |
| Stale commit in the header; the committed contract | Header |
| Memory store no longer empty | Unverified |

Found while verifying, not reported by either auditor: the questionnaire's fallback intro is rendered with an empty organizer name (F40, section 9 item 43), and the God-mode exit error is a second source of F13 notices (`C/user-menu.tsx:85`).

### Rejected or corrected

No finding was rejected outright. These seven were not taken as stated:

| Finding | What was wrong | What the file says instead |
|---|---|---|
| Auditor 1, upload toasts: evidence `event-page.css:40, 50, 60, 64` | Those lines do not hold the exclusion selectors | The selectors are at lines 33, 43, 53 and 57 (auditor 2 cited 33 and 43 correctly) |
| Auditor 1, live refresh: "about once a minute when the server copy is newer" | Only the check runs every minute. A re-fetch needs a newer prerendered copy or, on routes rendered per request, 5 minutes since the last sync (`C/app-freshness-handler.tsx:11, 122, 132`) | F139 states both rules; which one applies to the event page is listed under Unverified |
| Auditor 1, preorder: "the only toast source among the event components" | True for the event components, but the header's "Exit God Mode" also raises a notice (`C/user-menu.tsx:85`) | F13 names both sources |
| Auditor 2, themes: dark is "Pine Night" | That name is a CSS comment. The label a member sees in Settings is "Evening Café" | F136 uses the Settings labels |
| Auditor 2, F104 "filed under Invisible and system" | The row was not moved: IDs and table order stay stable | The row now says the title is visible in Zalo and its priority is "useful" |
| Auditor 2, F66: the row and `CONTEXT.md` "quote names in mixed case" | The stored names are mixed case; uppercase is display only | F66 says both. `CONTEXT.md` is not this file and was left alone |
| Auditor 1, note: "8 of 11 have no photo" against "2 of 11 have one" could not be resolved from code | It is resolved by the owner's screenshot 8 | 3 chips show an image (one is the default flower avatar), 8 show the person icon |

### Accepted on live evidence only

These rest on the second auditor's live run and could not be fully reproduced from the code; they are marked in Unverified: the light-theme colour, the F116 timings, the size of the "More" backdrop, the `/vi` strings, the moment-link redirect, the order of the search filters.

### Not audited

By the auditors' own statement: the insides of the questionnaire question types, the login and onboarding pages, the sub-pages in section 5, the SQL policies, and the production database.
