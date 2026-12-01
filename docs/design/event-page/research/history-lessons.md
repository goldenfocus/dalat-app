# Event page history and lessons (git archaeology)

Scope: `app/[locale]/events/[slug]/page.tsx`, `components/events/*`, the Fog Hour redesign, the "Go Market" prototype, and the alive-homepage / v3 design intent.
Audience: designers of the event page redesign and the permanent design document.
Every statement below is backed by a commit, a file path with line numbers, or a document in the repo. Things I could not verify are listed in section 12.

## 0. Method and repository state

- The clone at `the repo root` was shallow (50 commits). `git fetch --unshallow origin main` succeeded: `main` now holds **1,715 commits**, first commit `36b1aaed` (2025-12-24), tip `5a062609` (2026-11-30, "Launch connected culture games on DaLat (#181)"). Working tree untouched; the current branch `claude/funny-edison-5qspwv` is identical to `main`.
- `origin` has **33 branches**. To inspect them without writing to the project clone I fetched them into a scratch bare repository that borrows the project's objects: `[session scratch, not kept] archaeology/arch.git` (refs under `origin/*`). Branch-only files are cited as `origin/<branch>:<path>:<line>`.
- `git log --follow` on the event route returns **149 commits** (the route started as `app/events/[slug]/page.tsx`). `components/events` has **416 commits**.
- There is a gap with no commits touching these paths between 2026-02-20 and 2026-07-09.
- No facts in this report come from stored memory (the memory index was empty).

Growth of the route file (measured with `git show <commit>:<path> | wc -l`):

| Date | Commit | Lines | `import` lines |
|---|---|---|---|
| 2025-12-24 | `1aae0645` | 293 | 9 |
| 2026-01-15 | `d7d6e733` | 793 | 29 |
| 2026-02-20 | `2e341d78` | 1,386 | 42 |
| 2026-08-28 | `6fd2d118` | 1,840 | 49 |
| 2026-09-12 | `6df93445` | 2,024 | 56 |
| 2026-11-30 | `5a062609` | 2,015 | 70 |

The page has been extended by accretion for eleven months and has never been redesigned as a whole.

## 1. The six findings a designer must know first

1. **The poster was the first thing on the page for ten months. One commit moved it to the middle.** From the MVP (`1aae0645`, 2025-12-24) until 2026-10-26 the order was image, title, description. Commit `e7e2856d` (2026-10-27, "feat(events): simplify guest invitations and reveal actions progressively") moved the image below title, location, attendance card, description and tags. The owner's complaint ("the poster is like in the middle") is a five-week-old regression, not the original design.
2. **The owner already rejected hiding the poster once.** `3dd154ff` (2026-02-02) put the flyer of past events inside a collapsed `<details>` labelled "Event flyer". The same day `08d01083` reverted it: "fix: keep event flyer visible (remove collapsible)".
3. **"Who's going" for signed-out visitors has flipped four times and is now blocked in the database on purpose.** Public (`c8ca6888`, 2025-12-25) → counts hidden from guests to avoid showing "0 going" (`641d6c0a`, 2026-01-13) → an unmerged branch tried to show attendees to everyone (`2bf5043a`, 2026-02-11) → list and comments gated to signed-in users in the UI (`e7e2856d`, 2026-10-27) → a restrictive row-level-security policy hides every RSVP identity from anonymous callers (`e8452fce`, 2026-11-11; `supabase/migrations/20261201010000_private_dating.sql:272-285`). The product document says: "Anonymous callers see counts, not identities" (`docs/product/2026-11-11-private-dating.md:41`). The new brief reverses that decision, so it needs a data-layer design, not only a layout.
4. **Floating and sticky controls were removed from event pages on purpose.** `c17a37ba` (2026-11-04) deleted the mobile floating RSVP bar and forces the header, bottom navigation, mini player and toasts into normal page flow on every event route (`app/[locale]/events/[slug]/event-page.css:1-27`, `app/[locale]/events/[slug]/layout.tsx:4-7`). A sticky call-to-action in the redesign reverses a decision that is four weeks old.
5. **Fog Hour never redesigned the event page.** PR #115 touched 95 files but not `app/[locale]/events/[slug]/page.tsx`. The page wears the Fog Hour palette, corners and display font through global CSS; its structure is the pre-Fog layout. Of the Fog Hour component classes, the event route uses zero; only the RSVP button carries `event-join-action`.
6. **The "Go Market" redesign is the unmerged branch `origin/proto/cho-tot`** (4 commits, 2026-11-29, built in about five hours). It swaps the home page and the site chrome for a red, light-only shell and drops JSON-LD, the page `h1`, personal sections, rentals, moments, tribes, going counts, past-proof, translated titles, fallback covers, the footer and dark mode. It contains no design document and never touched the event page. No string "Go Market" or "gomarket" exists anywhere on `main`.

## 2. Timeline

### 2.1 Eras

| Era | Dates | What happened to the event page |
|---|---|---|
| A. MVP | 2025-12-24 → 2026-01-10 | Image, title, description, attendees; sidebar card with date, location, spots, chat link, RSVP; organizer. Everything public. |
| B. Feature rush | 2026-01-10 → 2026-02-20 | Media, lightbox, Interested, invitations, sponsors, 12 locales, feedback, materials, floating RSVP bar, celebration, moments-first past layout, playlist, comments, promo media, vibes from last time, reconfirmation. |
| C. Trust and depth | 2026-07-09 → 2026-09-15 | Secret address, linked past edition, tribes, recap card, Activity Graph quick facts, visual-truth rules, bilingual headings, community joins. |
| D. Venue operations | 2026-10-01 → 2026-11-01 | WhatsApp credit, Meet People, preorders, arrival and check-in, language preferences and drinks at RSVP, canonical directions, the "progressive reveal" restructure. |
| E. Calm-down and skin | 2026-11-04 → 2026-11-30 | Floating controls removed, Fog Hour skin, dating privacy, public profiles required, breadcrumbs, playlist moved under the title, games. |

### 2.2 Dated changes to the event route and its components

Intent is quoted from the commit message where one exists. "No body" means the commit has a subject line only.

| Date | Commit | Change | Intent |
|---|---|---|---|
| 2025-12-24 | `1aae0645` | MVP page, 293 lines. Order: event image → title and description → attendees; sidebar: date/time, location, spots, external chat link, RSVP button; organizer. | "dalat.app MVP - events without the noise" |
| 2025-12-25 | `c8ca6888` | Attendee list visible without login; RSVP table publicly readable. | "Bots, spiders, and anonymous users can now see all event info" |
| 2025-12-25 | `55f81cf4` | Add to calendar (Google + ICS). | "Available to all users including non-logged-in visitors." |
| 2025-12-25 | `c6685e9b` | Address field with tap-to-copy. | "tap-to-copy for Grab drivers" |
| 2025-12-25 | `d06a524a` | All times in Đà Lạt time. | "times should always display in Da Lat timezone regardless of viewer's location" |
| 2025-12-25 | `804c48e1` | Waitlist position and auto-promotion explainer. | |
| 2026-01-10 | `4482d54e` | `AttendeeList` component with waitlist; names link to profiles. | |
| 2026-01-10 | `059e05d6`, `4a015dc5` | Image and video upload; poster opens a lightbox. | "Detail page flyer is now clickable to view full size" |
| 2026-01-10 | `b28c6a3a` | Open Graph tags with title, description and flyer. | Social previews |
| 2026-01-11 | `6b6df350` | "Interested" RSVP status; interested count and list. | "low-commitment event interest" |
| 2026-01-11 | `98052a15` | Poster shown uncropped on mobile, capped at 60vh. | "see full event flyers without needing to tap for the lightbox" |
| 2026-01-11 | `9a2cc45a` | URLs, emails and phone numbers in descriptions become links. | |
| 2026-01-12 | `09dd376d` | Invite modal and email invitations. | |
| 2026-01-13 | `efa9fe37` | Sponsors on the event page. | |
| 2026-01-13 | `6d34b2f6`, `dba3d0e4` | 12 locales, localized dates. | |
| 2026-01-13 | `641d6c0a` | Going counts hidden from signed-out visitors; "Sign in to see who's attending" shown in the RSVP card. | "Hide '0 going' from guests" |
| 2026-01-15 | `d7d6e733` | RSVP disabled for past events; emoji feedback; feedback badge. | |
| 2026-01-16 | `fa684996`, `41cef86e` | Back button added, then replaced the same day by the site header. | "When users arrive on event pages via shared links, they now see the standard site header ... instead of a back button that leads nowhere." |
| 2026-01-17 → 01-19 | `e57f1fe2`, `8cc4eece` | "went" and "Who went" for past events. | |
| 2026-01-19 | `8e74ff0d` | Clickable tag chips and tag landing pages. | "Cards → Detail → Tag → Events" |
| 2026-01-19 | `b2cb435c`, `ae8fdbe4`, `1b2a9186` | Poster marked `priority`, CDN loader, preload link; fix for the poster collapsing to zero height on mobile. | LCP from 10.5 s toward 2-3 s |
| 2026-01-21 | `27d89189` | Online events; meeting link only for people going. | |
| 2026-01-23 | `68e3dd10` | Share button for everyone, including signed-out visitors. | |
| 2026-01-23 | `0d4f052f` | Default image constrained to 3:4 and max 60vh on mobile. | "Default event images were taking up the entire viewport on mobile, hiding event information." |
| 2026-01-23 | `5d557259` | Manual LCP preload removed (added four days earlier). | "preloaded but not used" warnings |
| 2026-01-23 | `93a799b7` | Gear icon and auto-saving settings sheet for organizers. | |
| 2026-01-25 | `207ca98f` | Floating RSVP bar first rendered on the page (inside an unrelated commit). | |
| 2026-01-27 | `35afae81`, `3a5dc484`, `6646bad2` | RSVP celebration fireworks restored; floating bar triggers it; floating bar shown only when the sidebar RSVP card is off screen. | "RSVP button visibility" |
| 2026-01-27 | `184ce6cd`, `36bfe023` | Event materials (PDF, audio, video) rendered. | "Materials were being saved but not shown" |
| 2026-01-31 | `bc5c5a2d`, `c332c02a` | RSVP buttons overflowed in French; redesigned as status line, one full-width primary button, text links. | "prevents text overflow issues with longer translations and creates clearer visual hierarchy" |
| 2026-01-31 | `eec8b91d` | Translated image alt text and image metadata. | |
| 2026-02-02 | `fe54bfaa`, `37e7408c`, `3dd154ff` | Past events with moments get a second layout: title → moments showcase → flyer → description. Flyer placed in a collapsed `<details>`. Album cover selection. | "Move moments to hero position for past events (before flyer/info)" |
| 2026-02-02 | `08d01083` | Collapsible removed the same day. | "fix: keep event flyer visible (remove collapsible)" |
| 2026-02-03 | `8ef632a3` | Page-level header removed after a global header was added; actions moved inline. | Double headers |
| 2026-02-03 | `b2ba3fc3`, `8f4bb0a2`, `e634cb0a` | Playlist link added; moved higher the same day; then found missing in the past-with-moments layout and added there. | "The playlist link was only shown in the 'no moments' layout branch." |
| 2026-02-03 | `0e96f6d4` | Comments section. Anyone reads; only people with an RSVP write; anonymous visitors see a login invitation "with social proof". | |
| 2026-02-03 | `286bdb3e` | Add to calendar hidden for past events. | "No point adding a past event to your calendar!" |
| 2026-02-03 | `a1e54aff`, `422a0ab9` | Card images default to `object-contain`; blurred copy of the image fills the frame. | "Event posters with sponsor logos and text are now fully visible." |
| 2026-02-04 → 02-08 | `69b93534`, `ca591ddc`, `fcbe3ce3` | Promo media section; empty state hidden from visitors. | |
| 2026-02-08 | `88de4f43`, `8dddc2c8`, `4d8f63d6` | Three sponsor restyles in one day, ending at logo and name with no card. | |
| 2026-02-08 | `c825727c`, `80caf92e` | Open Graph tags moved into the initial `<head>`. | "Unrecognized crawlers (Zalo, Line, Telegram) never saw OG tags" |
| 2026-02-09 | `07af97e2` | Follows, friends going, For You, activity feed. `AttendeeList` gains `followedUserIds` (followed people highlighted and sorted first). | |
| 2026-02-11 | `5310c762`, `c1930dc0` | Attendee list and "you are registered" state restored after a join on an unapplied table silently returned null. | "made registered users appear unregistered and hid the entire attendee list" |
| 2026-02-11 | `2bf5043a` (unmerged, `origin/claude/show-event-attendees-jvK7N`) | Shows counts and an avatar preview to all visitors; passes `followedUserIds`. Never merged. | "The sidebar RSVP card was hiding attendee counts behind a login gate ... even though RSVPs are publicly readable." |
| 2026-02-12 | `f3a8f352`, `0ddf0c53` | Reminder cascade and organizer reconfirmation badge; check-in system. | |
| 2026-02-12 | `ebf59741` | Image file sharing through the Web Share API removed (added 2026-01-23 in `074bff92`). | "Android WhatsApp treats navigator.share() with files as an image share, burying the URL." |
| 2026-02-16 | `dfaeb2aa` | "More at this venue" block. | Internal linking for search |
| 2026-02-20 | `0bc8970f`, `5728ce85`, `2e341d78` | "Vibes from last time": photos from the previous edition shown when there is no promo media; organizer can pin up to six; "See all" becomes a full-width button. | "visitors see real photos instead of a blank gap"; "big See All CTA" |
| 2026-07-09 | `5d98090f` | Admin can link a past event whose gallery feeds the vibes strip. | |
| 2026-07-09 | `8af65d19` | Secret address: area label and lock hint in public; real address for people going. | |
| 2026-07-20 | `2243ec7f` | Same-creator fallback for the vibes strip removed. | "a poker night appeared under a cycling tour" |
| 2026-07-20 | `71b57528` | On past events "Invite guests" becomes "Add who was there". | "93 photos, '1 went'" |
| 2026-07-20 | `6439a4c0` | Hosting tribe chip; inline "Add to a tribe" for owners. | "events.tribe_id has been written ... since Jan 2026 and never read back anywhere" |
| 2026-07-20 | `41bfec6f` | Self-referencing canonical and hreflang for event pages. | "Every event page inherited the locale layout's HOMEPAGE canonical" |
| 2026-07-22 | `a0c819f2`, `6928557e` | "How it went" recap card on past events; drafts never sent to anonymous visitors. | |
| 2026-08-28 | `6fd2d118` | Activity Graph quick facts. 915 insertions and 643 deletions in the route, of which 374 and 102 remain when whitespace is ignored: mostly reformatting. Layout order unchanged. | No body |
| 2026-08-28 | `08d6cca6` | Event pages index-ready in 12 locales. The same commit deletes the 394-line `CLAUDE.md` and the `AGENTS.md` link to it. | |
| 2026-08-31 | `a046f164` | A new, short `AGENTS.md` is created. It bans "deterministic fact-art, generic gradient cards, templated event posters, placeholder art". | Visual truth standard |
| 2026-09-02 → 09-03 | `8d9dfa93`, `a56d5c5c`, `f713d0fe` | Placeholder image hidden for sourced activities; hero image required; generated visuals disclosed. | AGENTS.md "visual truth standard" |
| 2026-09-08 | `65dd0a5a` | Original title shown under the translated title. | Bilingual headings |
| 2026-09-12 | `6df93445`, `38dc11cd` (#51) | Community join during RSVP; fireworks restored again. | "Restore RSVP fireworks and celebrate community joins" |
| 2026-09-15 | `ebb2f22f` | Community picker removed from the public page (added 2026-07-20). | "Keep the hosted-by chip; set the host when creating the event." |
| 2026-10-01 | `98e62806` | "via Life in Đà Lạt on WhatsApp" credit; raw group link never rendered. | |
| 2026-10-02 | `5e760671` | Meet People: an "event People" section and sharing toggle on event pages. | Opt-in introductions |
| 2026-10-27 | `45831ed8`, `381f997e` | Venue preorder card; guest arrival and staff desk. | |
| 2026-10-27 | `03580106` | `EventLocation` component with canonical directions and precise pins. | |
| 2026-10-27 | `e7e2856d` | **The restructure.** See section 4.F for the full list. Attendance card moved from the sidebar to directly under the title; poster moved below description; attendee list, comments and add-to-calendar gated to signed-in visitors; "Sign in to join" button. | No body |
| 2026-10-28 | `fba30974` | Going and interested count links to `#attendees`. | |
| 2026-10-28 | `e5ffaa59`, `999c6774`, `11ded66a`, `b924f70b` | Language preferences and sponsored drinks collected at RSVP; practice panel. | |
| 2026-11-01 | `cb714df3` | Event People section removed from the page. | "The feature is not active enough to justify the extra step in the event experience." (`docs/plans/2026-10-02-meet-people.md:11`) |
| 2026-11-04 | `c17a37ba` | Floating RSVP bar deleted from the page; all persistent chrome made static on event routes; upload button hidden there. | "Event tasks use one page scroll; persistent app chrome must not cover them." (`app/[locale]/events/[slug]/layout.tsx:4`) |
| 2026-11-10 | `58794556` (#115) | Fog Hour preview at `/v3`. The event route file is not in the diff. | |
| 2026-11-11 | `7fbc715b`, `e8452fce` | Public counts come from an aggregate function; restrictive privacy policy on RSVP rows; a bare "Sign in to see who's attending" link added at `#attendees` for signed-out visitors. | "site-wide activity privacy" |
| 2026-11-11 | `e4f100ae` (#125) | Fog Hour released to everyone, 8 h 38 min after the preview merged. | |
| 2026-11-11 | `9658e341` (#127) | Cancel and "Just interested" folded behind "Change RSVP"; "Welcome in" card removed; check-in moved into the attendance card and shown only while arrival is open. | "Changing your mind is rare: keep it one tap away, not two buttons deep in the card." |
| 2026-11-11 | `4e020a0f` (#128) | Home cards show "n going" when at least three people are going. | |
| 2026-11-18 | `880500c4` (#135), then `86e5df5c` (#136), `52c3302a` (#137), `e14bb7ab` (#138) | Promo videos play on the page again; a row of actions is added under every promo thumbnail (`components/events/promo-media-actions.tsx`). On the live specimen this reads "Share · Save to Photos · Moments" eight times in a row. | "Return event films to the page and add promo media actions" |
| 2026-11-22 | `35619b63` | Old slugs redirect for signed-out browsers (they were getting a soft 404). | |
| 2026-11-22 | `6b13e044` (#153) | Breadcrumbs and history controls replace the actions-only bar. | "Make it easy to return from Moments" |
| 2026-11-23 | `8ad04dad` (#158) | A display name and username are required to RSVP; anonymous sessions count as signed out; organizer card hidden when there is no public name. | "A default handle must not expose an email address, phone number or provider ID." |
| 2026-11-23 | `e3b49590`, `96cbba2c` (#163) | Named contact links with platform icons; meeting pin. | |
| 2026-11-23 | `a1842e77` (#161) | Moments open as a gallery, not a full-screen cinema: 2,311 lines deleted, 639 added. | "open event galleries before cinema" |
| 2026-11-26 | `f26373e6` (#167) | Playlist card with three track titles moved to directly under the title, above the location. Total duration dropped. | "Show event playlists up top" |
| 2026-11-28 | `abcaf3cb` | Unknown times render as TBD, never as 11:59 PM. | "showed a fake clock" |
| 2026-11-29 | `25211bd7` (#180) | RSVP language sheet restructured so the Confirm button stays pinned at the bottom of the sheet on mobile. The diff is in `components/arrival/*`, not the page. | "Keep mobile RSVP confirmation visible" |
| 2026-11-30 | `5a062609` (#181) | "Games at this event" inserted into the attendance card. | |

## 3. What a visitor saw, in order, at four points

**MVP, 2025-12-24** (`1aae0645:app/events/[slug]/page.tsx:117-261`): poster · title · description · attendees · [sidebar] date, location, spots, chat link, RSVP · organizer.

**2026-02-20** (`2e341d78:app/[locale]/events/[slug]/page.tsx:976-1364`), upcoming event: poster · title · series line · description · tags · playlist link · sponsors · promo and vibes · materials · attendees · comments · [sidebar, below everything on mobile] date, location, spots or sign-in hint, chat link, RSVP, add to calendar · organizer · moments · more from organizer · more at venue · floating RSVP bar on mobile.

**2026-10-26** (`e7e2856d~1`), upcoming event: same order as February with the poster still first and the RSVP card still in the sidebar. On a phone the in-page RSVP card sat below the attendee list and comments, which is why the floating bar existed.

**Today** (`5a062609:app/[locale]/events/[slug]/page.tsx`), upcoming event, signed out:
breadcrumbs and share (1556-1597) · title (1705) · original-language title (1721) · playlist card (1726) · location card (1727) · attendance card with date, time, contact links, "Sign in to join", games (1728, built at 1306-1488) · translation notice (1730) · description clamped to three lines (1737-1742) · tags (1745) · **poster** (1754-1777) · quick facts for sourced events (1811) · sponsors (1829) · promo gallery (1832) · materials (1845) · "Sign in to see who's attending" link (1859) · [sidebar] organizer (1895) · tribe (1946) · moments preview (1961) · more from organizer (1971) · venue links and preorder (1981-1993) · more at venue (1996).
Signed in adds: counts line (1386-1409), add to calendar (1468), attendee list (1860), comments (1880), reconfirmation for organizers (1850).
The poster still carries `priority` (1767) although it is no longer the first thing on screen.

## 4. Recurring themes

### A. The poster keeps being demoted by refactors and restored by the owner

- Collapsed behind a disclosure: `3dd154ff` (2026-02-02). Restored the same day: `08d01083`.
- Moved below the text: `e7e2856d` (2026-10-27). Complained about on 2026-12-01.
- Related poster fixes that all point the same way: show it whole (`98052a15`), do not crop text and sponsor logos (`a1e54aff`), do not let it swallow the viewport (`0d4f052f`, max 60vh), do not let it collapse (`1b2a9186`), open it full size on tap (`4a015dc5`).
- The component that renders it has had no functional change since January apart from credits: `components/events/event-media-display.tsx` (9 commits, last layout change `1b2a9186`, 2026-01-19).

### B. "Who's going" visibility has no stable rule

| Date | Commit | Signed-out visitor sees |
|---|---|---|
| 2025-12-25 | `c8ca6888` | Full attendee list and counts |
| 2026-01-13 | `641d6c0a` | Attendee list, but no counts; "Sign in to see who's attending" |
| 2026-02-11 | `2bf5043a` (never merged) | Proposed: counts and avatar preview for all |
| 2026-10-27 | `e7e2856d` | No counts, no list, no comments, no hint at all |
| 2026-11-11 | `e8452fce` | A text link "Sign in to see who's attending"; identities blocked by policy |

At the same time the home page shows "n going" to everyone when the count is at least three (`components/home/v3/fog-featured-card.tsx:151-157`, `lib/events/social-proof.ts:16-21`). The event page hides the same number from the same visitor (`app/[locale]/events/[slug]/page.tsx:1385-1409`). The privacy document allows counts for anonymous callers (`docs/product/2026-11-11-private-dating.md:41-46`), so the event page hides more than the privacy rule requires.

The reason given for hiding counts in January was embarrassment, not privacy: "Hide '0 going' from guests". The later rule that solves the same problem without a login wall is `MIN_VISIBLE_GOING = 3` with past-proof as the substitute (`lib/events/social-proof.ts:16-21, 70-79`). The event page does not use `shouldShowGoingCount` or `getPastProof`; only cards do.

### C. Keeping the RSVP reachable on a phone

1. RSVP card in the sidebar, which on one column falls below all content (`1aae0645` onward).
2. Floating bottom bar added (`207ca98f`, 2026-01-25), then touched by 17 later commits, among them: celebration (`3a5dc484`), visibility (`6646bad2`), share and calendar (`1081d705`, `ebf59741`), community join (`6df93445`, `38dc11cd`, `5be930a6`), drinks (`854f8c90`), profiles (`8ad04dad`).
3. Card moved to the top of the content (`e7e2856d`, 2026-10-27).
4. Floating bar removed a week later because it was now a duplicate (`c17a37ba`, 2026-11-04). Comment left in the page: "RSVP remains available in the page instead of a second floating bar." (`page.tsx:1416`).
5. Sheet button pinned (`25211bd7`, #180).

`components/events/floating-rsvp-bar.tsx` still exists and is rendered nowhere outside tests. `RsvpCardObserver` still wraps the button (`page.tsx:1418`) although the bar it informed is gone.

### D. Blocks that have moved more than once

- **Playlist link:** added below moments (`b2ba3fc3`) → "move playlist link higher" the same day (`8f4bb0a2`) → patched into the second layout (`e634cb0a`) → moved to directly under the title, above the location (`f26373e6`, #167).
- **Moments:** sidebar preview → hero for past events (`fe54bfaa`) → full-screen immersive view → gallery first, immersive view deleted (`a1842e77`, #161).
- **Flyer for past events:** hero → collapsed → visible after moments (`08d01083`).
- **Check-in:** separate "Welcome in" card → inside the attendance card, time-boxed (`9658e341`).
- **Series label:** text line "Part of series: …" with a recurrence badge → icon-only button (`e7e2856d`).
- **Vibes "See all":** small link → "big See All CTA" (`2e341d78`) → icon-only link (`e7e2856d`).
- **Sign-in hint for attendees:** in the RSVP card (`641d6c0a`) → gone (`e7e2856d`) → bare link far down the page (`e8452fce`).

### E. Two parallel layouts cause omissions

Since 2026-02-02 the route renders one of two JSX trees: past event with moments (`page.tsx:1604-1699`) or everything else (`1700-1809`). Title, series, playlist, location and translation notice are duplicated in both. `e634cb0a` documents the cost: the playlist link "was only shown in the 'no moments' layout branch". `f26373e6` had to insert `{playlistPreview}` twice.

### F. "Simplify" commits remove functions without saying so

`e7e2856d` has no commit body. Reading its diff, it did all of this:

1. Moved the poster below title, location, attendance card, description and tags.
2. Moved the attendance card from the sidebar to under the title for upcoming events.
3. Gated to signed-in visitors: attendee list, event People, add to calendar (public since `55f81cf4`), and comments on upcoming events.
4. Deleted the signed-out hint "Sign in to see who's attending" from the card.
5. Reduced the series line to an icon and dropped `SeriesBadge`.
6. Removed tap-to-copy address (`CopyAddress`, a 2025-12-25 feature "for Grab drivers"), the link from the venue name to the venue page, and the separate Directions and View on map buttons. `components/events/event-location.tsx:6-12` still declares a `venue` prop it no longer uses; `components/events/copy-address.tsx` still exists.
7. Replaced the vibes header (title plus source event name) with an icon link and deleted the full-width "See all" button the owner had asked for in February.
8. Cut the description clamp from four lines to three.
9. Hid "More at this venue" whenever the organizer has other events.
10. Introduced guest join ("Sign in to join"), the `event-join-card` look ("restrained light, clear hierarchy, no moving decoration", `app/globals.css:1175-1183`), and an install prompt that waits for three visits.

Items 1, 3, 4, 6 and 7 are each a function or a piece of data that disappeared for some or all visitors. This is the same failure the owner describes in the Go Market attempt, five weeks earlier and inside the main branch.

### G. Image truth and fit are settled rules

- Posters contain text and logos: default `object-contain` with a blurred fill (`a1e54aff`, `422a0ab9`); `image_fit: "cover"` and `focal_point` are per-event overrides (`components/home/v3/fog-featured-card.tsx:59-63`).
- Titles go in their own panel, not over the poster (`e9eb76fc`: "Addresses hackathon feedback about event title visibility").
- No placeholder art for sourced activities (`8d9dfa93`); generated imagery is disclosed (`f713d0fe`, `140c6561`, `AGENTS.md` "Activity Graph visual truth standard").
- Deterministic "fact-art" was built (`6fd2d118`, 2026-08-28, `lib/activity-graph/fact-art.ts`) and banned in `AGENTS.md` three days later (`a046f164`, 2026-08-31).
- Borrowed photos from a previous edition are allowed only by series, pin or admin link (`2243ec7f`).

### H. Twelve locales break tight layouts

`bc5c5a2d` (French "Juste intéressé" overflowed two side-by-side buttons), `c332c02a` (stacked layout as the fix), `65dd0a5a` and `889c8daa` (the original text must stay reachable). 337 of 1,715 commit messages mention i18n, translation or locale (`git log -i --grep`, which searches subject and body).

### I. Rewriting instead of extending causes repeat regressions, and the warnings get lost

- `c9c43846` (2026-02-03): "fix: restore cover_moment_id preference in moments strip (3rd time)". The fix added a warning to `CLAUDE.md`: "THIS HAS BROKEN COVER IMAGES THREE TIMES."
- `08d6cca6` (2026-08-28) deleted `CLAUDE.md` (394 lines); `a046f164` (2026-08-31) started a new `AGENTS.md` from scratch. The moments-strip warning, the 44 px touch-target rule ("Mobile-First Touch Targets") and the pointer to `VIBE.md` are not in today's `AGENTS.md`. `VIBE.md` still exists at the repository root and is referenced by nothing in `AGENTS.md`.
- Fireworks were "restored" twice (`35afae81`, `38dc11cd`); past-moment curation once (`c449e2fc`); event page queries once (`5310c762`); promo films once (`880500c4`).

### J. Visual changes shipped without being looked at

- `docs/events/arrival.md` (added in `9658e341`): "the signed-in event card was not viewed in a browser before release."
- `docs/plans/2026-11-17-dalat-modernization-plan.md:40`: "Not verified: anything visual. Nobody has seen these changes in a browser. Check on a phone before merging."
- Fog Hour went from opt-in preview to every visitor in 8 h 38 min overnight (`58794556` 2026-11-10 19:47 → `e4f100ae` 2026-11-11 04:25, both −05:00).

### K. Zalo is the main way links travel, and its browser is hostile to sign-in

- `c90a9d31`: "Zalo matters most here: it's how these albums actually get shared".
- `a2031e0a`: "Google OAuth blocks logins from embedded WebViews (Facebook, Messenger, Instagram, Zalo, etc.) with 403 disallowed_useragent."
- `0df4db69`: Zalo's web view cannot save files; the only action that works is opening Safari.
- `c825727c`: Zalo's crawler only reads tags in the initial `<head>`.
- 28 commit messages mention Zalo.

A "Sign in to join" or "Sign in to see who's attending" wall is therefore weakest exactly where the owner's test case starts.

## 5. Fog Hour (PR #115 and follow-ups)

**What it is.** A skin scoped to `html.fog` plus a new home page.
- `58794556` (#115, 2026-11-10): tokens in `app/globals.css:532-615` ("Morning Mist" light, "Pine Night" dark, `--sun` "Dã quỳ (wild sunflower): the one primary action per screen"); 3 px radius scale (`543-550`, `tailwind.config.ts`); Bricolage Grotesque for `h1`-`h3` only (`619-628`, `app/layout.tsx:7-15`, not preloaded); component classes `fog-cap`, `fog-chip`, `fog-cta`, `fog-scoop`, `fog-scrim`, `fog-frame-line`, `fog-drift` (`706-839`); home components in `components/home/v3/`. A mechanical sweep to `rounded-pill` touched 79 of the 95 files; in `components/events/attendee-list.tsx` and `components/events/promo-media-section.tsx` that one class swap is the whole change.
- `c2a22af2` (#119): whole site browsable under `/v3`; shared rules so "every page reads as Fog Hour": tab lists as timetable boards (`642-667`), the event join button as the yellow primary action (`681-692`).
- `b52f19ba` (#120): remaining round buttons squared (`696-698`).
- `e4f100ae` (#125): `fog` class set for every visitor (`app/layout.tsx:93`); "/" renders the new home; bottom bar reduced to Map, Calendar, News, More; header theme toggle removed.
- `9658e341` (#127): practice panel and attendance card restyled.
- `4e020a0f` (#128): going count on home cards.

**What was kept.** Routes, data, component structure of every page other than home. Body text stays on the system font stack. Avatars, dots and form toggles keep their circle.

**Where it is incomplete.**
1. `app/[locale]/events/[slug]/page.tsx` is not in the #115, #119, #120 or #125 diffs. #127 changed 14 lines. The page layout is pre-Fog.
2. A search for `fog-` and `data-fog` in `app/[locale]/events/[slug]/` returns nothing. `fog-cap`, `fog-chip`, `fog-cta`, `fog-scoop`, `fog-scrim` are used only in `components/home/v3/*`, `components/navigation/mobile-bottom-nav.tsx` and `components/practice/practice.css`.
3. The page still uses pre-Fog shapes and a second yellow: `rounded-xl` cards and an amber glow ring for sponsored posters (`page.tsx:1758`, `ring-amber-400/80`), next to a rule that reserves yellow for one action.
4. The stylesheet still describes itself as a preview: "FOG HOUR PREVIEW (html.fog) ... The redesign, opt-in: /v3 adds .fog to `<html>` for that tab" (`app/globals.css:523-530`). The graduation steps written there ("move these token values into :root / .dark, drop the html.fog prefixes") were not done; the release added one class name instead.
5. The components the release retired are still in the tree and rendered nowhere: `EventFeedScrollable`, `EventFeedImmersive`, `HeroSection`, `HeroImageQuickActions` (checked with a search for their JSX tags outside tests). The commit says so: "The previous homepage components ... are no longer rendered; the admin homepage hero image has no effect now."

**The intent worth carrying to the event page** (from the home card, `components/home/v3/fog-featured-card.tsx:41-45, 75, 120-166`): "one full-bleed photo, one action"; 4:5 frame on phones; a grain scrim and hairline frame over the photo; small caps chips for time and live state; venue in caps above the title; going count only when at least three; one yellow button.

## 6. The "Go Market" prototype

**Where it is.** Remote branch `origin/proto/cho-tot`, four commits not on `main`, merge base `1a524307` (2026-11-28):

| Commit | Time (−05:00) | Subject |
|---|---|---|
| `0c518984` | 2026-11-29 00:10 | feat(go): GO!-style mobile prototype at /go (home + categories) on real events |
| `cbe539e1` | 2026-11-29 00:12 | fix(go): layout params type for Next typed routes |
| `5d22bea1` | 2026-11-29 05:00 | feat(go): global GO shell (top bar + 5-tab footer), Explore directory, Account hub, language sheet, behind NEXT_PUBLIC_GO_SHELL |
| `90b6439b` | 2026-11-29 05:00 | chore(go): rebuild preview with NEXT_PUBLIC_GO_SHELL=1 |

28 files, 2,219 insertions: `components/go/*`, `lib/go/*`, `app/[locale]/go/*`, 90 `go.*` strings in each of the 12 locale files, and edits to `app/[locale]/layout.tsx` and `app/[locale]/page.tsx`. No file under `docs/`. No trace on `main`: a case-insensitive search for "go market", "gomarket", "go-market" returns nothing, and `git log --all --grep` finds nothing.

**What it does.** With the build flag on, `app/[locale]/page.tsx` returns `<GoHome>` before anything else, and the layout swaps `SiteHeader` for `GoTopBar`, `MobileBottomNav` for `GoTabs`, and omits `GlobalFooter`. The code names its own model: "Red icon grid, the heart of the GO! look" (`origin/proto/cho-tot:components/go/go-home.tsx:162`), "Two wallet-style cards overlapping the header" (`:138`). `lib/go/flag.ts` states the plan: "Graduation: make it the default and delete the old chrome."

**What it dropped** (each row verified by reading the branch against `main`; paths in the right-hand column are on `origin/proto/cho-tot`):

| Existing on `main` | In the prototype |
|---|---|
| WebSite JSON-LD and LCP preload (`app/[locale]/page.tsx` on main) | Skipped: the early `return <GoHome>` precedes both |
| Page `h1` (`components/home/v3/fog-headline.tsx:17`) and the create-event button | No `h1` on the home page; create moved to a tab |
| Time board linking to `/tonight` and `/this-weekend` | Tiles link to `/go/categories?c=…`, a noindex prototype route |
| "Your events" for signed-in people | Absent |
| Rentals strip, moments strip, tribes strip | Absent |
| Going count, capacity, past-proof line, photographer credit | Absent from every tile (`components/go/event-tile.tsx`) |
| Translated event titles (`getEventTranslationsBatch` in `fog-feed.tsx:141`) | Raw `event.title` (`lib/go/tile-text.ts:31`) |
| Fallback cover from a past edition (`getCardCoverUrl(image, social)`) | `getCardCoverUrl(event.image_url, undefined)`; events without a photo render an empty grey square |
| Tags from `ai_tags` and tag pages | Regular expressions over the title and venue name (`lib/go/catalog.ts:25-41`) |
| One event per venue, featured placement (`639a05b0`, `e36ddcae`) | "first event with a photo that is live or today" |
| Header navigation (Events, Experiences, Moments, Dating, sign in) and footer | Red bar with brand, search, language, bell. No footer. The destinations survive only as a 27-icon directory at `/go/explore` (`app/[locale]/go/explore/page.tsx:13-53`) |
| Mobile-only bottom bar (`lg:hidden`) | Tab bar on every screen width; `lg:pb-0` removed from the main element |
| Dark theme (the owner's phone is in dark mode) | Forced light: `[color-scheme:light]` in every GO file, white cards, while the Account screen still offers a theme toggle (`components/go/go-account.tsx:123`) |
| Fog Hour tokens | None used; `#d71920` hard-coded about 20 times, `#ffd23f` for the call to action |
| Real RSVP action | A "Join" pill on each tile that is a decorative `<span>` inside the tile link (`components/go/event-tile.tsx:66-68`) |

It respected one house rule: all new interface strings exist in 12 locales.

**It never reached the event page.** Tiles link to `/events/{slug}`, which renders the existing page inside the red shell.

**Why it failed, in process terms.** No feature inventory, no parity list, no written intent, a full-page early return that bypasses the existing page instead of composing its parts, a different palette and theme model from the one released 18 days earlier, built overnight.

## 7. Alive homepage and v3: intent that applies to the event page

`docs/superpowers/specs/2026-07-09-alive-homepage-design.md` (status: "Approved by Yan (both phases)"):
- The problem statement: "The homepage reads as a generic template site" (line 7) and "low counts make the app look dead, which keeps counts low" (line 14).
- Real history instead of weak numbers: a real photo from the last edition as cover (lines 25-44); "12 went · 167 photos last time" (lines 46-56); "Never render '0 going'": counts under three are not shown (lines 58-61).
- Photographer credit as a loop: "attendees compete to shoot next week's cover" (lines 42-44).
- Goals are "verifiable" and guarded by a test that fails the build (lines 16-21, 74-76).
- Fragile queries are not rewritten: "The `get_homepage_moments_strip` family has broken three times; we don't touch its ORDER BY" (lines 37-38).
- Phase 2 "Ghost Boost": about twelve seeded profiles that RSVP to quiet events, "Ghosts never post, comment, follow, or appear in anything but RSVP lists", withdrawn three hours before start, behind `GHOST_BOOST_ENABLED` (lines 78-99). The cron route exists at `app/api/cron/ghost-boost/route.ts` (`df7d21ec`).

Later home decisions that state a preference: "Improves UX for low event volume by making all content visible without tabs" (`2e521024`); "add honest city pulse navigation" (`89a61ef2`); "keep discovery truthful" (`f42348c2`); one event per venue "so a nightly residency cannot fill the page" (`639a05b0`); the time board "never invents activity when the lifecycle query says nothing is live" (`components/home/v3/fog-time-board.tsx:10-14`).

The event page uses none of the past-proof data even though the specimen event is a weekly series with a linked previous edition.

## 8. Added to the event page, then removed

| Feature | Added | Removed | Reason on record |
|---|---|---|---|
| Back button in page header | `fa684996` 2026-01-16 | `41cef86e` same day | Leads nowhere for people arriving from a shared link |
| Manual LCP preload link | `ae8fdbe4` 2026-01-19 | `5d557259` 2026-01-23 | Size mismatch, "preloaded but not used" |
| Image file in Web Share | `074bff92` 2026-01-23 | `ebf59741` 2026-02-12 | Android WhatsApp buried the link |
| Collapsed flyer on past events | `3dd154ff` 2026-02-02 | `08d01083` same day | "keep event flyer visible" |
| Page-level site header | `41cef86e` 2026-01-16 | `8ef632a3` 2026-02-03 | Global header made it a duplicate |
| Same-creator fallback for vibes | `0bc8970f` 2026-02-20 | `2243ec7f` 2026-07-20 | Wrong event's photos shown |
| Inline "Add to a tribe" picker | `6439a4c0` 2026-07-20 | `ebb2f22f` 2026-09-15 | Hosts could be reassigned from the public page |
| Deterministic fact-art covers | `6fd2d118` 2026-08-28 | banned in `AGENTS.md`, `a046f164` 2026-08-31 | Visual truth standard |
| Series text label and recurrence badge | `019ee64c` 2026-01-15 | `e7e2856d` 2026-10-27 | None given |
| Tap-to-copy address, venue link, two map buttons | `c6685e9b` 2025-12-25, `03580106` | `e7e2856d` 2026-10-27 | None given |
| Public attendee list, comments and calendar for signed-out visitors | 2025-12-25, 2026-02-03 | `e7e2856d` 2026-10-27 | None given ("reveal actions progressively" in the subject) |
| "See all" button under vibes | `2e341d78` 2026-02-20 | `e7e2856d` 2026-10-27 | None given |
| Event People section and sharing toggle | `5e760671` 2026-10-02 | `cb714df3` 2026-11-01 | "not active enough to justify the extra step" |
| Floating mobile RSVP bar | `207ca98f` 2026-01-25 | `c17a37ba` 2026-11-04 | Duplicate after the card moved up; floating chrome covered tasks |
| Floating camera button on event pages | `37e7408c` 2026-02-02 | hidden on event routes by `c17a37ba` 2026-11-04 | Same |
| "Welcome in" card | `381f997e` 2026-10-27 | `9658e341` 2026-11-11 | Duplicate drink summary |
| Always-visible Cancel and "Just interested" | `c332c02a` 2026-01-31 | `9658e341` 2026-11-11 | "Changing your mind is rare" |
| Playlist total duration | `b2ba3fc3` 2026-02-03 | `f26373e6` 2026-11-26 | None given |
| Full-screen immersive moments view | `137de16d` 2026-02-03 | `a1842e77` 2026-11-23 | Gallery first |

Still in the tree but rendered nowhere: `components/events/floating-rsvp-bar.tsx`, `components/people/event-people.tsx`, `components/events/copy-address.tsx` (on the event page), `components/events/event-feed-scrollable.tsx`, `components/events/event-feed-immersive.tsx`, `components/home/hero-section.tsx`. `AttendeeList` accepts `followedUserIds` (`components/events/attendee-list.tsx:17, 60-70`) but the page does not pass it (`page.tsx:1860-1865`).

## 9. Lessons

Each line is a rule for the redesign with the commit that taught it.

**Do**

1. Put the poster first and whole. It was first for ten months; both attempts to demote it were rejected (`08d01083`; the 2026-12-01 brief against `e7e2856d`).
2. Show the poster uncropped with a height cap so facts stay on the first screen (`98052a15`, `0d4f052f`: 60vh; `a1e54aff`).
3. Keep text off the poster; give the title its own space (`e9eb76fc`).
4. Keep exactly one primary action in the dã quỳ yellow (`app/globals.css:533, 680-692`; `c332c02a`).
5. Keep the RSVP reachable without scrolling past content on a phone; that need produced the sidebar, the floating bar and the top card in turn (`6646bad2`, `e7e2856d`).
6. Show counts only when they flatter and substitute real history when they do not (`lib/events/social-proof.ts:16-21`; spec lines 46-61).
7. Use real photos from the previous edition as proof, and only from a series, a pin or an admin link (`0bc8970f`, `2243ec7f`, `5d98090f`).
8. Write a feature and data inventory before moving anything, and tick every item off against the new layout. `e7e2856d` and `proto/cho-tot` both skipped this and both lost functions.
9. Render one layout with conditional sections instead of parallel trees (`e634cb0a`).
10. Design every label for the longest of 12 locales and keep the original text reachable (`bc5c5a2d`, `65dd0a5a`, `AGENTS.md` translation section).
11. Assume the first visit happens inside Zalo's browser: preview tags in the initial head, no file downloads, Google sign-in blocked (`c825727c`, `0df4db69`, `a2031e0a`).
12. Disclose generated imagery wherever it appears and never mix it with real photos unmarked (`f713d0fe`, `140c6561`, `AGENTS.md`).
13. Say unknown things honestly: TBD, not a fake time; nothing "live" unless it is (`abcaf3cb`, `fog-time-board.tsx:10-14`).
14. Look at the result on a phone, signed out and signed in, before calling it done (`docs/events/arrival.md`; modernization plan line 40).
15. Put durable rules where the next agent will read them and protect them with a check; prose alone was deleted once (`c9c43846` then `08d6cca6`).
16. Write the reason in the commit body. The most consequential layout commit on this page has none (`e7e2856d`).

**Don't**

1. Don't copy a reference app's structure, palette or theme. `proto/cho-tot` hard-coded another brand's red, forced light mode and bypassed the page it replaced.
2. Don't replace a page with an early return to a new component; compose the existing sections (`origin/proto/cho-tot:app/[locale]/page.tsx`).
3. Don't hide the poster behind a disclosure or below the text (`3dd154ff`, `e7e2856d`).
4. Don't remove a capability under the word "simplify" without listing it (`e7e2856d`: copy address, venue link, calendar for guests, See all).
5. Don't put a login wall in front of proof. January's reason was a zero count, which the three-or-more rule already solves (`641d6c0a`, `lib/events/social-proof.ts`).
6. Don't add floating or sticky chrome on event routes without reopening the 2026-11-04 decision in writing (`c17a37ba`, `docs/events/practice-rehearsal.md`).
7. Don't expose attendee identities to anonymous visitors by loosening a query. A restrictive policy forbids it and a per-person audience setting exists (`supabase/migrations/20261201010000_private_dating.sql:272-288`).
8. Don't add a step to the event page for a feature nobody uses yet (`cb714df3`).
9. Don't show two of the same control (`c17a37ba` "duplicate mobile RSVP bar"; `9658e341` "duplicate drink summary"; `8ef632a3` double headers).
10. Don't use placeholder or template art as a hero (`8d9dfa93`, `AGENTS.md`).
11. Don't borrow photos by guesswork (`2243ec7f`).
12. Don't spend a second yellow: the sponsored-poster ring uses amber next to the yellow action (`page.tsx:1758`).
13. Don't rewrite fragile shared queries to feed a new layout; add data beside them (spec lines 37-38; `c9c43846`).
14. Don't release a visual change to everyone hours after its preview (`58794556` → `e4f100ae`).
15. Don't leave the retired version in the tree as if it were live (`floating-rsvp-bar.tsx`, `event-people.tsx`, the "PREVIEW" comment at `app/globals.css:523-530`).
16. Don't call a skin a redesign. Fog Hour changed tokens on this page, not what a visitor sees first.

## 10. What the owner evidently cares about

| The owner cares about | Evidence |
|---|---|
| The poster being seen | `08d01083` "keep event flyer visible"; `98052a15`; `a1e54aff` "posters with sponsor logos and text are now fully visible"; AGENTS.md: "Every published event must have a visible hero image. Missing media is a publication blocker" |
| Truth over polish | AGENTS.md visual truth standard and Lâm Viên rule ("never guess a time, price, or claim public entry"); `f42348c2` "keep discovery truthful"; `89a61ef2` "honest city pulse"; `abcaf3cb`; `2243ec7f` |
| The app looking alive, with real proof | Alive-homepage spec lines 7-14 and 46-61; `4e020a0f` (#128); `0bc8970f` |
| Less to read, fewer steps | 37 commit messages with "simplify", 14 with calm, declutter or cognitive load: `9b856a81` "remove instructional text to reduce cognitive load", `067cd1a3`, `0c903bd5` "declutter bottom nav", `9658e341` "a calmer attendee card", `3821cab9` "Simplify the event posting form" |
| Phones first | 105 commit messages mention mobile; `0d4f052f`; `6646bad2`; `25211bd7` (#180); the deleted 44 px touch-target rule |
| Nothing covering the task | `c17a37ba`; `5292d357` "replace persistent footer with dismissible status toasts"; `284ff52a` "keep mobile setup action unobstructed" |
| Strangers arriving from a shared link | `41cef86e` "deep-linked visitors"; `68e3dd10` share "for everyone (including non-logged-in users)"; `8b69206f` "easy to find before sign-in"; `35619b63`; `c825727c` |
| Zalo | `c90a9d31` "Zalo matters most here"; `fc8d5433` Zalo share in the RSVP celebration; `d2755460` "preserve Zalo sign-in" |
| All twelve languages | 337 commit messages; AGENTS.md "Translation is a release requirement" |
| Privacy with consent | `8af65d19` secret address; `98e62806`; `docs/plans/2026-10-02-meet-people.md:7` ("eligibility allows discovery; mutual interest allows contact"); `docs/product/2026-11-11-private-dating.md`; `8ad04dad` |
| Things staying fixed | `c9c43846` "(3rd time)"; 24 commit messages with "restore"; ratchet tests (`845d3376`, `41bfec6f` "no blanket disallow ever again") |
| A warm voice | `VIBE.md`: "Warm, not corporate"; `1a685cc2` "fun rotating placeholders"; RSVP fireworks restored twice |
| Moments and music as part of an event | `fe54bfaa`, `a1842e77` (#161), `f26373e6` (#167), `880500c4` (#135) |
| Fast pages | 63 commit messages on performance or LCP; `35965463` "ludicrous speed" |

## 11. Decisions on record that the new brief collides with

The design document should name each of these and state the new decision, so the next agent does not "fix" it back.

1. **Sticky or floating RSVP.** Removed 2026-11-04 (`c17a37ba`). Rule in `docs/events/practice-rehearsal.md`: "Live event pages and their host/arrival subpages use normal page scrolling. The site header, bottom navigation, playback controls and actionable notices stay in the document flow."
2. **Attendee identities for signed-out visitors.** Forbidden since 2026-11-11: `dating_private.can_view_activity` returns false when there is no signed-in user (`20261201010000_private_dating.sql:275`) and is attached to RSVP rows as a restrictive policy (`:285`). Each member has an activity audience; people who turn on dating "start with activity visible only to themselves and authorized event hosts" (`docs/product/2026-11-11-private-dating.md:37-41`). Blocks hide activity in both directions.
3. **"Which other events they went to."** The friend-activity functions were bound to the same predicate on 2026-11-11 (`docs/product/2026-11-11-private-dating.md:43-46`). Meet People states: "Event attendance is not automatically dating context" and keeps discovery, contact and meeting as three separate permissions (`docs/plans/2026-10-02-meet-people.md:7, 80`).
4. **Counts under three.** Hidden by rule on cards (`MIN_VISIBLE_GOING`). The specimen has 11 going, so it passes; the design needs a state for events that do not.
5. **Seeded attendees.** If Ghost Boost is on, some avatars in "who's going" belong to seeded profiles that by design have no history. Any "what else they attended" view would expose or misrepresent them.
6. **Public profile required to join** (`8ad04dad`): every attendee has a display name and a username; anonymous sessions are treated as signed out (`page.tsx:551`).
7. **Organizer card hidden without a public name** (`8ad04dad`).
8. **Guest calendar export** was public from 2025-12-25 to 2026-10-27 and is now signed-in only (`page.tsx:1468`) with no stated reason.

## 12. Unverified

- Whether the redesign "on my desktop" contains more than the four commits pushed to `origin/proto/cho-tot`. Only pushed work is visible.
- Which real app "Go Market" / "GO!" refers to. The repository records the name "GO!", the branch name `proto/cho-tot` and the colours, nothing else.
- Whether `GHOST_BOOST_ENABLED` is on in production and whether any of the eleven people going to the specimen event are seeded profiles. No database or environment access.
- Whether production has every migration cited here applied. I read migration files, not the live schema.
- The author's reasoning for `e7e2856d`, `c17a37ba`, `6fd2d118` and `f26373e6`'s removal of the duration: none of these has a commit body.
- How the GO shell looked in a browser. I read code only.
- The content of pull request discussions (#115, #125, #158, #161, #167, #180). The GitHub connector was unavailable; only squash-commit messages were read.
- Whether `#180` was a response to a report from a real event night. The message does not say.
- Whether the legacy flip card that shows "friends going" avatars (`components/events/event-card.tsx:342`) is still reachable from any live route. I did not trace it.
- The 2026-02-20 to 2026-07-09 gap: no commits touch the event route in that window; I did not look for the reason.

## 13. Reproduce

```
cd the repo root
git log --follow --format='%h %ad %s' --date=short -- 'app/[locale]/events/[slug]/page.tsx'   # 149 commits
git log --format='%h %ad %s' --date=short -- components/events                                # 416 commits
git show e7e2856d -- 'app/[locale]/events/[slug]/page.tsx' components/events/event-location.tsx components/events/promo-media-section.tsx
git show c17a37ba --stat ; git show 08d01083 -- 'app/[locale]/events/[slug]/page.tsx'
git show 58794556 --stat | grep 'events/\[slug\]'       # only the lyrics page: the event page is absent
# Branch-only work (scratch repository, read-only for the project):
git -C [session scratch, not kept] archaeology/arch.git log origin/main..origin/proto/cho-tot
git -C [session scratch, not kept] archaeology/arch.git show 2bf5043a
```
