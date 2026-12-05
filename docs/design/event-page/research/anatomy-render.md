# Event detail page: complete render map (anatomy-render)

Scope: `app/[locale]/events/[slug]/page.tsx` (2,015 lines, read in full) plus its layouts, global chrome and every component it mounts.
Repo snapshot: commit `5a06260` (2026-11-30). Repo was read only; nothing was changed.
Live measurements: `https://dalat.app/events/bonfire-night-at-amis-20261202`, signed out, Playwright Chromium emulating iPhone 14 (390 x 664 CSS px viewport, dark), measured with `getBoundingClientRect` on 2026-12-01 22:30 UTC. All "px" below are CSS px from that run unless marked "estimate".
Path shorthand: `page.tsx` = `app/[locale]/events/[slug]/page.tsx`. Other paths are relative to ``.

---

## 0. Fifteen facts a designer must know first

1. **The poster starts at 939 px on a 664 px screen** (1.41 screens down) for a signed-out English visitor, and at 1,074 px for a Vietnamese visitor. It is rendered after the title, location card, the whole join card and the description (`page.tsx:1754-1771`).
2. **Event content starts at 178 px.** The first 102 px are the site header and section tabs, the next 76 px are page padding plus the breadcrumb and share row. That is 27% of the first screen before the title.
3. **"Who's going" is hidden from signed-out visitors by two page-level conditions only**: the count row (`page.tsx:1386`) and the attendee list (`page.tsx:1859-1860`). The page already fetches the counts and the RSVP rows for everyone (`page.tsx:1107-1109`), and the migrations grant `select` on `rsvps` and `profiles` to `anon` and `execute` on `get_event_counts` to `anon` (see section 2.6).
4. **The sign-in link for attendees sits at 2,576 px** (3.88 screens down), after a 1,185 px promo gallery.
5. **Price is never shown in the page UI.** `price_type` and `ticket_tiers` exist on the event and go into JSON-LD only. The single exception is "Price: Unknown" inside the Activity Graph quick facts card for Lâm Viên TBD notices.
6. **Nothing is sticky or fixed on event pages.** `event-page.css:2-9` turns every `[data-floating-chrome]` element static, including the site header and the bottom nav. `floating-rsvp-bar.tsx` exists but is mounted nowhere. After the join card ends (775 px) there is no call to action for the remaining 2,550 px.
7. **A cancelled event has no visible state.** `status === "cancelled"` only changes JSON-LD `eventStatus`. There is also no "live now" state: the only lifecycle switch is `isPast`.
8. **The series is one unlabeled 44 px icon button** next to the title (`page.tsx:1709-1719`). The recurrence rule (`rrule`) is fetched and never rendered. The next dates only appear in "More at {venue}" at the end of the page.
9. **Only two headings exist for a signed-out visitor**: the H1 and "Games at this event" (H2). The 14-photo gallery, the poster and the description have no heading or label.
10. **The gallery costs 36% of the page height**: 8 thumbnails, each followed by a 3-button action bar (Share, Save to Photos, Moments), plus a "+6" tile.
11. **A first-time signed-out visitor gets a silent reload.** `components/deovia/AccountBridge.tsx` probes single sign-on and calls `location.replace('/auth/deovia/start?next=…')` if the visitor has not tapped yet. Measured: probe at 2.6 s, redirect at 3.1 s, event page loaded again at 4.2 s.
12. **A Vietnamese-language phone is redirected to `/vi/…`** (measured 307). There the title gains a second line with the original English title, and the "ĐĂNG NHẬP ĐỂ THAM GIA" button lands at 640-688 px, cut by the 664 px fold.
13. **The join card moves for past events**: upcoming events show it in the main column right under the location (`page.tsx:1728`); past events show it at the top of the sidebar (`page.tsx:1892`), which on mobile is after comments.
14. **Past events with moments use a different order**: moments gallery first, recap, then poster, then description (`page.tsx:1604-1699`).
15. **The loading skeleton shows a different page**: image first, then title, then five attendee avatars (`loading.tsx:11-32`). The real page is title first and shows no attendees to signed-out visitors.

---

## 1. Global chrome around the page on mobile

### 1.1 What wraps the route

| Layer | File | What it adds |
|---|---|---|
| Root layout | `app/layout.tsx:87-121` | `<html class="… fog">` (Fog Hour skin, line 93), Bricolage Grotesque display font for h1-h3 and the wordmark (lines 9-15, not preloaded), locale bootstrap script, preconnect to `cdn.dalat.app` and Supabase, `<AccountBridge />` in `<body>` (line 118). Viewport: `maximumScale: 5`, theme color white/black (lines 27-37). |
| Locale layout | `app/[locale]/layout.tsx:97-180` | next-intl provider, speculation rules, React Query, next-themes, scroll restoration, Sonner toaster (top-center), then the visible tree at lines 152-174. |
| Route layout | `app/[locale]/events/[slug]/layout.tsx:1-7` | Wraps children in `<div data-event-page>` and imports `event-page.css`. Applies to the event page and all its sub-routes. |
| Loading state | `app/[locale]/events/[slug]/loading.tsx:4-83` | Skeleton: 16:9 image, title, 3 text lines, "attendees" row with 5 circles, RSVP card, organizer card. |
| Errors | `app/[locale]/error.tsx`, `app/[locale]/not-found.tsx`, `app/global-error.tsx`, `app/not-found.tsx` | No event-specific error or not-found file exists in the route folder. `notFound()` is called at `page.tsx:1029`. |

### 1.2 What `event-page.css` changes (this is why the page behaves unlike the rest of the site)

`app/[locale]/events/[slug]/event-page.css`:

- Lines 2-9: every `[data-floating-chrome]` becomes `position: static` with no transform, z-index, animation or backdrop filter. This covers `site-header`, `bottom-nav`, `mini-player`, `locale-prompt`, `install-prompt`, `identity-indicator`.
- Lines 11-13: `[data-floating-chrome="upload-fab"]` is `display: none`.
- Lines 15-22: locale prompt, install prompt and identity indicator become in-flow cards (`width: calc(100% - 2rem)`, `max-width: 48rem`, `margin: 1rem auto`).
- Lines 24-30: `[data-app-content]` bottom padding and `[data-app-footer]` bottom margin are zeroed (elsewhere they reserve 4rem + safe area for the fixed bottom nav).
- Lines 33-62: Sonner toasts are placed in the document flow instead of over it.

Measured confirmation: header `position: static` at 0-102 px; bottom nav `position: static` at 3,168-3,233 px (page end), footer at 3,233-3,326 px.

### 1.3 Chrome inventory in DOM order (`app/[locale]/layout.tsx:152-174`)

| # | Element | Visible on first visit? | File |
|---|---|---|---|
| 1 | `DeferredPerformanceMonitor`, `DeferredHeartbeat`, `DeferredBadgeClearer`, `DeferredNotificationPrompt`, `DeferredSwUpdateHandler`, `DeferredAppFreshnessHandler`, `DeferredIosViewportAnchor` | No (render nothing) | `components/deferred-chrome.tsx:12-87` |
| 2 | Locale mismatch card | Only when browser language differs from URL locale and it was never dismissed | `components/locale-mismatch-banner.tsx:66-133` |
| 3 | Install app card | Never on a first visit (needs 3 recorded visits; iOS waits 12 s) | `components/pwa/install-app-banner.tsx:18-115`, `lib/hooks/use-install-prompt.ts:104-111` |
| 4 | Site header (wordmark, flag, search, create, bell, sign in or avatar) | Yes | `components/site-header.tsx:23-54` |
| 5 | Section tabs | Yes | `components/navigation/content-nav.tsx:13-61` |
| 6 | Back / Forward row | Only with in-app history | `components/navigation/history-controls.tsx:10-46` |
| 7 | `<main data-app-content>` with the page | Yes | layout line 163 |
| 8 | Mini audio player | Only while a track plays | `components/audio/mini-player.tsx:215-225` |
| 9 | Bottom nav | Yes, but at the very end of the page on event routes | `components/navigation/mobile-bottom-nav.tsx:129-155` |
| 10 | Upload button (FAB) | Hidden on event pages by CSS | `components/moments/upload-fab.tsx:111-158` |
| 11 | Upload notifications | Only during uploads | `components/moments/upload-notifications.tsx` |
| 12 | Footer | Yes | `components/global-footer.tsx:28-121` |
| 13 | God-mode indicator "Viewing as {name} · Exit" | Admin impersonation only | `components/god-mode-indicator.tsx:16-68` |

Items 2 and 3 are mounted before the header. Because event pages make them static, they would sit above the site header when shown.

### 1.4 First-screen budget (measured, English, signed out, 390 x 664)

| Band | Top-bottom px | Height | Share of 664 px screen |
|---|---|---|---|
| Header row: wordmark, flag, search, "Sign in" (`h-14`) | 0-56 | 56 | 8.4% |
| Section tabs: EVENTS, EXPERIENCES, MOMENTS, DATING (1 px rule + `min-h-11`) | 56-101 | 45 | 6.8% |
| Header bottom rule | 101-102 | 1 | 0.2% |
| **Global chrome subtotal** | 0-102 | **102** | **15.4%** |
| Container top padding (`py-8` minus `-mt-2`) | 102-126 | 24 | 3.6% |
| Breadcrumb + share row | 126-162 | 36 | 5.4% |
| Gap (`mb-4`) | 162-178 | 16 | 2.4% |
| **Event content starts (H1 top)** | **178** | | **26.8% consumed** |

Variants:

- With the Back / Forward row (visitors who navigated inside the app; visible in the owner's signed-in screenshot 5): add 45 px (1 px rule + `min-h-11`). H1 then starts at 223 px (33.6%).
- Zalo in-app browser (owner's screenshot 1, iPhone 1320 x 2868 device px = 440 x 956 CSS px): Zalo's own status bar and title bar take about 100 px of the physical screen above the web view, leaving a web viewport of about 440 x 822 (estimate from the screenshot). At 440 px wide the title wraps to 2 lines, and the first screen ends inside the third line of the description. The poster is still not visible.
- At the bottom of the first screen nothing is reserved: the bottom nav (65 px) and footer (93 px) are at the end of the document.

### 1.5 Background behaviours a first-time visitor can feel

| Behaviour | Evidence | Effect |
|---|---|---|
| Locale negotiation | Measured: `vi-VN` browser requesting the root URL got `307` to `/vi/events/…` | Vietnamese phones see the Vietnamese rendering. Shared links are root URLs (`event-share-button.tsx:26` builds `{origin}/events/{slug}`). |
| Single sign-on probe | `components/deovia/AccountBridge.tsx:21-38`; live `GET /api/deovia/status` returned `{"available":true,"enabled":true}`; measured navigations: status 200 at 2.6 s, `307 /auth/deovia/start?next=%2Fevents%2F…` at 3.1 s, event page again at 4.2 s | For a signed-out visitor with no `deovia_signed_out` cookie and no `deovia-probe` session key, the page is replaced once unless they tap or type first (`pointerdown`/`keydown` cancel it). |
| Translation polling | `components/events/event-translation-refresh.tsx:17-44` | Polls `content_translations` every 5 s, up to 36 times, and calls `router.refresh()` when a localized title or description appears. |
| Chrome prerender | `app/[locale]/layout.tsx:39-55` | Speculation rules prerender `/events/*` links at "moderate" eagerness (Chrome only). |
| Push permission | `components/notification-prompt.tsx:15-53` | Signed-in users get the browser's notification permission dialog 1.5 s after load, once. |
| Heartbeat | `components/heartbeat.tsx` | `POST /api/heartbeat` every 60 s for signed-in users. |
| Web vitals | `components/performance-monitor.tsx:11-32` | Logged; `enableAnalytics` defaults to false, so nothing is sent. No third-party analytics tag was found in `package.json` or in the live HTML. |

---

## 2. Data loading map

### 2.1 `generateMetadata` (`page.tsx:124-297`), cookie-less client

| Step | Lines | Call | Result |
|---|---|---|---|
| 1 | 130-140 | `createStaticClient()`; `resolveCanonicalEventSlug` (`lib/events/slug-resolution.ts:10-36`): `events.slug = slug`, else `previous_slugs` contains slug | Canonical slug or "Event not found" title |
| 2 | 142-159 | `events` select: id, title, description, location fields, starts_at, ends_at, source_locale, source_metadata, updated_at, status, has_private_details, is_online, tribe fields, venue + series venue; `resolveEventLocation` | Event row with venue-resolved location |
| 3 | 165-186 | `getTranslationsWithFallback("event", id, locale, …)` (`lib/translations.ts:55-92`): requested locale, then English, then original | Localized title and description |
| 4 | 191-206 | `getEventIndexingReadiness` (`lib/translations-readiness.ts:382-388`) then `resolveEventIndexableLocales` (`lib/metadata.ts:62-73`) | `readyLocales`; drives hreflang and `robots` index or noindex per locale |
| 5 | 208-214 | `startTimeMode` (`lib/events/schedule-time-display.ts:61-75`) | Date string with clock, "· TBD", or date only |
| 6 | 218-229 | `getEventRecap` if the event is public and ended; else `buildSeoDescription` (`lib/seo/dalat-keywords.ts:352-…`) | Meta description. With a description longer than 30 characters it is the first 120 characters + "... — Đà Lạt, Vietnam"; the date is only used when the description is short |
| 7 | 233-238 | `localeUrl`, `buildSocialCardImageUrl` (`lib/events/share-preview.ts:62-64`) | Canonical URL; OG image `https://dalat.app/cdn-cgi/image/width=1200,height=630,fit=cover,quality=82,format=jpeg/{origin}/events/{slug}/og-image?v={updated_at ms}` |
| 8 | 241-245 | `getEventSeoKeywords` | Keywords |
| 9 | 247-296 | Return | `title: "{title} \| ĐàLạt.app"`, description, keywords, `alternates` (canonical + hreflang for ready locales + x-default), `robots`, `openGraph` (type website, 1200x630 JPEG, alt = title), `twitter` summary_large_image |

Live head for the specimen: title "Bonfire Night + Language Exchange and Games | ĐàLạt.app"; description "Join Ami for a cozy evening around the fire. Meet locals and international friends, share stories, and enjoy free grille... — Đà Lạt, Vietnam"; robots "index, follow"; canonical `https://dalat.app/events/bonfire-night-at-amis-20261202`; 12 hreflang links plus x-default. The link-preview text contains no date, time, place or price.

### 2.2 OG image route (`app/[locale]/events/[slug]/og-image/route.tsx:25-300`)

- Node runtime, `force-dynamic`, returns PNG with `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` (lines 14-17, 292-297). Cloudflare converts it to JPEG through the wrapper URL.
- Query: `events` (id, title, image_url, cover_moment_id, location_name, starts_at, source_metadata) (lines 43-48).
- With an image (lines 93-175): the event image cropped `object-fit: cover` to 1200 x 630, a bottom-half black gradient, title at 48 px (cut to 57 characters + "..."), then "{EEE, MMM d} · {h:mm a}" (or TBD/date only) "· {location_name}", and a "ĐàLạt.app" tag top right.
- Without an image it uses the cover moment or the first gallery moment (lines 62-88); otherwise a navy gradient card with title, date and location (lines 176-288).
- For the specimen this means the 4:5 poster is center-cropped to 1.9:1 and overlaid with a second copy of the title.

### 2.3 Structured data (rendered at `page.tsx:1503-1549`)

| Script | Source | Content |
|---|---|---|
| `Event` | `generateEventSchema`, `lib/structured-data.tsx:86-285`, called at `page.tsx:1194-1206` | name, description (localized), url, startDate, endDate (date-only when time is TBD or date-only), `eventStatus` (Cancelled, Rescheduled, Postponed or Scheduled), `eventAttendanceMode`, `location` Place (name, PostalAddress, GeoCoordinates, hasMap), `image` (ImageObject with translated alt/description, or URL array), `organizer` (Organization for an organizer entity, else Person for the creator), `offers` (price 0 VND for `price_type = free`; one Offer per valid ticket tier for paid or donation; none when cancelled; availability SoldOut or InStock when capacity is set), `superEvent` EventSeries, `maximumAttendeeCapacity`, `remainingAttendeeCapacity`, `inLanguage`. The online meeting link is never emitted. |
| `BreadcrumbList` | `generateBreadcrumbSchema`, `lib/structured-data.tsx:1052-1070`, called at `page.tsx:1207-1214` | ĐàLạt.app → Events (`/events/upcoming`) → event title |
| `Article` (`@id …#recap`) | inline, `page.tsx:1507-1540` | Only when the event is past, recap is public and `recapPublishedAt` is set: headline "{title} — Event recap", articleBody, dates, `about` Event, author and publisher ĐàLạt.app |
| Materials | `components/events/event-materials-structured-data.tsx` | VideoObject, ImageObject, DigitalDocument and ItemList entries, only when the event has materials |

Live specimen: two scripts (Event, BreadcrumbList). Event has `offers: {price: 0, priceCurrency: "VND"}`, `organizer: Person "Ami" https://dalat.app/ami`, `superEvent: EventSeries "Bonfire Night"`, `eventStatus: EventScheduled`, start `2026-12-02T11:00:00+00:00`, end `2026-12-02T14:00:00+00:00`, no capacity fields.

### 2.4 Page component loaders (`page.tsx:1024-1230`), cookie-bound client

Sequence: `getEvent` → i18n namespaces → current user → 20 parallel loaders → past moments → tribe membership and notice → edit permission → date strings.

| # | Loader | Lines | Query or RPC | Returns | Used by |
|---|---|---|---|---|---|
| 0 | `getEvent(slug)` | 318-347 | Slug resolution, then `events` `*` with `profiles` (creator), `organizers` (+ owner avatar, display_name, username), `event_series` (slug, title, rrule, venue_id, venue), `venues`, `tribes` (id, slug, name, cover_image_url, access_type, settings); `resolveEventLocation` (`lib/events/location.ts:78-95`) | found, redirect, or not_found. `venues` is nulled for secret-address events | Everything |
| | redirect | 1032-1048 | `permanentRedirect` to the canonical slug, preserving all query params | | Old slugs |
| | i18n | 1066-1074 | `getTranslations` for `events`, `playlist`, `tribes`, `nav`, `venues`, `recap` | | Labels |
| | `getCurrentUserId` | 546-552 | `auth.getUser()`; anonymous-auth users count as signed out | user id or null | `isLoggedIn` |
| | `getCurrentUserProfile` | 574-583 | `profiles` role, display_name, username | | `isAdmin`, `needsEventProfile` |
| 1 | `getEventCounts` | 387-395 | RPC `get_event_counts` | going_count, going_spots (includes plus-ones), waitlist_count, interested_count | Count row, RSVP full state, JSON-LD, recap |
| 2 | `getCurrentUserRsvp` | 437-454 | `rsvps` for this user | Rsvp or null | RSVP state, comments gate, preorder gate |
| 3 | `getAllRsvps` | 527-544 | `rsvps` `*, profiles(*)` with status going, waitlist, interested, oldest first | attendees, waitlist, interested arrays | Attendee list |
| 4 | `getWaitlistPosition` | 456-476 | `rsvps` waitlist ordered by created_at | 1-based position | Waitlist message |
| 5 | `getUserFeedback` | 484-518 | `rsvps.marked_no_show`, `event_feedback` rating, comment | | Past feedback UI |
| 6 | `getFeedbackStats` | 406-416 | RPC `get_event_feedback_stats` | total, positive_percentage, per-rating counts | Feedback badge, recap |
| 7 | `getOrganizerEvents` | 349-385 | `events` by organizer_id, published, upcoming, limit 10 (only if `organizer_id`) | | More from organizer, More at venue suppression |
| 8 | `getMomentsPreview` | 585-597 | RPC `get_event_moments` (limit 4) + `withVenueCredits` (`lib/moments/venue-credit.ts:6-20`) | 4 moments | Moments preview, past showcase, layout branch |
| 9 | `getMomentCounts` | 662-670 | RPC `get_moment_counts` | published, photo, video, pending counts | Badges, settings pending count |
| 10 | `canUserPostMoment` | 900-944 | `event_settings`, `rsvps` | boolean (creator always; else per `moments_who_can_post`: anyone, rsvp, confirmed) | Moments empty states and add buttons |
| 11 | `getEventSponsors` | 686-698 | `event_sponsors` + `sponsors` | | Sponsor block |
| 12 | `getEventTranslations` | 957-1022 | `getTranslationsWithFallback` for title, description, image_alt, image_description | translated + original + `isTranslated` + `sourceLocale` | Title, description, alt, JSON-LD |
| 13 | `getEventSettings` | 672-684 | `event_settings` | | Settings dialog |
| 14 | `getEventMaterials` | 700-710 | `event_materials` ordered | | Materials block + JSON-LD |
| 15 | `getEventPlaylistSummary` | 717-746 | `event_playlists`, `playlist_tracks` | track count + first 3 titled tracks | Playlist preview |
| 16 | `getEventPromo` | 870-898 | RPC `get_event_promo_media`; `events.has_promo_override` | promo items, source (event or series) | Promo gallery |
| 17 | `getEventQuestionnaireServer` | `lib/questionnaire-server.ts:7-42` | RPC `get_event_questionnaire` | questions, intro, enabled | RSVP questionnaire sheet |
| 18 | `getPrivateDetails` | 418-435 | `event_private_details` (RLS: host, admins, going guests) | address, maps URL, arrival notes | Location card, calendar |
| 19 | `getEventRecap` | 615-660 | Service-role read of `blog_posts` by event_id + `getBlogTranslations`; React `cache` | story, original, publishedAt, meta description | Recap card, Article JSON-LD, meta description |
| 20 | `getDrinkSelection` | `lib/arrival/drink-selection.ts:9-20` | `event_preorders` items (only if `arrival_enabled`) | selection, null, or undefined on error | Drink button |
| 21 | `getPastMoments` | 763-868 (called 1147-1155, only when promo is empty) | Priority: `vibe_moment_ids` → `linked_past_event_id` (only while this event has no moments) → last 3 past events of the series; up to 9 moments | | "Vibes from last time" strip |
| 22 | `isInTribe` | 558-572 | `tribe_members` active | | Tribe join button, also-join checkbox |
| 23 | community notice | 1158-1165 | `tribe_requests` pending | validated notice key | Notice in join card |
| 24 | `canEditEvent` | `lib/events/editor-access.ts:7-11` (called 1175) | RPC `can_edit_event` | | `canManageEvent` |
| 25 | `getEventDateDisplay` | `lib/events/event-date-range.ts:17-46` | date-fns in Asia/Ho_Chi_Minh | "EEEE, MMMM d, yyyy", "h:mm a", multi-day flag | Date block |

Derived flags: `isLoggedIn`, `isCreator`, `isAdmin`, `canManageEvent`, `isSponsored` (lines 1170-1176); `spotsText` (1178-1180); `isPast` = `ends_at < now`, or `starts_at + 4 h < now` when there is no end (1183-1191); `timeMode`, `hideClock`, `timeTbd` (1228-1230); `participation` (`lib/events/participation-visibility.ts:2-15`); `arrivalOpen` = 6 h before start until 2 h after end, end defaulting to start + 6 h (1302-1304).

### 2.5 Queries made inside server components

| Component | Query | File |
|---|---|---|
| `EventContactLinks` | `tribes` by slug for links that point at a dalat.app community | `components/events/event-contact-links.tsx:12-14` |
| `ReconfirmationBadge` | count of going `rsvps` with `confirmed_at` set | `components/events/reconfirmation-badge.tsx:22-27` |
| `MoreFromOrganizer` | `getEventTranslationsBatch` for titles | `components/events/more-from-organizer.tsx:51-57` |
| `MoreAtVenue` | `events` at venue, published, upcoming, not this one, limit 3 (static client) + title translations | `components/events/more-at-venue.tsx:35-54` |
| `EventVenueLinks` | `venues` slug, name, website_url, menu_url, tiktok_url (static client) | `components/events/event-venue-links.tsx:9-13` |
| `EventPreorderCard` | `venues.preorder_enabled`, `events` tribe fields, `getPublicMenu`, `auth.getUser`, `event_preorders` | `components/menu/event-preorder-card.tsx:34-65` |

### 2.6 Access facts behind the signed-out gating (from migrations, not from the live database)

- `supabase/migrations/20261106_001_least_privilege_data_api_grants.sql:262-264`: "rsvps: Logged-out pages and getCachedEventCounts read RSVP rows", `grant select on table public.rsvps to anon`.
- Same file, lines 371-373: "a logged-out caller who can select rsvps can read every RSVP, not just a count."
- `supabase/migrations/20260912003_community_security.sql:186`: `rsvps_select_public … USING (user_id=auth.uid() OR EXISTS(SELECT 1 FROM public.events e WHERE e.id=event_id))`.
- `supabase/migrations/20261201020000_activity_privacy_functions.sql:367-368`: `get_event_counts` is executable by `anon`.
- `20261106_001…sql:238`: `grant select on table public.profiles to anon`.
- The attendee list code does not check `profiles.is_private` or `is_ghost` (`components/events/attendee-list.tsx:20-58`).

### 2.7 Client-side requests after hydration

| Trigger | Request | File |
|---|---|---|
| Tap "Sign in to join" (signed out, or signed in without display name + username) | `POST /api/auth/intent` with `{kind: "event", slug, eventAction?, joinCommunity, communitySlug, locale}`, then `window.location.assign(url)` | `lib/auth/start-intent.ts:7-15`, `rsvp-button.tsx:165-181` |
| "I'm going" | optional `GET/PUT /api/arrival/languages`; RPC `rsvp_event`; optional RPC `join_community`; `submitQuestionnaireResponses`; `POST /api/notifications/rsvp`; then celebration or `router.push("…/prepare")` | `rsvp-button.tsx:183-273`, `components/arrival/use-rsvp-languages.tsx` |
| "Interested" | RPC `mark_interested` (12 s bound); `POST /api/notifications/cancel` and `/interested` | `rsvp-button.tsx:275-325` |
| "Cancel RSVP", "Leave waitlist", "Not interested" | RPC `cancel_rsvp`; `POST /api/notifications/cancel` | `rsvp-button.tsx:327-355` |
| Feedback | RPC `submit_event_feedback` | `components/events/event-feedback.tsx:79-122` |
| Confirm or cancel deep link | RPC `confirm_attendance`; insert `rsvp_cancellations` | `components/events/confirm-attendance-handler.tsx:38-62` |
| Comments | `GET/POST /api/comments`, `/api/comments/replies`, `DELETE /api/comments/{id}`, `POST /api/comments/mute` | `components/comments/comments-section.tsx:74-327` |
| Check-in button | `GET /api/events/{slug}/arrival/status` every 10 s | `components/arrival/event-arrival-card.tsx:15-34` |
| Staff desk | `GET /api/events/{slug}/arrival/access` | `components/arrival/staff-desk-entry.tsx:17-29` |
| Practice | `GET/POST /api/events/{slug}/practice` every 5 s | `components/practice/event-practice.tsx:41-99` |
| Recap pending | `router.refresh()` every 60 s while visible | `components/events/event-recap-card.tsx:33-39` |
| Promo management | `/api/events/{slug}/promo` (GET, POST, DELETE), `/api/events/{slug}/vibe-picks`, storage upload | `components/events/promo-media-section.tsx:83-230` |
| Promo download | `/api/events/{slug}/promo/{id}/download[?quality=mobile]` | `components/events/promo-media-actions.tsx:29-64` |
| Invitations | `/api/audiences`, `/api/users/search?q=`, `/api/events/{slug}/invitations` | `components/events/invite-modal.tsx:121-349` |
| Delete event | `DELETE /api/events/{slug}` | `components/events/event-actions.tsx:47-69` |
| Join community chip | `POST /api/tribes/{slug}/membership` | `components/tribes/tribe-chip-join-button.tsx:26-46` |

### 2.8 Caching and revalidation

- `page.tsx` exports only `maxDuration = 60` (line 19). No `revalidate`, `dynamic` or cache tag export exists in the page, the route layout or the locale layout.
- Every page loader builds its client with `createClient()`, which reads `cookies()` (`lib/supabase/server.ts:9-43`). The page therefore depends on the request.
- `generateMetadata` uses the cookie-less client so head tags resolve before the head flushes (comment at `page.tsx:128-129`).
- `getEventRecap` is wrapped in React `cache` (line 615), so metadata and page share one read per request.
- Mutations call `revalidatePath("/events/{slug}")`: `app/api/events/[slug]/route.ts:71`, `app/api/events/[slug]/tribe/route.ts:118`, `app/api/blog/publish-recap/route.ts:54`.
- OG image: 1 hour CDN cache, cache-busted by `?v={updated_at}`.

---

## 3. Exact render order, with conditions

`return` starts at `page.tsx:1490`. Mobile is a single column: the "sidebar" (`page.tsx:1891-2007`) stacks after the main column (`page.tsx:1602-1888`). On `lg` the grid is 3 columns, main spanning 2.

### 3.1 Wrapper and invisible nodes

| Order | Node | Lines | Condition |
|---|---|---|---|
| w1 | `CommunityRsvpProvider` (community = tribe if `access_type` is public or request; `initiallyJoin` from `?fromCommunity`) | 1491-1493 | Always |
| w2 | `CelebrationProvider` | 1494 | Always |
| w3 | `<main class="min-h-screen">` | 1495 | Always |
| w4 | `EventTranslationRefresh` | 1496-1501 | Always (renders nothing) |
| w5 | `JsonLd` | 1503-1542 | Always |
| w6 | `EventMaterialsStructuredData` | 1545-1549 | Always (empty without materials) |
| w7 | `ConfirmAttendanceHandler` in `Suspense` | 1551-1553 | Renders a modal only for `?confirm=` or `?cancel=` |
| w8 | Container `container max-w-4xl mx-auto px-4 py-8` | 1555 | Always |

### 3.2 Top row and staff blocks

| Order | Block | Lines | Condition |
|---|---|---|---|
| t1 | Breadcrumbs "Events › {title}" | 1557-1561 | Always |
| t2 | `EventShareButton` | 1563-1568 | Always |
| t3 | `InviteModal` | 1571-1578 | `canManageEvent` |
| t4 | `EventSettingsSheet` | 1579-1588 | `canManageEvent` |
| t5 | `EventActions` | 1589-1593 | `canManageEvent` |
| t6 | `StaffDeskEntry` | 1598 | `event.arrival_enabled` (then client-side permission check) |
| t7 | `EventPractice` | 1599 | `arrival_enabled` and slug matches `^language-exchange-social-house-z8oc-\d{8}$` |

### 3.3 Main column, variant U: upcoming or ongoing, and variant P0: past without moments (`page.tsx:1701-1808`)

| Order | Block | Lines | Condition |
|---|---|---|---|
| m1 | H1 title | 1705-1707 | Always |
| m2 | Series icon link (same row as H1) | 1709-1719 | `event.event_series` |
| m3 | Original title line | 1721-1725 | Translated title differs from original |
| m4 | Playlist preview | 1726 (built 1232-1264) | `playlistSummary` |
| m5 | Location card | 1727 (built 1266-1295) | Has name, address, map link or children |
| m6 | Join card | 1728 (built 1306-1488) | `!isPast` only |
| m7 | "Translated from" + "Show original" | 1730-1736 | `eventTranslations.isTranslated` |
| m8 | Description, clamped | 1737-1742 | Has description |
| m9 | Tags | 1745-1749 | `ai_tags` non-empty and valid |
| m10 | Poster or video | 1754-1771 | `event.image_url` |
| m10b | Default image | 1772-1776 | No image and not Activity Graph |
| m11 | Moments showcase (empty state) | 1780-1787 | `isPast` |
| m12 | Recap card | 1790-1806 | `isPast` and `isRecapEventPublic(event)` |

### 3.4 Main column, variant P1: past with at least one moment (`page.tsx:1604-1699`)

| Order | Block | Lines | Condition |
|---|---|---|---|
| p1 | H1 title | 1608-1610 | Always |
| p2 | Original title line | 1611-1615 | Translated |
| p3 | Series icon link (own line, under the title) | 1617-1627 | Series |
| p4 | Playlist preview | 1628 | Has playlist |
| p5 | Location card | 1629 | As above |
| p6 | "Translated from" | 1631-1637 | Translated |
| p7 | Moments showcase, hero position | 1641-1646 | Always in this branch |
| p8 | Recap card | 1649-1665 | `isRecapEventPublic(event)` |
| p9 | Poster | 1668-1685 | `event.image_url` (no default image fallback here, no `priority`) |
| p10 | Description | 1688-1693 | Has description |
| p11 | Tags | 1696-1698 | Has tags |

### 3.5 Main column, common tail (all variants)

| Order | Block | Lines | Condition |
|---|---|---|---|
| c1 | Activity Graph quick facts | 1811-1826 | `source_platform === "activity-graph"` |
| c2 | Sponsors | 1829 | `sponsors.length > 0` |
| c3 | Promo media section | 1832-1842 | Always mounted; renders nothing for non-managers without promo and without past moments (`promo-media-section.tsx:240`) |
| c4 | Materials | 1845-1847 | `materials.length > 0` |
| c5 | Reconfirmation strip | 1850-1856 | `canManageEvent && !isPast` (and going > 0 inside the component) |
| c6a | "Sign in to see who's attending" link, `id="attendees"` | 1859 | `!isLoggedIn` |
| c6b | `AttendeeList` card, `id="attendees"` | 1860-1865 | `isLoggedIn` (null when there are no RSVPs of any kind) |
| c7 | Activity source footer | 1867-1873 | Activity Graph (and a valid https `source_url`) |
| c8 | WhatsApp source credit | 1875-1877 | `source_platform === "whatsapp"` |
| c9 | Comments | 1880-1887 | `isLoggedIn \|\| isPast` |

### 3.6 Sidebar (after the main column on mobile)

| Order | Block | Lines | Condition |
|---|---|---|---|
| s0 | Join card | 1892 | `isPast` |
| s1 | Organizer card | 1895-1941 | `organizerName` resolves (1078-1082) |
| s2 | Hosting community chip | 1946-1958 | `event.tribes` |
| s3 | Moments preview | 1961-1968 | `!isPast` (null when no moments and viewer cannot post) |
| s4 | More from organizer | 1971-1978 | `event.organizers && organizerEvents.length > 1` |
| s5 | Venue official links | 1981 | Not secret address, and has venue or organizer (null without links) |
| s6 | Preorder card | 1982-1993 | `event.venues && participation.preorder` (viewer going, not past) |
| s7 | More at venue | 1996-2006 | `event.venues && (!event.organizers \|\| organizerEvents.length <= 1)` |

### 3.7 Inside the join card (`attendanceCard`, `page.tsx:1306-1488`)

| Order | Block | Lines | Condition |
|---|---|---|---|
| j1 | Date and time | 1310-1356 | Always. "Starts"/"Ends" labels and a second date block for multi-day events; "TBD" when `timeTbd`; no clock when date-only; end time appended " - {end}" for same-day events |
| j2 | Online event row | 1359-1383 | `event.is_online`. Meeting link only for viewers who are going |
| j3 | Headcount row, links to `#attendees` | 1386-1409 | `isLoggedIn` |
| j4 | Contact link pills | 1411-1412 | Has `external_chat_url` or `additional_links` (primary hidden for WhatsApp-sourced events) |
| j5 | `<hr>` | 1414 | Always |
| j6 | Community notice | 1417 | Validated `?communityStatus` |
| j7 | RSVP control (state machine, section 5) | 1418-1446 | Always |
| j8 | Games at this event | 1448-1450 | `event.status === "published"` and planned modes |
| j9 | Check-in button | 1453-1455 | `arrival_enabled && participation.arrival && arrivalOpen` |
| j10 | Feedback badge | 1458-1465 | `feedbackStats.total > 0` |
| j11 | Add to calendar | 1468-1485 | `!isPast && isLoggedIn` |

---

## 4. Measured vertical map of the live specimen

### 4.1 Signed out, English, 390 x 664 (document height 3,326 px = 5.0 screens)

| Block | Top-bottom px | Height | Screens down (top / 664) |
|---|---|---|---|
| Site header + tabs | 0-102 | 102 | 0.00 |
| Breadcrumb + share | 126-162 | 36 | 0.19 |
| H1 (3 lines, 30 px / 37.5 px) and series icon (178-222) | 178-291 | 113 | 0.27 |
| Location card | 319-418 | 100 | 0.48 |
| Join card | 434-775 | 341 | 0.65 |
| ... date and time | 453-493 | | |
| ... "November 28 Moments" pill | 511-555 | 44 | |
| ... divider | 571 | | |
| ... "SIGN IN TO JOIN" | 588-636 | 48 | 0.89 |
| ... Games at this event | 652-758 | 106 | 0.98 |
| **First screen ends** | **664** | | **1.00** |
| Description (3 lines) | 795-867 | 72 | 1.20 |
| "Read more" | 871-915 | 44 | 1.31 |
| **Poster** (box 358 x 398 = 60vh cap; the 4:5 image is letterboxed inside it) | **939-1337** | 398 | **1.41** |
| Promo gallery (4 rows of 2 at 253 px pitch, then "+6") | 1367-2552 | 1,185 | 2.06 |
| **"Sign in to see who's attending"** | **2576-2620** | 44 | **3.88** |
| Organized by | 2652-2754 | 102 | 3.99 |
| More at Tiệm Ăn Nhà Làm | 2770-3136 | 366 | 4.17 |
| Bottom nav (static) | 3168-3233 | 65 | 4.77 |
| Footer | 3233-3326 | 93 | 4.87 |

What the first 664 px contain: header and tabs (15%), breadcrumb row and padding (11%), title (17%), location card (15%), date, one link pill and the sign-in button (the top 230 px of the join card, 35%). Not on the first screen: poster, description, who is going, organizer, price.

Not rendered for this visitor: headcount row, add to calendar, comments, moments preview (no moments and cannot post), tags (none on this event), tribe chip, sponsors, materials, playlist, venue links.

### 4.2 Signed out, Vietnamese (`/vi/…`), 390 x 664 (document height 3,593 px = 5.4 screens)

| Block | Top-bottom px |
|---|---|
| H1 "Đêm lửa trại + Giao lưu ngôn ngữ và trò chơi" | 178-291 |
| Original title "Bonfire Night + Language Exchange and Games" | 303-355 |
| Location card | 371-470 |
| Join card | 486-827 |
| ... date: "Thứ Tư, tháng 12 2, 2026" / "6:00 PM - 9:00 PM" | 505-545 |
| ... link pill | 563-607 |
| ... "ĐĂNG NHẬP ĐỂ THAM GIA" (crosses the 664 px fold) | 640-688 |
| ... "Trò chơi tại sự kiện này" | 704-810 |
| "Dịch từ 🇬🇧 English" + "Hiện bản gốc" | 847-914 |
| "Xem thêm" (read more) | 1006-1050 |
| Poster | 1074-1472 |
| "Đăng nhập để xem ai đang tham gia" | 2711-2755 |
| "Được tổ chức bởi Ami" | 2787-2889 |
| "Xem thêm tại Tiệm Ăn Nhà Làm" (taller: each row adds "Hiện bản gốc") | 2905-3403 |
| Bottom nav | 3435-3500 |
| Footer | 3500-3593 |

### 4.3 Signed in as organizer and going (owner's screenshots 5-9, Brave iOS, 440 px wide; order only, not measured)

Header (search, +, bell with badge, avatar) → tabs → "← Back" row → breadcrumb + share + invite + settings + "…" → title + series icon → location card → join card [date, "11 going · 1 interested", "November 28 Moments" pill, "You're going!", "Change RSVP", Games at this event, "Add to calendar"] → description + "Read more" → poster → gallery (8 + "+6") → "0/11 confirmed · View reconfirmation" → "Who's going (11)" chips + "Interested (1)" → Comments (input + "No comments yet. Be the first to comment!") → "Organized by Ami" → Moments ("Be the first to share a moment from this event!") → "More at Tiệm Ăn Nhà Làm" → bottom nav → footer.

---

## 5. Feature rows

Columns: **Pos** = order from top to bottom on mobile for an upcoming event (variant U); "P1:" notes the past-with-moments position where it differs. **Q** = visitor question answered: WHY (what's in it for me), WHAT (when, where, how much), HOW (how it works, what do I do), WHO (who is behind it, who else is going), NEXT (what else, after the event), "none" = site chrome that answers no event question.

### 5.1 Chrome above the content

| Pos | Name | What the visitor sees and can do | Component and render site | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| 1 | Language mismatch card | Flag, "This page is in a different language." and "View in English" (text in the browser language; vi: "Trang này đang ở ngôn ngữ khác." / "Xem bằng tiếng Việt"), X to dismiss forever | `components/locale-mismatch-banner.tsx:66-133`; layout line 159; static per `event-page.css:15-22` | `navigator.languages` vs URL locale; localStorage `locale-mismatch-dismissed` | Viewer: any. Condition: browser locale is supported, differs from URL locale, not dismissed | HOW |
| 2 | Install app card | "Install the App", "Add ĐàLạt.app to your home screen for the best experience", button "Install" or "How to Install", X ("Not now"); iOS: extra "How to Install" link and instructions modal | `components/pwa/install-app-banner.tsx:25-115`; layout line 160 | `lib/hooks/use-install-prompt.ts` | Mobile, not installed, not dismissed in 7 days, at least 3 visits; iOS after 12 s | NEXT |
| 3 | Wordmark | "ĐàLạt.app" (Bricolage, 20 px, weight 800), link to `/` | `components/site-header.tsx:28-37` | Static | Always | none |
| 4 | Language picker | Current flag (🇬🇧); aria "Change language (currently English)"; popover with 12 flags; choosing one sets the `NEXT_LOCALE` cookie for 1 year and navigates to that locale (the header mounts it without `userId`, so the profile is not updated from here) | `components/locale-picker.tsx:39-192` (cookie at 104-106) via `site-header-deferred.tsx:14-28` | URL locale | Always (36 px placeholder until the client chunk loads) | HOW |
| 5 | Search | Magnifier icon; aria "Search Đà Lạt"; opens a full-screen search dialog with close button | `components/search/header-search.tsx:9-53` | `DalatSearch` | Always | NEXT |
| 6 | Create menu | "+" icon; menu "Add event" (`/events/new`), "Add rental" (`/rentals/new`) | `components/auth/create-event-link.tsx:14-65` | Supabase session (client) | Viewer: signed in | none |
| 7 | Notification bell | Bell with unread count badge | `components/auth-button-client.tsx:30` | `NotificationBell` | Viewer: signed in | none |
| 8 | Sign in button or avatar menu | Signed out: outline button "Sign in" → `/auth/login` (no return path). Signed in: avatar with user menu | `components/auth-button-client.tsx:15-41` | `useViewer` | Always | HOW |
| 9 | Section tabs | EVENTS (current, underlined), EXPERIENCES, MOMENTS, DATING. RENTALS and a "More" dropdown exist only on `lg` | `components/navigation/content-nav.tsx:13-61` | Static + pathname | Always | NEXT |
| 10 | Back and Forward | "← Back", "Forward →" text buttons in a ruled row | `components/navigation/history-controls.tsx:10-46`; `site-header.tsx:50` | `lib/navigation-history.ts:67-76` (Navigation API `canGoBack`/`canGoForward`) | Only when the tab has app history; absent on a fresh landing (measured) | NEXT |

### 5.2 Page top row and staff tools

| Pos | Name | What the visitor sees and can do | Component and `page.tsx` lines | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| 11 | Breadcrumb | "Events" (link to `/events/upcoming`, truncates to "Ev…") › current title (truncated, bold) | `components/navigation/breadcrumbs.tsx:7-29`; 1557-1561 | `nav.events`, translated title | Always | NEXT |
| 12 | Share | 36 px icon button; title "Share" / "Copied!"; screen-reader text "Share event" (hardcoded English). Opens the native share sheet with "🎉 You're invited!", title, "📅 {Wed, Dec 2, 6:00 PM}", first ~100 characters of the description and `{origin}/events/{slug}`; falls back to clipboard with a green check for 2 s | `components/events/event-share-button.tsx:16-69`, `lib/hooks/use-share.ts`; 1563-1568 | Event props | Always | NEXT |
| 13 | Invite guests | Outline icon button (person+); dialog "Invite Guests": "Share via" buttons, add people by @username search or email, personal note (AI enhance), "Send invites"; admins get @all and @tag audiences. Past events: button and dialog become "Add who was there" and mark attendance | `components/events/invite-modal.tsx:64-697`; 1571-1578 | `/api/users/search`, `/api/audiences`, `/api/events/{slug}/invitations` | Viewer: organizer, co-host or admin (`canManageEvent`). Audience blast: admin and upcoming | WHO |
| 14 | Event settings | Gear icon; dialog "Event Settings": event duration presets (2h, 4h, 6h, all day, multi-day), enable moments, who can post (anyone, RSVP, confirmed), require approval with link to `/events/{slug}/moderation` and pending count, questionnaire link (`/events/{slug}/questionnaire`), retranslate | `components/events/event-settings-sheet.tsx:32-74`, `event-settings-form.tsx`; 1579-1588 | `event_settings`, `momentCounts.pending_count` | Viewer: `canManageEvent` | HOW |
| 15 | Event options | "…" menu: "Check in" (`/checkin`), "Edit event" (`/edit`), "Manage series" (`/series/{slug}/edit`, series only), "Create similar event" (`/events/new?copyFrom={id}`), "Delete event" → inline "Delete? Yes / No" | `components/events/event-actions.tsx:22-135`; 1589-1593 | `DELETE /api/events/{slug}` | Viewer: `canManageEvent` | HOW |
| 16 | Staff desk | Large card "Staff desk" with "Arrivals · Orders · Team" and arrow → `/events/{slug}/host` | `components/arrival/staff-desk-entry.tsx:11-40`; 1598 | `/api/events/{slug}/arrival/access` | Event: `arrival_enabled`. Viewer: signed in with welcome, order or manage permission | HOW |
| 17 | Language practice panel | Guest: "Check in at the venue" button, disclosure "Already checked in? Use the same browser, or enter your check-in code below." with 8-character code field and "Show my partner"; partner and round timer once seated; host: tables and rounds | `components/practice/event-practice.tsx:27-163`; 1599 | `/api/events/{slug}/practice` (5 s poll) | Event: `arrival_enabled` and slug matches `language-exchange-social-house-z8oc-YYYYMMDD` | HOW |

### 5.3 Title block and join card

| Pos | Name | What the visitor sees and can do | Component and `page.tsx` lines | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| 18 | Title | H1, 30 px (36 px from `sm`), display face; translated title when available | 1705-1707 (P1: 1608-1610) | `events.title`, `content_translations` | Always | WHAT |
| 19 | Series link | 44 x 44 bordered square with a 14 px repeat icon and no text; aria and tooltip "Part of {seriesName}"; link to `/series/{slug}` | 1709-1719 (P1: 1617-1627, under the title) | `event_series.slug`, `title` | Event: series occurrence | NEXT |
| 20 | Original title | One muted line with the source-language title, `lang` set | 1721-1725 (P1: 1611-1615) | `eventTranslations.originalTitle` | Translated title differs | WHAT |
| 21 | Playlist preview | Card: music icon, "Listen as playlist", "{n} tracks", play icon → `/events/{slug}/playlist`; up to 3 track titles → `/playlist?track={id}` | 1232-1264, placed 1726 (P1: 1628) | `event_playlists`, `playlist_tracks` | Event: playlist with tracks | WHY |
| 22 | Location card | Pin icon, venue name (bold), address (muted), ↗ icon. The whole card opens Google Maps directions (or the map) in a new tab; aria "{name} · Directions in Google Maps" | `components/events/event-location.tsx:6-37`; 1266-1295, placed 1727 (P1: 1629) | `resolveEventLocation` (venue wins over event fields), `getLocationMapLinks` (`lib/events/location.ts:55-71`) | Has name, address or map. Online events get no map link | WHAT |
| 22a | Arrival notes | Free text with auto-linked URLs under the location | 1278-1282 | `event_private_details.arrival_notes` | Secret-address event; viewer: host, admin or going | HOW |
| 22b | Secret address hints | Going guests: "Only guests can see this address". Everyone else: lock icon + "Exact address revealed after you RSVP" | 1283-1293 | `has_private_details`, RLS result | Event: secret address | HOW |
| 23 | Join card | Tinted card (`.event-join-card`, `app/globals.css:1176-1180`) holding rows 24-36 | 1306-1488; placed 1728 for upcoming, 1892 for past | | Always (position depends on `isPast`) | HOW |
| 24 | Date and time | Calendar icon, "Wednesday, December 2, 2026", second line "6:00 PM - 9:00 PM". Multi-day: "Starts" and "Ends" labels with both dates. Unknown time: "TBD" (hardcoded). Date-only: no clock | 1310-1356 | `getEventDateDisplay`, `startTimeMode` | Always | WHAT |
| 25 | Online event | Video icon, "Online Event". Going: "Join meeting ↗" (new tab). Others: "RSVP to see meeting link" | 1359-1383 | `is_online`, `online_link`, own RSVP | Event: online | WHAT |
| 26 | Headcount | People icon, "{going}[/{capacity}] going" (past: "went") "· {n} interested"; second line "{n} on waitlist"; the line links to `#attendees` | 1386-1409 | `get_event_counts` (`going_spots`, counts plus-ones) | Viewer: signed in only | WHO |
| 27 | Link pills | One bordered pill per link: platform icon or custom image, label = organizer-given name, else linked community name, else platform name (Zalo, WhatsApp, Telegram, Facebook, Instagram, YouTube, TikTok, Website); the URL appears under the label when there are 2 or more links; opens a new tab. Specimen: "November 28 Moments" → previous edition's moments | `components/events/event-contact-links.tsx:6-25`, `event-link-icon.tsx`; 1411-1412 | `external_chat_url`, `additional_links`, `contact_link_names`, `contact_link_images`, `tribes` | Event: has links (primary hidden for WhatsApp-sourced) | HOW |
| 28 | Community notice | Bordered status line: "Welcome to the community!", "Request Pending", or "Your RSVP is saved. Please open the community page to retry joining." | `components/events/community-rsvp.tsx:38-52`; 1417 | `?communityStatus`, validated at 1158-1165 | After the sign-up or join flow returns | HOW |
| 29 | RSVP: signed out | One full-width yellow button "SIGN IN TO JOIN" (48 px, uppercase, glow; `.event-join-action`, `globals.css:681-692`). Tap → sign-up intent → returns with `?rsvpStatus` or `?resumeRsvp`. No "Interested" option, no capacity or waitlist hint | `components/events/rsvp-button.tsx:514-523`; 1418-1446 | `/api/auth/intent` | Viewer: signed out. Event: not past | HOW |
| 30 | RSVP: signed in, no RSVP | Optional checkbox "Also join {community}"; primary "I'm going" (or "Join waitlist" when full); outline "Interested". Default button style, not the yellow action style | `rsvp-button.tsx:634-659`; `community-rsvp.tsx:29-37` | RPC `rsvp_event`, `mark_interested`, `join_community` | Viewer: signed in without RSVP. Event: not past | HOW |
| 31 | RSVP: going | Green "You're going!"; with arrival enabled: "Drink selected" + items and button "Choose your drink" or "View your drink" (→ `/prepare`); disclosure "Change RSVP" → "Cancel RSVP", "Just interested" | `rsvp-button.tsx:526-562`; `components/arrival/event-drink-action.tsx:9-22` | own RSVP, `event_preorders` | Viewer: going | HOW |
| 32 | RSVP: waitlist | Orange "You're #{n} on the waitlist", "You'll automatically get a spot when one opens up", "Leave waitlist", "Just interested" | `rsvp-button.tsx:565-599` | `getWaitlistPosition` | Viewer: waitlisted. Event: has capacity and is full | HOW |
| 33 | RSVP: interested | Blue "You're interested", optional also-join checkbox, "I'm going" or "Join waitlist", "Not interested" | `rsvp-button.tsx:602-631` | own RSVP | Viewer: interested | HOW |
| 33a | Questionnaire sheet | Bottom sheet (90vh) with the organizer's questions before the RSVP is saved | `rsvp-button.tsx:478-495`, `components/questionnaire` | RPC `get_event_questionnaire` | Event: enabled questionnaire with questions. Viewer: signed in, tapping "I'm going" | HOW |
| 33b | Language preferences sheet | Bottom sheet "Language practice" with setup form and "Confirm RSVP" | `components/arrival/use-rsvp-languages.tsx:67-82` | `/api/arrival/languages` | Event: `arrival_enabled`; viewer has no saved preferences | HOW |
| 33c | Celebration | Full-screen dark overlay, confetti from both sides and top, 5 firework bursts, sound at 30% volume with mute toggle (remembered), gradient "You're going!", event title, a rotating quote every 3 s, then "Invite your friends!" with share, copy link, WhatsApp and Zalo buttons, "Add to calendar", "Done". Confetti is skipped under reduced motion | `components/events/rsvp-celebration.tsx:33-437`, `share-buttons.tsx` | localStorage `dalat-celebration-muted` | After a successful "going" RSVP (not when arrival registration redirects to `/prepare`), on `?rsvpStatus=going`, and after joining a community | WHO |
| 34 | Past: feedback | Did not attend: "This event has ended". Attended: "How was the event?" with 🎉 Amazing, 😊 Good, 😐 Okay, 😕 Not great → optional comment ("Any thoughts to share? (optional)") + "Submit feedback"; "I didn't go". After: emoji + "Thanks for your feedback!" or "Got it, thanks for letting us know." | `components/events/event-feedback.tsx:29-192` via `rsvp-button.tsx:498-512` | RPC `submit_event_feedback`, `event_feedback` | Event: past. Rating UI: viewer was going or waitlisted | NEXT |
| 35 | Games at this event | Card with gamepad icon, H2 "Games at this event", pill "Clue Duel {One-on-one / Team captains / Everyone plays}" → `/games/clue-duel?mode={id}&event={slug}` | `components/events/event-game-plan.tsx:7-34`; 1448-1450 | `events.planned_game_modes`, `lib/games/catalog.ts:3-7` | Event: published with planned modes | WHY |
| 36 | Check in | "Getting ready…" (disabled) → yellow "CHECK IN" → `/events/{slug}/arrive`; afterwards outline "✓ You're checked in"; "Try again" on failure | `components/arrival/event-arrival-card.tsx:10-39`; 1453-1455 | `/api/events/{slug}/arrival/status` (10 s poll) | Event: `arrival_enabled`, between 6 h before start and 2 h after end, not past. Viewer: going or manager | HOW |
| 37 | Feedback badge | Centered "🎉 {n}% positive ({count} reviews)" (👍 from 60%, 😐 below) | `event-feedback.tsx:200-217`; 1458-1465 | RPC `get_event_feedback_stats` | `total > 0` | WHY |
| 38 | Add to calendar | Outline button with calendar-plus icon; menu "Google Calendar" (new tab) and "Apple / Outlook (.ics)" (download). "Add entire series" exists in the component but the page passes no `seriesSlug` | `components/events/add-to-calendar.tsx:142-183`; 1468-1485 | Event fields, `getCalendarLocation` | Viewer: signed in. Event: not past | HOW |

### 5.4 Description, media and the common tail

| Pos | Name | What the visitor sees and can do | Component and `page.tsx` lines | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| 39 | Translation notice | Robot icon, "Translated from 🇬🇧 English", disclosure "Show original" revealing the original title and description | `components/ui/translation-badge.tsx:87-114`, `original-text.tsx:8-44`; 1730-1736 (P1: 1631-1637) | `eventTranslations` | Content was translated | WHAT |
| 40 | Description | Muted paragraph text, line breaks kept, URLs auto-linked, clamped to 3 lines (8 for Activity Graph) with "Read more" / "Show less" | `components/ui/expandable-text.tsx:13-64`, `lib/linkify.tsx`; 1737-1742 (P1: 1688-1693, after the poster) | `events.description` or translation | Has description | WHY |
| 41 | Tags | Up to 5 bordered chips (icon + label) → `/events/tags/{tag}`; haptic on tap | `components/events/clickable-tag-list.tsx:34-61`; 1745-1749 (P1: 1696-1698) | `events.ai_tags` | Has valid tags | NEXT |
| 42 | Poster | Button (aria "View full flyer", hardcoded English). Mobile: 3:4 box capped at 60vh, image `object-contain`. From `md`: 16:9 box with `object-cover` (crops a portrait poster). Tap → full-screen lightbox. Amber ring and glow when `sponsor_tier > 0`. "© {credit}" link under Activity Graph media. Alt = translated alt or title; AI-generated media gets "AI-generated illustration; not an actual event photo." prefixed (`lib/events/image-alt.ts:2-19`) | `components/events/event-media-display.tsx:20-114`; 1754-1771 (P1: 1668-1685) | `events.image_url`, `source_metadata.activity_media_*` | Has image | WHY |
| 42a | Poster as video | 16:9 video, autoplay, muted, loop, controls, inline | `event-media-display.tsx:46-61` | `image_url` is a video URL | Video cover | WHY |
| 42b | Default image | Stock default image, alt "{title} - ĐàLạt.app default event image", lightbox on tap | `components/events/event-default-image.tsx:30-72`; 1772-1776 | `/images/defaults/event-default-desktop.png` | No image and not Activity Graph (Activity Graph events without image render nothing, line 1777). Not used in variant P1 | none |
| 43 | Moments showcase | Header: camera tile, "Moments", photo and video counts, "View all moments ›". Grid of up to 4 tiles (first one large, last with "+N" overlay), all linking to `/events/{slug}/moments`. Empty: "No moments yet", "Be the first to share a moment from this event!", "Add moment". With moments and permission: dashed button "Add your photos" → `/moments/new` | `components/moments/past-event-moments-showcase.tsx:116-300`; 1780-1787 (P1: 1641-1646, hero) | RPC `get_event_moments`, `get_moment_counts` | Event: past. Hidden when there are no moments and the viewer cannot post | NEXT |
| 44 | Recap "How it went" | Card (`id="recap"`): sparkle tile, H2 "How it went", stats "{n} went", "{n} moments", "{n}% loved it" (needs 10+ feedback), AI story in markdown, "Show original", link "Explore the event moments", note "Created automatically from shared photos and recordings. AI may make mistakes." Pending: spinner + "A recap will appear automatically once the photos and recordings have been analyzed." | `components/events/event-recap-card.tsx:22-110`; 1790-1806 (P1: 1649-1665) | `blog_posts` (service role), counts, feedback | Event: past, published, not secret address, not members-only community; and a story or at least one moment | NEXT |
| 45 | Activity quick facts | Card: eyebrow "Quick answer", H2 "Plan this activity", rows When, Where, Booking ("No reservation required" / "Reservation recommended" / "Reservation required"), Access ("Public access confirmed" / "Restricted access" / "TBD"), Price ("Unknown", Lâm Viên TBD only). Copy is hardcoded per locale in the component | `components/events/activity-graph-quick-facts.tsx:417-574`; 1811-1826 | `reservation_requirement`, `public_access`, `price_type`, `source_metadata` | Event: `source_platform = activity-graph` | WHAT |
| 46 | Sponsors | One sponsor: amber card with logo, "♥ Supported by", name, external link icon. Several: "Supported by" + logo grid (2 or 3 columns) | `components/events/sponsor-display.tsx:12-127`; 1829 | `event_sponsors`, `sponsors` | Has sponsors | WHO |
| 47 | Promo gallery | No visible heading. Grid: 2 columns (4 from `sm`), up to 8 square thumbnails (image, video, YouTube, PDF icon, SoundCloud) with play overlay; "AI-generated illustrative cover" strip when title or caption says AI-generated; then a "+N" tile. Tap → lightbox with previous, next, "3 / 14" counter; video autoplays and closes at end; YouTube player; SoundCloud embed; PDF frame. Thumbnail alt is "Promo" (hardcoded) | `components/events/promo-media-section.tsx:45-476` (grid 304-325, lightbox 328-354); 1832-1842 | RPC `get_event_promo_media` | Has promo items | WHY |
| 47a | Per-photo actions | Under every thumbnail a bordered bar with 3 icon buttons: Share (shares the moment URL), Download or "Save to Photos" on iOS, Moments (→ the source moment or `/events/{slug}/moments`). In in-app browsers and on iOS, Download opens a panel: help text, progress bar with MB and Cancel, green "Save to Photos" (second tap → share sheet), "Open file", "Copy download link", selectable URL field | `components/events/promo-media-actions.tsx:12-107`; `promo-media-section.tsx:313, 352` | `/api/events/{slug}/promo/{id}/download` | Has promo items | NEXT |
| 47b | Promo manager tools | "From series" tag; "Upload New"; "Pick from Past Events" (series) with scope radio "This event only / This and future events / All events in series"; X on hover to delete; empty state card "No promotional media yet" | `promo-media-section.tsx:264-301, 359-384, 441-457` | promo API, storage | Viewer: `canManageEvent` | HOW |
| 47c | "Vibes from last time" strip | Round icon link (tooltip "Vibes from last time") + 3-column grid of up to 6 past-moment thumbnails, each linking to that past event's moments. Manager: "Curate" (pick up to 6) and "Upload New" | `promo-media-section.tsx:387-438, 460-473` | `getPastMoments` | No promo items and past moments exist (pinned, linked past event, or series) | WHY |
| 48 | Materials | Collapsed row "Materials" + type icons + chevron; expanded: YouTube embeds, audio player with title, artist, artwork and lock-screen controls, video, PDF, images, document downloads | `components/events/event-materials.tsx:592-645`; 1845-1847 | `event_materials` | Has materials | HOW |
| 49 | Reconfirmation strip | Dashed card: clipboard icon, "{confirmed}/{total} confirmed", "View reconfirmation", small green progress bar → `/events/{slug}/reconfirmation` | `components/events/reconfirmation-badge.tsx:12-52`; 1850-1856 | `rsvps.confirmed_at` | Viewer: `canManageEvent`. Event: upcoming with at least 1 going | WHO |
| 50 | Attendees: signed out | A single underlined text link "Sign in to see who's attending" → `/auth/login?next=/events/{slug}#attendees` | 1859 | none | Viewer: signed out | WHO |
| 51 | Attendees: signed in | Card (`id="attendees"`): H3 "Who's going ({n})" (past: "Who went ({n})"); chips with 24 px avatar + name (max 100 px, truncated, uppercase under Fog) + "+{plus-ones}" → `/{username}`; divider "Waitlist ({n})" with dashed chips; divider "Interested ({n})" with dashed chips. Nameless profiles show "Community member" | `components/events/attendee-list.tsx:20-122`; 1860-1865 | `rsvps` + `profiles(*)` | Viewer: signed in. Hidden when there are no RSVPs at all | WHO |
| 52 | Activity source | Footer rule, "Source: {hostname} ↗" (new tab), "Last confirmed: {date}" | `components/events/activity-source-footer.tsx:4-32`; 1867-1873 | `source_metadata.source_url`, `last_confirmed_at` | Event: Activity Graph with https source | WHO |
| 53 | WhatsApp credit | Footer rule, "via Life in Đà Lạt on WhatsApp" (link when the community URL is configured) | `components/events/whatsapp-source-credit.tsx:13-30`; 1875-1877 | `NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL` | Event: `source_platform = whatsapp` | WHO |
| 54 | Comments: can comment | H2 "Comments ({n})", field "Write a comment..." with AI enhance and send, threaded list: relative time, "(edited)", "Reply", "View replies", translation toggle "See original", menu Edit, Delete, "Mute thread", "Load more"; empty: speech bubble + "No comments yet. Be the first to comment!" | `components/comments/comments-section.tsx:29-393`, `comment-item.tsx`, `comment-form.tsx`; 1880-1887 | `/api/comments` | Viewer: signed in with RSVP (going, waitlist, interested) or manager | WHO |
| 55 | Comments: signed in, no RSVP | H2 "Comments", disabled field "Join the conversation...", line "Be the first to share your thoughts · RSVP to join the conversation" (plain text, not a link) | `components/comments/event-comments-section.tsx:86-105, 132-208` | none (commenter props are not passed) | Viewer: signed in without RSVP | HOW |
| 56 | Comments: signed out | H2 "Comments", disabled field "Got thoughts? We'd love to hear them...", "Be the first to share your thoughts · Create a free account to join the conversation" → `/auth/login?next=/events/{slug}` | `event-comments-section.tsx:62-82`, `comment-invitation.tsx:24-103` | none | Viewer: signed out. Event: past only (upcoming events render no comments block for signed-out visitors) | HOW |

### 5.5 Sidebar blocks (below the main column on mobile)

| Pos | Name | What the visitor sees and can do | Component and `page.tsx` lines | Data source | Shown when | Q |
|---|---|---|---|---|---|---|
| 57 | Join card (past position) | Same card as row 23 with date, headcount ("went"), link pills, feedback UI, feedback badge | 1892 | as rows 24-37 | Event: past | NEXT |
| 58 | Organizer | Card: "Organized by", 40 px round image (organizer logo → owner avatar → initial letter; or creator avatar → empty tinted circle), name. Link: `/organizers/{slug}`, else `/{owner username}`, else `/{creator username or id}`. No bio, counts or follow | 1895-1941 | `organizers`, `profiles`; name via `publicEventName` (`lib/auth/event-profile.ts:8-11`, hides "anonymous") | A public name resolves. For imported events only an organizer entity counts (1078-1082) | WHO |
| 59 | Hosting community | Card: "Hosted by community", chip with 32 px cover or gradient initial, "Community" label, name → `/communities/{slug}`; button "Join Community" ("Joining…", "Try again") → celebration | `components/tribes/tribe-chip.tsx:24-72`, `tribe-chip-join-button.tsx:19-61`; 1946-1958 | `tribes`, `tribe_members` | Event: `tribe_id`. Join button: signed in, not a member, public community | WHO |
| 60 | Moments preview | Card: camera icon, "Moments", photo and video count badges, chevron → `/events/{slug}/moments`; up to 4 thumbnails (64 px) + "+N"; empty: "Be the first to share a moment from this event!" | `components/moments/moments-preview.tsx:25-200`; 1961-1968 | `get_event_moments`, `get_moment_counts` | Event: not past. Hidden with zero moments when the viewer cannot post (always the case signed out) | NEXT |
| 61 | More from organizer | Card: logo, "More from {organizer}", verified check; up to 3 upcoming events (48 px thumbnail, title, "Dec 9 · {place}"), "Show original" under translated titles; "View all events →" (`/organizers/{slug}`) | `components/events/more-from-organizer.tsx:30-124`; 1971-1978 | `getOrganizerEvents` | Event has an organizer entity with other upcoming events | NEXT |
| 62 | Venue links | Card: venue name → `/{venue.slug}`; pills: website hostname, TikTok, "Official menu" | `components/events/event-venue-links.tsx:6-18`, `components/venues/official-links.tsx:10-37`; 1981 | `venues.website_url`, `menu_url`, `tiktok_url` | Not secret address; venue (or the organizer's single venue) has a link | WHAT |
| 63 | Preorder | Card (`id="preorder"`): "Preorder food & drinks", "Pick what you want now, pay at {venue} when you arrive.", existing order "Your preorder · {total} · Confirmed / Pending", button to browse or edit in a sheet (menu, note, phone, place, update, cancel), "See the full menu" → `/venues/{slug}/menu` | `components/menu/event-preorder-card.tsx:15-108`, `preorder-panel.tsx`; 1982-1993 | `venues.preorder_enabled`, menu, `event_preorders` | Viewer: going. Event: upcoming, has venue with preorders on and a menu, not community-restricted | HOW |
| 64 | More at venue | Card: pin, "More at {Venue}" (venue name → `/venues/{slug}`); up to 3 upcoming events (48 px thumbnail with empty alt, title, "Dec 9 · {venue}"); "All events at this venue →" | `components/events/more-at-venue.tsx:25-123`; 1996-2006 | `events` by `venue_id` | Event has a venue, and "More from organizer" is not shown | NEXT |

### 5.6 Chrome below the content and invisible features

| Pos | Name | What the visitor sees and can do | Component | Shown when | Q |
|---|---|---|---|---|---|
| 65 | Mini audio player | Player bar in the document flow on event pages | `components/audio/mini-player.tsx:215-225` | A track is playing | none |
| 66 | Bottom nav | MAP, CALENDAR, RENTALS, MORE (sheet: Venues, News, People if enabled, Games, Activity, Loyalty). 65 px, at the end of the page on event routes; fixed on other routes | `components/navigation/mobile-bottom-nav.tsx:13-155`, `secondary-links.ts:4-13` | Mobile (`lg:hidden`) | NEXT |
| 67 | Toasts | Notices appear as in-flow blocks | `event-page.css:33-62` | When triggered | HOW |
| 68 | Footer | "Made with ♥ for Đà Lạt, Vietnam"; About · Blog · News · Discover · Rentals · goldenfocus.io · RSS; visually hidden links to the 12 language versions | `components/global-footer.tsx:28-121` | Always | none |
| 69 | God-mode indicator | Amber pill "Viewing as {name}" + "Exit" (hardcoded English) | `components/god-mode-indicator.tsx:16-68` | Admin impersonating a user | none |
| 70 | Attendance confirmation dialog | Modal: "Processing...", then "✅ You're confirmed! See you there!"; or "😢 Sorry you can't make it! Mind telling us why?" with "Schedule conflict", "Not feeling well", "Transportation issue", "Other reason", buttons "Keep RSVP" and "Cancel RSVP"; "👋 No problem! Your RSVP has been cancelled."; "❌ Something went wrong". All hardcoded English. Closes on X, backdrop or Escape | `components/events/confirm-attendance-handler.tsx:20-190`; `page.tsx:1551-1553` | `?confirm=yes`, `?confirm=no`, `?cancel=true` | HOW |
| 71 | Translation auto-refresh | Nothing visible; the page refreshes itself when the localized text arrives | `components/events/event-translation-refresh.tsx` | Always | WHAT |
| 72 | Structured data | Event, BreadcrumbList, optional Article and materials | section 2.3 | Always | WHAT |
| 73 | Social preview | 1200 x 630 card with cropped poster, title, date, place | section 2.2 | When the link is shared | WHAT |
| 74 | Haptics | Light vibration on tag tap, share, bottom nav, comment actions | `lib/haptics` callers | Supported devices | none |

---

## 6. URL search params and hashes the page reacts to

| Param or hash | Effect | Read at | Produced by |
|---|---|---|---|
| `?confirm=yes` | Calls `confirm_attendance(true)` immediately and shows the confirmed modal | `confirm-attendance-handler.tsx:64-79` | Reminder notifications (`lib/notifications/templates.ts:279`, 287, 1068, 1076, 1122, 1130) |
| `?confirm=no`, `?cancel=true` | Opens the "why can't you make it" modal; cancelling records a reason | same | `lib/notifications/templates.ts:281`, 1070, 1098, 1124 |
| (cleanup) | After either flow, `router.replace(pathname)` removes all query params and the hash | `confirm-attendance-handler.tsx:26-31` | |
| `?communityStatus=joined` | Notice "Welcome to the community!" if the viewer really is a member | `page.tsx:1158-1159` | `app/auth/continue/route.ts:57` |
| `?communityStatus=requested` | Notice "Request Pending" if a pending request exists | `page.tsx:1160-1164` | same |
| `?communityStatus=failed` | Notice "Your RSVP is saved. Please open the community page to retry joining." if the viewer is going or waitlisted | `page.tsx:1165` | same |
| `?rsvpStatus=interested&communityStatus=joined` | Community celebration for a member; both params are then removed | `community-rsvp.tsx:15-22` | `app/auth/continue/route.ts:57-59` |
| `?rsvpStatus=going` | For a viewer who is going: param removed, then the celebration opens (or redirect to `/prepare` when arrival registration is on) | `rsvp-button.tsx:430-438` | `app/auth/continue/route.ts:59` |
| `?resumeRsvp=1` | For a signed-in viewer without RSVP on an event with a questionnaire or arrival: resumes the RSVP flow, then removes the param | `rsvp-button.tsx:421-428` | `app/auth/continue/route.ts:58` |
| `?fromCommunity={tribe slug}` | Pre-checks "Also join {community}" | `page.tsx:1493`, `community-rsvp.tsx:10` | `components/tribes/community-next-event.tsx:12` |
| `#attendees` | Anchor on the attendee card or the sign-in link (`scroll-mt-20`) | `page.tsx:1859`, `attendee-list.tsx:75` | Headcount link (`page.tsx:1391`), login `next` (`page.tsx:1859`) |
| `#preorder` | Anchor on the preorder card | `event-preorder-card.tsx:71` | none found in this route |
| `#recap` | Anchor on the recap card; also the Article `@id` | `event-recap-card.tsx:44`, `page.tsx:1512` | JSON-LD |
| `#practice` | Anchor on the practice panel | `event-practice.tsx:144` | none found in this route |
| `#ticket={token}` | Practice panel claims the seat ticket, then strips the hash | `event-practice.tsx:70-80` | Host ticket links point at `/events/{slug}/play#ticket=…` (`event-practice.tsx:140`) |
| Old slug in the path | 308 redirect to the canonical slug, keeping all query params | `page.tsx:1032-1048` | `events.previous_slugs` |
| Locale prefix | `/{locale}/events/{slug}`; English lives at the root | `app/[locale]/layout.tsx:97-103` | Middleware negotiation (measured 307 for `vi-VN`) |
| `?v={ms}` on `/og-image` | Cache buster only | `page.tsx:237` | metadata |

Any other query param is ignored by the page.

Outbound links and params the page creates: `/auth/login?next=/events/{slug}#attendees`; `/auth/login?next=/events/{slug}` (comments, preorder); `/events/{slug}/playlist?track={id}`; `/games/clue-duel?mode={id}&event={slug}`; `/events/new?copyFrom={eventId}`; `/events/tags/{tag}`; `/series/{slug}`; `/venues/{slug}`; `/organizers/{slug}`; `/communities/{slug}`; `/{username}`; `/api/events/{slug}/promo/{id}/download?quality=mobile`; sub-routes `/moments`, `/moments/new`, `/moments/{id}`, `/arrive`, `/prepare`, `/host`, `/checkin`, `/edit`, `/reconfirmation`, `/moderation`, `/questionnaire`, `/playlist`.

Sub-routes that exist under `app/[locale]/events/[slug]/`: arrive, checkin, download/[trackId], edit, host, karaoke/[trackId], live (+ broadcast), lyrics/[trackId], moderation, moments (+ [momentId], new, og-image, pro-upload), og-image, play, playlist, prepare, questionnaire, reconfirmation, responses, settings, table.

---

## 7. State matrix

### 7.1 By viewer

| Viewer | Gains (compared with the row above) | Evidence |
|---|---|---|
| Signed out | Everything public: title, series icon, playlist, location, date, link pills, "Sign in to join", games, description, tags, poster, quick facts, sponsors, promo gallery with actions, materials, "Sign in to see who's attending", source credits, organizer, community chip (no join button), more from organizer or venue, venue links. No headcount, attendee names, add to calendar, comments (upcoming), interested button, preorder | `page.tsx:1386, 1468, 1859, 1880`; `rsvp-button.tsx:514-523` |
| Signed in without display name + username | Sees signed-in blocks, but tapping "I'm going" or "Interested" goes through the sign-up intent flow | `page.tsx:1438`; `rsvp-button.tsx:185-188, 282-285` |
| Signed in, no RSVP | Headcount row, add to calendar, attendee list, "I'm going" + "Interested", also-join checkbox, comments block in "RSVP to join the conversation" state, community join button, create and bell in the header | rows 26, 30, 38, 51, 55, 59 |
| Interested | "You're interested" state; can comment | rows 33, 54 |
| Waitlist | Position message; can comment | rows 32, 54 |
| Going | "You're going!" + "Change RSVP"; meeting link (online); secret address and arrival notes; drink button and check-in (arrival events); preorder card; can comment; feedback UI after the event | rows 22a, 25, 31, 36, 63, 34 |
| Organizer or co-host (`canManageEvent`) | Invite, settings, options menu, promo manager tools, reconfirmation strip, check-in button without RSVP, can always comment and post moments | rows 13-15, 47b, 49, 36 |
| Admin | Same as organizer on every event, plus @all and @tag audiences in the invite dialog | `page.tsx:1172-1175, 1576`; `invite-modal.tsx:105` |
| Arrival staff | Staff desk card | row 16 |
| Community member | No join button and no also-join checkbox | `page.tsx:1954`; `community-rsvp.tsx:32` |

### 7.2 By event

| Event state | What changes | Evidence |
|---|---|---|
| Upcoming or ongoing (`!isPast`) | Join card in the main column; RSVP buttons; add to calendar; moments preview in the sidebar; reconfirmation strip; preorder; no recap | `page.tsx:1728, 1468, 1961, 1850` |
| Happening now | No dedicated UI. Check-in appears from 6 h before start for arrival events. `components/events/event-lifecycle-badge.tsx` ("Live" / "Ended") exists and is imported nowhere | `page.tsx:1302-1304, 1453` |
| Past, no moments (P0) | Join card moves to the sidebar with the feedback UI; moments empty state and recap after the poster; comments visible to signed-out visitors; headcount says "went" | `page.tsx:1780-1806, 1892, 1880, 1394` |
| Past with moments (P1) | Moments gallery becomes the hero; recap; poster; description; tags | `page.tsx:1604-1699` |
| Cancelled | No visible change. JSON-LD `eventStatus` = EventCancelled and offers are dropped | `lib/structured-data.tsx:122-142` |
| Draft | Only "Games at this event" is hidden. No draft indicator | `page.tsx:1448` |
| Time TBA | "TBD" in place of the clock; OG and meta use "· TBD"; JSON-LD uses a date without time | `page.tsx:1228-1230, 1325-1333` |
| Date only | No clock line at all | `page.tsx:1229, 1325` |
| Multi-day | "Starts" and "Ends" blocks with both dates | `page.tsx:1314-1354` |
| Online | "Online Event" row; meeting link for going guests; no map link | `page.tsx:1359-1383`; `lib/events/location.ts:56-58` |
| Secret address | Public location is empty; lock hint; going guests see address and arrival notes; venue card, venue links and recap are suppressed | `page.tsx:343, 1283-1293, 1981`; `lib/blog/enqueue-recap.ts:26-37` |
| Activity Graph sourced | Description clamps at 8 lines; quick facts card; source footer; media credit; no default image | `page.tsx:1740, 1811, 1867, 1772` |
| WhatsApp sourced | Primary chat link hidden; "via Life in Đà Lạt on WhatsApp" | `page.tsx:1412, 1875` |
| Series occurrence | Repeat icon link; promo may come from the series; "Vibes from last time"; JSON-LD `superEvent` | `page.tsx:1709, 1838-1841` |
| Capacity set | Headcount "{going}/{capacity}" (signed in); "Join waitlist" when full (signed in); JSON-LD capacity fields | `page.tsx:1178-1180`; `rsvp-button.tsx:456, 646` |
| Ticket tiers or price type | No UI. JSON-LD offers only | `lib/structured-data.tsx:141-176` |
| Arrival enabled | Staff desk, language sheet before RSVP, redirect to `/prepare`, drink button, check-in | rows 16, 33b, 31, 36 |
| Community hosted | Community card, also-join checkbox, community notices | rows 59, 30, 28 |
| Sponsored (`sponsor_tier > 0`) | Amber ring and glow around the poster | `page.tsx:1756-1760` |

---

## 8. Present in data or code, absent from the rendered page

| Item | Where it exists | Status on the event page |
|---|---|---|
| Price type and ticket tiers | `lib/types/index.ts:593-594`; collected in `components/events/event-form.tsx:1788` | JSON-LD only |
| Cancelled, rescheduled, modified occurrence | `Event.status`, `exception_type` (`lib/types/index.ts:595, 631`) | JSON-LD only |
| Recurrence rule | `event_series.rrule` selected at `page.tsx:334`; `components/events/series-badge.tsx` renders "Weekly on Tuesday" on cards | Not rendered |
| Floating RSVP bar | `components/events/floating-rsvp-bar.tsx` (246 lines) | Imported only by tests. `RsvpCardObserver` still tracks visibility for it (`rsvp-button.tsx:60-80`, used at `page.tsx:1418`) |
| "Add entire series" calendar option | `add-to-calendar.tsx:166-179` | `seriesSlug` is not passed at `page.tsx:1469-1484` |
| Friends attending | `components/events/friends-attending.tsx` (comment: "expanded variant for event detail pages") | Used only by `event-card.tsx` |
| Followed attendees first | `attendee-list.tsx:17, 66-72` (`followedUserIds`) | Prop is not passed at `page.tsx:1860-1865` |
| Comment social proof | `event-comments-section.tsx:24-30` (`recentCommenters`, `totalComments`) | Props are not passed at `page.tsx:1880-1887`, so the invitation always says "Be the first to share your thoughts" |
| Live or ended badge | `components/events/event-lifecycle-badge.tsx` | Imported nowhere |
| Series RSVP modal | `components/events/series-rsvp-modal.tsx` | Imported nowhere |
| Copy address | `components/events/copy-address.tsx` | Used only in rentals |
| Capacity for signed-out visitors | `spotsText` (`page.tsx:1178-1180`) | Computed for everyone, rendered only when signed in |
| Counts and RSVP rows for signed-out visitors | `page.tsx:1107-1109` | Fetched, not rendered |
| Quick facts attribution | `activity-graph-quick-facts.tsx:546-571` | Disabled with `showAttribution={false}` (`page.tsx:1813`); the source footer shows it instead |
| Flyer options | `title_position`, `image_fit`, `focal_point` (`lib/types/index.ts:589-591`) | Not used by the detail page |
| Interested for signed-out visitors | `rsvp-button.tsx:282-285` supports a sign-up intent with `eventAction: "interested"` | The signed-out UI renders only one button |

---

## 9. Verified observations for the design document

1. **Two different "going" numbers.** The headcount uses `going_spots`, which adds plus-ones (`page.tsx:1178-1180`); the attendee card title uses the number of RSVP rows (`attendee-list.tsx:78`).
2. **Hardcoded English in a 12-locale product** (AGENTS.md makes translation a release requirement): "Share event" (`event-share-button.tsx:66`), "View full flyer" (`event-media-display.tsx:69`), "View full image" (`event-default-image.tsx:43`), "TBD" (`page.tsx:1327`), the whole attendance confirmation dialog (`confirm-attendance-handler.tsx:13-18, 126-185`), "Promo", "YouTube video", "PDF Document", "Media not available" (`promo-media-section.tsx:510, 517, 627, 635`), "moment" / "moments" (`past-event-moments-showcase.tsx:170`), "RSVP Questions" (`rsvp-button.tsx:482`), "Mute" / "Unmute" (`rsvp-celebration.tsx:351`), "Video thumbnail", "Moment thumbnail" (`moments-preview.tsx:144, 175`), god-mode strings (`god-mode-indicator.tsx:41, 51`).
3. **Vietnamese date format.** The pattern "EEEE, MMMM d, yyyy" (`lib/events/event-date-range.ts:29`) renders as "Thứ Tư, tháng 12 2, 2026" on the live `/vi` page; the time stays "6:00 PM - 9:00 PM".
4. **Small-card images carry no AI disclosure.** `more-at-venue.tsx:90-95` and `more-from-organizer.tsx:90-95` render thumbnails with `alt=""`. On the specimen the three "Bonfire Night" rows show `hero-c43d179151621bde.webp`, which CONTEXT.md identifies as the AI-generated series image. `lib/events/image-alt.ts:1` says illustrative covers must stay disclosed "even in small cards"; AGENTS.md requires the disclosure in alt text.
5. **Header "Sign in" loses the page.** It links to `/auth/login` with no `next` (`auth-button-client.tsx:23`). The join button and the attendee link do carry a return path.
6. **The primary action style is not consistent across states.** Yellow `.event-join-action` is applied to "Sign in to join" (`rsvp-button.tsx:517`) and "Check in" (`event-arrival-card.tsx:35-36`), not to "I'm going" (`rsvp-button.tsx:641-647`).
7. **Desktop crops the poster.** From `md` the cover is a 16:9 box with `object-cover` (`event-media-display.tsx:68, 77`).
8. **Social card crops the poster too** (section 2.2), and the preview description has no date, time or price (section 2.1).
9. **Comment invitation for signed-in visitors without RSVP is not actionable**: "RSVP to join the conversation" is a styled span, not a link or button (`event-comments-section.tsx:200-203`).
10. **Organizer block is thin**: name and 40 px avatar only. The specimen's avatar is the default `/avatars/defaults/flower.svg`.
11. **The loading skeleton does not match the page** (fact 15 in section 0).
12. **Confirmation deep links clear the whole query string and hash** after use (`confirm-attendance-handler.tsx:26-31`).

---

## 10. Unverified

- Signed-in pixel positions. No credentials were available; the signed-in order comes from the owner's screenshots 5-9.
- Whether the production database returns RSVP and profile rows to anonymous requests today. The claim in 2.6 rests on migration files; there was no database access.
- How draft and cancelled events are filtered by RLS (`events_select_visible` was not read), and therefore who can open a draft URL.
- Whether `profiles.is_private` or `is_ghost` members are excluded from RSVP results by a policy; the component itself does not filter them.
- The Zalo in-app browser viewport (about 440 x 822) is an estimate from one screenshot.
- Whether the single sign-on reload also happens inside Zalo's web view, and the full redirect chain behind `/auth/deovia/start` (only the first 307 and the return to the event URL were observed, in headless Chromium, once per locale).
- Whether the route is treated as dynamic in the production build. This is inferred from the cookie-bound client and the absence of cache exports; build output was not inspected.
- The exact rule for locale negotiation (header, cookie or both). Only the 307 for a `vi-VN` browser was observed.
- Internals of `QuestionnaireFlow`, `PreorderPanel`, `InviteModal`, `EventSettingsForm`, `CommentItem`, `EventMaterials` list items, `DalatSearch`, `UserMenu` and `NotificationBell` were skimmed for labels and entry points, not read line by line.
- Strings were checked in `messages/en.json` and partly `messages/vi.json`; the other 10 locales were not checked.
- Desktop layout was read in code and not measured.
- Timing figures in 1.5 come from a single run through a proxy and will vary.
