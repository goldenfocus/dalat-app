# Event page anatomy: organizer / staff / admin surface, and every event state

Researcher scope: (A) everything an organizer, venue editor ("co-host"), event staff member or admin sees or can do from the event detail page, and (B) every event state variant and how the page changes.

Method: read-only trace of the code at commit `5a062609` (repo `the repo root`), the migrations in `supabase/migrations/`, the English catalog `messages/en.json`, the owner's screenshots and the live capture in `[session capture, not kept] live/`. No database access. Anything not proven by a file is listed under "Unverified" at the end.

Path shorthand used in every table:

- **P** = `app/[locale]/events/[slug]/page.tsx` (2,015 lines)
- **C/** = `components/events/`
- **R/** = `app/[locale]/events/[slug]/` (sub-routes)
- **M** = `messages/en.json` (namespace.key)

Viewer codes: **ANON** signed out · **IN** signed in, no RSVP · **GOING** · **INT** interested · **WAIT** waitlist · **MGR** = `canManageEvent` (creator OR admin OR venue editor, P L1175) · **CREATOR** = `event.created_by` · **ADMIN** = role admin/superadmin · **VEDIT** = venue editor (not creator, not admin) · **STAFF** = arrival staff (`event_staff` roles welcome / orders / manager).

Question codes: **WHY** what's in it for me · **WHAT** when / where / how much · **HOW** how does it work, what do I do · **WHO** who is behind it, who else is going · **NEXT** what else, after the event · **OPS** = organizer operations (answers no visitor question; must still keep a home).

---

## 0. Ten things a designer must know before drawing anything

1. **The management surface is four small icons in the breadcrumb row.** Share (everyone), then Invite, Settings gear and a "⋯" menu for managers only (P L1562–1596). Everything else an organizer does hangs off those three controls, one dashed "reconfirmation" strip mid-page, and inline promo buttons.
2. **"Manager" is three different people.** Creator, site admin, and venue editor all get the same icons on the page (P L1175), but the sub-routes behind those icons check different rules. A venue editor sees "Check in" in the menu and gets a 404; an admin sees "View moderation queue" and is bounced back to the event. Full matrix in section 1.
3. **There is no "co-host" concept in the UI.** The closest things are the venue editor (via `can_edit_event`) and event staff added by username on the Staff desk (`/host`, Team tab).
4. **Price is never shown on the event page.** `price_type` and `ticket_tiers` are collected in the form and emitted in JSON-LD, but no visible component renders them (only "Price: Unknown" for Lâm Viên TBD notices). The specimen's "free" lives only in its description text and the schema.org offer.
5. **There is no Live / Starting soon / Cancelled / Draft indicator on the event page.** `EventLifecycleBadge` exists and is imported nowhere. Cancelled and draft events are simply invisible (404) to everyone except creator, admin and venue editor, who see the normal page with no banner.
6. **Signed-out hiding of "who's going" is a UI decision, not a data rule.** RLS lets anonymous callers read RSVP rows (`rsvps_select_public`; `supabase/migrations/20261106_001_least_privilege_data_api_grants.sql` L262–263, L371–373). The page hides counts (P L1386) and the list (P L1859–1865) with `isLoggedIn` checks.
7. **Past events push date and time to the bottom on mobile.** For past events the attendance card (date, counts, feedback) moves from the main column to the sidebar (P L1728 vs L1892), which stacks below comments on a phone.
8. **Series occurrences show almost nothing about the series.** One unlabeled repeat icon links to the series page. No recurrence label, no "more dates", no "RSVP to all", no "add entire series to calendar", although components and strings for all four exist.
9. **Several built features have no entrance from the event page:** poker Table Clock (`/table`), live stream viewer and broadcaster (`/live`, `/live/broadcast`), questionnaire responses (only via the builder), tribe attach, plus-ones, friends-going. See section 6.
10. **Time-TBA events leak a fake clock.** The page shows "TBD", but Share text and Add to calendar use the stored 23:59 anchor (C/event-share-button.tsx L28–36; C/add-to-calendar.tsx has no TBD guard).

---

## 1. Who is who: the permission matrix

Sources: P L1170–1176; `lib/events/editor-access.ts` L7–11; `supabase/migrations/20261125_001_venue_full_event_editor.sql` L4–18; `lib/types/index.ts` L162–188; `supabase/migrations/20261121_001_event_arrival.sql` L54–65.

| Role | How the code decides | Sees on event page |
|---|---|---|
| Anonymous | `getCurrentUserId()` null or `user.is_anonymous` (P L546–552) | Share only; no counts; "Sign in to join"; "Sign in to see who's attending" |
| Signed in | `isLoggedIn` (P L1170) | Counts, attendee list, comments (if RSVP'd), Add to calendar |
| Creator | `currentUserId === event.created_by` (P L1171) | All manager controls; always allowed to post moments (P L907–908) |
| Admin / superadmin | `hasRoleLevel(role, "admin")` (P L1172–1174); hierarchy superadmin 200, admin 100, moderator 80 (`lib/types/index.ts` L172–180) | All manager controls; plus `@all` / `@tag` audience mentions in Invite (P L1576) |
| Venue editor (closest thing to co-host) | RPC `can_edit_event`: venue owner, or accepted `venue_managers` row with role owner/editor, for the event's venue, and the event is not a members-only tribe event (migration L12–18) | All manager controls on the page; several sub-routes refuse them (below) |
| Event staff | `event_staff` rows with role `welcome` / `orders` / `manager`, added by exact username on `/host` Team tab; resolved by RPC `arrival_access` → `{canWelcome, canOrder, canManage}` | Only the "Staff desk" banner (if `arrival_enabled`), nothing else |
| Moderator | role level 80 | Not a manager on the event page. Can pick an organizer in the edit form (C/event-form.tsx L304); counts as arrival manager for venue events (migration L61) |
| God mode (superadmin impersonating) | `useViewer().isGodMode` (`components/god-mode-indicator.tsx` L64–68) | Sees the page as the impersonated user, plus an amber "Viewing as **name** · Exit" pill |

### Where the same "manager" is treated differently

| Surface | Creator | Admin | Venue editor | Evidence |
|---|---|---|---|---|
| Header icons, promo management, reconfirmation strip, comments without RSVP | yes | yes | yes | P L1175, L1569, L1834, L1850, L1886 |
| `/edit` (full form) | yes | yes | yes | R/edit/page.tsx L71–76 |
| DELETE event | yes | yes | yes | `app/api/events/[slug]/route.ts` L41–54 |
| Promo upload / import / delete, vibe picks, game plan | yes | yes | yes | `app/api/events/[slug]/promo/route.ts` L15–24; `vibe-picks/route.ts` L29–37; `games/route.ts` L31–33 |
| `/checkin` (classic door list) | yes | yes | **404** | R/checkin/page.tsx L41–53 |
| `/reconfirmation` | yes | yes (checked against table `user_roles`, not `profiles.role`) | redirected to event | R/reconfirmation/page.tsx L46–60 |
| Re-ping pending attendees | yes | **403** | 403 | `app/api/events/[slug]/re-ping/route.ts` L34–36 |
| `/moderation` (moments queue) | yes | **redirected** | redirected | R/moderation/page.tsx L43–46 |
| `/questionnaire`, `/responses` | yes | **redirected** | redirected | R/questionnaire/page.tsx L67–70; R/responses/page.tsx L60–63 |
| `/live/broadcast` | yes | redirected to viewer | redirected | R/live/broadcast/page.tsx L49–52 |
| "Add who was there" (past) | yes | yes | **403** ("You don't have permission to send invites") | `invitations/route.ts` L62–67 |
| Send invites (upcoming) | yes | yes, unlimited | yes | Open to **every signed-in user** by design: `supabase/migrations/20260414_001_open_invitations.sql` L1–18 ("Previously only event creators could invite; now anyone can share events"). `invitations/route.ts` L108–160 checks sign-in and quota only. Quota per `check_invite_quota`: admin and superadmin unlimited; organizer_verified 50/day, 200/week; organizer_pending 10/day, 50/week; everyone else 5/day, 20/week. The Invite button itself is rendered for managers only (P L1569) |
| Settings dialog writes (`event_settings` upsert, `events.ends_at`) | client-side Supabase write | client-side | client-side | C/event-settings-form.tsx L101–125, L161–192; outcome depends on RLS (not verified) |
| Delete other people's comments | yes | no | no | `components/comments/comments-section.tsx` L50; `comment-item.tsx` L123 |
| Staff desk `/host` | manager | manager | manager | migration `20261121_001_event_arrival.sql` L57–62 |
| Tribe attach API | yes | yes | no | `app/api/events/[slug]/tribe/route.ts` L51–64 |

Design consequence: any redesign that shows one "Manage" surface must either unify these gates or hide the items a given manager cannot open.

---

## 2. The icon row, identified exactly

Evidence: screenshot `[owner screenshot 5]` (signed in, first screen) and P L1556–1597, L1704–1720.

| What the screenshot shows | What it is | Component | Label a screen reader hears | What a tap does |
|---|---|---|---|---|
| "E… › Bonfire Night + Language …" | Breadcrumb: "Events" link to `/events/upcoming` + truncated current title | `components/navigation/breadcrumbs.tsx`, P L1557–1561 | nav "Breadcrumbs" (M nav.breadcrumbs) | "Events" goes to the upcoming list |
| Three-dots-joined icon | **Share** (lucide `Share2`), ghost icon button 36×36 | C/event-share-button.tsx, P L1563–1568 | sr-only "Share event" (hardcoded English, L66); title "Share" / "Copied!" | Native share sheet with text "🎉 You're invited!\n\n{title}\n📅 {Wed, Dec 2, 6:00 PM}\n\n{first ~100 chars of description}" + URL; falls back to clipboard copy and a green check for 2 s (`lib/hooks/use-share.ts`) |
| Outlined square with person-plus | **Invite Guests** (lucide `UserPlus`), outline button; the text label is `hidden sm:inline`, so on a phone it is icon-only | C/invite-modal.tsx L441–449, P L1571–1578 | aria-label "Invite Guests" (past events: "Add who was there", icon `UserCheck`) | Opens the Invite dialog (section 3.2) |
| Gear | **Event Settings** (lucide `Settings`), ghost round icon button | C/event-settings-sheet.tsx L46–56, P L1579–1588 | aria-label "Event Settings" | Opens the settings dialog (section 3.3) |
| "…" | **Event options** (lucide `MoreHorizontal`), ghost icon button | C/event-actions.tsx L97–103, P L1589–1593 | sr-only "Event options" | Dropdown: Check in · Edit event · Manage series · Create similar event · Delete event (section 3.4) |
| Square bordered button with two looping arrows, right of the title | **Series link** (lucide `Repeat`), 44×44 rounded-full bordered link. Not a "repeat" action | Inline in P L1709–1719 (L1617–1627 in the past-with-moments layout, where it sits under the title) | aria-label and title "Part of Bonfire Night" (M events.partOfSeries) | Navigates to `/series/bonfire-night-at-amis`. Visible to everyone, including signed-out visitors (live capture `live-links.txt` line 9) |

Share is the only item in the row a visitor sees. Invite, gear and "⋯" render only when `canManageEvent` (P L1569). The owner's signed-in screenshot shows them because the owner is an admin or the creator.

---

## 3. (A) Organizer, venue editor, staff and admin features

Position numbers refer to the order table in section 4.

### 3.1 Header and in-page controls

| # | Name | What they see and can do (real strings) | Component · where in P | Data source | Shown when (viewer × event state) | Pos | Q |
|---|---|---|---|---|---|---|---|
| A1 | Share | See section 2. Share text is built from the source-language title and description, not the translated ones (props are `event.title`, `event.description`) | C/event-share-button.tsx · P L1563–1568 | props; `navigator.share` / clipboard | Everyone × every state. For time-TBA events the text still carries the 23:59 anchor time | 1 | NEXT (pass it on) |
| A2 | Invite Guests | Icon button; opens dialog 3.2 | C/invite-modal.tsx · P L1571–1578 | POST `/api/events/{slug}/invitations` | MGR × upcoming and live | 1 | OPS / WHO |
| A3 | Add who was there | Same button, icon `UserCheck`, label "Add who was there" | same; `isPast` prop P L1577 | same endpoint with `mode: "attended"` | MGR × past (works only for CREATOR and ADMIN) | 1 | OPS / WHO |
| A4 | Event Settings | Gear; opens dialog 3.3 | C/event-settings-sheet.tsx · P L1579–1588 | `event_settings` row (P L672–684), `get_moment_counts.pending_count` | MGR × every state | 1 | OPS |
| A5 | Event options menu | "⋯"; see 3.4 | C/event-actions.tsx · P L1589–1593 | props | MGR × every state | 1 | OPS |
| A6 | Staff desk banner | Full-width tinted link: clipboard icon, "**Staff desk**", sub-line listing the viewer's duties joined by " · ": "Arrivals", "Orders", "Team"; arrow | `components/arrival/staff-desk-entry.tsx` · P L1598 | Client fetch `GET /api/events/{slug}/arrival/access` (no-store) → `arrival_access` RPC | Signed-in viewer with any of canWelcome / canOrder / canManage × `event.arrival_enabled` and published and not a non-public tribe event (`arrival/access/route.ts` L13–17). Never server-rendered, so it pops in after hydration | 2 | OPS |
| A7 | Practice host panel | "Practice together" section. For a host (`view.canStart`): table settings, "Draft groups", "Start this round", "Pause round", "Add 2 minutes", "End round", roll call. For guests: partner and table | `components/practice/event-practice.tsx` · P L1599 | `/api/events/{slug}/practice` | Only when `arrival_enabled` AND the slug matches the hardcoded pattern `^language-exchange-social-house-z8oc-\d{8}$` | 3 | HOW / OPS |
| A8 | Going / interested / waitlist counts | "11 going · 1 interested" (link to `#attendees`), "{n} on waitlist" under it. With capacity: "{going}/{capacity} going". Past: "went" | Inline · P L1385–1409 | RPC `get_event_counts` (P L387–395); `going_spots` counts plus-ones | Any signed-in viewer (not manager-specific) × every state | 8c | WHO |
| A9 | Check-in button for managers | "Check in" (primary) or "✓ You're checked in" (outline); "Getting ready…" / "Try again" while loading | `components/arrival/event-arrival-card.tsx` · P L1453–1455 | `GET /api/events/{slug}/arrival/status`, polled every 10 s | GOING or MGR × `arrival_enabled` × from 6 h before start until 2 h after end (P L1301–1304; `lib/events/participation-visibility.ts` L12) | 8h | HOW |
| A10 | Sponsored ring | Amber 2 px ring and glow around the poster | Inline · P L1669–1674, L1755–1760 | `events.sponsor_tier > 0` (P L1176) | Everyone × events an admin marked Featured | 12 | — (paid placement; no label on the page) |
| A11 | Promo management bar | Above the gallery: chip "From series" (when promo is inherited), ghost buttons "Upload New" (file picker: images, videos, PDF, multiple) and "Pick from Past Events" (series only) | C/promo-media-section.tsx L264–301 · P L1832–1842 | `GET/POST/DELETE /api/events/{slug}/promo`; upload to bucket `promo-media` | MGR × event has promo media | 17 | OPS |
| A12 | Promo delete | Per-thumbnail delete control (optimistic; restores on failure) | C/promo-media-section.tsx L187–201, L310–311, thumbnail L559–570 | `DELETE /api/events/{slug}/promo?id=` | MGR | 17 | OPS |
| A13 | Promo empty state | Dashed box, sparkle icon, "No promotional media yet", buttons "Upload New" and (series) "Pick from Past Events". Non-managers get nothing (component returns null, L240) | C/promo-media-section.tsx L358–384 | — | MGR × no promo and no past moments | 17 | OPS |
| A14 | Moment picker dialog | Title "Pick from Past Events"; for series a radio "Apply to:" "This event only" / "This and future events" / "All events in series"; moments grouped by past event; "{n} selected", "Cancel", "Import Selected"; errors "Couldn't load past moments. Try again." / "No media found in past events" | C/promo-media-section.tsx L641–793 | `fetchPublishedSeriesMoments`; POST promo with `scope` + `moment_ids` | MGR × series occurrence | 17 | OPS |
| A15 | Vibe curator | Button "Curate" (pencil) in the "Vibes from last time" header; dialog "Pick your vibe moments" / "Choose up to 6 moments to feature in the "Vibes from last time" section." / "{n}/6 selected" / "Save picks" | C/promo-media-section.tsx L394–407, L795–911 | POST `/api/events/{slug}/vibe-picks` → `events.vibe_moment_ids` | MGR × series occurrence × no promo media × past moments exist | 17 | OPS |
| A16 | Reconfirmation strip | Dashed-border link: clipboard-check icon, "**0/11 confirmed**", "View reconfirmation", mini green progress bar | C/reconfirmation-badge.tsx · P L1849–1856 | count of `rsvps` where status going and `confirmed_at` not null | MGR × upcoming or live × at least one going (returns null at 0) | 19 | OPS / WHO |
| A17 | Comments without RSVP | Managers get the full comments section even with no RSVP | `components/comments/event-comments-section.tsx` L57–59 · P L1880–1887 | `canManageEvent` prop | MGR × every state | 23 | WHO |
| A18 | Comment moderation | In each comment's menu: "Delete" on other people's comments, "Mute thread" | `components/comments/comment-item.tsx` L123, L247–279 | `isContentOwner = currentUserId === contentOwnerId` | CREATOR only | 23 | OPS |
| A19 | Post a moment regardless of settings | Creator can always post; others follow `moments_who_can_post` | P L900–944; `components/moments/moments-preview.tsx` L37–40 | `event_settings` | CREATOR | 27 (upcoming) / 13 (past) | NEXT |
| A20 | God mode pill | Amber pill "Viewing as **{name}**" + "Exit" ("Exiting..."); error toast "Could not exit God mode. Please try again." All hardcoded English. On event pages it is placed in the document flow instead of floating (R/event-page.css L14–21) | `components/god-mode-indicator.tsx` · `app/[locale]/layout.tsx` L173 | `useViewer()`; `/api/admin/god-mode-state` | Superadmin impersonating × every page | after footer | OPS |

### 3.2 Invite dialog (opened by A2 / A3)

All in C/invite-modal.tsx; strings in M `invite.*`.

| # | Name | What they see and can do | Lines | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| B1 | Dialog title | "Invite Guests" (past: "Add who was there") | L450–453 | prop `isPast` (server-computed, P L1577) | MGR | OPS |
| B2 | Share via | Label "Share via"; buttons "Share" (if Web Share exists) and "Copy link" → "Copied!"; on phones only (`md:hidden`): "WhatsApp" (opens `wa.me` with a formatted invite) and "Zalo" (native share sheet) | L463–473; C/share-buttons.tsx L80–141 | `useShare` | MGR × any | NEXT |
| B3 | Smart input | Placeholder "Email or @username" (past: "Search by name or @username"). An email pattern switches to email mode and shows an "Add" button; otherwise a debounced (300 ms, 2+ chars) user search dropdown with avatar, display name, @username. Accepts pasted lists split on comma, semicolon, space, newline. Arrow keys, Enter, Escape work | L475–578 | `GET /api/users/search?q=`; error "Couldn't search people right now." | MGR | WHO |
| B4 | Audience mentions | Typing "@" lists audiences with a megaphone: "@everyone" (key `all`) or "@{tag}", each with "{count} people" | L103–130, L510–532 | `GET /api/audiences` | ADMIN × upcoming only ("blasting the whole community about something that already happened is spam", L103–105) | WHO |
| B5 | Invitee chips | Chips for emails, users (avatar, name, @username) and audiences, each with an ✕ | L580–631 | local state | MGR | WHO |
| B6 | Personal note | "Add a personal note", placeholder "Why should they come? (optional)", with the AI-enhance textarea | L633–646 | `personalNote` in POST body | ADMIN × an audience chip is present | WHY |
| B7 | Send button | "Send {count} invite(s)" (audience counts included). Past: "Add {count} attendee(s)" | L671–681 | POST `/api/events/{slug}/invitations` | MGR | OPS |
| B8 | Errors | "Please add at least one person to invite"; "Daily limit reached. You can send {remaining} more invites today." (429); "You don't have permission to send invites" (403); "Failed to send invitations. Please try again."; past + email: "Only people with a ĐàLạt.app account can be added — search by name or @username"; audience with nobody new: "Everyone here was already invited or reached recently" | L313–323, L355–363, L371 | API status codes; RPC `check_invite_quota` | MGR | OPS |
| B9 | Sending animation | Replaces the form while sending | L456–460; C/invite-sending-animation.tsx | — | MGR | — |
| B10 | Results | "✓ {count} invite(s) sent successfully!" / "{count} attendee(s) added"; per-failure rows with ✕ | L653–669 | API `results[]` | MGR | OPS |
| B11 | Celebration overlay | Dialog closes, overlay "Invites sent!" with one of about 110 rotating thank-you lines (for example "The pine trees approve of your decision"). Past: "Guest list updated!" and the page refreshes so "N went" updates | L391–401, L427–434, L687–694; C/invite-celebration.tsx | M invite.celebrationPhrases | MGR after success | — |

The same modal, with a visible text label, also appears on the Staff desk Arrivals tab (`components/arrival/host-arrivals.tsx` L80).

### 3.3 Event Settings dialog (opened by A4)

All in C/event-settings-form.tsx; every control auto-saves; strings in M `eventSettings.*`.

| # | Name | What they see and can do | Lines | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| S1 | Save indicator | "Saving..." spinner → green "Saved!" for 2 s | L223–238 | — | after any change | — |
| S2 | Duration | Collapsed row "Duration" with the current preset; opens to pills "2 hours", "4 hours", "6 hours", "All day", "Multi-day" (+ a days field, 2–14), hint "How long does your event last? Default is 4 hours." | L240–333 | writes `events.ends_at` from the browser | MGR | WHAT (this sets the end time and the moment the page flips to "past") |
| S3 | Enable Moments | Toggle "Enable Moments" / "Let attendees share photos, videos, and text" | L335–380 | upsert `event_settings.moments_enabled` | MGR | NEXT |
| S4 | Who can post? | "Anyone" (All visitors can post moments) · "RSVPed only" (Only people who RSVP'd can post) · "Confirmed only" (Only confirmed attendees can post). In code "confirmed" means RSVP status going, not reconfirmed (P L933–940) | L382–420 | `event_settings.moments_who_can_post` | MGR × moments enabled | NEXT |
| S5 | Require Approval | Toggle "Require Approval" / "Review moments before they appear publicly" | L422–469 | `event_settings.moments_require_approval` | MGR × moments enabled | OPS |
| S6 | Moderation queue link | "View moderation queue" with orange "{count} pending" | L471–492 | `pendingCount` from `get_moment_counts` (P L1587) | MGR × moments enabled × approval required. Target page admits CREATOR only | OPS |
| S7 | RSVP Questions link | "RSVP Questions" / "Ask guests questions when they RSVP" → `/events/{slug}/questionnaire` | L494–511 | — | MGR (target page admits CREATOR only) | HOW |
| S8 | Regenerate Translations | "Regenerate Translations" / "Re-translate title and description to all 12 languages" → "Translations Regenerated!" (shown after a fixed 1.5 s; the work runs in the background) | L513–571 | `triggerTranslation("event", id, fields)` | MGR | OPS |

The same form is embedded at the bottom of the edit page under "Settings" (C/event-form.tsx L1999).

### 3.4 "⋯" Event options menu (opened by A5)

C/event-actions.tsx; strings in M `eventActions.*`.

| # | Item | What it does | Lines | Shown when | Q |
|---|---|---|---|---|---|
| O1 | "Check in" (clipboard-check icon) | → `/events/{slug}/checkin` | L39–41, L105–108 | MGR (page admits CREATOR and ADMIN only) | OPS |
| O2 | "Edit event" (pencil) | → `/events/{slug}/edit` | L29–31, L109–112 | MGR | OPS |
| O3 | "Manage series" (repeat) | → `/series/{seriesSlug}/edit` | L33–37, L113–118 | MGR × series occurrence | OPS |
| O4 | "Create similar event" (copy) | → `/events/new?copyFrom={eventId}`; copies title, description, location, capacity, image, sponsors; the new-event page shows a "Creating from: **{title}**" strip (hardcoded English) and the heading "Create Another Great Event"; the external link is not copied ("External link not copied (usually each event has its own link)") | L43–45, L120–123; C/event-form.tsx L334–374; `app/[locale]/events/new/page.tsx` L87–101 | MGR | OPS |
| O5 | "Delete event" (red, trash) | First tap swaps the whole menu for an inline "Delete?" with "Yes" (destructive) and "No"; then "Deleting..."; calls `DELETE /api/events/{slug}`, then goes to `/` | L47–94, L125–131 | MGR | OPS |

The key `eventActions.eventSettings` ("Event settings") exists but is not used by this menu.

### 3.5 Sub-routes an organizer reaches from the page

| # | Route | Reached from | What it is (real strings) | Gate | File |
|---|---|---|---|---|---|
| R1 | `/edit` | ⋯ → Edit event | "Edit Event" page: optional "Plan games" collapsible (checkboxes for Clue Duel modes, "Save games" / "Games saved" / "Couldn't save games"), then the full event form (3.6) | Creator, admin, venue editor; others redirected | R/edit/page.tsx L141–171; C/event-game-planner.tsx |
| R2 | `/settings` | old links only | Redirects to `/edit` | none | R/settings/page.tsx |
| R3 | `/moderation` | Settings → View moderation queue | Shield icon, "Moderation Queue", event title, pending moments with "Approve" / "Reject" / "Remove"; empty "No pending moments to review" | Creator only | R/moderation/page.tsx; `components/moments/moderation-queue.tsx`; RPC `get_pending_moments` |
| R4 | `/questionnaire` | Settings → RSVP Questions | "← Back to event", "RSVP Questions", toggle "Enable Questions", "Welcome Message" ("Shown before the first question"), "Your Questions", "Add from templates" (categories Logistics, Dietary, Contribution, Personal, Custom), "Add custom question" (Single choice / Multiple choice / Text; Required / Optional), "Preview", "Save Changes"; top-right "View Responses" when responses exist | Creator only | R/questionnaire/page.tsx; C/questionnaire-builder.tsx; tables `event_questionnaires`, `event_questions`, `question_templates` |
| R5 | `/responses` | Only from `/questionnaire` ("View Responses") | "← Back to questions", "Responses", stat tiles "Responses … of {total} RSVPs" and "Questions … in questionnaire", tabs "Summary" / "Individual", "Export CSV" (downloads `{title}_responses.csv`), "No responses yet" | Creator only; redirects to the builder if no questionnaire | R/responses/page.tsx; C/response-dashboard.tsx L153–157; RPC `get_questionnaire_responses_full` |
| R6 | `/reconfirmation` | Reconfirmation strip (A16) | "← Back to event", "Reconfirmation", four stat tiles "Going" / "Confirmed" / "Pending" / "Cancelled", "Confirmation rate" bar, button "Re-ping {count} pending" (4-hour cooldown: "You can re-ping again in a few hours"; result "Sent to {count} attendees"), lists "Confirmed" and "Awaiting response" linking to profiles | Creator or admin; re-ping is creator only | R/reconfirmation/page.tsx; C/reconfirmation-dashboard.tsx; RPC `get_reconfirmation_status`; table `event_reminder_config` |
| R7 | `/checkin` | ⋯ → Check in | Sticky header "← Check In" + title; stats row (green checked-in "{n}/{capacity or total}", amber pending, red no-shows); search "Search name or email..." (also matches plus-one guests); per attendee: "Check in", "Undo check-in", "Mark no-show", "Undo no-show"; plus-ones listed as "(Guest of {host})"; empty "No attendees yet" / "No matching attendees" | Creator or admin, otherwise 404 | R/checkin/page.tsx; C/checkin/checkin-interface.tsx; RPCs `checkin_attendee`, `undo_checkin`, `toggle_no_show` |
| R8 | `/host` (Staff desk) | Staff desk banner (A6), `/staff`, user menu | "← Event details", "Staff desk", "{title} · {venue}", "Last updated {time} · refreshes every 5 seconds", "Refresh". Tabs by permission: **Check-in** (QR + "Copy guest link", "Checked in · {n}", "Add guest", the Invite modal with a visible label, search, "Expected guests", "Already here", "Add order"), **Tables** (practice host; hardcoded series only), **Orders** ("Order queue", "Accept order", "Mark served", "Mark paid" / "Paid · undo", "Cancel order"), **EZViet** (sponsor drink ledger and "Free drinks: first RSVPs" offer settings), **Team** ("Add a staff member by their exact DaLat App username…", roles "Welcome desk" / "Order desk" / "Manager", "Add team member", "Remove"). Forbidden state: "This desk is for the event team." / "Ask the organizer to add your exact username to the team." | Sign-in required; data API returns 403 for non-staff. noindex | R/host/page.tsx; `components/arrival/host-workspace.tsx` L100–131, `host-arrivals.tsx`, `host-orders.tsx`, `host-team.tsx`, `sponsor-ledger.tsx`, `drink-offer-settings.tsx` |
| R9 | `/table` (poker Table Clock) | **No link anywhere in the app** (URL shared by hand) | Full-screen blind clock: "Tap to start", "Level {n}", SB / BB / Ante, "Pause" / "Resume", "Previous level" / "Next level", "+1 min", presets "Hyper · 6 min" / "Turbo · 10 min" / "Standard · 15 min", "Edit levels", sound toggle, spoken announcements ("Shuffle up and deal!") | Public, no login; event must be published; noindex | R/table/page.tsx; C/table-clock.tsx; spec `docs/superpowers/specs/2026-07-12-poker-table-clock-design.md` |
| R10 | `/live/broadcast` | **No link from the event page**; `components/streaming/WatchLiveButton.tsx` and `GoLiveModal.tsx` are imported nowhere | "Go Live" page: "Camera Preview", "Stream Setup" ("Stream Label", "RTMP Server URL", "Stream Key"), status and viewer count, "How to Stream". All hardcoded English | Creator only; event must be published | R/live/broadcast/page.tsx; `broadcaster-interface.tsx` |
| R11 | `/live` | No link from the event page | Viewer with live chat ("Watch Live", "Live Chat", "No active stream", "The stream hasn't started yet. Check back soon!") | Public; published only | R/live/page.tsx; `viewer-interface.tsx`; RPC `get_stream_chat_messages` |
| R12 | `/arrive` | Check-in button (A9); QR and guest link from the Staff desk (`?door={key}` proves presence) | Guest self check-in: name, language practice, optional menu order, "Check in" / "Check in & place order", receipt "You're checked in" | Public; noindex | R/arrive/page.tsx; `components/arrival/guest-arrival.tsx` |
| R13 | `/prepare` | Automatic redirect after "I'm going" on arrival-enabled events (C/rsvp-button.tsx L266–269) and the "Choose your drink" / "View your drink" button | "Get ready for the exchange": languages and optional drink reservation | Signed in; noindex | R/prepare/page.tsx |
| R14 | `/play` | Staff-issued ticket link `/play#ticket=…` | "Table cards" practice screen | Public; noindex | R/play/page.tsx |
| R15 | `/moments/new`, `/moments/pro-upload` | Moments cards | Upload screen; pro-upload redirects to `/moments/new` | per `moments_who_can_post` | R/moments/new/page.tsx; R/moments/pro-upload/page.tsx |
| R16 | `/series/{slug}/edit` | ⋯ → Manage series | "Edit Series": recurrence pattern, start time, duration, "Update Scope", "Danger Zone" ("Cancel future events only" / "Cancel all events") | series editor | `app/[locale]/series/[slug]/edit` |

### 3.6 The edit form: what an organizer can set (and so what the page must be able to show)

C/event-form.tsx (2,059 lines), strings in M `eventForm.*`. Listed because every field is data the event page has to give a home to.

| Group | Fields (labels) | Who | Rendered on the event page? |
|---|---|---|---|
| Always visible | "Event title *"; "Date *"; "Time * (Đà Lạt)"; location picker ("Search venues, paste coordinates or Google Maps link...", "Drop pin", "Meeting point"); "Contact or booking link (optional)" plus additional links with custom names and images | manager | Yes: title, date/time, location card, contact link buttons (P L1411) |
| "Advanced settings" → Info | "Event description" (auto-started from the title: "Join us for {title}. Check this page for the event time and how to join.") | manager | Yes, clamped to 3 lines |
| Series scope | "This event is part of a recurring series": "This event only" / "This and future events" / "All events in series" | manager × series | — |
| Media | Image or video upload; **Flyer builder** (AI poster: style presets Artistic / Futuristic / Realistic / Nature / Custom, prompt, "Generate", "Refine this image", title position top / middle / bottom, "Fill (crop to fit)" / "Fit (show all)", "Adjust image position", "Download"); hint "Add a flyer after creating the event" | manager | Yes: poster (`image_url`). `title_position`, `image_fit`, `focal_point` are used by cards; the detail page ignores them (C/event-media-display.tsx uses a fixed `object-contain md:object-cover`) |
| Recurrence | Recurrence picker ("Create recurring event") | new events only | Only as the repeat icon |
| Online | "This is an online event" + "Meeting link" | manager | Yes (P L1358–1383) |
| Venue link | "Link to existing venue", nearby suggestions "Is this at one of these venues?", "Linked to venue" | manager, not online, not secret, not members-only tribe | Indirectly: location resolves from the venue; More at venue; venue links |
| Secret address | "Secret address" checkbox; "What everyone sees"; "Arrival notes (guests only)" | manager; hidden for venues and series | Yes (lock hint or guests-only block) |
| Hosting as | "Hosting as" ("Just me" or a community) + "Who can see it": "Everyone (public)" / "Community members only" | new events, tribe leaders and admins | Yes: "Hosted by community" card |
| Organizer | "Organizer" select ("No organizer (personal event)") | moderator and up | Yes: "Organized by" |
| Featured | "Featured/Sponsored": Not featured / Basic (Tier 1) / Premium (Tier 2) / Gold (Tier 3); help "Featured events appear first in feeds with a gold badge." | admin | Only as the amber ring |
| Linked past event | "Moments from a past event" picker ("Show a past event's moments on this page until this event has its own. Only admins can set this."), "Unlink" | admin, edit mode | Yes: feeds "Vibes from last time" (P L1145–1146) |
| Capacity | "Limit attendees" / "Max attendees" ("Leave empty for unlimited", "Once full, new RSVPs go to a waitlist") | manager | Signed-in only, as "{going}/{capacity} going" |
| Tickets and pricing | "This event has tickets/admission"; "Fixed price" / "Pay what you can"; tiers ("Tier name (e.g., VIP)", price, description, "Add tier") | manager | **No.** JSON-LD only |
| URL | "Event URL" with availability check; warning "Changing the URL will break any previously shared links" (old slugs redirect through `previous_slugs`) | manager | — |
| Activity tags | "Activity Type" tags, plus AI auto-tagging | manager | Yes: clickable tags (P L1745–1749) |
| Sponsors | Sponsor form (name, logo, website, order) | manager | Yes: "Supported by" (P L1829) |
| Materials | "Add PDFs, videos, audio, or images related to this event" | manager | Yes: materials summary (P L1845–1847) |
| Promo | Promo manager: "Current ({n})", "From series", "Upload New", "Pick from Past Events", scope radio | manager, edit mode | Yes: promo gallery |
| Playlist | Track upload, or import on new events | manager | Yes: "Listen as playlist" card (P L1232–1264) |
| Settings | Same form as dialog 3.3 | manager, edit mode | — |

New events are inserted as `status: "published"` (C/event-form.tsx L1182). There is no "save as draft" for hand-made events.

### 3.7 Things the brief named that are not on the event detail page

| Named item | Where it actually lives | Evidence |
|---|---|---|
| Post-creation celebration | Shown by the create form on `/events/new` right after creating. Confetti; "You just made Da Lat better!" / "The more the merrier. Spread the word."; "Quick Share"; "Share with the venue owner" ("They can claim this venue and keep its details up to date."); "Want to send personal invites?" → email invites; "See your event live"; "Done" | C/post-creation-celebration.tsx; C/event-form.tsx L2044–2056 |
| Flyer builder, promo manager, venue linker, sponsor form | Inside the create / edit form only | C/event-form.tsx L1509, L1551, L1909, L1956 |
| Claim links | Venue claim: share button in the post-creation celebration. Organizer claim: banner "Is this your organization?" / "Request to Claim" on organizer profile pages. Nothing on the event page | C/post-creation-celebration.tsx; `components/organizers/claim-organizer-banner.tsx`; `app/[locale]/organizers/[slug]/page.tsx` L151 |
| God-mode / admin indicators | Site-wide pill from the locale layout. The event page has no "you are admin" or "you manage this event" marker; the three extra icons are the only signal | `components/god-mode-indicator.tsx`; `app/[locale]/layout.tsx` L173 |
| Table clock | Unlinked sub-route (R9) | — |
| Live broadcast | Unlinked sub-route (R10) | — |
| Response dashboard | Reachable only through the questionnaire builder (R5) | R/questionnaire/page.tsx L168–176 |

### 3.8 Invisible and system-level items

| # | Name | What it does | Where | Shown when | Q |
|---|---|---|---|---|---|
| X1 | Event JSON-LD | schema.org `Event`: name, description, url, startDate, endDate, eventStatus, attendance mode, Place (name, address, geo, hasMap), image, organizer (Organization or Person), offers (free → price 0; paid / donation → one Offer per tier), `superEvent` for series, capacity and remaining capacity, inLanguage | P L1193–1206, L1503–1506; `lib/structured-data.tsx` L86–294 | Always | WHAT |
| X2 | Breadcrumb JSON-LD | ĐàLạt.app › Events › {title} | P L1207–1214 | Always | — |
| X3 | Recap Article JSON-LD | `Article` "{title} — Event recap", articleBody, datePublished | P L1507–1540 | Past × public × recap published | NEXT |
| X4 | Materials JSON-LD | Audio / video objects for materials | P L1545–1549 | Has materials | — |
| X5 | Page metadata | Title "{title} \| ĐàLạt.app"; SEO description (the recap's meta description once past); canonical and hreflang only for locales whose translation is ready; `noindex` for locales that are not ready; OG card 1200×630 from `/events/{slug}/og-image?v={updated_at}` | P L124–297 | Always. Uses the anonymous client, so a draft or cancelled event yields title "Event not found" even for its owner (P L130–155) | — |
| X6 | OG image | Poster with a gradient and title; if there is no poster, the cover moment or a gallery moment | R/og-image/route.tsx L60–88; published events only (L76) | Link previews in Zalo and others | WHY |
| X7 | Translation auto-refresh | Polls `content_translations` every 5 s (up to 36 tries) and refreshes when the localized title or description lands | C/event-translation-refresh.tsx · P L1496–1501 | Always | — |
| X8 | Slug alias redirect | Old slug → permanent redirect to the canonical slug, keeping every query parameter | P L1032–1048; `lib/events/slug-resolution.ts` | Renamed events | — |
| X9 | Confirm-attendance deep link | `?confirm=yes` confirms and shows "✅ You're confirmed! See you there!"; `?confirm=no` or `?cancel=true` shows "😢 Sorry you can't make it! Mind telling us why?" with "Schedule conflict" / "Not feeling well" / "Transportation issue" / "Other reason", then "Keep RSVP" / "Cancel RSVP"; result "👋 No problem! Your RSVP has been cancelled." All hardcoded English | C/confirm-attendance-handler.tsx · P L1551–1553; RPC `confirm_attendance`; table `rsvp_cancellations` | Arriving from a reminder notification. Feeds the organizer's reconfirmation numbers | HOW |
| X10 | Other deep-link parameters | `?resumeRsvp=1` (resume RSVP after login when a questionnaire or arrival flow is pending; C/rsvp-button.tsx L421–428) · `?rsvpStatus=going` (fire the celebration or go to `/prepare`; L430–438) · `?rsvpStatus=interested&communityStatus=joined` (community celebration; C/community-rsvp.tsx L15–22) · `?communityStatus=joined\|requested\|failed` (notice; P L1158–1165) · `?fromCommunity={tribe slug}` (pre-tick "Also join"; P L1493) · `#attendees` (P L1391, L1859) · `#recap` (C/event-recap-card.tsx L44) · `#practice` | as listed | — | — |
| X11 | Notification side-effects | RSVP going → POST `/api/notifications/rsvp`; interested → `/api/notifications/interested`; cancel → `/api/notifications/cancel` (also notifies a promoted waitlister) | C/rsvp-button.tsx L259–263, L302–316, L344–351 | On RSVP changes | — |
| X12 | Analytics | I found no analytics or tracking call in P or in `components/events/` (grep for posthog, gtag, plausible, trackEvent, sendBeacon returned nothing). Site-level heartbeat and performance monitor load from the layout. Community visit attribution runs on join (`complete_community_visit`, C/rsvp-button.tsx L210–217) | — | — | — |
| X13 | Event-page chrome override | On every `/events/{slug}/…` route, floating chrome (upload FAB hidden; locale prompt, install prompt, god-mode pill and toasts) is placed in the document flow instead of over it; bottom padding for the nav is removed | R/layout.tsx; R/event-page.css | Always | — |
| X14 | Loading skeleton | Image block, title, three text lines, five avatar circles, RSVP card, organizer card. It puts the image first, which is not the real order | R/loading.tsx | While the route loads | — |

---

## 4. Current vertical order (phone, one column)

The page is a 3-column grid on desktop (main 2, sidebar 1) and a single stack on mobile, main column first (P L1600–1602, L1891). "Mgr" marks items only managers or staff see.

### 4.1 Upcoming or live event, and past event with no moments (P L1700–1809)

| Pos | Block | P lines | Who |
|---|---|---|---|
| 0 | Invisible: translation refresh, JSON-LD, confirm-attendance handler | L1496–1553 | all |
| 1 | Breadcrumb + icon row (Share; Invite, Settings, ⋯) | L1556–1597 | all; three icons Mgr |
| 2 | Staff desk banner | L1598 | Mgr / staff, arrival events |
| 3 | Practice section (one hardcoded series) | L1599 | all, arrival events |
| 4 | Title (H1) + series repeat icon | L1704–1720 | all |
| 5 | Original-language title line | L1721–1725 | when the title is translated |
| 6 | Playlist card "Listen as playlist" | L1726, L1233–1264 | when a playlist has tracks |
| 7 | Location card (+ secret-address hint or guests-only block) | L1727, L1266–1295 | all |
| 8 | Attendance card, upcoming and live only | L1728, L1306–1488 | all |
| 8a | · date, time ("TBD" when unknown), multi-day "Starts" / "Ends" | L1310–1356 | all |
| 8b | · "Online Event" + "Join meeting" or "RSVP to see meeting link" | L1358–1383 | online events |
| 8c | · counts "N going · N interested", "N on waitlist" | L1385–1409 | signed in |
| 8d | · contact / chat link buttons | L1411–1412 | all |
| 8e | · community notice | L1417 | after a community join |
| 8f | · RSVP block (by state) | L1418–1446 | all |
| 8g | · "Games at this event" | L1448–1450 | published events with planned games |
| 8h | · Check-in button | L1453–1455 | going or Mgr, arrival window |
| 8i | · feedback badge "N% positive (N reviews)" | L1458–1465 | when feedback exists |
| 8j | · "Add to calendar" | L1468–1485 | signed in, not past |
| 9 | "Translated from" indicator with original text | L1730–1736 | when translated |
| 10 | Description (3 lines, "Read more"; 8 lines for Activity Graph) | L1737–1742 | all |
| 11 | Tags | L1745–1749 | when AI tags exist |
| 12 | **Poster / hero image** (or default image) | L1754–1777 | all |
| 13 | Past only: moments showcase (empty state) | L1780–1787 | past |
| 14 | Past only: "How it went" recap | L1790–1806 | past, public |
| 15 | "Plan this activity" quick facts | L1811–1826 | Activity Graph |
| 16 | Sponsors "Supported by" | L1829 | when sponsors exist |
| 17 | Promo gallery (+ management bar; "Vibes from last time") | L1832–1842 | all; controls Mgr |
| 18 | Materials | L1845–1847 | when materials exist |
| 19 | Reconfirmation strip | L1850–1856 | Mgr, not past |
| 20 | Attendees: "Sign in to see who's attending" or "Who's going (N)" | L1859–1865 | all |
| 21 | Source footer "Source: {host}" + "Last confirmed" | L1867–1873 | Activity Graph |
| 22 | "via Life in Đà Lạt on WhatsApp" | L1875–1877 | WhatsApp-sourced |
| 23 | Comments | L1880–1887 | signed in, or anyone once past |
| 24 | Sidebar: attendance card, past only | L1892 | past |
| 25 | "Organized by" | L1895–1941 | when an organizer name resolves |
| 26 | "Hosted by community" | L1946–1958 | tribe events |
| 27 | Moments preview | L1961–1968 | not past |
| 28 | "More from {organizer}" | L1971–1978 | organizer has more than one upcoming event |
| 29 | Venue official links | L1981 | venue or organizer has links; not secret |
| 30 | "Preorder from the menu" | L1982–1993 | going, not past, venue preorders on |
| 31 | "More at {venue}" | L1996–2006 | venue has other upcoming events, and block 28 is not shown |
| — | Site chrome: god-mode pill (in flow), bottom nav, footer | layout | — |

Measured on the specimen: the poster starts after the title, location card, the whole attendance card, the games box and the description. The owner's complaint ("the poster is in the middle") is positions 4 to 11 sitting above position 12.

### 4.2 Past event that has moments (P L1604–1699)

Title → original title → series icon (under the title here, not beside it) → playlist → location → "Translated from" → **moments showcase as hero** → "How it went" recap → poster (not priority-loaded) → description → tags → then positions 15–23 as above → sidebar starting with the attendance card (date and time, "N went", feedback) → organizer and the rest.

---

## 5. (B) Event states and how the page changes

"Decided by" names the exact test in code. "Not present" lists things a designer might assume exist.

### 5.1 Lifecycle states

| State | Decided by | What changes on the page | Not present |
|---|---|---|---|
| **Draft / unpublished** | `events.status = 'draft'`. Set by admin spam check (`app/api/admin/spam-check/route.ts` L75), scout ingest (`lib/import/scout-ingest.ts` L168, L200), Activity Graph withholding (`lib/activity-graph/project.ts` L519, L556, L965), source refresh. Hand-made events are created published | Visibility is RLS only (`events_select_visible`, `events_select_admin`, `venue_editor_events_select`): creator, admin and venue editor get the page; everyone else gets 404 (P L1028–1030). For those who can see it the page is the normal page, minus "Games at this event" (P L1448) and minus any recap (`isRecapEventPublic` needs published; `lib/blog/enqueue-recap.ts` L26–37). Browser title is "Event not found" because metadata uses the anonymous client (P L130–155). No OG image (R/og-image/route.tsx L76). Staff desk banner cannot appear (access API needs published). `/table` and `/live` 404 | No "Draft" badge, no "Publish" button, no preview banner anywhere on the page |
| **Upcoming** | default; `isPast` false (P L1183–1191) | Baseline in 4.1 | — |
| **Starting soon** | No such state in the page code | Time-driven effects only: check-in button appears 6 h before start on arrival events (P L1301–1304); reminder notifications bring people in with `?confirm=yes`; secret-address reveal notice is sent the morning of the event (spec) | No countdown, no "Today" / "Tonight" / "Starts in 2 h" label, no urgency styling. The specimen ("tonight") renders exactly like an event three weeks away |
| **Live now** | No such state on the detail page. `isPast` stays false until `ends_at`, or start + 4 h when no end is set | Identical to upcoming: RSVP buttons stay active, "Add to calendar" stays. Check-in button (arrival events) stays until 2 h after the end; preorder card until the end | No "Live" badge: `EventLifecycleBadge` (C/event-lifecycle-badge.tsx; red pulsing "Live", grey "Ended"; strings M events.lifecycle.live / ended) is imported by no file. Lists and feeds do have a "Now" tab (C/event-feed-tabs.tsx L20). No link to the `/live` stream viewer |
| **Past** | `isPast`: now > `ends_at`, or now > start + 4 h (P L1183–1191; mirrored in C/rsvp-button.tsx L112–121). The Duration setting (S2) is what moves this moment | Layout forks on whether moments exist (4.2). Attendance card moves to the sidebar (bottom on mobile). Counts say "went"; list heading "Who went (N)". RSVP block becomes feedback: for going or waitlist "How was the event?" with 🎉 Amazing / 😊 Good / 😐 Okay / 😕 Not great, optional comment "Any thoughts to share? (optional)", "Submit feedback", and "I didn't go"; afterwards the emoji + "Thanks for your feedback!" or "Got it, thanks for letting us know."; everyone else, including signed-out, sees "This event has ended" (C/event-feedback.tsx; C/rsvp-button.tsx L497–512). Feedback badge "{pct}% positive ({n} reviews)". "Add to calendar", reconfirmation strip, moments preview (sidebar), preorder and check-in disappear. Comments become visible to signed-out visitors as an invitation (P L1880). "How it went" recap card: stats "{n} went", "{n} moments", "{pct}% loved it" (only with 10 or more feedbacks), AI story, "Explore the event moments", note "Created automatically from shared photos and recordings. AI may make mistakes."; while pending: spinner + "A recap will appear automatically once the photos and recordings have been analyzed." and a refresh every 60 s (C/event-recap-card.tsx). Article JSON-LD and recap meta description. Invite becomes "Add who was there" | No "Ended" badge near the title. No "next edition" pointer for series occurrences. Archive is a separate route (`/events/archive/{year}/{month}`; `docs/superpowers/specs/2026-07-22-event-archives-design.md`), not linked from the page |
| **Cancelled** | `events.status = 'cancelled'` (series cancellation: `app/api/series/[slug]/route.ts` L368–396; Activity Graph: `lib/activity-graph/project.ts` L350), or `exception_type = 'cancelled'` on an occurrence | Same RLS as draft: public visitors get 404; creator, admin and venue editor see the normal page with no cancellation message, and RSVP buttons still render. JSON-LD would say `EventCancelled` and drop offers (`lib/structured-data.tsx` L122–131, L142), but crawlers cannot reach a cancelled row. A published occurrence with `exception_type = 'cancelled'` would emit `EventCancelled` while the page looks normal | No "Cancelled" banner, no notice to people who RSVP'd, no tombstone for someone opening an old shared link. The strings "Event Cancelled" / "This event is no longer available." exist only for the invitation landing page (M invite.eventCancelled) |

### 5.2 Time and place variants

| State | Decided by | What changes | Not present / issues |
|---|---|---|---|
| **Time TBA** | `startTimeMode()` returns `"tbd"` when `source_metadata.schedule_policy` is `lam_vien_date_known_time_tbd` or `dates_known_time_tbd`, or `time_precision = "tba"`, or the stored start is 23:59 Asia/Ho_Chi_Minh without `time_precision = "exact"` (`lib/events/schedule-time-display.ts` L61–75) | Attendance card: date, then the literal "TBD" (hardcoded, not translated; P L1325–1327); no end time. Meta description date "Wed, Dec 2 · TBD" (P L208–214). JSON-LD date without time. Quick facts (Activity Graph): "When: {full date} · TBD"; for Lâm Viên Square notices "Access: TBD" and "Price: Unknown" when unknown (C/activity-graph-quick-facts.tsx L454–461, L533–543). Matches the AGENTS.md Lâm Viên exception | "Add to calendar" exports a 23:59 start (no guard in C/add-to-calendar.tsx). Share text prints the 23:59 clock (C/event-share-button.tsx L28–36). `isPast` treats 23:59 as the real start |
| **Date only** | `time_precision = "date_only"` → mode `"date_only"` | Date with no time line at all (P L1325, `hideClock` L1229) | Same calendar and share caveats |
| **Multi-day** | `getEventDateDisplay().spansMultipleDays` (P L1217–1227) | Labels "Starts" and "Ends" with a second date block (P L1314–1354) | — |
| **Secret address** | `events.has_private_details` (spec `docs/superpowers/specs/2026-07-09-secret-address-design.md`) | Location card shows only the public area label, no map link (`lib/events/location.ts` L56). Not authorized: lock icon + "Exact address revealed after you RSVP" (P L1288–1293). Host, admin or going (RLS on `event_private_details`; P L418–435): real address and map link, linkified arrival notes, and "Only guests can see this address" (P L1268–1287). Private address reaches the RSVP celebration and calendar export only when authorized (P L1428–1433, L1473–1478). No recap ever. Venue links hidden (P L1981); venue join nulled (P L343), so no preorder or "More at venue". Morning-of address notification. A DB trigger nulls the public address columns, so OG, JSON-LD and feeds are safe by construction | Not available for venue-based or recurring events (v1 exclusion). Interested and waitlist do not unlock. Plus-one guests without accounts get nothing |
| **Online** | `events.is_online` | Attendance card row: video icon, "Online Event", then "Join meeting ↗" for going only, or "RSVP to see meeting link" (P L1358–1383). Location card shows a name if one is set but never a map link (`lib/events/location.ts` L56). JSON-LD attendance mode Online or Mixed; the meeting URL is never in JSON-LD (`lib/structured-data.tsx` L179–184). Venue linking is off | The creator and managers also see "RSVP to see meeting link" unless they RSVP going (the test is `currentRsvp?.status === "going"` only) |
| **No venue** | `event.venue_id` null and no series venue (P L342–343) | Location card uses the event's own `location_name` / `address` / pin; with none of them the card disappears (C/event-location.tsx L14). No preorder, no "More at venue". Venue official links only if the organizer owns exactly one venue (C/event-venue-links.tsx L12) | — |
| **No image** | `event.image_url` null | Hand-made events: the default image `/images/defaults/event-default-desktop.png`, alt "{title} - ĐàLạt.app default event image", tappable to zoom (C/event-default-image.tsx; P L1772–1777). Activity Graph events: nothing renders (P L1772–1777). Past with moments: no image block (P L1668). OG card falls back to the cover moment or a gallery moment (R/og-image/route.tsx L60–88) | AGENTS.md makes a missing hero a publication blocker for Activity Graph events and forbids generic or placeholder art; the default-image fallback is therefore only legitimate for hand-made events |
| **Video cover** | `isVideoUrl(image_url)` | Autoplaying, muted, looping 16:9 video with controls instead of the poster (C/event-media-display.tsx L46–60) | No lightbox for video |

### 5.3 Structure and source variants

| State | Decided by | What changes | Not present |
|---|---|---|---|
| **Series occurrence** | `event.series_id`; join `event_series(slug, title, rrule, venue_id, venues)` (P L334) | Repeat icon link "Part of {series}" next to the title. ⋯ menu gains "Manage series". Location falls back to the series venue (P L342). Promo can be inherited (chip "From series") and imported with a scope. "Vibes from last time": up to 6 thumbnails from the last 3 occurrences when the event has no promo of its own, each linking to that occurrence's moments (P L821–834; C/promo-media-section.tsx L386–438). JSON-LD `superEvent`. Edit form asks for the edit scope. Secret address unavailable | Recurrence label: `SeriesBadge` ("Weekly on …") is used on cards only. "More dates": lives on `/series/{slug}` ("Upcoming Dates", "More dates coming soon..."); on the specimen the next dates only show because "More at {venue}" happens to list them. Series RSVP: `SeriesRsvpModal` ("You're going!", "Just this event", "RSVP to all future events", "Add series to calendar") is imported nowhere. "Add entire series": `AddToCalendar` supports `seriesSlug` (L166–178) but P does not pass it (L1469–1484) |
| **Activity Graph sourced** | `event.source_platform === "activity-graph"` | Organizer name is not taken from the creating profile (P L1078–1082), so "Organized by" shows only with a real organizer record. Description clamp 8 lines. Hero credit "© {attribution}" linking the source when the hero is the recorded activity media (P L1055–1065; C/event-media-display.tsx L89–104). AI hero alt text is forced to start "AI-generated illustration; not an actual event photo." (`lib/events/image-alt.ts`). Quick-facts card "Quick answer / Plan this activity": When, Where, Booking ("No reservation required" / "Reservation recommended" / "Reservation required"), Access ("Public access confirmed" / "Restricted access"), Price only as "Unknown" for Lâm Viên TBD (P L1811–1826; copy lives in the component's own 12-locale table, not in `messages/`). Footer "Source: {hostname} ↗" and "Last confirmed: {date}" (P L1867–1873). JSON-LD offer URL points to the organizer's own link. RSVP, attendees and comments behave as normal. Rules: AGENTS.md "Activity Graph visual truth standard" and "discovery horizon" | The quick-facts card repeats date and place already shown at positions 7 and 8a. Promo items are flagged AI only by matching /ai[- ]generated/ in title or caption (C/promo-media-section.tsx thumbnail) and then labeled "AI-generated illustrative cover" |
| **WhatsApp sourced** | `source_platform === "whatsapp"` (`lib/events/whatsapp-source.ts`) | The primary chat link is hidden (P L1411–1412). Footer credit "via Life in Đà Lạt on WhatsApp", linked to the community invite when `NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL` is set. Never names the poster. Organizer fallback suppressed as for Activity Graph | — |
| **Scout / review ingest** | `source_platform` "scout" (default in `lib/import/scout-ingest.ts` L172) or "canary"; lands as draft, published through `POST /api/import/review` (AGENTS.md; `docs/handover/scout-review-ingest.md`) | Nothing specific on the page: I found no branch in P for "scout", "canary", "facebook" or "eventbrite". Organizer fallback is suppressed for any non-manual platform (P L1080) | No source credit for these events |
| **Community (tribe) event** | `event.tribe_id`; `tribe_visibility` 'public' or 'members_only' | Members-only: non-members get 404 through RLS. Card "Hosted by community" with the tribe chip ("Community" + name → `/communities/{slug}`) and a join button for signed-in non-members of public tribes (P L1946–1958). For tribes with access public or request, the RSVP block shows a checkbox "Also join {name}" (C/community-rsvp.tsx L29–37); `?fromCommunity=` pre-ticks it; notices "Welcome to the community!" / "Request Pending" / "Your RSVP is saved. Please open the community page to retry joining.". Members-only: no recap, no preorder, no Staff desk, venue editors lose edit rights | No "Members only" badge for a member viewing a members-only event. Attaching an existing event to a community: API exists (`PATCH /api/events/{slug}/tribe`) and strings exist ("Add to a community", "Change community", "Pick a community"), but I found no component that uses them |
| **Paid / ticketed** | `events.price_type` 'paid' or 'donation' + `ticket_tiers[]`; 'free'; or null | JSON-LD offers only (`lib/structured-data.tsx` L141–176). Nothing visible | No price, tier list, "Free" chip, "Pay what you can" label or buy / ticket action in P or any event component (grep for `price_type`, `ticket_tiers`: only quick facts and structured data). No payment flow |
| **Capacity-limited** | `events.capacity` not null; full when `going_spots >= capacity` (C/rsvp-button.tsx L456) | Signed-in: "{going}/{capacity} going"; "{n} on waitlist". Primary RSVP button reads "Join waitlist" when full. Waitlist state: orange "You're #{position} on the waitlist", "You'll automatically get a spot when one opens up", "Leave waitlist", "Just interested". Attendee list gains a dashed "Waitlist ({n})" group. When someone cancels, the next person is promoted and notified. JSON-LD capacity, remaining capacity, and SoldOut / InStock when offers exist. Check-in stats use capacity as the denominator | Signed-out visitors see no capacity, no "N spots left", no "Full", although cards show "(Full)" (C/event-card.tsx L328) and the string "{count} spots" exists. The poster's "Limited spots" has no data-backed twin on the page |
| **Questionnaire-gated** | `questionnaire.is_enabled` and at least one question (C/rsvp-button.tsx L162–163; `getEventQuestionnaireServer`, P L1134) | Tapping "I'm going" opens a bottom sheet (90% height): "A few quick questions" / "Help {organizer} prepare the perfect event" / "Let's Go!" / "About {seconds} seconds", then "{current} of {total}" with "Back" / "Next" / "Submit", and "Skip questions" (closes without RSVP). Answers are saved with the RSVP. After login, `?resumeRsvp=1` reopens it. "Interested" is not gated. Organizer side: R4 and R5 | No hint before tapping that questions are coming |
| **Festival-linked** | `festival_events` rows (read only by `app/[locale]/festivals/[slug]/page.tsx` L71–124) | Nothing: the word "festival" does not occur in P | No festival badge or "Part of {festival}" link on the event page |

### 5.4 Other switches that behave like states

| State | Decided by | What changes |
|---|---|---|
| **Arrival / check-in enabled** | `events.arrival_enabled` | Staff desk banner (A6). "I'm going" first opens a languages sheet when the guest has no saved language preferences (`components/arrival/use-rsvp-languages.tsx` L30–50), then redirects to `/prepare` instead of showing the celebration (C/rsvp-button.tsx L190–197, L266–269). Going state adds "Drink selected · 1 × {name}" and "Choose your drink" / "View your drink" (`components/arrival/event-drink-action.tsx`). Check-in button in the window. Venue ordering through `/arrive` |
| **Featured / sponsored placement** | `events.sponsor_tier > 0` (admin) | Amber ring on the hero only; no "Featured" text on the page (cards use M events.sponsored "Featured") |
| **Has sponsors** | `event_sponsors` rows | "Supported by": one sponsor gets a wide amber card with logo and external-link icon; several get a logo grid (C/sponsor-display.tsx) |
| **Has planned games** | `events.planned_game_modes` and published | Box "Games at this event" with links like "Clue Duel · Team captains" → `/games/clue-duel?mode=teams&event={slug}` (C/event-game-plan.tsx). Set on `/edit` under "Plan games" |
| **Has playlist** | `event_playlists` with tracks (P L717–746) | Card "Listen as playlist" / "{n} tracks" with up to three track links, above the location card |
| **Translated** | viewer locale differs and translations exist (P L957–1022) | Original title under the H1; "Translated from" control with the original text; related cards carry their own original-text controls. AGENTS.md makes all of this a release requirement |
| **Viewer RSVP state** | `rsvps.status` for the viewer | Signed out: "Sign in to join". None: "I'm going" (or "Join waitlist") + "Interested". Going: green "You're going!" and a collapsed "Change RSVP" revealing "Cancel RSVP" and "Just interested". Interested: blue "You're interested", "I'm going", "Not interested". Waitlist: as above (C/rsvp-button.tsx L514–659). A viewer without a display name and username is sent to finish their profile first (`needsEventProfile`, P L1438) |

---

## 6. Built but homeless: features and data with no place on the page today

The owner's hard lesson was that the last redesign dropped functions and data. These already exist in code and are the easiest to lose again, or the cheapest wins to surface.

| Item | State today | Evidence |
|---|---|---|
| Price and ticket tiers | Stored and in JSON-LD; never rendered | section 5.3 |
| Live / Ended badge | Component and strings exist; unused | C/event-lifecycle-badge.tsx (no importers) |
| Recurrence label | Cards only | C/series-badge.tsx importers are card components |
| Series RSVP ("RSVP to all future events") | Component and strings exist; unused | C/series-rsvp-modal.tsx (no importers) |
| "Add entire series" to calendar | Supported by the component; prop not passed | C/add-to-calendar.tsx L166–178; P L1469–1484 |
| Friends going ("{count} friends going", "+ {count} others you follow") | Cards and home only. `AttendeeList` accepts `followedUserIds` to highlight and sort people you follow, but P does not pass it | C/friends-attending.tsx; C/attendee-list.tsx L17, L66–72; P L1860–1865 |
| Past proof ("{went} went · {photos} photos last time") | List cards only | C/event-list-card.tsx L165–177 |
| "Popular", "(Full)" | Cards only | C/event-card.tsx L162, L328 |
| Plus-ones ("Bring a friend") | Strings exist (M plusOnes.*); RSVP always sends `p_plus_ones: 0` (C/rsvp-button.tsx L229–232); chips and check-in can display "+N" and "Guest of {host}" | C/attendee-list.tsx L53–55 |
| Copy address | C/copy-address.tsx has no importers (venue pages have their own) | — |
| Floating RSVP bar | Component kept, used only by tests; P comment: "RSVP remains available in the page instead of a second floating bar" | P L1416; C/floating-rsvp-bar.tsx |
| Poker table clock | Route works; no link | R9 |
| Live stream viewer and broadcaster | Routes work; entry components unused | R10, R11 |
| Attach event to a community | API and strings; no UI found | 5.3 |
| Invite by email or @username for ordinary attendees | The API and quota allow any signed-in user to invite (5 a day); the Invite dialog is shown to managers only. Attendees get share buttons in the RSVP celebration ("Invite your friends!") and the header Share icon | `supabase/migrations/20260414_001_open_invitations.sql`; P L1569; C/rsvp-celebration.tsx L401–410 |
| Poster layout controls (`title_position`, `image_fit`, `focal_point`) | Saved by the flyer builder; ignored by the detail page | C/event-media-display.tsx L77 |
| Festival link | Data exists; not on the event page | 5.3 |

---

## 7. Inconsistencies worth fixing when the organizer surface is redrawn

1. Menu items that lead to a refusal for some managers (Check in for venue editors; moderation, questionnaire and re-ping for admins). Section 1.
2. `/reconfirmation` reads the admin role from a `user_roles` table; everything else reads `profiles.role`. The grants migration notes that `user_roles` and `event_reminder_config` "are queried from the app and are not created by these migrations" (`20261106_001_least_privilege_data_api_grants.sql`, closing notes).
3. Hardcoded English on a page whose translation is a release requirement (AGENTS.md): the whole confirm-attendance dialog (C/confirm-attendance-handler.tsx L13–185), "TBD" (P L1327), "Share event" (C/event-share-button.tsx L66), "View full flyer" (C/event-media-display.tsx L69), "View full image" and the default-image alt (C/event-default-image.tsx L43, L47), the god-mode pill, the whole broadcaster screen, "Table Clock - {title}".
4. Share text and invite text use the source-language title and description, whatever locale the sharer is reading.
5. "Regenerate Translations" reports success after a fixed delay, not on completion (C/event-settings-form.tsx L530–535).
6. The loading skeleton shows image first, then title; the real page does the reverse (R/loading.tsx).
7. Duration lives in the Settings dialog although it decides the public end time and when the page turns "past".
8. Online-event organizers do not see their own meeting link on the page unless they RSVP going.

---

## 8. Unverified

- Live database state. Policies, RPC bodies and grants are quoted from migration files; I did not query production, so a later hand-applied change would not show here. `arrival_access` is referenced by seven later migrations after `20261121_001`; I read only the first definition.
- Whether client-side writes from the Settings dialog (`event_settings` upsert, `events.ends_at` update) succeed for admins and venue editors: that depends on RLS for those tables, which I did not trace.
- The exact contents of the questionnaire flow screens (`components/questionnaire`); strings are quoted from `messages/en.json`, the trigger logic from C/rsvp-button.tsx.
- Which viewer role the owner had in the signed-in screenshots (admin or creator). The page treats both the same.
- `get_event_counts` behaviour for anonymous callers at runtime (the grant to `anon` is in the initial schema; the page does not display counts to them either way).
- The "← Back" bar under the site navigation in the screenshots is site chrome (`components/navigation/history-controls.tsx`), outside the event route; I did not trace when it renders.
- Nothing relevant was found in user memory (the memory index for this session was empty).
