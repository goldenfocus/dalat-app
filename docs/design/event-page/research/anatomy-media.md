# Event page anatomy — media and content features

Research report for the dalat.app event detail page redesign.
Scope: every media and content feature reachable from `app/[locale]/events/[slug]/page.tsx` (2,015 lines), traced into its components, sub-routes, data sources and constraints.
Repo revision read: `5a062609` (2026-11-30). Repo was treated as read-only.
Evidence used: source code, `messages/en.json`, migrations in `supabase/migrations/`, the raw live HTML capture (`[session capture, not kept] live/event.html`), the 390 px full-page capture (`[session capture, not kept] live/shots/live-full.png`, 3,326 CSS px tall), and the owner's phone screenshots.

Path shorthand used below:

- `page.tsx` = `app/[locale]/events/[slug]/page.tsx`
- `C/` = `components/`
- `R/` = `app/[locale]/events/[slug]/` (sub-routes)
- `L123` = line 123 of the file named in the same cell

Question codes: **WHY** (what's in it for me), **WHAT** (when / where / how much), **HOW** (how does it work, what do I do), **WHO** (who is behind it, who else is going), **NEXT** (what else, after the event).

---

## 1. What a designer must know first

1. **The poster is item 12 of 31 in the page order.** On the specimen it starts about 866 CSS px down a 390 px-wide page (measured on the full-page capture). Everything above it is text and cards: breadcrumb, title, location card, the join card (date, link chip, CTA, games box), description, tags. Source order: title `page.tsx` L1705, join card L1728, description L1737, hero L1754.
2. **There are two page layouts, switched by one condition.** `isPast && momentsPreview.length > 0` (`page.tsx` L1604) puts the moments gallery in the hero slot and demotes the poster to "flyer after moments" (L1668). Every other state (upcoming, live now, past with no moments) uses the layout the owner saw.
3. **The poster is never cropped on mobile, but it is boxed.** `EventMediaDisplay` uses a fixed `aspect-[3/4] max-h-[60vh]` box with `object-contain` on mobile and `md:aspect-video` with `object-cover` on desktop (`C/events/event-media-display.tsx` L68, L77). A 4:5 poster therefore letterboxes on phones (visible in the owner's screenshot 2: the poster is narrower than the gallery tiles below it) and is cropped to 16:9 on desktop.
4. **The promo gallery is the largest block on the page and carries 24 icon buttons.** On the specimen it spans about 1,185 of 3,326 CSS px (36 %). Eight square tiles in two columns, each followed by its own three-icon bar (Share, Download, Moments), then a "+6" tile (`C/events/promo-media-section.tsx` L304–325, `C/events/promo-media-actions.tsx` L84–90).
5. **"November 28 Moments" on the specimen is not the linked-past-event feature.** It is an organizer contact link (a pasted URL with a custom name) rendered by `EventContactLinks` inside the join card (`page.tsx` L1411; live HTML: `<a href="https://dalat.app/events/bonfire-night-20261128/moments" target="_blank">`). It opens in a new tab and uses the generic globe icon. The real linked-past-event feature (`events.linked_past_event_id`) only feeds the "Vibes from last time" strip, and that strip is suppressed whenever the event has promo media (`page.tsx` L1147–1155).
6. **Photos in the promo gallery come from a different night and the page does not say so.** The 14 tiles are moments imported from the Nov 28 edition (`promo_media.source_moment_id`). Every tile's alt text is the literal string "Promo" (live HTML). No caption, date or "from last time" label is rendered. `promo_media.title` and `.caption` are stored but only read by a regex that looks for "AI-generated".
7. **AI-image disclosure is uneven across surfaces.** Promo tiles get a visible "AI-generated illustrative cover" label. The series page gets a visible badge on the cover. The event page hero gets alt text only, plus a "© AI-generated illustrative image by DaLat.app" credit line that appears only when `source_platform === "activity-graph"` (`page.tsx` L1055–1060). Details in section 5.
8. **Signed-out visitors lose more than the attendee list.** Hidden when signed out: going / interested counts, the attendee list, the comments section (upcoming events), Add to calendar, and the Moments card when it is empty. Media that stays visible signed out: poster, promo gallery, playlist, games, materials, sponsors, tags, description, links.
9. **Past-event comments exist but are invisible to signed-out visitors.** `EventCommentsSection` returns a sign-up invitation for anonymous viewers and never mounts the list (`C/comments/event-comments-section.tsx` L62–83). `page.tsx` L1880–1887 passes neither `recentCommenters` nor `totalComments`, so the invitation always reads "Be the first to share your thoughts", even when comments exist.
10. **Live streaming is fully built but has no entry point.** `R/live/page.tsx` and `R/live/broadcast/page.tsx` work, and `C/streaming/WatchLiveButton.tsx` exists, but nothing in the app imports `WatchLiveButton` or `GoLiveModal` and nothing on the event page links to `/live`.
11. **The Zalo link preview crops the poster.** The share card is a 1200×630 `fit=cover` crop of `image_url` with a dark gradient, the title, date, venue and a "ĐàLạt.app" badge drawn over it (`R/og-image/route.tsx` L93–175). A 4:5 poster loses its top and bottom in the preview the stranger sees before tapping.
12. **No floating UI exists on event pages, by rule.** `R/event-page.css` forces every `[data-floating-chrome]` element (site header, bottom nav, mini player, install and locale prompts, toasts) into normal document flow, and hides the upload FAB. The comment in `R/layout.tsx` reads: "Event tasks use one page scroll; persistent app chrome must not cover them." A redesign that wants a sticky CTA or sticky poster has to change this rule deliberately.
13. **Organizer image settings are ignored on the detail page.** `events.image_fit`, `events.focal_point` and `events.title_position` exist (`lib/types/index.ts` L589–591) and are used by cards, but neither `page.tsx` nor `EventMediaDisplay` reads them.
14. **The poster's own copy contradicts the page.** The poster says "DM to reserve and get the address" and "Limited spots". The page shows the full address openly, has no capacity, and has no DM link. The poster text is not available as text anywhere (hero alt is just the event title).

---

## 2. Current vertical order

Mobile is a single column (`grid grid-cols-1 gap-8 lg:grid-cols-3`, `page.tsx` L1600). The "sidebar" renders after the whole main column on phones and to the right on `lg`.

### 2.1 Layout A — upcoming, live now, or past with no moments (`page.tsx` L1700–1809)

This is the layout on the specimen.

| # | Block | `page.tsx` | In this report |
|---|---|---|---|
| 0 | Invisible: translation refresher, JSON-LD, materials JSON-LD, confirm-attendance handler | L1496–1553 | P1–P4 |
| 1 | Breadcrumbs + Share (+ Invite, Settings, Actions for managers) | L1556–1597 | other researchers |
| 2 | Staff desk entry (arrival events) | L1598 | other researchers |
| 3 | Practice widget (one hard-coded series slug) | L1599 | H4 |
| 4 | Title `<h1>` + series icon | L1704–1720 | M1, other researchers |
| 5 | Original-language title line | L1721–1725 | M2 |
| 6 | Playlist preview card | L1726 (built L1233–1264) | F1 |
| 7 | Location card | L1727 (built L1266–1295) | other researchers |
| 8 | Join card: date/time, online row, counts, **contact links**, RSVP, **Games at this event**, arrival card, feedback badge, Add to calendar | L1728 (built L1306–1488) | J1, H1 |
| 9 | "Translated from …" + Show original | L1730–1736 | M3 |
| 10 | Description with Read more | L1737–1742 | M4 |
| 11 | Tags | L1745–1749 | L1 |
| 12 | **Hero image or video** (or default image) | L1754–1777 | A1–A7 |
| 13 | Past only: moments empty state | L1780–1787 | D2 |
| 14 | Past only: "How it went" recap | L1790–1806 | E1 |
| 15 | Activity Graph quick facts | L1811–1826 | N1 |
| 16 | Sponsors | L1829 | K1 |
| 17 | **Promo media / "Vibes from last time"** | L1832–1842 | B1–B12, C1–C4 |
| 18 | Materials | L1845–1847 | I1–I8 |
| 19 | Reconfirmation badge (managers) | L1850–1856 | other researchers |
| 20 | Attendees (or "Sign in to see who's attending") | L1859–1865 | other researchers |
| 21 | Activity Graph source footer | L1867–1873 | N2 |
| 22 | WhatsApp source credit | L1875–1877 | N3 |
| 23 | Comments | L1880–1887 | O1–O8 |
| 24 | Join card (past events only, in the sidebar) | L1892 | other researchers |
| 25 | Organized by | L1895–1941 | other researchers |
| 26 | Hosted by community | L1946–1958 | other researchers |
| 27 | **Moments card** (upcoming only) | L1961–1968 | D1 |
| 28 | More from organizer | L1971–1978 | other researchers |
| 29 | **Venue official links** | L1981 | J3 |
| 30 | Pre-order card | L1982–1993 | other researchers |
| 31 | More at venue | L1996–2006 | other researchers |

### 2.2 Layout B — past event that has at least one moment (`page.tsx` L1604–1699)

| # | Block | `page.tsx` |
|---|---|---|
| 4 | Title `<h1>` | L1608–1610 |
| 5 | Original-language title line | L1611–1615 |
| 5b | Series icon (below the title here, beside it in layout A) | L1617–1627 |
| 6 | Playlist preview card | L1628 |
| 7 | Location card | L1629 |
| 9 | "Translated from …" | L1631–1637 |
| 13 | **Moments showcase in the hero slot** | L1641–1646 |
| 14 | "How it went" recap | L1649–1665 |
| 12 | Event flyer, without `priority` | L1668–1685 |
| 10 | Description | L1688–1693 |
| 11 | Tags | L1696–1698 |
| 15–23 | Same as layout A | L1811–1887 |
| 24 | Join card moves to the top of the sidebar | L1892 |

In layout B a past event without an `image_url` shows no flyer and no default image.

### 2.3 Measured positions on the specimen (signed out, 390 CSS px wide)

Measured by scanning pixel rows of `live-full.png`; values are approximate to a few pixels. Images did not load in that capture, so the poster and tiles appear as empty boxes of the correct size.

| Block | Top (CSS px) | Height |
|---|---|---|
| Title | ~195 | ~80 |
| Location card | ~320 | ~100 |
| Join card (date, link chip, CTA at 589–636, games box) | ~435 | ~340 |
| Description (3 lines) + Read more | ~790 | ~70 |
| **Poster box** | **~866** | **~477** |
| Promo grid (4 rows of tile + action bar, then "+6") | ~1,367 | ~1,185 |
| "Sign in to see who's attending" | ~2,606 | ~46 |
| Organized by | ~2,653 | ~100 |
| More at venue | ~2,771 | ~365 |
| Bottom nav (in flow, not fixed) | ~3,169 | ~64 |
| Footer | ~3,234 | ~92 |

`live-fold.png` is 664 CSS px tall, so on that viewport the poster begins about 1.3 screens down.

---

## 3. Feature inventory

Every row gives: what the visitor sees and can do, the code, the data, when it shows, where it sits (index from section 2), and the question it answers.
Viewer states: anon = signed out; in = signed in, no RSVP; going / interested / waitlist; mgr = creator, co-host with edit access, or admin (`canManageEvent`, `page.tsx` L1175).

### A. Hero: poster, flyer, video

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| A1 | Event poster / flyer (image) | One image in a rounded box. Mobile: 3:4 box capped at 60 % of viewport height, image fitted inside (`object-contain`), so non-3:4 posters letterbox. Desktop: 16:9 box, image cropped (`md:object-cover`). Tap opens the full image. Button label: "View full flyer" (hard-coded English, `aria-label`). | `C/events/event-media-display.tsx` L63–87; `page.tsx` L1754–1771 (layout A, `priority`), L1668–1685 (layout B, no `priority`) | `events.image_url`; alt from `eventImageAlt(event, translated image_alt or translated title)` (`lib/events/image-alt.ts` L2–19); served through `cloudflareLoader` with `sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 960px"` | All viewers. Any event with `image_url` that does not end in `.mp4/.webm/.mov`. | 12 (A), after moments and recap (B) | WHY, WHAT |
| A2 | Hover "expand" affordance | Darkening overlay and an expand icon appear on hover; image scales 1.02. Nothing indicates tappability on touch screens. | same file L81–86 | — | Desktop pointer only | 12 | HOW |
| A3 | Full-image lightbox | Black 95 % overlay, image up to 95vw × 90vh, close button (`aria-label` "Close"), hint text "Tap anywhere to close" (hard-coded English), Escape closes, page scroll locked. Landscape images get a blurred copy behind them. No pinch-zoom code, no download, no share. | `C/ui/image-lightbox.tsx` L14–96 | same `src`, loaded unoptimized (raw CDN URL) | After tapping A1 or A5 | overlay | WHY |
| A4 | Event cover video | If `image_url` ends in `.mp4`, `.webm` or `.mov`: a 16:9 `<video>` with native controls, `autoPlay muted loop playsInline`, `preload="metadata"`, cropped (`object-cover`). No lightbox, no poster frame, no alt or caption. | `C/events/event-media-display.tsx` L28, L46–61; detection `lib/media-utils.ts` L14–17 | `events.image_url` | All viewers, video URL | 12 | WHY |
| A5 | Default event image | A stock dalat.app image in the same 3:4 / 16:9 box with a blur placeholder; opens the same lightbox. Alt: "{title} - ĐàLạt.app default event image". Button label "View full image" (hard-coded English). | `C/events/event-default-image.tsx` L14, L30–72; `page.tsx` L1772–1777 | `/images/defaults/event-default-desktop.png` | Layout A only, when `image_url` is empty **and** `source_platform !== "activity-graph"` | 12 | — |
| A6 | No hero at all | Nothing renders in the hero slot. | `page.tsx` L1772–1777 (the `: null` branch); L1668 (layout B) | — | Activity Graph event with no image (AGENTS.md calls this a publication blocker, so it should not occur); any layout-B event with no image | 12 | — |
| A7 | Image credit line | Small right-aligned text under the hero: "© {attribution}", linked to the source when the URL is https without credentials. For AI images the stored attribution is "AI-generated illustrative image by DaLat.app"; for owner images "Owner-authorized event image" or the source's name. | `C/events/event-media-display.tsx` L30–44, L89–104; `page.tsx` L1051–1065; attribution strings `lib/activity-graph/media.ts` L62–65, L99–104 | `events.source_metadata.activity_media_attribution`, `.activity_media_source_url`, only when `.activity_media_url === image_url` | Only `source_platform === "activity-graph"` events whose hero is the source-controlled image | under 12 | WHO |
| A8 | Sponsored glow | Amber ring and soft glow around the hero. No label explains it. | `page.tsx` L1176, L1669–1674, L1755–1760 | `events.sponsor_tier > 0` (set in the event form by permitted roles, `C/events/event-form.tsx` L959) | Any viewer, sponsored event with an image | 12 | WHO |
| A9 | Fact-art fallback styling | If the URL contains `/activity-art/`, the image is always contained on a muted gradient. AGENTS.md now forbids fact-art as a hero; this branch is legacy handling. | `C/events/event-media-display.tsx` L29, L77 | URL pattern | Legacy Activity Graph rows | 12 | — |
| A10 | Loading skeleton | A 16:9 grey block, then title and text lines. The skeleton puts the image first, which is not the real order. | `R/loading.tsx` L11–22 | — | During navigation | — | — |

Not used on this page: `C/events/immersive-image.tsx` (event cards and the moments reel) and `C/events/lazy-video-cover.tsx` (home and card covers). They are listed in the brief but have no call site in `page.tsx`.

How the hero source is chosen: there is exactly one field, `events.image_url`. The organizer sets it in the event form by uploading an image, GIF or video, pasting a URL, or generating a cover with AI (`C/events/event-media-upload.tsx`, AI context `"event-cover"`, L448–478), or builds it in the flyer builder. Activity Graph and Scout ingests write it from owner-authorized or AI-generated media. There is no separate "flyer" versus "cover" field and no gallery of hero images.

### B. Promo gallery

Section component: `C/events/promo-media-section.tsx`, rendered at `page.tsx` L1832–1842. Data: RPC `get_event_promo_media(p_event_id)` (`supabase/migrations/20260715_001_promo_media.sql` L157–259) which returns the event's own rows when `events.has_promo_override` is true, otherwise the series' rows for a series event, otherwise the event's own rows for a standalone event. Table `promo_media`; types `image | video | youtube | pdf | soundcloud` (`lib/types/index.ts` L1206–1211).

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| B1 | Promo grid | Square thumbnails, cropped (`object-cover`). One item: single tile, max 384 px wide. Two or more: 2 columns on mobile, 4 from `sm`. At most 8 tiles. **No heading or label.** Tap opens the promo lightbox. | L304–315, tile L478–573 | `promo[]`; thumbnail = `thumbnail_url` or `media_url`; YouTube falls back to `img.youtube.com/vi/{id}/mqdefault.jpg` | All viewers, `promo.length > 0`. Component returns nothing for non-managers when there is no promo and no past moments (L240). | 17 | WHY |
| B2 | "+N" overflow tile | A grey square reading "+6" (count beyond 8). Tap opens the lightbox at the ninth item. Exactly 8 tiles precede it, so in both the 2-column and 4-column grids it always starts a new row by itself, with empty space beside it. It has no action bar. | L316–324 | `promo.length - 8` | `promo.length > 8` | end of 17 | WHY |
| B3 | Play badge on tiles | Round play icon over video, YouTube and SoundCloud tiles. PDF tiles show a document icon; SoundCloud without artwork shows a music icon; anything unrecognized shows an image icon. | L514–556 | `media_type` | per item | 17 | — |
| B4 | AI disclosure label on a tile | A dark strip across the bottom of the tile: "AI-generated illustrative cover". The same string becomes the alt text. | L490, L510, L543–547; string `tribes.illustrativeCover` | Regex `/ai[- ]generated/i` over `title + caption` | Items whose title or caption contains "AI-generated" | 17 | WHO |
| B5 | Per-item action bar | Under every tile, a bordered row of three 44 px targets. In grids of two or more the text is screen-reader only, so the visitor sees three icons: share, download, images. With a single promo item the labels show. | `C/events/promo-media-actions.tsx` L84–90; `compact` passed at `promo-media-section.tsx` L313 | `item`, `eventSlug` | All viewers, every tile | 17 | NEXT |
| B6 | Share (per item) | Native share sheet, or copy-to-clipboard with a check mark for 2 s. Shares the URL `/events/{this slug}/moments/{source_moment_id}`, or the event's album URL when the item is not from a moment. Title: item title or "Moments". | `promo-media-actions.tsx` L28, L85–87; `lib/hooks/use-share.ts` | `source_moment_id` | All viewers | 17 | NEXT |
| B7 | Download / "Save to Photos" | Label is "Download"; on iOS for image, video and YouTube items it becomes "Save to Photos". Desktop and normal Android browsers: a normal file download plus the notice "Preparing your download…". iOS and in-app browsers (Zalo, Facebook): opens the help panel B8. Hidden for SoundCloud items and items with no file. | L31–64, L88; API `app/api/events/[slug]/promo/[id]/download/route.ts` (redirects to `/api/moments/{id}/download` for moment-sourced items; `?quality=mobile` variant) | `media_url`, `source_moment_id` | All viewers | 17 | NEXT |
| B8 | Save help panel | A green-tinted panel under the tile: "Once ready, tap Save to Photos, then choose Save Video or Save Image in the iPhone share sheet. If unavailable, open the link in Safari." Then a spinner with percent and MB, a progress bar, "Cancel", a full-width "Save to Photos" button (second tap, required by iOS), "Open file", "Copy download link" and a read-only URL field. Notices: "Download link copied. Paste it into your browser to save." / "Copy the link below and open it in your browser." / "Couldn't save. Try opening in your browser." | L91–105 | fetched blob | After tapping B7 on iOS or in an in-app browser | 17 | HOW |
| B9 | "Moments" link (per item) | Third icon. Goes to `/events/{this slug}/moments/{source_moment_id}`. When the moment belongs to another event, the moment page redirects to that event's URL (`R/moments/[momentId]/page.tsx` L218–219). Without a source moment it goes to this event's album. `title` "View moments". | `promo-media-actions.tsx` L28, L89 | `source_moment_id` | All viewers | 17 | NEXT |
| B10 | Promo lightbox | Dialog up to 896 px wide, 70 % of viewport height, black. Close button, previous / next arrow buttons, counter "9 / 14", and the full labelled action bar (B5) underneath. No swipe or arrow-key handlers in the code. Dialog title (screen-reader only): "Promotional Media". | L328–354 | all `promo[]`, not just the first 8 | After tapping a tile or "+N" | overlay | WHY |
| B11 | Lightbox content by type | Image: contained, with a visible "AI-generated illustrative cover" caption when flagged. Video: native player, autoplays, closes the lightbox when it ends. YouTube: embedded player via the IFrame API, autoplays, closes on end. SoundCloud: embedded visual player, autoplay. PDF: inline iframe. Otherwise "Media not available" (hard-coded English). | L575–638; `C/events/promo-youtube-player.tsx` L21–35 | `media_type`, `media_url`, `youtube_video_id` | In B10 | overlay | WHY |
| B12 | Manager tools | Above the grid: badge "From series" when inherited; "Upload New" (image, video or PDF, multiple); "Pick from Past Events" for series events (dialog with scope radio "This event only / This and future events / All events in series", a 4-column picker grouped by past event, "N selected", "Cancel", "Import Selected"). Hover-only "×" delete on each tile. With no promo and no past moments: dashed box "No promotional media yet" with the same buttons. | L264–301, L359–384, L441–457, L559–570; API `app/api/events/[slug]/promo/route.ts` | `promo_media`, `events.has_promo_override` | mgr only | 17 | — |

The older `C/events/promo-manager.tsx` is the same management UI inside the edit form (`C/events/event-form.tsx` L1956). It is not on the event page.

### C. "Vibes from last time" (photos from a previous edition)

Fetched only when the event has **no** promo media (`page.tsx` L1147–1155). Source priority inside `getPastMoments` (L763–868): pinned picks, then the admin-linked past event, then the last three past events of the same series. There is deliberately no "same organizer" fallback (comment at L836–839).

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| C1 | Past-moments strip | A 3-column grid of up to 6 square photos. Each tile links to the **source event's** moments album. Tiles have empty alt text; the link's `aria-label` is "Vibes from last time · {source event title}". | `promo-media-section.tsx` L387–438 | `moments` (published, with media), up to 9 fetched, 6 shown | All viewers; `promo.length === 0` and past moments exist | 17 | WHY, WHO |
| C2 | Strip header | Only a round icon button (images icon) linking to the source album. The words "Vibes from last time" exist only as `title` / `aria-label`; sighted visitors get no visible heading. | L390–392 | — | with C1 | 17 | HOW |
| C3 | Pinned picks ("Curate") | Manager button "Curate" opens "Pick your vibe moments" — "Choose up to 6 moments to feature in the "Vibes from last time" section." Counter "N/6 selected", "Save picks". | L396–407, L459–473, dialog L809–913; API `app/api/events/[slug]/vibe-picks/route.ts` | `events.vibe_moment_ids` (max 6; empty clears back to automatic) | mgr; series event; no promo | 17 | — |
| C4 | Linked past event | No visitor-facing control. An admin picks a past event in the edit form: "Moments from a past event" — "Show a past event's moments on this page until this event has its own. Only admins can set this." Search box "Search past events…", "Unlink". Its moments feed C1. | `C/events/linked-past-event-picker.tsx` L30–185 (in `event-form.tsx` L1756); API `/api/admin/link-past-event`; consumed at `page.tsx` L1145–1146, L808–819 | `events.linked_past_event_id` | Effect visible to all; only while this event has zero moments of its own **and** zero promo | 17 | WHY |

### D. Moments (photos and videos from this event)

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| D1 | Moments card (upcoming) | Card with a camera icon, "Moments", small count badges (photo count, video count, or one total), a chevron, and up to four 64 px thumbnails plus "+N". Text moments show one clamped line with a translation toggle. Everything links to the album. Empty and allowed to post: "Be the first to share a moment from this event!". | `C/moments/moments-preview.tsx` L25–200; `page.tsx` L1961–1968 | RPC `get_event_moments(p_limit 4)` with venue credits (`page.tsx` L585–597); RPC `get_moment_counts` (L662–670) | Upcoming or live only. Hidden when there are no moments and the viewer cannot post, which is always the case signed out (L38–40). | 27 | NEXT, WHO |
| D2 | Moments showcase (past) | Header: camera tile, "Moments", counts, "View all moments ›". A magazine grid of up to four tiles (one large, two small, one wide) with a "+N" overlay on the fourth. Video tiles carry a play badge. All tiles link to the album. Empty: dashed box "No moments yet", plus "Be the first to share a moment from this event!" and an "Add moment" button if allowed. With moments and allowed to post: a dashed "Add your photos" row. | `C/moments/past-event-moments-showcase.tsx` L116–300; `page.tsx` L1641–1646 (layout B hero), L1780–1787 (layout A, past, empty) | same as D1 | Past events. Hidden when there are no moments and the viewer cannot post. | 13 | NEXT, WHY |
| D3 | Who may post | Not shown as text. Decides whether D1/D2 offer adding. Default is "anyone signed in"; options "RSVPed only" and "Confirmed only"; the creator can always post; turning moments off limits posting to the creator. | `page.tsx` L900–944 | `event_settings.moments_enabled`, `.moments_who_can_post`, `.moments_require_approval` | signed-in viewers | — | HOW |
| D4 | Album page | `/events/{slug}/moments`: breadcrumb, an event header card (cover, title, date, place, community chip, "Add moment"), a toolbar (photo/video filter when the album has videos, "Download all", "Select" for bulk download or delete, a music button "Listen as playlist", and "Cinema"), then an infinite grid. | `R/moments/page.tsx` L388–520; `C/moments/moments-view-container.tsx` | `get_event_moments`, pending videos, playlist or house soundtrack | All viewers (public album) | sub-route | NEXT |
| D5 | Cinema mode | Full-screen auto-playing slideshow of the album with music, counter, share, gallery button, previous / play-pause / next, and an end card (album stats, "Share album", replay, add moment, view all). Deep link: `/events/{slug}/moments?view=cinema`. | `C/moments/cinema-mode/*`; `moments-view-container.tsx` L164–174 | album moments, playlist | All viewers | sub-route | NEXT, WHY |
| D6 | Single moment page | `/events/{slug}/moments/{id}`: media, author (or venue credit), previous / next, AI insights, reaction bar, comments, "View all moments". Redirects to the correct event slug when the slug and the moment disagree (L218–219). | `R/moments/[momentId]/page.tsx` | `moments`, `moment_metadata` | All viewers | sub-route | NEXT, WHO |
| D7 | Add a moment | `/events/{slug}/moments/new` (and `/moments/pro-upload` for bulk). Reached from D1/D2/D4. | `R/moments/new/page.tsx`, `R/moments/pro-upload/page.tsx` | — | Viewers allowed by D3 | sub-route | HOW |
| D8 | Moderation queue | `/events/{slug}/moderation`; the settings dialog on the event page shows the pending count. | `R/moderation/page.tsx`; `page.tsx` L1587 | `get_moment_counts.pending_count` | mgr | sub-route | — |
| D9 | Upload FAB | The site-wide floating upload button is hidden on every event page. | `R/event-page.css` L11–13 | — | never on event pages | — | — |

### E. Recap ("How it went")

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| E1 | Recap card | Card with a sparkle icon and heading "How it went". A stats row: "{n} went", "{n} moments", "{n}% loved it". Then the AI-written story (Markdown), a "Show original" disclosure when the story is translated, a link "Explore the event moments", and the note "Created automatically from shared photos and recordings. AI may make mistakes." | `C/events/event-recap-card.tsx` L22–110; `page.tsx` L1649–1665, L1790–1806 | `blog_posts` row for the event, read with the service-role client and shown only when `recap_published_at` is set (`page.tsx` L615–660); counts from `get_event_counts`, `get_moment_counts`, `get_event_feedback_stats` | Past, published, not secret-address, not a members-only community event (`lib/blog/enqueue-recap.ts` L26–37). Hidden entirely when there is no story and no moments. | 14 | NEXT, WHY |
| E2 | Recap pending state | Spinner with "A recap will appear automatically once the photos and recordings have been analyzed." The page silently refreshes every 60 s while the tab is visible. | `event-recap-card.tsx` L33–39, L96–107 | — | Past, has moments, no published story yet | 14 | NEXT |
| E3 | "% loved it" threshold | The percentage appears only with at least 10 feedback responses. | `page.tsx` L1657–1663 | `get_event_feedback_stats` | Past | 14 | WHY |
| E4 | Recap anchor and metadata | The card has `id="recap"`. A published recap replaces the page's meta description and adds an `Article` JSON-LD node. | `event-recap-card.tsx` L44; `page.tsx` L218–229, L1507–1540 | recap | Past with a published recap | — | — |

There is no dedicated "recap video". The video-like recap experience is Cinema mode (D5).

### F. Playlist, audio, karaoke

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| F1 | Playlist preview card | Card directly under the title: music icon, "Listen as playlist", "{n} tracks", play icon. Below it, up to three track titles, each a link that starts that track. | `page.tsx` L1232–1264, placed at L1726 and L1628 | `event_playlists`, `playlist_tracks` (L717–746) | All viewers; event has a playlist with at least one track | 6 | WHY, NEXT |
| F2 | Playlist page | `/events/{slug}/playlist`: back link, Share, event title and date, event image (cropped to 320 px height), a player card (art, "Now playing" / "Up next", "Track 2 of 9", seek bar, shuffle, previous, play/pause, next, repeat) and a track list with per-track lyrics and download links. "View full event details →" at the bottom. | `R/playlist/page.tsx` L225–379; `C/events/playlist-player.tsx`; `C/events/playlist-share-button.tsx` | RPC `get_event_playlist(p_event_slug)`; `MusicPlaylist` JSON-LD | All viewers | sub-route | NEXT |
| F3 | Track and karaoke deep links | `?track={id or index}` starts a track; `?karaoke=theater` or `?karaoke=hero` starts in karaoke mode and switches the heading to "🎤 Karaoke: {title}" with "Sing along with synchronized lyrics • Da Lat Karaoke". | `R/playlist/page.tsx` L113–117, L250–256, L313–327 | query string | All viewers | sub-route | HOW |
| F4 | Karaoke, lyrics, download pages | `/karaoke/{trackId}` (full-screen karaoke), `/lyrics/{trackId}` (lyrics with "Sing karaoke now"), `/download/{trackId}` (download button, links to karaoke and lyrics). Each has its own SEO metadata and JSON-LD. | `R/karaoke/[trackId]/`, `R/lyrics/[trackId]/page.tsx`, `R/download/[trackId]/` | `playlist_tracks`, lyric translations | All viewers | sub-routes | NEXT |
| F5 | Mini player | Once audio is playing, a bar with art, title, artist, lyrics link, volume, download, shuffle, repeat and an optional live karaoke line. Site-wide it is fixed above the bottom nav; on event pages it is forced into document flow. | `C/audio/mini-player.tsx` L225; `R/event-page.css` L2–9 | `lib/stores/audio-player-store` | After playback starts | in flow | NEXT |

### G. Live streaming

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| G1 | Entry point on the event page | **None.** `WatchLiveButton` would show a pulsing red "Watch Live" with a viewer count, or "Go Live" for the creator, but no file imports it. | `C/streaming/WatchLiveButton.tsx` L21–64 (unused); `C/streaming/GoLiveModal.tsx` (unused) | `useStreamStatus` | never | — | WHAT |
| G2 | Live viewer page | `/events/{slug}/live`: "Back to event", "LIVE" badge with viewer count, player (autoplay, muted) or the empty state "No active stream — The stream hasn't started yet. Check back soon!", title, host avatar with "Event host", camera-angle label, "Started {time}", three lines of description, and "Live Chat". | `R/live/page.tsx`; `R/live/viewer-interface.tsx` L29–109 | live stream rows via `useStreamStatus`; RPC `get_stream_chat_messages` | All viewers, published event; reachable only by typing the URL | sub-route | WHAT, WHO |
| G3 | Broadcast page | `/events/{slug}/live/broadcast`. Signed-in creator only; everyone else is redirected to the viewer page. | `R/live/broadcast/page.tsx` L29, L50–51 | Cloudflare Stream | creator | sub-route | — |

### H. Games and practice

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| H1 | "Games at this event" | A bordered box **inside the join card, directly under the RSVP button**: gamepad icon, heading "Games at this event", and one chip per planned mode reading "Clue Duel" plus the mode ("One-on-one", "Team captains", "Everyone plays"). Each chip links to `/games/clue-duel?mode={id}&event={slug}`. | `C/events/event-game-plan.tsx` L7–34; `page.tsx` L1448–1450 | `events.planned_game_modes` parsed by `lib/events/planned-games.ts`; modes in `lib/games/catalog.ts` L3–7 | All viewers; `status === "published"` and at least one valid mode | 8 (inside join card) | HOW, WHY |
| H2 | Clue Duel page | With a mode: a near-full-height iframe of the game hosted on an external Workers domain, plus "Back to games" and "Open setup in browser". The `event` parameter is validated but is not passed to the game and there is no link back to the event. Without a mode: a setup form (mode, "Clue pack", "Words per match", "Host a room"). | `app/[locale]/games/clue-duel/page.tsx` L24–83; URL builder `lib/games/catalog.ts` L25–32 | query string | All viewers ("Join with a nickname. No account required." is in the strings) | separate route | HOW |
| H3 | Game planner | In the edit page: a collapsible "Plan games" with a checkbox per mode, "Save games", "Games saved" / "Couldn't save games". | `C/events/event-game-planner.tsx`; `R/edit/page.tsx` L146; API `PATCH /api/events/{slug}/games` | `events.planned_game_modes` | mgr, edit page | sub-route | — |
| H4 | Practice widget | Language-practice pairing ("Practice together", check-in code, tables, prompts). On the event page it renders only for slugs matching `^language-exchange-social-house-z8oc-\d{8}$` with arrival enabled. Also at `/events/{slug}/play` (not indexed). | `C/practice/event-practice.tsx`; `page.tsx` L1599; `R/play/page.tsx` | `/api/events/{slug}/practice` | One hard-coded series | 3 | HOW |
| H5 | Host desk and table clock | `/events/{slug}/host` (staff desk, sign-in required, not indexed) and `/events/{slug}/table` (poker table clock, not indexed). Not linked from the page's media blocks. | `R/host/page.tsx`, `R/table/page.tsx` | — | host / anyone with URL | sub-routes | — |

### I. Event materials

Rendered at `page.tsx` L1845–1847 by `EventMaterialsSummary` (`C/events/event-materials.tsx` L592–645). Data: table `event_materials` ordered by `sort_order` (`page.tsx` L700–710).

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| I1 | Materials accordion | A collapsed bordered row: "Materials", a stack of small type icons (one per type present), and a chevron. Tap expands the list in place. No count is shown. | L592–645 | `event_materials[]` | All viewers; at least one material | 18 | HOW, NEXT |
| I2 | YouTube material | 16:9 embedded player, listed first. | L50–62, L563–575 | `youtube_video_id` | expanded | 18 | WHY |
| I3 | Audio material | Card with album art (or music icon), title, artist, album, duration, and a native audio player. Sets lock-screen metadata and controls through the Media Session API and tries to resume after the screen locks. Fallback text "Unknown Artist" / "Unknown Album" (English). | L79–284 | `file_url`, ID3 fields, `thumbnail_url` | expanded | 18 | WHY |
| I4 | Video material | Title strip and a native 16:9 player. | L289–301 | `file_url` | expanded | 18 | WHY |
| I5 | PDF material | Row with a red file icon, filename, "PDF • 1.2 MB", a "Preview" button and a download button. Preview opens a full-screen viewer (Google Docs viewer iframe) with Open, Download and close. Labels are hard-coded English. | L307–414 | `file_url`, `file_size` | expanded | 18 | HOW |
| I6 | Image material | Image up to 256 px tall with its title; tap opens a simple black lightbox. | L419–464 | `file_url`, `title` | expanded | 18 | WHY |
| I7 | Document material | Download row with filename and size. | L469–492 | `file_url` | expanded | 18 | HOW |
| I8 | Materials structured data | Invisible JSON-LD: `AudioObject`, `VideoObject`, `ImageObject`, `DigitalDocument`, wrapped in an `ItemList` when there are several. | `C/events/event-materials-structured-data.tsx` L254–330; `page.tsx` L1545–1549 | same | whenever materials exist | 0 | — |

### J. Links

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| J1 | Contact / event links | A vertical stack of bordered chips inside the join card, between the date (or counts) and the RSVP button. Each chip: an icon, a name, and (when there are two or more links) the bare URL beneath it. Opens in a new tab. Name priority: organizer's custom name (max 80 chars), then the linked dalat.app community's name, then the platform name ("Zalo", "WhatsApp", "Telegram", "Facebook", "Instagram", "YouTube", "TikTok", "Website"). Up to 20 links. | `C/events/event-contact-links.tsx` L6–25; `page.tsx` L1411–1412; rules `lib/events/contact-links.ts` | `events.external_chat_url` (primary), `.additional_links`, `.contact_link_names`, `.contact_link_images`; `tribes` lookup for dalat.app community URLs | All viewers; at least one link | 8 (inside join card) | HOW, WHO |
| J2 | Link icon | A 40 px round image when the organizer supplied one or the link is a listed community with a cover; otherwise a platform glyph (blue "Z" for Zalo, green bubble for WhatsApp, paper plane, Facebook, Instagram, YouTube, TikTok note) or a globe. | `C/events/event-link-icon.tsx` L6–21 | `contact_link_images`, `tribes.cover_image_url` | with J1 | 8 | — |
| J3 | Venue official links | A bordered box with the venue name (link to the venue page) and chips: website hostname, "TikTok", official menu. Also resolves a venue from the organizer when the event has no venue of its own. | `C/events/event-venue-links.tsx` L6–18; `C/venues/official-links.tsx` L10–37; `page.tsx` L1981 | `venues.website_url`, `.menu_url`, `.tiktok_url` | All viewers; not a secret-address event; venue has at least one link | 29 | WHO, WHAT |
| J4 | WhatsApp-sourced exception | For events ingested from WhatsApp the primary link is hidden, so the poster's private group link is never exposed. | `page.tsx` L1412; `lib/events/whatsapp-source.ts` | `source_platform === "whatsapp"` | WhatsApp-sourced events | 8 | — |
| J5 | Links inside text | URLs, emails and Vietnamese phone numbers in the description and arrival notes become tappable links (`target="_blank"`, `mailto:`, `tel:`). | `lib/linkify.tsx` L4–6, L46–77 | description text | wherever `Linkify` is used | 10 | HOW |

On the specimen, J1 is the single chip "November 28 Moments" with a globe icon.

### K. Sponsors

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| K1 | Single sponsor | A warm amber gradient card: logo on a white tile (112×56), a heart with "Supported by", the sponsor name, and an external-link icon. The whole card links to the sponsor's site. | `C/events/sponsor-display.tsx` L23–67; `page.tsx` L1829 | `event_sponsors` joined to `sponsors`, by `sort_order` (L686–698) | All viewers; exactly one sponsor | 16 | WHO |
| K2 | Several sponsors | Heading row (heart + "Supported by") and a 2- or 3-column grid of logo tiles with names, each linking out. | L70–126 | same | All viewers; two or more | 16 | WHO |

Logo alt text is the sponsor name. This is separate from the "sponsored" glow A8, which is driven by `events.sponsor_tier`.

### L. Tags

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| L1 | Tag chips | A wrapped row of up to 5 ghost chips, each an icon and a translated label, linking to `/events/tags/{tag}`. Haptic tick on tap. Unknown tags are dropped. | `C/events/clickable-tag-list.tsx` L34–61; `page.tsx` L1745–1749, L1696–1698 | `events.ai_tags` filtered against `TAG_CONFIG` (`lib/constants/event-tags.ts`, about 40 tags such as music, games, meetup, community, food, outdoor, free) | All viewers; at least one valid tag | 11 | WHAT, NEXT |

`C/events/tag-badge.tsx` (`TagBadge`, `TagList`, `IconTagList`, with a "+N" overflow) is not imported anywhere in `app/` or `components/`. No tag chips appear in the specimen's HTML.

### M. Title, description and translation

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| M1 | Translated title | The `<h1>` shows the title in the visitor's locale when a translation exists. | `page.tsx` L1705–1707; `getEventTranslations` L957–1022 | `content_translations` via `getTranslationsWithFallback("event", …)` | all | 4 | WHAT |
| M2 | Original title line | The source-language title in muted text under the heading, with the right `lang` attribute. | L1721–1725, L1611–1615 | `events.title`, `events.source_locale` | when the translated title differs | 5 | WHAT |
| M3 | "Translated from" indicator | A bot icon and "Translated from 🇻🇳 Tiếng Việt", followed by a "Show original" disclosure (Languages icon) that expands the original title and description in a left-bordered block. | `C/ui/translation-badge.tsx` L87–114; `C/ui/original-text.tsx` L8–44; `page.tsx` L1730–1736 | originals, `source_locale` | when the title or description is translated | 9 (above the description) | HOW |
| M4 | Description | Muted paragraph text with line breaks preserved, clamped to **3 lines** (8 lines for Activity Graph events). Links are auto-detected (J5). | `C/ui/expandable-text.tsx` L13–64; `page.tsx` L1737–1742, L1688–1693 | translated or original `events.description` | all; description present | 10 | WHY, HOW |
| M5 | Read more / Show less | A text button under the description, shown only when the text really overflows (measured, re-measured on resize). Toggles in place; `aria-expanded` is set. | `expandable-text.tsx` L24–32, L52–61 | — | when clamped | 10 | HOW |
| M6 | Late-arriving translation | Invisible. Polls `content_translations` every 5 s, up to 36 times, and refreshes the page when the title or description for this locale arrives. | `C/events/event-translation-refresh.tsx` L8–46; `page.tsx` L1496–1501 | `content_translations` | every view | 0 | — |
| M7 | Inline translate toggle on short text | For text moments in D1/D2: translated text with a small Languages button that swaps to the original. | `C/ui/translated-content.tsx` L10–71 | `content_translations` | text moments | 13 / 27 | HOW |

The specimen's description is three paragraphs; at three lines only the first paragraph shows, ending in "…". The lines "Everyone is welcome. Entry is free. Wear something warm." are behind Read more.

### N. Activity Graph and source credits

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| N1 | Quick facts card | Card with eyebrow "Quick answer" and heading "Plan this activity", then a definition list: "When", "Where", "Booking" ("No reservation required / Reservation recommended / Reservation required"), "Access" ("Public access confirmed / Restricted access", or "TBD" under the Lâm Viên exception), and "Price: Unknown" (Lâm Viên exception only). Copy for all 12 locales is hard-coded in the component. | `C/events/activity-graph-quick-facts.tsx` L41–294, L417–574; `page.tsx` L1811–1826 | `starts_at`, `ends_at`, `timezone`, `location_name`, `address`, `reservation_requirement`, `public_access`, `price_type`, `source_metadata` | All viewers; `source_platform === "activity-graph"` | 15 (after the hero, before sponsors) | WHAT, HOW |
| N2 | Source footer | A bordered footer: "Source: {hostname}" with an external-link icon, and "Last confirmed: {date}". | `C/events/activity-source-footer.tsx` L4–32; `page.tsx` L1867–1873 | `source_metadata.source_url` (https only), `last_confirmed_at` | All viewers; Activity Graph events with a valid source URL | 21 | WHO |
| N3 | WhatsApp credit | Footer text "via Life in Đà Lạt on WhatsApp", linked to the community invite when the env variable is set. Names the community only, never the poster. | `C/events/whatsapp-source-credit.tsx` L13–30; `page.tsx` L1875–1877 | `source_platform === "whatsapp"`, `NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL` | All viewers; WhatsApp-sourced events | 22 | WHO |
| N4 | Time-TBA handling | The join card shows the literal "TBD" for the time; quick facts use the same schedule helper. | `page.tsx` L1228–1230, L1325–1327; `lib/events/schedule-time-display` | `source_metadata` time precision | time-TBA events | 8, 15 | WHAT |

The page passes `showAttribution={false}` (L1813), so the "Last confirmed" and "Official source" row built into the quick-facts card (L546–571) is not shown there; N2 carries that information lower down. Quick facts repeat the date and place that already appear in the location card and join card.

### O. Comments and reactions

| ID | Name | What the visitor sees and can do | Code | Data | Shown when | Pos | Q |
|---|---|---|---|---|---|---|---|
| O1 | Comments section, full | Top border, speech-bubble icon, "Comments (n)", a composer ("Write a comment…", "Post"), then the list. | `C/comments/comments-section.tsx` L29–393; `page.tsx` L1880–1887 | `GET /api/comments?targetType=event&targetId=…&limit=20&offset=…&locale=…` | going, interested, waitlist, or mgr; upcoming or past | 23 | WHO |
| O2 | Empty state | "No comments yet. Be the first to comment!" | `C/comments/comment-list.tsx` L96 | — | with O1, zero comments | 23 | WHO |
| O3 | Signed in, no RSVP | The heading, a disabled input mimic ("Join the conversation…"), and "Be the first to share your thoughts · RSVP to join the conversation". The RSVP text is not a link or button. The comment list is not shown. | `C/comments/event-comments-section.tsx` L85–106, L132–208 | — | in (no RSVP) | 23 | HOW |
| O4 | Signed out, past event | The heading, a disabled input mimic ("Got thoughts? We'd love to hear them..."), and "Be the first to share your thoughts · Create a free account to join the conversation" (link to sign-in with return path). The comment list is not shown. | `event-comments-section.tsx` L62–83; `C/comments/comment-invitation.tsx` | — | anon, past events | 23 | HOW |
| O5 | Signed out, upcoming event | Nothing. The whole section is omitted. | `page.tsx` L1880 (`isLoggedIn || isPast`) | — | anon, upcoming | — | — |
| O6 | Comment item | Avatar, name, relative time, "(edited)", text, a menu (Edit, Delete, Mute thread), "Reply", "View 3 replies" / "Hide replies", "[deleted]" placeholder, "Load more comments". Optimistic posting with haptics. | `C/comments/comment-item.tsx`; `comments-section.tsx` L145–329 | `/api/comments`, `/api/comments/replies`, `/api/comments/{id}`, `/api/comments/mute` | with O1 | 23 | WHO |
| O7 | Comment translation | "translating..." while pending, then a Languages toggle "See original" / "See translation". | `comment-item.tsx` L111–118, L238–241, L298–308 | comment translations | comment language differs from the viewer's | 23 | HOW |
| O8 | Reactions | A row of emoji chips with counts under each comment and a smiley-plus picker ("Add reaction"). Five emoji: ❤️ Love, 🔥 Fire, 😂 Haha, 😮 Wow, 🙏 Thanks. Several per person; tapping your own removes it. Signed-out taps go to sign-in. | `C/reactions/reaction-bar.tsx`; `lib/reactions.ts` L7–20; `comment-item.tsx` L311–319 | RPC `toggle_reaction`; targets are `moment` and `comment` only | with O6; also on single moment pages | 23 | WHO |

There is no reaction, like or save control on the event itself. Reactions exist only on comments and moments.

### P. Invisible layer: metadata, structured data, share preview, deep links

| ID | Name | What it does | Code | Data | When | Q |
|---|---|---|---|---|---|---|
| P1 | Page metadata | Title "{title} \| ĐàLạt.app"; description built from the event description (or the published recap) with a Đà Lạt suffix; keywords; canonical; hreflang for the locales whose translation is ready; `noindex` for locales that are not ready. | `page.tsx` L124–297 | events, translations, readiness | always | — |
| P2 | Share / link-preview image | 1200×630 JPEG generated by `/events/{slug}/og-image`: the hero image cropped to cover, a bottom gradient, title (max 60 chars), "{date} · {venue}", and a "ĐàLạt.app" badge top right. With no hero it uses the cover moment or first gallery photo; with nothing, a blue gradient card with title, date and place. Cached 1 h. | `R/og-image/route.tsx` L60–299; `lib/events/share-preview.ts` L62–64; `page.tsx` L237–238 | `image_url`, `cover_moment_id`, moments | every share | WHY |
| P3 | Event JSON-LD | `Event` with name, description, dates, status, attendance mode, place with geo and map, image (plain URL, or `ImageObject` with name and description when image alt or description exists), organizer, offers, `superEvent` for series, language. Plus `BreadcrumbList`. | `page.tsx` L1194–1214, L1503–1542; `lib/structured-data.tsx` L225–236 | event, counts, translations | always | — |
| P4 | Recap and materials JSON-LD | `Article` for a published recap; media objects for materials (I8). | `page.tsx` L1507–1549 | recap, materials | conditional | — |
| P5 | Deep links and anchors | `#attendees` (target of the counts link and of the sign-in return path), `#recap`; `/playlist?track=`, `/playlist?karaoke=theater\|hero`; `/moments?view=cinema`; `/games/clue-duel?mode=&event=&pack=&length=`; promo download `?quality=mobile`. Old slugs redirect permanently with query strings preserved (`page.tsx` L1032–1048). | as cited | — | — | — |
| P6 | Analytics | No analytics or view-tracking calls were found in the page, the media components, or `package.json` (searched for posthog, gtag, plausible, umami, Vercel analytics and speed-insights). | — | — | — | — |
| P7 | Haptics | Light haptic feedback on tag taps, shares, reactions and comment posts. | `lib/haptics` | — | supported devices | — |

---

## 4. The specimen, signed out, top to bottom

Verified against the raw live HTML and the full-page capture.

1. Breadcrumb "Events › Bonfire Night + Language Exchange and Games" and a share icon.
2. `<h1>` "Bonfire Night + Language Exchange and Games" with a round repeat icon beside it (`aria-label` "Part of Bonfire Night", links to `/series/bonfire-night-at-amis`). The icon has no visible text.
3. Location card: "Tiệm Ăn Nhà Làm", full street address, opens Google Maps directions.
4. Join card: "Wednesday, December 2, 2026", "6:00 PM - 9:00 PM"; the link chip "November 28 Moments" (J1); the yellow "SIGN IN TO JOIN" button; then "Games at this event" with the chip "Clue Duel · Team captains" (H1).
5. Description clamped to three lines, "Read more".
6. The poster (A1). Alt text in the HTML: "Bonfire Night + Language Exchange and Games". Button label "View full flyer".
7. Promo grid (B1): eight photos, each with alt "Promo" and a three-icon bar; then "+6".
8. "Sign in to see who's attending" (underlined link).
9. "Organized by" Ami.
10. "More at Tiệm Ăn Nhà Làm": Dec 9, Dec 16, Dec 23, each with a 48 px thumbnail of the series' AI-generated cover and empty alt text; "All events at this venue".
11. Bottom nav and footer, in flow.

Not present on the specimen: playlist, materials, sponsors, tags, quick facts, source footers, recap, venue official links (none rendered in the HTML), the Moments card (hidden signed out because the event has no moments yet), comments (hidden signed out on upcoming events).

Structured data emitted: `Event` with a free offer (price 0 VND), organizer "Ami", `superEvent` "Bonfire Night", and a plain image URL; `BreadcrumbList`.

---

## 5. Media rules a redesign must honor

### 5.1 Rules written down in the repo

From `AGENTS.md`, "Activity Graph visual truth standard" (scoped there to public Activity Graph event pages):

- No deterministic fact-art, generic gradient cards, templated posters, placeholder art, or another event's imagery as a hero or promo image.
- First choice is a real, owner-authorized event image, with the source URL and attribution kept on the media record.
- Otherwise an event-specific, realistic AI illustration with no text, logos, watermarks or poster layout.
- AI imagery is never presented as documentary photography. "Its alt text and promo caption must say that it is AI-generated illustrative imagery and not an actual event photo."
- Every published event has a visible hero. Missing media blocks publication.
- 2–4 distinct promo images per event, under the same rules.
- Refreshes preserve compliant media.
- Before handoff, the live route is inspected for hero and each promo image.

From the same file, "Translation is a release requirement": all public UI and prose in the 12 `CONTENT_LOCALES`; original text reachable through the shared Languages icon (`OriginalText` / `TranslatedContent`); original disclosures kept outside links, buttons and text clamps; AI review never presented as human review.

From code comments: Scout / Review ingest enforces the AI disclosure at ingest (`lib/import/scout-ingest.ts` L375–386; constants in `lib/import/scout-schema.ts` L4–7) and at the review gate (`lib/import/review-gate.ts` L1149–1167).

### 5.2 How the current page implements them

| Surface | Alt text | Visible disclosure | Provenance or credit shown |
|---|---|---|---|
| Hero, Activity Graph event, AI image | "AI-generated illustration; not an actual event photo. …" (`lib/events/image-alt.ts` L12–17) | Only the small credit line "© AI-generated illustrative image by DaLat.app" under the image (A7). No badge on the image. | Credit line links to `activity_media_source_url` |
| Hero, Activity Graph event, owner image | Stored alt, else title | — | "© Owner-authorized event image" or "© {source name}" |
| Hero, Scout / Review event, AI image | `events.image_alt` (must contain "AI-generated", enforced at the review gate) | **None.** `activityMediaCredit` requires `source_platform === "activity-graph"` (`page.tsx` L1055–1060). | none |
| Hero, organizer-made event | `image_alt` translation if present, else the event title | none | none |
| Hero, organizer used the built-in AI cover generator | title or `image_alt` | none found | none found |
| Promo tile and lightbox, AI | "AI-generated illustrative cover" | Yes: strip on the tile and caption in the lightbox (B4, B11) | none |
| Promo tile, real photo | item title, else the literal "Promo" | — | `caption` (for example "Source: {url}" written by Scout ingest) is stored but never rendered |
| Past-moments strip (C1) | empty | — | link `aria-label` names the source event |
| Series page cover, AI | disclosed alt | Yes: badge "AI-generated illustrative cover" on the image (`app/[locale]/series/[slug]/page.tsx` L297–301) | credit link |
| Related-event thumbnails ("More at venue") | empty | none | none |
| Share / link preview image (P2) | — | none; the image is cropped and overlaid with text | none |

### 5.3 Other constraints that shape the hero

- One field only: `events.image_url` holds image, GIF or video. Video is detected by file extension.
- Uploads accept JPEG, PNG, WebP, GIF, MP4, WebM, MOV, and HEIC (converted) (`lib/media-utils.ts` L63–93).
- `image_fit`, `focal_point`, `title_position` are available per event but unused on this page.
- Hero images load through the Cloudflare image loader at quality 70 with the `sizes` string in A1. The lightbox loads the raw file.
- Translated `image_alt` and `image_description` exist as translation fields and feed both the alt text and the JSON-LD `ImageObject`.
- Secret-address events: no recap card, and venue links are suppressed.
- Members-only community events: no recap card.

---

## 6. Gaps, defects and risks found while tracing

Each item is a statement about the current code or live page, with its evidence.

1. **Poster buried.** Position 12; about 866 px down on the specimen. `page.tsx` L1754.
2. **Fixed 3:4 box regardless of the image's ratio.** A 4:5 poster is letterboxed on phones (owner's screenshot 2) and cropped to 16:9 on desktop. `event-media-display.tsx` L68, L77.
3. **Promo photos are unlabelled.** No heading over the grid, alt text "Promo", no source date. On the specimen all 14 are from Nov 28. `promo-media-section.tsx` L304–315, L510.
4. **Promo captions and titles are never displayed.** They are only tested by a regex. `promo-media-section.tsx` L490, L578.
5. **Three icon-only buttons under every promo tile.** 24 targets for 8 tiles, visually heavier than the photos' own affordance. `promo-media-actions.tsx` L84–90.
6. **Promo "Moments" and "Share" use this event's slug with another event's moment id**, relying on a server redirect. `promo-media-actions.tsx` L28; `R/moments/[momentId]/page.tsx` L218–219.
7. **"+N" opens a button-only lightbox.** No swipe, no arrow keys. `promo-media-section.tsx` L328–354.
8. **A possible unreachable branch:** the lightbox checks `(video || youtube) && media_url` before the YouTube-ID branch, so a YouTube item that also has a `media_url` would get a `<video>` tag. `promo-media-section.tsx` L592–609. Whether such rows exist is unverified.
9. **"Vibes from last time" has no visible title** and disappears as soon as any promo item exists, which also switches off the admin-linked past event. `promo-media-section.tsx` L390–392; `page.tsx` L1147–1155.
10. **The series relationship is an unlabeled icon.** `page.tsx` L1709–1719.
11. **Games sit inside the join card under the CTA**, pushing the description and poster further down. `page.tsx` L1448–1450.
12. **The Clue Duel link leaves the event with no way back.** `app/[locale]/games/clue-duel/page.tsx` L36–40.
13. **Live streaming unreachable.** Section G.
14. **AI hero disclosure is alt-only for non-Activity-Graph events**, and nowhere a badge on the event page. Section 5.2.
15. **Past-event comments are hidden from signed-out visitors and the invitation text is always the zero-comments variant.** Section O; `page.tsx` L1880–1887.
16. **The RSVP prompt in the comments block is not actionable.** `event-comments-section.tsx` L199–203.
17. **Hard-coded English in media UI** (against the translation rule): "View full flyer", "View full image", "Tap anywhere to close", "Media not available", "Promo" / "YouTube video" / "SoundCloud" / "PDF Document" alt and title fallbacks, "moment" / "moments" in the showcase header (`past-event-moments-showcase.tsx` L170), PDF "Preview" / "Open" / "Download", "Unknown Artist" / "Unknown Album", "Toggle shuffle", "Repeat: …".
18. **Quick facts duplicate date and place** already shown twice above, and their own attribution row is switched off. `page.tsx` L1811–1826.
19. **The loading skeleton shows the image first**, then the page renders with the image twelfth. `R/loading.tsx`.
20. **The link preview crops the poster** and adds its own text over it. `R/og-image/route.tsx` L104–171.
21. **Poster text versus page facts.** "DM to reserve and get the address · Limited spots" on the poster; open address and no capacity on the page. Poster text is not exposed as text.
22. **Materials accordion shows no count and is collapsed by default**; audio preloads (`preload="auto"`) once expanded. `event-materials.tsx` L270–275, L607–643.

---

## 7. Checklist: everything in this scope that needs a home in a redesign

Hero: A1 poster, A3 lightbox, A4 cover video, A5 default image, A7 credit line, A8 sponsored treatment, AI disclosure (5.2).
Promo: B1 grid, B2 overflow, B3 type badges, B4 AI label, B6 share, B7/B8 save to photos with the iOS and in-app help flow, B9 moment link, B10/B11 lightbox for image, video, YouTube, SoundCloud and PDF, B12 manager tools.
Previous edition: C1 strip, C3 curate, C4 linked past event.
Moments: D1 upcoming card, D2 past showcase and empty state, add-moment entry points, album, cinema, moderation count.
Recap: E1 card, E2 pending state, stats row, AI note, original-text disclosure.
Audio: F1 playlist preview with track links, playlist / karaoke / lyrics / download routes, F5 mini player.
Live: G2 viewer and G3 broadcast routes, and the missing G1 entry.
Games: H1 planned games, H3 planner, H4 practice widget.
Materials: I1 accordion and all six renderers.
Links: J1 contact links with custom names and images, J3 venue official links, J5 linkified text.
Sponsors: K1, K2.
Tags: L1.
Text: M1–M5, translation indicator, original text, Read more.
Activity Graph: N1 quick facts, N2 source footer, N3 WhatsApp credit, N4 TBD handling.
Conversation: O1–O8 including both invitation states and reactions.
Invisible: P1–P5.

---

## 8. Unverified

- **Database contents.** No Supabase access. Row-level claims about the specimen (it has no `ai_tags`, no `image_alt`, no materials, no sponsors, no playlist; all 14 promo items come from one Nov 28 event) are inferred from the live HTML and captures, not from the tables.
- **Whether the specimen's promo is inherited from the series or overridden on the event.** The owner bar that says "From series" is manager-only and was not in the signed-out capture.
- **`events.linked_past_event_id` on the specimen.** It would have no visible effect either way, because promo media exists.
- **Signed-in rendering of media blocks.** Read from code and the owner's screenshots only; no signed-in capture was made in this session.
- **Whether organizer-generated AI covers carry any disclosure.** No code path was found that writes `image_alt` or a provenance flag for covers made with the event form's AI generator; a background job outside the files read could do it.
- **Who generates `image_alt` / `image_description` for organizer uploads.** The columns and translation fields exist; the writer was not located (references found: `lib/image-versions.ts` L153 and migrations).
- **RLS on `rsvps`, `moments`, `promo_media` and comments for anonymous users.** Visibility conclusions here come from page-level conditions, not from the policies.
- **Pinch-zoom in the hero lightbox.** No zoom code exists; whether the browser's native pinch zoom works inside the overlay was not tested.
- **Zalo's actual rendering of the share card.** The card's construction is from code; the in-chat appearance was not captured.
- **The exact poster height on other phones.** It depends on `60vh` of the in-app browser's viewport; only two data points exist (the 390 px capture and the owner's 440 px-wide phone).
- **Analytics.** None found in the code searched; a tag injected at the CDN or in a layout file not read would not have been seen.
- **`get_event_moments` ordering and filters, and `get_moment_counts` semantics.** Called but their SQL was not read.

## 9. Notes for the main session

- Memory: this session only has general (non-repository) notes and none exist, so nothing in this report comes from memory.
- Two other reports already exist beside this one (`anatomy-join.md`, `anatomy-render.md`). Blocks marked "other researchers" in section 2 were left to them; only their position is recorded here.
