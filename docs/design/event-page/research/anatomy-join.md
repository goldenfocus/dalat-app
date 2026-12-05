# Event page anatomy — joining and attending (as it exists today)

Research report for the event-page design ritual. Scope: everything a visitor does to join, attend, confirm, check in, share and give feedback on `app/[locale]/events/[slug]/page.tsx`, traced into every component, API route, RPC and migration it touches.

- Repo root for every path below: `the repo root` (read-only; nothing was changed).
- "page.tsx" always means `app/[locale]/events/[slug]/page.tsx` (2,015 lines).
- Strings are quoted from `messages/en.json` (namespace.key given) unless marked "hard-coded".
- Specimen facts come from the live signed-out HTML at `[session capture, not kept] live/event.html` and the owner's screenshots listed in CONTEXT.md.
- No Supabase access: database behaviour is read from `supabase/migrations/`. Anything that depends on production config is listed under "Unverified".
- Memory: the session's memory store was empty; nothing in this report comes from memory.

Question codes used in the tables: **WHY** (what is in it for me), **WHAT** (when / where / how much), **HOW** (how does it work, what do I do), **WHO** (who is behind it, who else is going), **NEXT** (what else, what happens after).

---

## 1. Twelve things a designer must know first

1. **A signed-out visitor gets exactly one join control: a single button "Sign in to join"** (`rsvp.signInToJoin`; the Fog skin uppercases it to "SIGN IN TO JOIN" via `html.fog .event-join-action`, `app/globals.css:681-689`). No "I'm going", no "Interested", no count, no names. This is deliberate and locked by a test: `components/events/guest-join.test.tsx:22-29` ("offers one sign-in action, no RSVP choices").
2. **The poster is rendered after the join card, the description and the tags.** Order in code for an upcoming event: title (page.tsx:1705) → location (1727) → join card (1728) → description (1737) → tags (1745) → poster (1754). On a past event with moments the poster drops even lower (1668).
3. **"Who's going" is hidden from signed-out visitors at two different depths.** Names are blocked in the database: a RESTRICTIVE row policy on `rsvps` returns nothing when there is no session (`supabase/migrations/20261201010000_private_dating.sql:272-285`, with the comment at 263-264: "An anonymous visitor never gets attendee identities, including for non-dating members."). The **count** is only hidden by the UI (`page.tsx:1385-1409`, comment "only show counts to logged-in users") — the number is already public: `get_event_counts` is granted to `anon` (`supabase/migrations/20261201020000_activity_privacy_functions.sql:367-368`) and the live signed-out HTML for the specimen ships `"goingSpots":11` inside the RSVP button props.
4. **Members can already restrict who sees their attendance**: "Who can see your activities?" → "Signed-in members" (default) or "Mutual connections and event hosts" (`dating.audience`, `dating.members`, `dating.activityMatches`; enforced by `dating_private.can_view_activity`). Any signed-out "who's going" design has to respect this setting and the blocks it also checks.
5. **Joining requires an account plus a "public event profile"** (commit `8ad04da`, "Require public profiles for event participation (#158)"): a display name that is not blank or "anonymous", plus a username. Enforced by a database trigger on every going / waitlist / interested write (`supabase/migrations/20261208020200_event_participation_profiles.sql:89-137`), so no UI can bypass it.
6. **A brand-new person passes through at least four screens to become "going"**: event page → login page → "Set your name and username" → back to the event with a celebration overlay. New profiles are created with no display name (`supabase/migrations/20260213_001_repair_new_user_trigger.sql:13-15`), so the name step is not skippable for a new account.
7. **The Zalo in-app browser is detected and warned against on the login page** — "Browser not supported. Google sign-in doesn't work in Zalo. Please open this page in Safari or Chrome." (`components/auth/in-app-browser-warning.tsx`, `auth.inAppBrowser.*`). Following that advice loses the RSVP intent, because the intent is bound to an httpOnly cookie in the browser where the tap happened (`app/api/auth/intent/route.ts:55`; failure message at `app/auth/continue/route.ts:31`: "Please open the community or event link again in this browser.").
8. **After a successful "going" RSVP the visitor sees a full-screen celebration** (confetti, sound, rotating quote, share buttons, add-to-calendar) — `components/events/rsvp-celebration.tsx`. It also fires after the sign-in round trip (`?rsvpStatus=going`). Its look (pink / purple / indigo gradients, `rounded-3xl`) predates the Fog skin.
9. **"Add to calendar" on the page is signed-in only** (`page.tsx:1468`, `!isPast && isLoggedIn`) even though it is pure client-side link/ICS generation with no data dependency.
10. **Price and tickets are not displayed on the page for organizer-created events.** `price_type` / `ticket_tiers` reach only the JSON-LD (`lib/structured-data.tsx:141-176`) and `ActivityGraphQuickFacts` (Activity Graph events only, `page.tsx:1811-1826`). For the specimen, "free" appears only in the description text, on the poster image, and as a `price: 0 VND` offer in structured data.
11. **Several join features exist in code but are not mounted on the page** (section 12): the sticky mobile RSVP bar, the series "RSVP to all future events" modal, "Add entire series" to calendar, followed-people highlighting in the attendee list, "Bring a friend" plus-ones, and the opt-in "Meet people at this event" section. A redesign must decide each one on purpose.
12. **The attendee-facing reconfirmation loop has no on-page control.** Organizers see "0/11 confirmed · View reconfirmation"; attendees can only confirm through notification deep links (`?confirm=yes`). The confirmation / cancellation dialog is hard-coded English.

---

## 2. Current vertical order (mobile, single column)

`page.tsx:1600-2008` is a one-column grid below `lg` (main column first, then the "sidebar" stacked underneath). Position codes (P-numbers) are used in every table below.

### 2a. Upcoming event, and past event without moments (`page.tsx:1700-1809` branch)

| Pos | Block | page.tsx | Join-related? |
|---|---|---|---|
| P00 | Site header (logo, locale flag, search, "Sign in") + section tabs — global chrome, not in page.tsx | — | "Sign in" link, see row A1 |
| P01 | Breadcrumb + icon row: Share, and for managers Invite / Settings / "⋯" | 1556-1597 | yes |
| P02 | "Staff desk" entry (arrival events, staff only) | 1598 | yes |
| P03 | Event practice block (one hard-coded series slug) | 1599 | partly |
| P04 | Title `h1` + series icon link | 1704-1720 | series icon |
| P05 | Original-language title (when translated) | 1721-1725 | no |
| P06 | Playlist preview | 1726 | no |
| P07 | Location card, incl. secret-address hints | 1727 (built 1266-1295) | secret address gate |
| P08 | **Join card** (`attendanceCard`, class `event-join-card`) — upcoming only | 1728 (built 1306-1488) | yes |
| P08.1 | Date and time | 1310-1356 | — |
| P08.2 | "Online Event" + meeting-link gate | 1358-1383 | yes |
| P08.3 | Counts line "11 going · 1 interested" / "N on waitlist" | 1385-1409 | yes |
| P08.4 | Contact / chat links | 1411-1412 | partly |
| P08.5 | Community join notice | 1417 | yes |
| P08.6 | **RSVP control** (`RsvpButton`) | 1418-1446 | yes |
| P08.7 | "Games at this event" | 1448-1450 | partly |
| P08.8 | Check-in button (arrival events, on the day) | 1453-1455 | yes |
| P08.9 | Feedback badge "N% positive" | 1457-1465 | yes |
| P08.10 | "Add to calendar" | 1467-1485 | yes |
| P09 | "Translated from" toggle | 1730-1736 | no |
| P10 | Description (3 lines + "Read more"; 8 lines for Activity Graph) | 1737-1742 | no |
| P11 | Tags | 1745-1749 | no |
| P12 | **Poster** (`EventMediaDisplay`) or default image | 1754-1777 | no |
| P13 | Past only: moments showcase | 1780-1787 | no |
| P14 | Past only: "How it went" recap card | 1790-1806 | no |
| P15 | Activity Graph quick facts | 1811-1826 | reservation / price facts |
| P16 | Sponsors | 1829 | no |
| P17 | Promo gallery | 1832-1842 | no |
| P18 | Materials | 1845-1847 | no |
| P19 | Reconfirmation strip (managers, upcoming) | 1850-1856 | yes |
| P20 | **Attendees**: sign-in link (signed out) or attendee list (signed in) | 1859-1865 | yes |
| P21 | Activity Graph source footer | 1867-1873 | no |
| P22 | WhatsApp source credit | 1875-1877 | no |
| P23 | Comments (signed in, or anyone on a past event) | 1880-1887 | RSVP-gated |
| P24 | Past only: the join card moves here | 1892 | yes |
| P25 | "Organized by" card | 1895-1941 | no |
| P26 | "Hosted by community" + join button | 1946-1958 | yes |
| P27 | Moments preview (upcoming) | 1961-1968 | posting gate |
| P28 | More from organizer | 1971-1978 | no |
| P29 | Venue links | 1981 | no |
| P30 | "Preorder food & drinks" (going only) | 1982-1993 | yes |
| P31 | More at venue | 1996-2006 | no |

Overlays and invisible mounts: `CommunityRsvpProvider` (1491-1493), `CelebrationProvider` (1494), `EventTranslationRefresh` (1496-1501), JSON-LD (1503-1542), materials JSON-LD (1545-1549), `ConfirmAttendanceHandler` (1551-1553).

### 2b. Past event that has moments (`page.tsx:1604-1699` branch)

Title (1608) → original title (1611) → series icon (1617) → playlist (1628) → location (1629) → translated-from (1631) → moments showcase (1641) → recap (1649) → poster (1668) → description (1688) → tags (1696) → then P15 onward. The join card is **not** in the main column; it renders at P24 (1892), i.e. on a phone it appears after comments.

### 2c. What the owner's phone showed (specimen, signed out, Zalo)

From `[owner screenshot 1]`: first screen = Zalo title bar, site header, tabs, breadcrumb + share icon, title + series icon, location card, join card (date/time, a link chip "November 28 Moments", the yellow "SIGN IN TO JOIN", "Games at this event → Clue Duel · Team captains"), then the first two lines of the description. The poster is entirely below the first screen. The join button sits roughly two thirds down the first screen.

---

## 3. RSVP control: every state and label

Component: `components/events/rsvp-button.tsx` (`RsvpButton`, lines 372-660; shared logic `useRsvpActions`, 124-370). Rendered at `page.tsx:1418-1446` inside `RsvpCardObserver`. Strings: namespace `rsvp`.

Status source: `currentRsvp` prop = the viewer's own row in `rsvps` (`getCurrentUserRsvp`, page.tsx:437-454); an optimistic `confirmedStatus` overrides it after a successful write (rsvp-button.tsx:143-144, 457). "Past" = now is after `ends_at`, or after start + 4 hours when there is no end (rsvp-button.tsx:112-121; same rule page.tsx:1183-1191). "Full" = `capacity` set and `goingSpots >= capacity` (rsvp-button.tsx:456).

| Viewer state | Upcoming / live now | Full (capacity reached) | Past |
|---|---|---|---|
| **Anonymous** | One button: "Sign in to join" (class `event-join-action`, 48 px tall, full width). Pending shows "...". Error text under the button. (514-523) | Same button — no hint that the event is full | "This event has ended" (`feedback.eventEnded`) |
| **Signed in, no RSVP** (also the state after a cancelled RSVP — there is no "you cancelled" message) | Optional checkbox "Also join {name}" (`tribes.alsoJoin`, only when the event has a public/request community and the viewer is not a member) → primary "I'm going" → outline "Interested" (634-659) | Primary label becomes "Join waitlist" | "This event has ended" |
| **Signed in, profile incomplete** (`needsEventProfile`, page.tsx:1438) | Same buttons; tapping either starts the sign-up intent flow instead of writing (183-188, 282-285) and lands on "Set your name and username" | same | "This event has ended" |
| **Going** | Green text "You're going!" → (arrival events only) drink action → a `<details>` link "Change RSVP" that opens "Cancel RSVP" (outline) and "Just interested" (text) (526-562). The details auto-opens while pending or on error. | same | Feedback form (section 9) |
| **Waitlist** | Orange "You're #{position} on the waitlist" + "You'll automatically get a spot when one opens up" → "Leave waitlist" (outline) → "Just interested" (565-599) | same | Feedback form (waitlist counts as "was attending", event-feedback.tsx:49) |
| **Interested** | Blue "You're interested" → community checkbox → primary "I'm going" → text "Not interested" (602-631) | Primary label "Join waitlist" | "This event has ended" |

Notes:
- Pending label is the literal "..." in most states; "Interested" / "Just interested" show a spinner (554, 593, 654).
- Errors from the database are shown raw (`setError(rpcError.message)`, 236, 293, 337), e.g. `event_has_ended`, `event_not_published`, `Event not available`. A 12-second timeout shows the hard-coded English "Could not confirm the update. Please try again." (154, 320).
- Colour: the yellow `event-join-action` treatment ("the one primary action on an event", globals.css:680) is applied to the **signed-out** button and to the check-in button, but **not** to the signed-in "I'm going" button (646 uses plain `w-full`).
- "Live now" has no distinct RSVP state: an event that has started but not ended behaves exactly like upcoming. There is no "happening now" label on the detail page (`events.lifecycle.live` exists but `EventLifecycleBadge` is not used in page.tsx).
- Draft / cancelled events are only visible to their creator or editors (`events_select_visible`, `supabase/migrations/20260130_001_tribes_v2.sql:286-290`). page.tsx shows no status banner for them, and an RSVP attempt fails with the raw message `event_not_published` (`supabase/migrations/20260912003_community_security.sql:281-283`).
- Time-TBA events (`timeMode === "tbd"`, page.tsx:1228-1230) render "TBD" as the time (1327); the RSVP control is unchanged.

---

## 4. Feature inventory (one row per feature, control or data point)

Viewer codes: **Anon** (signed out) · **In** (signed in, no RSVP) · **Going** · **Int** (interested) · **Wait** (waitlist) · **Mgr** (creator, co-host/editor via `canEditEvent`, or admin — `canManageEvent`, page.tsx:1175) · **Staff** (arrival team).

### A. Getting in: sign-in entry points

| # | Name | What the visitor sees / can do | Files · page.tsx lines | Data source | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| A1 | Header "Sign in" | Button "Sign in" in the site header. Links to `/auth/login` with **no return path**, so after signing in the visitor lands on the home page, not the event | `components/auth-button-client.tsx:23` (global chrome); live link list `[session capture, not kept] live/shots/live-links.txt:7` | none | Anon, every page | P00 | HOW |
| A2 | "Sign in to join" | The only join control for a stranger. Tap → creates a server-side "intent" for this event and goes to the login page | `components/events/rsvp-button.tsx:514-523`, `lib/auth/start-intent.ts`, `app/api/auth/intent/route.ts` · 1418-1446 | `signup_intents` table (service role), cookie `dalat-intent-{id}` (httpOnly, 7 days) | Anon · upcoming or live | P08.6 | HOW |
| A3 | "Sign in to see who's attending" | Underlined text link; goes to `/auth/login?next=/events/{slug}#attendees` and returns to the attendee list | page.tsx:1859 (`events.signInToSeeAttendees`) | none | Anon · any event state | P20 | WHO |
| A4 | Comment sign-in invitation | "Comments" heading + sign-in invitation linking to `/auth/login?next=/events/{slug}` | `components/comments/event-comments-section.tsx:60-81`, `components/comments/comment-invitation.tsx:94` · 1880-1887 | comment counts | Anon · **past events only** (comments are not rendered at all for Anon on upcoming events) | P23 | WHO |
| A5 | Login page with event title | Event title as a heading above the card; "← Back to events" (goes to the home page, not the event); "Welcome to ĐàLạt.app"; "Sign in to discover events in Đà Lạt"; in-app-browser warning; "Continue with Google"; "Use your EZViet account" (when available); divider "or continue with"; Email + Password; "Forgot password?"; button "Sign in with password"; hint "New here? We'll create your account automatically." | `app/[locale]/auth/login/page.tsx:3-11`, `components/login-form.tsx`, `components/auth/oauth-buttons.tsx:85-102`, `components/auth/email-auth-form.tsx` | `lib/auth/intent-display.ts` (label read with the intent cookie) | Anon after A2 | separate page | HOW |
| A6 | In-app browser warning | Amber alert: "Browser not supported" / "Google sign-in doesn't work in {Zalo}. Please open this page in Safari or Chrome." / button "Open in browser" (opens the share sheet, else copies the link → "Link copied!") / hint 'Tap the menu (⋮ or ···) and select "Open in Safari" or "Open in Chrome"' / dismiss ✕. The Google button stays enabled underneath | `components/auth/in-app-browser-warning.tsx`, `lib/hooks/use-in-app-browser.ts:28-54` (Zalo pattern line 39) | `navigator.userAgent` | Login page, inside Facebook, Messenger, Instagram, Zalo, LINE, WeChat, Twitter, TikTok, Snapchat, LinkedIn, Pinterest or a generic webview | login page | HOW |
| A7 | Email confirmation success | Animated envelope + confetti: "You're almost in!" / "We sent a magic link to {email}" / "Click it to start discovering events in Đà Lạt" / "Check your inbox (or spam folder, we won't judge)" / "Didn't get it? Resend" | `components/auth/email-auth-form.tsx:108-116, 163-205` | Supabase auth | New email sign-up when confirmation is required | login page | HOW |
| A8 | "Set your name and username" | Form: "Display name", "Username" (placeholder = the auto-assigned `dalat-xxxxxxxxxxxx` handle), "Continue". Errors: "Name is required", "Letters, numbers, dots, dashes, underscores. Must start/end with letter or number.", "Username is already taken" | `app/[locale]/onboarding/event-profile/page.tsx`, `components/onboarding/event-profile-form.tsx` | `profiles.display_name`, `profiles.username` | Any signed-in person without a public event profile who tries to go / be interested | separate page | HOW |
| A9 | Auth error pages | "Please open the community or event link again in this browser." (intent cookie missing) · "Your sign-in worked. Please open the original link again to continue." (intent failed) · redirect-loop help page "Got a little lost" | `app/auth/continue/route.ts:31,39`; `lib/supabase/proxy.ts:270-280` | — | Failure paths | separate page | HOW |

### B. The join card and its controls

| # | Name | What the visitor sees / can do | Files · page.tsx lines | Data source | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| B1 | Join card frame | Bordered card with a faint tinted gradient | page.tsx:1306-1488; `.event-join-card` `app/globals.css:1176-1180` | — | Everyone; upcoming → P08, past → P24 | P08 / P24 | — |
| B2 | Going / interested count | "11 going · 1 interested" (or "8/20 going" when capacity is set; "went" on past events). The whole line is a link to `#attendees`. Second line "N on waitlist" | page.tsx:1178-1180, 1385-1409 (`events.going`, `events.went`, `events.interested`, `events.onWaitlist`) | RPC `get_event_counts` (granted to anon) | **In / Going / Int / Wait / Mgr only** · any event state | P08.3 | WHO |
| B3 | Capacity | Only visible as the "x/capacity" fraction in B2 and as the "Join waitlist" label. No "Full" or "N spots left" on the detail page (`events.full`, `events.spotsAvailable` are used only on cards: `components/events/event-card.tsx:328`, `event-list-card.tsx:184`) | page.tsx:1178; rsvp-button.tsx:456 | `events.capacity`, counts | Has capacity · signed in | P08.3 / P08.6 | WHAT |
| B4 | RSVP control | See section 3 | `components/events/rsvp-button.tsx` · 1418-1446 | RPCs `rsvp_event`, `mark_interested`, `cancel_rsvp`; table `rsvps` | Everyone | P08.6 | HOW |
| B5 | "Also join {community}" checkbox | Bordered checkbox row above the primary button. Ticking it joins the hosting community together with the RSVP (or sends a join request) | `components/events/community-rsvp.tsx:29-37`; provider mounted page.tsx:1491-1493 | `events.tribes` (access type public / request), `tribe_members`; RPC `join_community` | In / Int · event hosted by a public or request community · viewer not a member. Pre-ticked when the URL has `?fromCommunity={slug}` | P08.6 | WHO / NEXT |
| B6 | Community notice | One bordered line: "Welcome to the community!" / "Request Pending" / "Your RSVP is saved. Please open the community page to retry joining." | `community-rsvp.tsx:38-52` · 1417 (also 1158-1165 validation) | URL `?communityStatus=joined|requested|failed`, checked against real membership | After a combined RSVP + community join | P08.5 | NEXT |
| B7 | Waitlist position | "You're #3 on the waitlist" + "You'll automatically get a spot when one opens up" | rsvp-button.tsx:565-579 · position computed page.tsx:456-476 | `rsvps` where status = waitlist ordered by `created_at` | Wait | P08.6 | HOW |
| B8 | "Change RSVP" | Collapsed link under "You're going!"; opens "Cancel RSVP" and "Just interested" | rsvp-button.tsx:538-557 | — | Going · upcoming | P08.6 | HOW |
| B9 | Online meeting link gate | "Online Event"; then "Join meeting ↗" for going guests, or "RSVP to see meeting link" for everyone else | page.tsx:1358-1383 | `events.is_online`, `events.online_link` | Online events. Link only for Going. (JSON-LD never includes the link, `lib/structured-data.tsx:178-180`) | P08.2 | HOW |
| B10 | Secret address gate | In the location card: lock icon + "Exact address revealed after you RSVP"; once going: the address, arrival notes and "Only guests can see this address" | page.tsx:1277-1293; `getPrivateDetails` 418-435 | table `event_private_details` (row policy: host, admins, going guests) | Events with `has_private_details` | P07 | WHAT / HOW |
| B11 | Contact / chat links | Bordered link chips with platform icon and name (WhatsApp, Zalo, Telegram, Facebook, Instagram, YouTube, TikTok, Website, or a custom name such as the specimen's "November 28 Moments") | `components/events/event-contact-links.tsx` · 1411-1412 | `events.external_chat_url`, `additional_links`, `contact_link_names`, `contact_link_images` | Everyone, when links exist (primary hidden for WhatsApp-sourced events) | P08.4 | HOW / WHO |
| B12 | "Games at this event" | Small card with chips, e.g. "Clue Duel · Team captains", linking to `/games/clue-duel?mode=teams&event={slug}` | `components/events/event-game-plan.tsx` · 1448-1450 | `events.planned_game_modes` | Everyone · published events with planned games | P08.7 | WHY / HOW |
| B13 | "Add to calendar" | Outline button with calendar-plus icon; dropdown: "Google Calendar" (opens a prefilled Google link), "Apple / Outlook (.ics)" (downloads a file). The entry contains title, description, place, map link and "Event page: {url}". End time defaults to start + 2 h when the event has none | `components/events/add-to-calendar.tsx:142-183` · 1467-1485 | event props only (client-side) | **Signed in only** · upcoming or live. Also inside the celebration overlay (C1) | P08.10 | NEXT |
| B14 | Feedback badge | "🎉 92% positive (12 reviews)" (🎉 ≥ 80, 👍 ≥ 60, else 😐) | `components/events/event-feedback.tsx:205-217` · 1457-1465 | RPC `get_event_feedback_stats` | Everyone · events with ≥ 1 feedback | P08.9 | WHY |
| B15 | Share button | Icon-only button in the breadcrumb row. Opens the native share sheet; falls back to copying. Shared text: "🎉 You're invited!" + title + "📅 Wed, Dec 2, 6:00 PM" + first ~100 characters of the description + URL. Tooltip "Share" / "Copied!"; screen-reader label "Share event" (hard-coded English) | `components/events/event-share-button.tsx`, `lib/hooks/use-share.ts` · 1563-1568 | event props | Everyone · any event state | P01 | NEXT |
| B16 | Series icon | 44 px square icon button (repeat arrows) next to the title; tooltip / label "Part of {seriesName}"; links to `/series/{slug}` | page.tsx:1709-1719 (past layout 1617-1627) | `event_series` join | Series occurrences | P04 | NEXT |
| B17 | "Hosted by community" + join | Card with the community chip and, for public communities, a join button | `components/tribes/tribe-chip.tsx:67`, `tribe-chip-join-button.tsx` · 1946-1958 | `events.tribe_id` → `tribes`; `tribe_members` | Community-hosted events; join button only for signed-in non-members | P26 | WHO |

### C. After the RSVP

| # | Name | What the visitor sees / can do | Files · page.tsx lines | Data source | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| C1 | RSVP celebration overlay | Full-screen dark backdrop, confetti from both sides + five firework bursts (skipped with reduced-motion), sound `/sounds/celebration.mp3` at 30% volume, party-popper badge, gradient title "You're going!", event title, a quote that changes every 3 s (109 phrases, e.g. "The pine trees are excited to see you"), then after 1.5 s "Invite your friends!" with Share / Copy link (and on phones WhatsApp / Zalo) and an "Add to calendar" dropdown; "Done" closes. No auto-close. Mute toggle top right, remembered in `localStorage["dalat-celebration-muted"]` | `components/events/rsvp-celebration.tsx`, `lib/communities/celebration-audio.ts` · triggered from rsvp-button.tsx:255-257 and 430-438 | `rsvpCelebration.*` strings | Immediately after a successful going RSVP (not for waitlist or interested), and on return from sign-in with `?rsvpStatus=going`. Not shown for arrival events (they go to "prepare" instead) | overlay | NEXT |
| C2 | Share buttons (inside C1 and the invite dialog) | "Share" (only where the Web Share API exists), "Copy link" → "Copied!"; phones also get "WhatsApp" (opens `wa.me` with a formatted invitation) and "Zalo" (opens the native share sheet) | `components/events/share-buttons.tsx` | event props | C1, D1 | overlay | NEXT |
| C3 | Community celebration | Same overlay with title "Welcome to the community!" and the community name | `community-rsvp.tsx:25, 51` | `?rsvpStatus=interested&communityStatus=joined` or a live join | After joining the hosting community via B5 | overlay | NEXT |
| C4 | RSVP questionnaire | Bottom sheet (90% height): "A few quick questions" + organizer intro text → "Let's Go!" + "About N seconds" → one question per screen (single choice auto-advances, multi choice, free text) with "Back", "2 of 5", progress dots, "Next" / "Submit" → "You're all set! / See you at the event!". Link "Skip questions" on the first screen | `components/questionnaire/QuestionnaireFlow.tsx`, `QuestionnaireComplete.tsx`, `questions/*`; sheet at rsvp-button.tsx:478-495 | RPC `get_event_questionnaire` (`lib/questionnaire-server.ts`), `submitQuestionnaireResponses` (`lib/questionnaire.ts`) | In / Int tapping "I'm going" on an event whose organizer enabled questions; also auto-opens after sign-in via `?resumeRsvp=1` | overlay | HOW |
| C5 | Language preferences sheet | Bottom sheet "Language practice": "I speak" / "I want to practise" with levels; button "Confirm RSVP" | `components/arrival/use-rsvp-languages.tsx`, `language-setup.tsx` | `/api/arrival/languages` | Arrival-enabled events only, before the RSVP is written, when the member has no saved language preferences | overlay | HOW |
| C6 | Drink action | Under "You're going!": "✓ Drink selected" + "1 × Coconut Matcha Cloud", and a button "Choose your drink" (no order yet) or "View your drink" | `components/arrival/event-drink-action.tsx`; prop from page.tsx:1137 | `event_preorders` (`lib/arrival/drink-selection.ts`) | Going · arrival-enabled events | P08.6 | HOW |
| C7 | "Get ready" page | `/events/{slug}/prepare`: "Get ready for the exchange" → languages → drink menu ("One free drink for the first N RSVPs", "Reserve my order", "Choose at the venue") → "You're all set" with order summary, "Event details", "Edit my languages". Not going → "RSVP as going to prepare for the event. If you're waitlisted, you can continue once your place is confirmed." | `app/[locale]/events/[slug]/prepare/page.tsx`, `components/arrival/event-preparation.tsx` | `/api/events/{slug}/arrival`, `/arrival/reserve`, `/api/arrival/languages` | Going · arrival-enabled; reached automatically right after RSVP (rsvp-button.tsx:266-269) | sub-route | HOW |
| C8 | Check-in button | Yellow "Check in" → after check-in an outline "✓ You're checked in"; while loading "Getting ready…", on failure "Try again". Refreshes every 10 s and on focus | `components/arrival/event-arrival-card.tsx` · 1453-1455 | `/api/events/{slug}/arrival/status` | Going or Mgr · arrival-enabled · only from 6 h before start until 2 h after the end (page.tsx:1301-1304; `lib/events/participation-visibility.ts`) | P08.8 | HOW |
| C9 | Guest arrival page | `/events/{slug}/arrive`. With an account: language step → "Check in" / "Check in & place order" / "Order with staff". **Without an account (walk-in)**: "Your name or nickname" + "I speak" + optional menu → "Check in". Then a receipt: "You're checked in" / "Welcome, {name}" / "Show this screen to the welcome team." / order status; walk-ins also get "Make it official?" (save-account card with "Continue with Google" / "Use email instead"). Closed window: "Check-in is not open right now. Please ask the welcome team." | `app/[locale]/events/[slug]/arrive/page.tsx`, `components/arrival/guest-arrival.tsx`, `arrival-receipt.tsx`, `save-account-card.tsx`, `app/api/events/[slug]/arrival/route.ts` | guest cookie token (90 days), RPC `arrival_submit`; door QR adds `?door={key}` | Arrival-enabled events; anyone with the link or the door QR | sub-route | HOW |
| C10 | Preorder card | "Preorder food & drinks" / "Pick what you want now, pay at {venue} when you arrive." / "Your preorder · {total}" / "See the full menu" | `components/menu/event-preorder-card.tsx` · 1982-1993 | `venues.preorder_enabled`, menu, `event_preorders` | Going · upcoming · venue has preorder enabled | P30 | HOW |
| C11 | Comments posting gate | Signed in without an RSVP: disabled input "Join the conversation..." + "Be the first to share your thoughts" / "Join {names} + N others" + "RSVP to join the conversation". With an RSVP (going, waitlist or interested) or as manager: full comments ("No comments yet. Be the first to comment!") | `components/comments/event-comments-section.tsx:54-118, 131-205` · 1880-1887 | `rsvpStatus` prop | In → invitation; Going / Wait / Int / Mgr → can post; Anon sees the section only on past events | P23 | WHO |
| C12 | Moments posting gate | Whether "share a moment" is offered | `canUserPostMoment`, page.tsx:900-944 | `event_settings.moments_who_can_post`: anyone / rsvp / confirmed (= going) | Signed in; depends on organizer setting | P27 / P13 | NEXT |

### D. Organizer and staff tools tied to attendance

| # | Name | What they see / can do | Files · page.tsx lines | Data source | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| D1 | "Invite Guests" | Outline button (icon only on phones; label from `sm`). Dialog: "Share via" (C2) + one smart field "Email or @username" (email → "Add"; name → member search dropdown; admins can type `@all` / `@tag` audiences and add "Add a personal note") → chips → "Send N invite(s)" → sending animation → "Invites sent!" celebration. Errors: "Daily limit reached. You can send N more invites today.", "You don't have permission to send invites" | `components/events/invite-modal.tsx`, `invite-sending-animation.tsx`, `invite-celebration.tsx` · 1571-1578 | `POST /api/events/{slug}/invitations`, `/api/users/search`, `/api/audiences` | Mgr · upcoming | P01 | WHO |
| D2 | "Add who was there" | Same dialog on a past event: placeholder "Search by name or @username", button "Add N attendee(s)", success "Guest list updated!". Emails are rejected: "Only people with a ĐàLạt.app account can be added…" | `invite-modal.tsx:320-323, 443-452` | same route with `mode: "attended"` (writes RSVPs with the service role; creator or admin only) | Mgr · past | P01 | WHO |
| D3 | Reconfirmation strip | Dashed row: clipboard icon, "0/11 confirmed", "View reconfirmation", mini progress bar. Hidden when nobody is going | `components/events/reconfirmation-badge.tsx` · 1850-1856 | count of `rsvps` with `confirmed_at` set | Mgr · upcoming | P19 | WHO |
| D4 | Reconfirmation dashboard | `/events/{slug}/reconfirmation`: four stat cards (Going / Confirmed / Pending / Cancelled), "Confirmation rate" bar, "Re-ping N pending" (4-hour cooldown: "You can re-ping again in a few hours"; result "Sent to N attendees"), lists "Confirmed" and "Awaiting response" (rows link to profiles) | `app/[locale]/events/[slug]/reconfirmation/page.tsx`, `components/events/reconfirmation-dashboard.tsx` | RPC `get_reconfirmation_status`, `POST /api/events/{slug}/re-ping` | Creator or admin | sub-route | WHO |
| D5 | "Check in" (organizer list) | In the "⋯" menu: "Check in" → `/events/{slug}/checkin`: searchable list of going guests ("Search name or email..."), states Checked in / Pending / No-show, actions "Check in", "Undo check-in", "Mark no-show", "Undo no-show", "Late arrival", "Guest of {host}" | `components/events/event-actions.tsx:105-108`, `app/[locale]/events/[slug]/checkin/page.tsx` (404 unless creator or admin, 43-53), `components/events/checkin/checkin-interface.tsx` · 1589-1593 | `rsvps` + `plus_one_guests`; RPCs `checkin_attendee`, `undo_checkin`, `toggle_no_show` | Mgr menu; page itself creator / admin only | P01 → sub-route | HOW |
| D6 | "Staff desk" entry | Tinted card: clipboard icon, "Staff desk", "Arrivals · Orders · Team", arrow → `/events/{slug}/host` (welcome desk: door QR, walk-ins, orders, payments, team) | `components/arrival/staff-desk-entry.tsx` · 1598; `app/[locale]/events/[slug]/host/page.tsx`, `components/arrival/host-workspace.tsx` | `/api/events/{slug}/arrival/access` (fetched privately, client side) | Staff / Mgr · arrival-enabled events | P02 | HOW |
| D7 | RSVP questions builder / responses | `/events/{slug}/questionnaire` and `/events/{slug}/responses` (creator only; others are redirected to the event) | those two `page.tsx` files, `components/events/questionnaire-builder.tsx`, `response-dashboard.tsx` | `event_questionnaires`, `event_questions`, responses | Creator, via event settings ("RSVP Questions — Ask guests questions when they RSVP") | sub-route | HOW |
| D8 | Event settings / "⋯" menu | Gear button (settings sheet) and "⋯" with "Check in", "Edit event", "Manage series", "Create similar event", "Delete event" | `components/events/event-settings-sheet.tsx`, `event-actions.tsx` · 1579-1593 | — | Mgr | P01 | — |

### E. Past-event controls

| # | Name | What the visitor sees / can do | Files | Data source | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| E1 | Feedback form | "How was the event?" + four emoji buttons 🎉 Amazing · 😊 Good · 😐 Okay · 😕 Not great → textarea "Any thoughts to share? (optional)" + "Submit feedback" → emoji + "Thanks for your feedback!". Link "I didn't go" → "Got it, thanks for letting us know." (also cancels the RSVP and marks a no-show) | `components/events/event-feedback.tsx:126-196`; rendered by rsvp-button.tsx:498-512 | RPC `submit_event_feedback`; `event_feedback`, `rsvps.marked_no_show` (page.tsx:484-518) | Was Going or Wait · past | P24 | NEXT |
| E2 | "This event has ended" | One muted line | event-feedback.tsx:72-78 | — | Anon / In / Int · past | P24 | WHAT |
| E3 | "Who went (N)" | Attendee list heading changes; counts line says "went" | `components/events/attendee-list.tsx:77-79`; page.tsx:1394 | `rsvps` | Signed in · past | P20, P24 | WHO |

### F. Attendee list (join-relevant facts only)

| # | Name | What the visitor sees / can do | Files · page.tsx lines | Data source | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| F1 | "Who's going (N)" | Card of pill chips: tiny avatar + name (truncated at 100 px) + "+1" when the guest brings plus-ones; each chip links to `/{username}`. Fallback name "Community member". Then dashed, muted sections "Waitlist (N)" and "Interested (N)" | `components/events/attendee-list.tsx` · 1860-1865 | `getAllRsvps` page.tsx:527-544 (`rsvps` joined to `profiles`, filtered by row policies and each member's activity audience) | Signed in · any state. Renders nothing when all three lists are empty (no empty state) | P20 | WHO |
| F2 | Signed-out replacement | See A3 | page.tsx:1859 | — | Anon | P20 | WHO |

---

## 5. The anonymous tap, step by step (the Zalo stranger)

1. **Link preview in Zalo.** `generateMetadata` (page.tsx:124-297) uses a cookie-less client so Open Graph tags are in the first bytes; the card image is a generated 1200×630 JPEG (`/events/{slug}/og-image`, 233-238). The proxy recognises Zalo's crawler by user agent (`lib/supabase/proxy.ts:23`).
2. **Page load inside Zalo.** Zalo's in-app browser uses the same "Zalo" user-agent token, so a signed-out visit is rendered in "bot mode" (user agent overridden to `facebookexternalhit/1.1`, proxy.ts:251-266). A visitor with a session cookie is exempt (commit `d275546`, "preserve Zalo sign-in").
3. **What they can do without an account:** read everything public, open the map, share (B15), open the contact links (B11), open the game (B12), browse the gallery, open the organizer and venue. They cannot see counts, names, comments (upcoming), or add to calendar.
4. **Tap "Sign in to join"** → `POST /api/auth/intent` `{kind:"event", slug, locale, joinCommunity, communitySlug, visitId}` (same-origin only; event must be published) → row in `signup_intents` (label = event title, `next_path` = `/events/{slug}`, `event_action` = going) + cookie `dalat-intent-{id}` → browser goes to `/auth/continue?intent={id}` → not signed in → `/auth/login?intent={id}`.
5. **Login page** (A5). In Zalo the amber warning (A6) is on top.
   - Google: the app itself says it does not work inside Zalo.
   - Email + password: existing account → straight to step 6. Unknown email → an account is created automatically; if the project requires email confirmation the visitor sees A7 and must leave for their mail app.
6. **`/auth/continue`** (`app/auth/continue/route.ts`): no username → generic onboarding; intent cookie missing → error A9; otherwise RPC `complete_signup_intent`:
   - profile not public → redirect to **"Set your name and username"** (A8) and back here afterwards;
   - event has a questionnaire or arrival enabled → RSVP is **not** written; return with `?resumeRsvp=1`, and the page reopens the questions / language sheet (rsvp-button.tsx:421-428);
   - otherwise `rsvp_event` runs immediately and the visitor returns with `?rsvpStatus=going` (or `waitlist`), plus `?communityStatus=…` when a community join was requested.
   - Side effects on first completion: confirmation + reminder scheduling (`after()` → `/api/notifications/rsvp`), acquisition attribution (`account_acquisitions`: which event brought this account in).
7. **Back on the event page**: `?rsvpStatus=going` is removed from the URL and the celebration overlay (C1) opens; arrival events go to `/prepare` instead (rsvp-button.tsx:430-438).

"Interested" follows the same path with `eventAction: "interested"` — but a signed-out visitor is never offered "Interested" (only signed-in people with an incomplete profile reach it).

**Where this journey can break today**
- Opening the login page in Safari / Chrome as the warning advises: the intent cookie stays in Zalo → after sign-in "Please open the community or event link again in this browser." (continue/route.ts:31). The event title heading on the login page also disappears there, because it is read with the same cookie (`lib/auth/intent-display.ts`).
- Email confirmation: the click-through routes `/auth/verify` → `/auth/confirm` carry no intent and default to the home page (`app/auth/confirm/route.ts:11-16`, comment: "the /auth/verify click-through gate drops the `next` param"). See Unverified for which email template is live.
- Header "Sign in" (A1) and "← Back to events" both lose the event.

---

## 6. What requires sign-in, and why

| Capability | Gate | Where enforced | Reason found in code |
|---|---|---|---|
| RSVP going / waitlist / interested | Account + public event profile | DB trigger `require_rsvp_profile` → `event_identity.require_profile()` (`supabase/migrations/20261208020200_event_participation_profiles.sql:89-137`); RPCs raise `not_authenticated` | Attendance is tied to a named, linkable profile (#158) |
| See attendee names | Signed in, and allowed by each attendee's audience setting and blocks | RESTRICTIVE policy `dating_rsvp_privacy` (`20261201010000_private_dating.sql:285`) | Explicit privacy rule: "An anonymous visitor never gets attendee identities" (263-264) |
| See going / interested / waitlist counts | Signed in | UI only (page.tsx:1386) | Comment only: "only show counts to logged-in users". The data itself is public (see section 1, point 3) |
| Add to calendar (on the page) | Signed in | UI only (page.tsx:1468) | None stated |
| See comments on an upcoming event | Signed in | UI only (page.tsx:1880) | None stated |
| Post a comment | RSVP (going / waitlist / interested) or manager | `event-comments-section.tsx:57-59` | "RSVP to join the conversation" |
| Online meeting link | Going | page.tsx:1365-1380 | "Only show meeting link to RSVPed users" |
| Secret address + arrival notes | Going, host or admin | Row policy on `event_private_details` (page.tsx:426-427) | Private venues |
| Check-in button on the page | Going or manager, on the day | `lib/events/participation-visibility.ts` | "Only surface attendee tools after someone has confirmed that they are going" |
| Checking in at the door | **No account needed** (walk-in with a name) | `app/api/events/[slug]/arrival/route.ts` (guest cookie token, rate-limited) | Ordering/check-in "never stands between a guest and their check-in" (guest-arrival.tsx:215) |
| Preorder card | Going | `participation.preorder` | same rule as check-in |
| Join hosting community | Signed in | page.tsx:1954 | — |
| Feedback | Had an RSVP (going / waitlist) | `submit_event_feedback` raises `no_rsvp_found` | — |
| Share, map, contact links, games, gallery | No gate | — | — |
| Invitation link `/invite/{token}` | **No account needed**: "Going" / "Maybe" / "Can't go" | `app/[locale]/invite/[token]/page.tsx`, `rsvp-buttons.tsx`, `app/api/invite/[token]/rsvp/route.ts` | The response is stored on the invitation; an `rsvps` row is written only when the invitation is already claimed by an account (route.ts:83-112) |

### The public-profile rule in detail (commit 8ad04da, #158)

- "Has an event profile" = display name present and not "anonymous" **and** username present and not "anonymous" (`lib/auth/event-profile.ts:8-15`). Username rules: 3–20 characters, lowercase letters, digits, `. _ -`, no doubles, must start and end alphanumeric (17-20).
- New accounts get an auto handle `dalat-` + 12 hex characters, so a handle never exposes an email, phone or provider id (migration lines 3-37). Display name starts empty, so the name step is unavoidable once.
- Triggers also guard series auto-RSVP, creating or publishing an event, and creating a series (135-149).
- The page pre-checks with `needsEventProfile` (page.tsx:1438) so the buttons route to the profile step instead of erroring; if the database still refuses, the client catches `event_profile_required` and does the same (rsvp-button.tsx:235, 292).
- The same commit removed the "Anonymous" organizer fallback: the "Organized by" card is hidden when no public name exists (page.tsx:1078-1082, 1895).
- Attendee chips fall back to "Community member" (`people.emptyName`) instead of "Anonymous" (`attendee-list.tsx:30, 50`).

---

## 7. Capacity and waitlist mechanics

- Decision is made in the database under a row lock: going if `capacity` is null or `(others' spots + 1 + plus_ones) <= capacity`, else waitlist (`supabase/migrations/20260912003_community_security.sql:270-304`). A guest's plus-ones count as spots.
- Leaving (cancel, or switching to "Just interested") promotes the earliest waitlisted person (`cancel_rsvp`, `supabase/migrations/20241224_001_initial_schema.sql:315-360`; `mark_interested`, `supabase/migrations/20260223_001_past_event_feedback.sql:104-176`). The client then calls `/api/notifications/cancel`, which notifies the promoted person (`You got a spot for "{title}"! See you there.`), schedules their reminders and tells everyone still waiting their new position.
- The page always sends `p_plus_ones: 0` (rsvp-button.tsx:231). The "Bring a friend" strings (`plusOnes.*`) have no UI on the event page.
- A waitlisted person cannot use "prepare" until promoted (`arrival.registration.rsvpFirst`).

---

## 8. Notifications tied to RSVP

Source: `app/api/notifications/{rsvp,interested,cancel,confirm}/route.ts`, `lib/notifications/scheduler.ts`, `lib/notifications/templates.ts`. Delivered in-app and by push; reminders are rows in `scheduled_notifications` sent by a cron. Per-event switches live in `event_reminder_config` (defaults all on, scheduler.ts:46-53).

| When | Copy (English) | Buttons / link |
|---|---|---|
| Immediately on going | `You're going to "{title}"!` · body `Remember: {description}` or `See you there!` | "View Event" → event page |
| Immediately, to the organizer | `{name} is going to "{title}"` | event page |
| 7 days before (only if RSVP was earlier) | `"{title}" is next {Saturday}. Still planning to come?` | "Yes, coming" → `?confirm=yes` · "Change plans" → `?cancel=true` |
| 24 hours before | `"{title}" is tomorrow at {time}. Are you still coming?` | same two links |
| 2 hours before | `"{title}" starts in 2 hours at {location}!` | "Get Directions" (map) or "View Event" · "Change plans" → event page |
| 15 minutes after start (skipped if already confirmed) | `"{title}" started 15 min ago at {location}! On your way?` | "Get Directions" · "Can't make it" → `?cancel=true` |
| N hours after the end (default 3) | `How was "{title}"?` | "Share feedback" → event page |
| Organizer re-ping (manual, 4 h cooldown) | `{organizer} is checking in — still coming to "{title}"?` | "Yes, coming" / "Can't make it" |
| Interested: 24 hours before (the only one) | `"{title}" is tomorrow at {time}. Don't forget!` | event page |
| Promoted from waitlist | `You got a spot for "{title}"! See you there.` | event page |

- Going also awards loyalty points silently (`awardPoints(user, "event_rsvp")`, `app/api/notifications/rsvp/route.ts:93`). There is no loyalty UI on the event page; `event_checkin` and `event_attendance` point types exist as labels only (no `awardPoints` call found).
- Notification templates exist in three languages only: en, fr, vi (`templates.ts:47`); other locales fall back to English.

### The confirm / cancel dialog (`components/events/confirm-attendance-handler.tsx`, mounted page.tsx:1551-1553)

- `?confirm=yes` → writes `rsvps.confirmed_at` via RPC `confirm_attendance` → modal "✅ You're confirmed! / See you there!".
- `?cancel=true` or `?confirm=no` → modal "😢 Sorry you can't make it! / Mind telling us why?" with four choices — "Schedule conflict", "Not feeling well", "Transportation issue", "Other reason" — and buttons "Keep RSVP" / "Cancel RSVP" → "👋 No problem! / Your RSVP has been cancelled." The reason is stored in `rsvp_cancellations`.
- Error: "❌ Something went wrong / Please try again." Closes with ✕, backdrop tap or Escape; the parameters are stripped from the URL.
- **Every string in this dialog is hard-coded English.**

---

## 9. Deep-link parameters the page understands

| Parameter | Effect | Where |
|---|---|---|
| `?confirm=yes` | Confirms attendance, shows the confirmed modal | confirm-attendance-handler.tsx:64-79 |
| `?confirm=no`, `?cancel=true` | Opens the cancellation-reason modal | same |
| `?rsvpStatus=going` | Opens the celebration (or goes to `/prepare` on arrival events); removed from the URL | rsvp-button.tsx:430-438 |
| `?rsvpStatus=interested&communityStatus=joined` | Community celebration | community-rsvp.tsx:15-22 |
| `?communityStatus=joined|requested|failed` | Notice B6 (validated server-side, page.tsx:1158-1165) | page.tsx:1417 |
| `?resumeRsvp=1` | Re-runs "I'm going" after sign-in for questionnaire / arrival events | rsvp-button.tsx:421-428 |
| `?fromCommunity={slug}` | Pre-ticks "Also join {community}" | page.tsx:1493 |
| `#attendees` | Scrolls to the attendee list (or the sign-in link) | page.tsx:1391, 1859; attendee-list.tsx:74 |
| `/auth/login?intent={uuid}` / `?next={path}` | Return path after sign-in (`redirect` is also accepted) | `lib/auth/continuation.ts:30-34` |
| `/events/{slug}/arrive?door={key}` | Door QR: proves presence, seats the guest | guest-arrival.tsx:26-29 |
| `/invite/{token}?rsvp=going|interested|cancelled` | One-tap answer from an invitation email | `app/[locale]/invite/[token]/rsvp-buttons.tsx:38-43` |
| Old slugs | Permanent redirect that preserves all query parameters (so `?confirm=yes` survives) | page.tsx:1032-1048 |

---

## 10. Structured data, tracking, analytics

- **JSON-LD Event** (`lib/structured-data.tsx`, called page.tsx:1194-1206): `eventStatus` (cancelled / rescheduled / postponed / scheduled), attendance mode, place, image, organizer, and `offers`: free → `price 0 VND`; paid / donation → one Offer per ticket tier. `availability` (InStock / SoldOut) is added only when the event has a capacity, computed from the going count. No attendee count, no attendee names, no meeting link.
- **No client analytics events** are fired by any join control (no tracking calls found in `components/events`, `components/arrival`, `components/auth`, `lib/auth`).
- **Server-side records**: `signup_intents` (which event a sign-up started from), `account_acquisitions` (first-touch source: event, community, inviter), `record_login_event` (IP + user agent at `app/auth/callback/route.ts:11`), `community_visits`, `event_invitations.status` ("viewed" on first open), `rsvp_cancellations` (reasons), `rsvps.confirmed_at`, `rsvps.marked_no_show`, `event_feedback`.
- **Haptics**: share triggers a selection haptic (`lib/hooks/use-share.ts:70`). RSVP buttons do not.
- **Loading skeleton** (`app/[locale]/events/[slug]/loading.tsx`): image first, then title, attendee circles, then an RSVP card — an order that does not match the real page.
- **Event-page layout rule** (`app/[locale]/events/[slug]/layout.tsx` + `event-page.css`): on event routes every floating element (upload button, locale prompt, install prompt, toasts) is forced into normal document flow — "persistent app chrome must not cover them". This is why there is currently no sticky join bar.

---

## 11. Sub-routes reached from the join flow

| Route | Who | Purpose |
|---|---|---|
| `/events/{slug}/prepare` | Going, arrival events (signed-out → login with return) | Languages + drink reservation (C7) |
| `/events/{slug}/arrive` | Anyone with the link / door QR | Guest check-in and receipt (C9); `noindex` |
| `/events/{slug}/host` | Event team (signed-out → login with return) | Welcome desk (D6) |
| `/events/{slug}/checkin` | Creator or admin (others 404) | Manual check-in list (D5) |
| `/events/{slug}/reconfirmation` | Creator or admin | Confirmation dashboard (D4) |
| `/events/{slug}/questionnaire`, `/responses` | Creator | RSVP questions and answers (D7) |
| `/invite/{token}` | Invitee, no account | Invitation card: "{name} invited you to", date, place, description, "{name}, will you attend?" Going / Maybe / Can't go, "Add to calendar" (.ics), "View event page" |
| `/onboarding/event-profile?next=…` | Signed in, no public profile | A8 |
| `/auth/login`, `/auth/continue`, `/auth/callback`, `/auth/verify`, `/auth/confirm` | — | Sign-in round trip (section 5) |

Note: `/checkin` (D5, older organizer list on `rsvps`) and `/host` + `/arrive` (D6 / C9, newer arrival system on `event_arrival_participants`) are two separate check-in systems. The page-level check-in button (C8) belongs to the newer one and appears only when `events.arrival_enabled` is true.

---

## 12. Built but not mounted on the event page (each needs a conscious decision)

| Feature | Evidence | Status |
|---|---|---|
| Sticky mobile RSVP bar (`FloatingRsvpBar`): fixed above the bottom nav, shows status text + one action ("Sign in to join" / "I'm going" / "Cancel RSVP" / "Choose your drink"), hides while the inline card is visible | `components/events/floating-rsvp-bar.tsx`; only imported by tests. page.tsx:1416 comment: "RSVP remains available in the page instead of a second floating bar." `RsvpCardObserver` (page.tsx:1418) still reports visibility to nothing | Removed on purpose; the observer is a leftover |
| Series RSVP dialog ("This event is part of a recurring series (weekly)": "Just this event" / "RSVP to all future events — Auto-RSVP when new dates are added" / "Add series to calendar") | `components/events/series-rsvp-modal.tsx`; no importer. API `POST /api/series/{slug}/rsvp` and RPC `subscribe_to_series` exist and are guarded by the profile trigger | No UI path found to subscribe to a series |
| "Add entire series" in the calendar dropdown | `add-to-calendar.tsx:166-179`; page.tsx:1469-1484 does not pass `seriesSlug` (the series page does, `app/[locale]/series/[slug]/page.tsx:388,401`) | Absent on occurrences such as the specimen |
| Followed people first / highlighted in the attendee list | `attendee-list.tsx:17, 39-41, 66-72` (`followedUserIds`); page.tsx:1860-1865 does not pass it | Dormant |
| "N friends going" | `components/events/friends-attending.tsx`; used only on event cards | Not on the detail page |
| "Bring a friend" plus-ones | `plusOnes.*` strings; `rsvp_event(p_plus_ones)`; chips render "+N"; check-in lists `plus_one_guests` | No input UI on the page |
| "Meet people at this event" (opt-in profile sharing among going guests: "Share my Meet People profile here", with the notice "Your name may still appear in the event's existing attendee list.") | `components/people/event-people.tsx`, `event-people-toggle.tsx`, table `event_people` (`supabase/migrations/20261107_001_meet_people.sql:166-193`); no importer in page.tsx; behind `NEXT_PUBLIC_PEOPLE_ENABLED` | Consent-based "who is here" primitive that already exists |
| Questionnaire completion screen ("You're all set!") | `QuestionnaireComplete.tsx`; the sheet is closed in the same handler that submits (rsvp-button.tsx:441-444) | Probably never seen (see Unverified) |
| `events.lifecycle.live` / `ended` badge | `components/events/event-lifecycle-badge.tsx`; not used in page.tsx | No "live now" marker on the detail page |

---

## 13. Defects, inconsistencies and risks found while tracing

1. **Intent is lost when the visitor follows the in-app-browser advice** (section 5). Highest impact for the Zalo stranger.
2. **Header "Sign in" and "← Back to events" drop the event** (A1, A5).
3. **`?confirm=yes` while signed out**: the handler runs for every viewer and treats "no error" as success; `confirm_attendance` returns `{ok:false,"Not authenticated"}` without raising (`supabase/migrations/20241229_001_rsvp_confirmation.sql:17-19`), so a signed-out person opening a reminder link can be told "You're confirmed!" with nothing saved, and is never asked to sign in. (Depends on the anon grant — see Unverified.)
4. **Hard-coded English in join surfaces** (AGENTS.md makes translation a release requirement): the whole confirm / cancel dialog; "Could not confirm the update. Please try again."; "Share event"; "Mute" / "Unmute"; "RSVP Questions"; "Close"; the "Location:" and "Event page:" labels written into calendar entries (`add-to-calendar.tsx:65`, the page passes no translated labels); raw database error codes; auth error sentences in `app/auth/continue/route.ts`.
5. **"Skip questions" does not skip — it abandons the RSVP** (`handleQuestionnaireCancel` only closes the sheet, rsvp-button.tsx:446-448).
6. **Two different primaries**: yellow for "Sign in to join" and "Check in", default colour for "I'm going".
7. **"Full" is invisible to a signed-out visitor**: same "Sign in to join" label; they learn about the waitlist only after signing in.
8. **Default duration differs**: "past" uses start + 4 h; calendar export uses start + 2 h (`add-to-calendar.tsx:42-44`); the arrival window uses start + 6 h (page.tsx:1303).
9. **Past events on a phone**: the join card (feedback, counts) sits below comments (P24); a signed-out visitor reads "This event has ended" only near the bottom.
10. **No empty state for attendees** when signed in and nobody has responded (the card disappears); signed-out visitors always see the sign-in link even when there is nobody to see.
11. **Celebration styling** (gradients, rounded-3xl, emoji-style colours) and the amber login warning do not use Fog tokens.
12. **`RsvpCardObserver`**, `initiallyJoin` evaluating to `true` when the event has no community (`undefined === undefined`, page.tsx:1493; harmless because `community` is null), and the one-off slug regex for "language-exchange-social-house" (page.tsx:1599) are leftovers a rebuild should not copy blindly.

---

## 14. Specimen facts (Bonfire Night, signed out, from the live payload)

From `[session capture, not kept] live/event.html`, RSVP button props: `arrivalEnabled:false`, `questionnaire:null`, `capacity:null`, `goingSpots:11`, `isLoggedIn:false`, `needsEventProfile:true`, `prepareRegistration:false`; community `null`.

So for this event: no capacity and no waitlist; no questions; no drink / check-in flow; a new person's path is sign-in → name and username → celebration. JSON-LD carries `"offers":{"@type":"Offer","price":0,"priceCurrency":"VND",…}`. Sign-in links present in the HTML: header `/auth/login` and `/auth/login?next=%2Fevents%2Fbonfire-night-at-amis-20261202%23attendees`. Game link: `/games/clue-duel?mode=teams&event=bonfire-night-at-amis-20261202`.

The poster itself says "DM to reserve and get the address" and "Limited spots", while the page shows the full address publicly and has no capacity set — a content mismatch between poster and page data that the join design will sit next to.

Signed-in screenshots (`dd284297`, `b8e2f2c5`, `469942f5`) confirm the going state: "11 going · 1 interested" → link chip → "You're going!" → "Change RSVP" → games → "Add to calendar", and the manager-only strip "0/11 confirmed · View reconfirmation" (the screenshot viewer has manager rights: invite, settings and "⋯" icons are visible).

---

## 15. Unverified

- **Production grants and policies.** Everything about the database is read from migration files. The least-privilege migration says production grants "broader than this file are left in place" (`supabase/migrations/20261106_001_least_privilege_data_api_grants.sql`), so whether `anon` can execute `confirm_attendance` in production (defect 3) is not confirmed.
- **Email confirmation setting and email template.** Whether new email sign-ups must confirm, and whether the email links to `/auth/callback` (keeps the intent) or `/auth/verify` → `/auth/confirm` (drops it), depends on Supabase project configuration not visible in the repo.
- **Whether Google sign-in actually fails inside Zalo's browser today.** The app asserts it in its own warning; not tested.
- **Whether Google-created profiles get a display name automatically.** The only `handle_new_user` definition found inserts the id alone; a later out-of-band change in production is possible.
- **Effect of "bot mode" rendering on Zalo visitors** (no streaming, loading skeleton probably never shown): inferred from the proxy code, not observed.
- **Questionnaire completion screen visibility** and **celebration sound after a redirect** (browser autoplay rules): inferred from code order, not run.
- **Waitlist position accuracy**: the position is computed from rows the viewer is allowed to read (page.tsx:456-476); with the audience setting "Mutual connections and event hosts" some rows may be hidden and the number could be too low. Not tested.
- **Pixel positions**: the "two thirds down the first screen" statement is read off the owner's screenshot, not measured in a browser.
- **Series subscription UI**: no caller of `POST /api/series/{slug}/rsvp` was found other than the unmounted dialog; a caller outside `app/` and `components/` was not searched for.
- **`EventPeople` section**: not imported anywhere in `app/` or `components/` according to search; whether the feature flag is on in production is unknown.
