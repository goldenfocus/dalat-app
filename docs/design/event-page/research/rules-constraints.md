# Event page redesign: standing rules and constraints

Research report for the dalat.app event detail page redesign (`app/[locale]/events/[slug]/page.tsx`).
Compiled 2026-12-01 (session clock; Dec 2 in Đà Lạt). Repo read-only at `the repo root`, HEAD `5a062609` (2026-11-30).

Every rule below cites the file and line it comes from. "Implication" is my reading of what the rule means for the event page design; it is advice, not a quoted rule. Where the live site was checked, the result is in section 8.

Path shorthand: `page.tsx` = `app/[locale]/events/[slug]/page.tsx`. All other paths are relative to the repo root.

---

## 1. Read this first: the twelve constraints most likely to break a design

1. **Signed-out visitors cannot be given attendee identities today. The database refuses.** A RESTRICTIVE row policy on `rsvps` returns nothing when there is no signed-in user, with the comment "An anonymous visitor never gets attendee identities, including for non-dating members" (`supabase/migrations/20261201010000_private_dating.sql:263-285`). The product doc says "Anonymous callers see counts, not identities" (`docs/product/2026-11-11-private-dating.md:41`). The owner's wish ("signed out, I could not even see who's going") needs an explicit product decision and a database change, not only a layout. See G1 to G6 and section 3.
2. **Counts are allowed for signed-out visitors, but the page hides them.** `get_event_counts` is granted to `anon` (`supabase/migrations/20261201020000_activity_privacy_functions.sql:367-368`), yet the page renders counts only when signed in (`page.tsx:1385-1409`). A count ("11 going") is the cheapest honest answer to "who else is going" and needs no schema change.
3. **Members choose who sees their activity.** Per-member audience is `only_me`, `matches` or `members` (`20261201010000_private_dating.sql:36`); blocks hide activity in both directions (`:278-280`). Any attendee module must render correctly when the list is shorter than the count.
4. **The event page has no floating chrome, by the owner's own commit.** `fix(events): remove floating controls from the event flow` (commit `c17a37ba`, 2026-11-04, author the owner's account) made the header, bottom nav, mini-player and toasts static on event pages and deleted the mobile floating RSVP bar (`app/[locale]/events/[slug]/event-page.css:1-62`, `layout.tsx:4`, `page.tsx:1416`). A sticky "Join" bar reverses that decision. See L7 and section 3.
5. **Twelve locales is a release requirement, not a later pass** (`AGENTS.md:34-40`). Every label a design adds must exist in 12 catalogs, survive 1.3x to 2x expansion (measured in T6), and every piece of submitted prose needs an "original" control.
6. **Most Zalo strangers will not see the English page.** A phone with `Accept-Language: vi` is 307-redirected to `/vi/events/...` (`lib/supabase/proxy.ts:418-424`; verified live). They see a machine-translated title, the original title under it, and a "Translated from English / Show original" control. Design the Vietnamese state first.
7. **Google sign-in does not work inside Zalo's browser.** The app already ships a warning: "Google sign-in doesn't work in {appName}. Please open this page in Safari or Chrome." (`messages/en.json` `auth.inAppBrowser.description`; `components/auth/oauth-buttons.tsx:93`; `lib/hooks/use-in-app-browser.ts:39`). A "Sign in to join" primary action sends a Zalo stranger into a wall. See L5.
8. **The poster must be server-rendered, be the LCP image, and go through `/cdn-cgi/image`.** Today it is the only image on the page that does (verified, section 8). The eight gallery thumbnails load as raw originals and are preloaded ahead of nothing useful.
9. **Essential facts cannot live only in the poster's pixels.** "Do not put essential information only in client scripts or image text" (`docs/seo/venue-search.md:8`). The bonfire poster says "DM to reserve and get the address", "Limited spots", "All ages welcome"; none of that is in the HTML (verified).
10. **AI imagery must say so, in alt text and in a visible caption** (`AGENTS.md:14`). The Dec 9 Bonfire Night hero has the disclosure in alt and JSON-LD only; nothing visible on the image (verified).
11. **One yellow per screen.** `--sun` is "the one primary action per screen" (`app/globals.css:533`); `.event-join-action` is "The one primary action on an event" (`:680-692`). A design with two yellow buttons breaks the skin.
12. **Private data never enters metadata, the share card or JSON-LD.** Secret addresses (`docs/superpowers/specs/2026-07-09-secret-address-design.md:36-38`), online meeting links (`lib/structured-data.tsx:178-180`), attendee names. There is a canary check for the first (`scripts/check-secret-address.mjs`).

---

## 2. Numbered constraints

### A. Translation and i18n

**T1. Twelve locales, all required.**
Rule: `['en','vi','ko','zh','ru','fr','ja','ms','th','de','es','id']` (`lib/i18n/locales.ts:1`). "All public-facing UI and submitted prose must support the 12 locales in `CONTENT_LOCALES`" (`AGENTS.md:36`).
Implication: no design ships with English-only labels. Count every new string; each costs 12 catalog entries.

**T2. English at the root, others prefixed; unprefixed URLs redirect by preference.**
Rule: `defaultLocale: 'en'`, `localePrefix: 'as-needed'`, `localeDetection: true` (`lib/i18n/routing.ts:16-21`). Preference order: cookie, profile, `Accept-Language`, English (`lib/i18n/locale-detection.ts:43-61`). Non-English preference gets a redirect; English gets a rewrite (`lib/supabase/proxy.ts:418-430`). Only `en` and `vi` are prerendered (`lib/i18n/routing.ts:10-14`).
Implication: a shared link `dalat.app/events/x` opens in the viewer's phone language. The share-to-Zalo journey usually lands on `/vi`. Mock at least en, vi and de (longest Latin) for every direction.

**T3. Catalog parity and ICU are build gates.**
Rule: prebuild runs `check-translation-catalogs.mjs`, which fails on a missing or empty key, untranslated English prose in a non-English catalog, or changed ICU arguments (`scripts/check-translation-catalogs.mjs:53-72`; `package.json:8`). Currently 91 namespaces, 4,249 keys.
Implication: copy in a design is a contract. Changing a sentence after handoff means 12 edits.

**T4. Client namespaces must be declared and literal.**
Rule: the locale layout ships only `CORE_CLIENT_NAMESPACES` first and merges the rest after paint (`lib/i18n/client-namespaces.ts:1-31`). The build fails on a dynamic namespace, an undeclared one, or `getTranslations` in a client file (`scripts/check-client-namespaces.mjs:1-12`). "CORE, not lazy" is used where late loading "would flash raw keys on the highest-traffic viewing surface" (`lib/i18n/client-namespaces.ts:19-22`).
Mechanism: the event-detail "island" (`invite`, `rsvpCelebration`, `comments`, `checkin`, `plusOnes`, `attendees`, `calendar`, `eventActions`, `eventPractice`, `eventTags`, `feedback`, `promo`, `reconfirmation`, `celebration`, `questionnaire`, `eventSettings`, `streaming`, `people`, `recap`, `venueMenu`; `lib/i18n/route-message-islands.ts:111-142`) is fetched in a `useEffect` after mount (`components/progressive-intl-provider.tsx:77-104`). Until then a missing message renders as `namespace.key` (`:119-121`).
Verified live: the server HTML of the bonfire page contains `title="invite.share"` on the share button, for every user agent including Googlebot and on `/vi`. That is a raw key from a lazy namespace rendered by a client component.
Implication: any text a client component takes from an island namespace is a raw key in the server HTML and on first paint. Text in the first screen must come from server components (`getTranslations`) or from a core namespace (`events`, `rsvp`, `common`, `moments`, `series`, `translations`, `tribes`, `venues`, `auth`, `arrival`, `nav`). A "Who's going (11)" heading rendered by the client `AttendeeList` uses `attendees` (`components/events/attendee-list.tsx:61,77-79`), so it is exposed to this when signed in (not verified signed in). Render headings and labels on the server and pass them down as props.

**T5. Every public text surface needs a registry entry and an original-text control.**
Rule: "Every public text surface must declare its source here and render an OriginalText control" (`lib/translations/registry.ts:8`). Use the shared `Languages` icon: `OriginalText` for server-rendered text, `TranslatedContent` for live client text, `TranslatedFrom` delegates to the shared control (`scripts/translation-worker/README.md:58-62`).
Translated event fields: `title`, `description`, `image_alt`, `image_description` (`registry.ts:96-102`). Also translated and relevant to this page: comment `content` (`:86-95`), profile `bio` only when `is_private` is false (`:110-116`), People `help_offered`/`help_wanted` (`:142-149`), venue `description`/`photos`/`tags` (`:34-40`), organizer `description` (`:41-46`), tribe `description` (`:47-53`), moment text and AI metadata (`:103-134`), recap narrative (`:150-157`).
Implication: the title block, description, image caption, comment rows, organizer blurb, attendee bios and related-event cards each need a place for the "Show original" control. On `/vi` today each related card carries its own (verified: "Đêm lửa trại · thg 12 9 · Tiệm Ăn Nhà Làm · Hiện bản gốc · Bonfire Night").

**T6. Text expansion is real; measured from the shipped catalogs.**
Evidence (computed from `messages/*.json`, event-related namespaces, 170 strings, length ratio vs English): fr median 1.29, p90 1.82; de 1.20 / 1.64; es 1.16 / 1.67; ru 1.10 / 1.56; vi 1.07 / 1.50; id 1.10 / 1.53; th 1.00 / 1.40; ko 0.54; ja 0.54; zh 0.36. Specific strings: "Sign in to join" becomes "Inicia sesión para participar" (1.93x); "Read more" becomes "Baca selengkapnya" (1.89x); "Organized by" becomes "Diselenggarakan oleh" (1.67x); "Add to calendar" becomes "Zum Kalender hinzufügen" (1.53x); "Sign in to see who's attending" becomes "Connectez-vous pour voir les participants" (1.37x).
Implication: buttons and chips must wrap or grow; never fix a label to one line at 390 px on the English length. Uppercase letter-spaced Fog labels (`app/globals.css:685-688`) make long strings longer. CJK strings are half length: check the layout does not look empty.

**T7. Original disclosures stay outside links, buttons and clamps.**
Rule: "Keep original disclosures outside navigation links/buttons and text clamps; preserve author sources when localizing schema or social previews" (`AGENTS.md:40`).
Implication: a tappable event card cannot contain the "Show original" control; it sits beside or under the card. A clamped description (`ExpandableText`, `page.tsx:1737-1742`) cannot hide the control inside the clamp. This costs vertical space on every translated block.

**T8. Count strings use ICU plurals, tested with 1 and many.**
Rule: "Test ICU count templates with singular and plural counts" (`AGENTS.md:40`).
Current gap: the page concatenates `{spotsText} {t("going")}` (`page.tsx:1394-1398`); French for `events.going` is "participant(s)".
Implication: "11 going · 1 interested", "+6", "3 spots left" must be single ICU messages with `{count, plural, ...}`. Design the 0, 1 and many states.

**T9. Server components await `formatInDaLatAsync`.**
Rule: "In Server Components, await `formatInDaLatAsync`; the synchronous date helper may use English before a locale has loaded" (`AGENTS.md:40`; `lib/timezone.ts:75-100`).
Current state: the page body uses the async helper (`lib/events/event-date-range.ts:28-37`) but with fixed English-shaped patterns `"EEEE, MMMM d, yyyy"` and `"h:mm a"`. Live result: vi "Thứ Tư, tháng 12 2, 2026 · 6:00 PM - 9:00 PM"; de "Mittwoch, Dezember 2, 2026 · 6:00 nachm. - 9:00 nachm.". `generateMetadata` and the share-card route still use the sync helper with no locale (`page.tsx:209-214`; `app/[locale]/events/[slug]/og-image/route.tsx:52-59`).
Implication: specify date and time per locale (24-hour clock for vi, de, fr, ru and others; day before month). A compact "Tonight · 18:00" style needs 12 reviewed patterns.

**T10. All times are Đà Lạt time.**
Rule: "All events happen in Đà Lạt, Vietnam (UTC+7). Times are always stored and displayed in Đà Lạt timezone" (`lib/timezone.ts:1-4`).
Implication: never show the viewer's local time. Relative labels ("Tonight", "in 3 hours") must be computed against Asia/Ho_Chi_Minh and the page is not cached at the edge, so they can be server-rendered.

**T11. Three time modes plus multi-day.**
Rule: `StartTimeMode = "tbd" | "date_only" | "clock"` (`lib/events/schedule-time-display.ts:10`). The 23:59 anchor "must not render as 11:59 PM" (`:12-15`). TBD renders as the literal `TBD` (`:84`; `page.tsx:1327`). Multi-day events show both dates (`lib/events/event-date-range.ts:12-16`; `page.tsx:1314-1354`).
Implication: the "when" element needs four states: clock range, date only, date + TBD, start/end dates.

**T12. Official names and source text are preserved.**
Rule: "Preserve official names and source text" (`AGENTS.md:36`); venue, community and organizer names and `contact_link_names` are verbatim (`lib/translations/registry.ts:1`; `scripts/translation-worker/README.md:7,64`).
Implication: "Tiệm Ăn Nhà Làm", "Ami", "November 28 Moments" stay as written in every locale. Do not design around translated venue names.

**T13. Never present AI review as human review.**
Rule: `AGENTS.md:36`; AI-reviewed rows stay `translation_status=auto` (`scripts/translation-worker/README.md:10`). `TranslatedFrom` shows a bot icon (`components/ui/translation-badge.tsx:98-104`).
Implication: no "verified translation" tick unless a human reviewed it.

**T14. Translations arrive late; the page polls.**
Rule: "The event page checks pending translations every five seconds and refreshes automatically when localized text arrives" (`scripts/translation-worker/README.md:41`; `page.tsx:1496-1501`).
Implication: a fresh event on `/vi` can show English first, then swap. Title and description containers must not jump when text length changes.

**T15. Private text never enters public translation storage.**
Rule: dating, arrival nicknames, staff, order notes, roll-call answers, follow-up payloads are private (`lib/translations/registry.ts:6-25`); "Keep private drafts and private profiles out of public translation storage" (`AGENTS.md:38`).
Implication: an attendee "intel" card may show a translated bio only for non-private profiles.

**T16. Verification follows the visible journey.**
Rule: "primary content, related cards, metadata/share previews, menus, album end screens, empty states, and accessible control names. Catalog parity alone does not detect hardcoded English" (`AGENTS.md:40`).
Known hardcoded English on this page (verified in served `/vi` and `/de` HTML): `aria-label="View full flyer"` (`components/events/event-media-display.tsx:69`); `<span class="sr-only">Share event</span>` (`components/events/event-share-button.tsx:66`); `alt="Promo"` on all eight gallery thumbnails (`components/events/promo-media-section.tsx:510,530,584`); `TBD` (`page.tsx:1327`); share-card date and title (`og-image/route.tsx:51-59`).
Implication: the redesign is the moment to fix these; a design spec should list accessible names alongside visible labels.

**T17. Language attributes on mixed content.**
Rule in code: `<html lang>` is set from the URL before body parse (`app/layout.tsx:18-24,93`); the app wrapper carries `lang={locale}` (`app/[locale]/layout.tsx:152`); the original title carries `lang={sourceLocale}` (`page.tsx:1612,1722`); `OriginalText` sets `lang` on the revealed block (`components/ui/original-text.tsx:36-38`).
Implication: keep these when moving blocks; screen readers and crawlers rely on them.

---

### B. SEO and AI-crawler requirements

**S1. Facts in the initial server HTML.**
Rule: "Render factual descriptions, location, known hours, menu/prices, upcoming activities and relevant photos in the initial server HTML. Do not put essential information only in client scripts or image text" (`docs/seo/venue-search.md:8`, written for venues; `AGENTS.md:5` extends the discipline: "Verify raw server HTML for Google and AI search crawlers").
Implication: title, date, time, venue, address, price, organizer and the description text must be real text in the server response. Tabs, accordions and "read more" are fine only if the hidden text is still in the HTML (the current CSS line-clamp keeps it, `components/ui/expandable-text.tsx:36-51`). Lazy-fetched "details" are not.

**S2. Metadata in `<head>` for crawlers.**
Rule: "Search and AI crawler user agents must receive title, description, canonical, alternates and robots in the initial HTML head... Metadata appearing only later in the body is a failed crawler-head audit" (`docs/seo/venue-search.md:13`). Mechanism: `htmlLimitedBots` (`next.config.ts:8`; `lib/seo/html-limited-bots.ts:1-9`) plus a middleware UA override for chat-app crawlers (`lib/supabase/proxy.ts:23,185-190,251-267`). `generateMetadata` uses a cookie-less client "so metadata resolves before `<head>` flush" (`page.tsx:128-130`).
Verified live: Googlebot, Zalo and Claude-SearchBot user agents get title, description, canonical, robots, og:image and hreflang in head; Safari gets them streamed in the body.
Implication: do not move metadata work behind cookies or Suspense. Verify on Next upgrades (`docs/seo/venue-search.md:13`).

**S3. Self-canonical per locale, hreflang only for ready locales.**
Rule: every page with `generateMetadata` must emit alternates or the build fails; without them "the page tells Google the canonical version of me is the homepage... This shipped on EVERY event page" (`scripts/check-canonicals.mjs:2-13`). Event alternates list only locales whose title and description translations exist (`page.tsx:188-206,252-256`; `lib/metadata.ts:33-73`); non-ready locales are `noindex, follow` (`page.tsx:257-273`).
Implication: none for layout, but the title and description are the indexing gate. See S4.

**S4. Indexable means a real description.**
Rule: `MIN_EVENT_TITLE_LENGTH = 3`, `MIN_EVENT_DESCRIPTION_LENGTH = 80` (`lib/translations-readiness.ts:4-6`). "A title-only event is a discoverability card, not an index-worthy landing page. Every published locale needs substantive descriptive content" (`:153-158`). Blocking issues include `description_too_short` and `missing_physical_location` (`:64-72,188-247`).
Implication: "too much text" cannot be solved by deleting the description. Shorten what is visible at first; keep the full text in the DOM.

**S5. Structured data must match visible, sourced facts.**
Rule: "Schema must match visible, sourced facts. Never invent ratings, reviews, free admission, coordinates, hours..." (`docs/seo/venue-search.md:10`). The Event schema emits a free offer only when `price_type === "free"`, tiers only when truthful (`lib/structured-data.tsx:141-176`), status only from explicit lifecycle state (`:119-130`), `superEvent` for series (`:265-271`), capacity fields (`:274-278`).
Verified live JSON-LD for the bonfire: Event (name, description, start/end, Place with address and geo, image, organizer Person "Ami", Offer price 0 VND, superEvent "Bonfire Night") and BreadcrumbList.
Implication: if the design shows "Free" it must be driven by `price_type`, not by the description. A visible fact the schema lacks, or a schema fact the page hides, is a defect. Killed ideas: AggregateRating and FAQPage/speakable markup (`docs/superpowers/specs/2026-07-22-event-archives-design.md:107-111`).

**S6. Breadcrumbs are visible and in schema.**
Rule in code: `Breadcrumbs` (`page.tsx:1557-1561`) and `generateBreadcrumbSchema` (`:1207-1214`): ĐàLạt.app > Events > title.
Implication: the breadcrumb can be restyled or moved below the hero, but removing it orphans the schema.

**S7. One `h1`: the event title. Sections need real headings.**
Current state (verified): the served HTML has one `h1` and exactly one `h2` ("Games at this event"). "Who's going" is an `h3` (`components/events/attendee-list.tsx:77`) and only when signed in. Organizer, gallery, moments and "More at venue" have no heading element.
Rule context: Fog styles `h1`-`h3` with the display face (`app/globals.css:617-628`).
Implication: give each answer block ("What", "How it works", "Who's going", "Where", "More like this") an `h2`. It helps crawlers, screen readers and the 3-second scan at once.

**S8. Share card: 1200x630 JPEG generated from the hero.**
Rule in code: `og:image` is `/cdn-cgi/image/width=1200,height=630,fit=cover,quality=82,format=jpeg/` wrapped around `/events/{slug}/og-image` (`page.tsx:235-238`; `lib/events/share-preview.ts:58-64`). The route center-crops the hero and overlays title, date, venue (`og-image/route.tsx:93-175`). "Preserve author sources when localizing schema or social previews" (`AGENTS.md:40`).
Verified live: the 4:5 poster is cropped to landscape; the poster's baked-in "Wed, Dec 2 · 6-9 PM" collides with the overlaid "Wed, Dec 2 · 6:00 PM · Tiệm Ăn Nhà Làm". Capture: `scratch/rules/share-card.jpg` in the ritual workspace.
Implication: the Zalo preview is the true first screen of this journey. A poster-first page design should come with a share-card rule for posters that already contain text (for example: no overlay when the hero is a text poster, or crop to the photo area).

**S9. Past events stay indexed.**
Rule: "ALL published events, past included; past-event pages (with their moments galleries) are evergreen assets, not expired inventory" (`app/sitemap.ts:307-310`). Schema keeps past events `EventScheduled` (`lib/structured-data.tsx:119-121`).
Implication: the design needs a past state that is still a good landing page (moments first, recap card), not a dead upcoming page.

**S10. Missing events return a real 404 to crawlers; old slugs redirect.**
Rule: `lib/supabase/proxy.ts:102-143,192-221`; `page.tsx:1032-1048`.
Implication: none for layout. Do not introduce client-side "not found" states.

**S11. AI crawlers are allowed; private routes are not.**
Rule: no blanket `disallow: "/"`, root allow, locale-expanded private routes (`scripts/check-robots-ai.mjs:10-14`; `app/robots.ts:16-59`). "A robots allow rule or llms.txt is not proof of indexing, ranking, or citations" (`AGENTS.md:5`).
Implication: everything in the signed-out HTML is readable by search and answer engines. That is the reason attendee identities must not be put there casually (G7).

**S12. Descriptive crawlable links between entities.**
Rule: "Connect each venue to relevant city/category guides, its organizer, recurring series and individual events using descriptive crawlable links" (`docs/seo/venue-search.md:43`).
Implication: venue, organizer, series, tags and "more dates" must be `<a href>` links with text, not only tap handlers or icon-only buttons. The series link today is an icon with an aria-label (`page.tsx:1709-1719`).

**S13. No invented content for SEO.**
Rule: "do not create empty keyword combinations, copied social feeds, fabricated FAQs, doorway pages" (`docs/seo/venue-search.md:43`); "Do not generate English SEO filler over short translations" (`:14`).
Implication: a "What's in it for me" block must be built from the organizer's own text or structured fields, not generated claims.

---

### C. Performance

**P1. There is no numeric budget for the event page. Say so.**
Evidence: the only ratchet is for the homepage (HTML 50,000 bytes, JS 520,000 bytes, 34 chunks, edge HIT; `scripts/check-perf-budget.mjs:7-12`), run post-deploy, not in prebuild. Stated goals: "Achieve Google PageSpeed 100% on mobile" (`speed.md:3`); LCP "Over 2.5s target" (`docs/PERFORMANCE_IMPROVEMENTS.md:27`). Process rule: "Measure first... Check this document... Update this document" (`docs/PERFORMANCE_IMPROVEMENTS.md:197-205`).
Implication: the design document should set the event page's own budget (LCP element, max image bytes above the fold, zero layout shift after the skeleton).

**P2. The event page is rendered per request, never edge-cached.**
Evidence (verified live): `cache-control: private, no-cache, no-store`, `cf-cache-status: DYNAMIC`, `x-vercel-cache: MISS`; origin time 0.3 to 1.5 s across four requests. The page awaits about 20 parallel queries before content (`page.tsx:1085-1138`), then more (`:1147-1165`).
Implication: the first paint for a normal browser is the skeleton. Signed-in and signed-out HTML can differ freely (no shared cache), but every extra query for "who's going intel" adds to the wait before any real content.

**P3. The skeleton must match the final layout.**
Evidence: `loading.tsx` shows a 16:9 image block first, then title (`app/[locale]/events/[slug]/loading.tsx:10-22`); the real page shows title, location, join card, description and only then the image (`page.tsx:1703-1777`). For Safari the real `h1` arrives at byte 240,155 of 302,052 and the hero `<img>` at 250,458 (verified).
Implication: a poster-first design should ship a poster-first skeleton with the poster's real aspect ratio (4:5 for this specimen). That removes the current mismatch.

**P4. Zalo and other chat in-app browsers get a blocking, non-streamed render when signed out.**
Evidence: UA matching `Zalo|Line/|Telegram|...` without a session cookie is overridden to a bot UA so Next waits for all Suspense (`lib/supabase/proxy.ts:23,251-267`). Verified: with a Zalo UA the `h1` is at byte 37,190 and metadata is in head; no skeleton phase.
Implication: for the owner's exact scenario the 3 seconds are spent on a blank screen until the whole page arrives. Server data time is the budget; keep the first screen's data needs small.

**P5. The hero is the LCP image: `priority`, `fetchPriority="high"`, Cloudflare loader, `sizes`.**
Rule in code: `EventMediaDisplay` (`components/events/event-media-display.tsx:63-80`): `next/image` with `cloudflareLoader`, `sizes="(max-width: 768px) 100vw, ..."`, `priority`. Loader output: `/cdn-cgi/image/width=...,quality=70,format=auto,fit=scale-down,metadata=none,onerror=redirect/<cdn.dalat.app url>` (`lib/image-cdn.ts:66-120,219-240`); preset `eventHero: { width: 1200, quality: 70 }` "for better LCP on slow networks" (`:135-136`). "Omitting [format] was serving much larger PNG/JPEG variants to mobile browsers" (`:98-100`).
Implication: keep exactly one priority image: the poster. If the hero becomes a carousel or collage, only the first frame is priority and all frames need explicit dimensions.

**P6. Every other image must also use `/cdn-cgi/image` and lazy-load.**
Evidence of the current gap (verified): of 13 `<img>` tags only the hero uses the resizer. Eight gallery thumbnails are raw originals (223 KB to 993 KB each; the 14 originals total 6.7 MB), with no `loading="lazy"`, and each gets a `<link rel="preload" as="image">`. Source: `components/events/promo-media-section.tsx:506-512`. Presets exist: `thumbnail`, `momentThumbnail`, `avatar` (`lib/image-cdn.ts:125-142`).
Implication: a gallery strip, attendee avatars and related-event thumbnails all need a preset size in the spec. Only R2/Supabase URLs can be resized (`lib/image-cdn.ts:33-42,77-80`); YouTube thumbnails and external embeds cannot.

**P7. No layout shift.**
Rules in code: `scrollbar-gutter: stable` (`app/globals.css:5-10`); `img { content-visibility: auto }` (`:920-923`); `.fixed { contain: layout style }` (`:940-943`). Baseline CLS 0.00 (`docs/PERFORMANCE_IMPROVEMENTS.md:30`).
Implication: reserve space for the poster (aspect-ratio box), the join card states (signed out / going / waitlist / full / past), the translation control and late-arriving modules (arrival card, preorder card, venue links load in Suspense with `fallback={null}`, `page.tsx:1453-1455,1981-2006`, so they push content when they appear; place them where a push is harmless or give them a reserved slot).

**P8. Body text is the system font. One display face, headlines only, not preloaded.**
Rule: "System font stack; no webfont download" (`app/globals.css:12-23`; `app/layout.tsx:117`). Bricolage Grotesque for `h1`-`h3` and the wordmark, `display: "swap"`, `preload: false`: "it swaps in after first paint so it never competes with the LCP image" (`app/layout.tsx:7-15`). Subsets: latin and vietnamese only; "Scripts the face lacks (CJK, Cyrillic, Thai) fall through" (`app/globals.css:617-618`).
Implication: no second webfont, no icon font. Headlines reflow once when the face swaps: do not make the layout depend on exact headline width. For ko, zh, ja, ru, th the headline is the system font, so the design must hold without the display face.

**P9. Non-critical chrome is deferred and client-only.**
Rule: "Non-critical chrome that lives on every page. Loaded client-side only so the initial hydration graph stays lean" (`components/deferred-chrome.tsx:3-9`).
Implication: anything that is not needed to understand the event (install prompt, locale banner, upload button, mini-player) must not be in the first render. New floating helpers belong in this family, and on event pages they are flattened anyway (L7).

**P10. Heavy libraries are dynamically imported.**
Rule: maps, charts, markdown, HLS are split (`speed.md:86-91,346-350`). Maps moved to MapLibre (`package.json` dependency `maplibre-gl`).
Implication: an inline map on the event page must be a static image or a lazy island, never part of the first bundle. A "Directions" link costs nothing.

**P11. Prefer server components; client boundaries small.**
Rule: `speed.md:136-164,452-458` ("Reduce JavaScript: Convert more components to Server Components").
Implication: the first screen (poster, title, when, where, price, count) should be pure server HTML. Interactivity (RSVP, lightbox, expand) attaches to small islands.

**P12. Event links are prerendered on hover/touch in Chrome.**
Rule in code: speculation rules prerender `/events/*` at "moderate" eagerness (`app/[locale]/layout.tsx:36-55`).
Implication: related-event cards on this page trigger prerenders of other event pages. Keep per-page server cost in mind when adding many event links above the fold.

**P13. One image download per image.**
Rule: the blurred duplicate background was removed because it "loaded the same image twice" (`docs/PERFORMANCE_IMPROVEMENTS.md:93-111`).
Implication: an ambient blurred backdrop behind the poster must be CSS or a tiny resized variant, not a second full download. The modernization plan also flags that `blur-2xl` "may stutter on low-end phones" (`docs/plans/2026-11-17-dalat-modernization-plan.md:82`).

**P14. Service worker: bump the version when users must get a change at once.**
Rule: `README.md:14-23`; current `SW_VERSION = '1.0.136'` (`public/sw.js:6`). Public event HTML is fetched network-first and kept only as an offline fallback (`docs/operations/mobile-access-20261110.md:48-51`; `public/sw.js:21-32`). The image cache is tied to the worker version so "a newly published official event image must not lose to a previously cached generic fallback" (`public/sw.js:13-15`).
Implication: a redesign release needs a version bump or installed-PWA users keep stale shells.

---

### D. Accessibility

**A1. 44x44 px touch targets.**
Rule: quoted from the project's CLAUDE.md (not present in this checkout) in several repo docs: "All interactive elements need 44x44px touch targets. Use `px-3 py-2`, `active:scale-95`, `-ml-3` negative margins to maintain visual alignment" (`NOTIFICATION_MIGRATION_PROMPT.md:123-128`; `docs/handover-moments-ugc.md:54-55`; `docs/superpowers/specs/2026-07-20-tribes-visibility-design.md:60`; `docs/plans/category-discovery-feature.md:117`). The code follows it with `min-h-11`/`min-w-11` (`page.tsx:1237,1712,1859`; `components/ui/original-text.tsx:29`; `components/ui/expandable-text.tsx:57`).
Implication: avatar chips, tag chips, "show original", share and the series link are each 44 px tall. A row of 11 small avatars is not individually tappable unless each meets that size or the row is one target.

**A2. Zoom stays enabled.**
Rule in code: `maximumScale: 5, userScalable: true` (`app/layout.tsx:27-37`).
Implication: no pinch-zoom lock, including in lightboxes. The poster lightbox should allow zoom, since poster text is small.

**A3. Reduced motion is respected.**
Rule in code: scroll-driven poster drift only under `prefers-reduced-motion: no-preference` (`app/globals.css:823-839`); hero and cinema animations are disabled or shortened under `reduce` (`:874-883,1160-1173`). Join card: "restrained light, clear hierarchy, no moving decoration" (`:1175-1183`).
Implication: any motion in the design needs a static equivalent. No autoplaying decoration around the primary action.

**A4. Alt text is meaningful and truthful.**
Rule: hero alt comes from `image_alt` or the title, with forced AI disclosure (`lib/events/image-alt.ts:1-19`; `page.tsx:1764-1766`). Archive spec: captions as alt truncated to about 125 characters, and "`detected_text` never reaches alt/captions/JSON-LD (OCR exhaust: name tags, phone numbers)" (`docs/superpowers/specs/2026-07-22-event-archives-design.md:81-85`).
Current gaps (verified): poster alt is just the title, so its text content is unavailable to screen readers and crawlers; gallery alts are "Promo"; related-card images have `alt=""`.
Implication: when the poster carries facts, the same facts must exist as text nearby (S1). Do not solve this by pasting OCR output.

**A5. Accessible names are translated.**
Rule: "accessible control names" are in the translation verification list (`AGENTS.md:40`); practice labels "and accessible control names use the twelve existing UI catalogs" (`docs/product/practice-roll-call.md:26-27`).
Implication: every icon-only control in the design needs a named, translated label in the spec.

**A6. Colour comes from tokens; ten theme choices exist.**
Rule in code: themes `light, dark, midnight, forest, hydrangea, golden, coffee, misty, rose, system` (`app/[locale]/layout.tsx:131-136`; `components/settings/theme-selector.tsx:12-111`). Fog Hour overrides tokens only for `.light` and `.dark` (`app/globals.css:552-615`); the other seven keep their own palettes (`:152-488`) with 3 px corners (`:542-550`).
Implication: specify colours as semantic tokens (`--background`, `--card`, `--muted-foreground`, `--primary`, `--sun`), not hex. Text over the poster needs its own scrim (`.fog-scrim`, `:779-793`) because the poster's colours are unknown. Check contrast in at least light, dark and one extra theme.

**A7. Landmarks.**
Current gap: the locale layout wraps children in `<main data-app-content>` (`app/[locale]/layout.tsx:163`) and the event page renders another `<main>` (`page.tsx:1495`): nested main landmarks. There is no skip link (searched `app/` and `components/`).
Implication: the redesign should use a `<div>` or `<article>` for the page root and add headings per S7.

**A8. Focus is visible.**
Rule in code: `focus-visible:ring` on shared controls (`components/ui/original-text.tsx:29`; `components/ui/input.tsx:11`); ring colour token `--ring`.
Implication: custom poster and avatar buttons need a visible focus state on any background, including over the image.

**A9. Inputs do not trigger iOS zoom and never use number spinners.**
Rule: inputs are `text-base` on mobile (`components/ui/input.tsx:11`; `components/ui/textarea.tsx:12`); `<input type="number">` is banned by test because wheel scroll "corrupted an event price from 100000 to 99995 VND" (`tests/no-number-inputs.test.ts:5-8`).
Implication: an inline comment box or plus-one stepper follows these.

---

### E. Privacy gates

**G1. Anonymous visitors: counts yes, identities no.**
Rule: `dating_private.can_view_activity` begins `IF auth.uid() IS NULL THEN RETURN false` and is attached as a RESTRICTIVE select policy on `rsvps`, `series_rsvps`, `event_people` (`supabase/migrations/20261201010000_private_dating.sql:263-288`). "RSVP, recurring-series and event-People reads obey this rule. Anonymous callers see counts, not identities" (`docs/product/2026-11-11-private-dating.md:40-41`). Counts come from a definer RPC granted to `anon` (`supabase/migrations/20261201020000_activity_privacy_functions.sql:336-368`): "Public aggregate count RPCs remain independent of hidden users; the UI no longer calculates public counts by downloading RSVP rows" (`docs/product/2026-11-11-private-dating.md:45-46`).
Verified live: signed-out HTML for the bonfire contains no attendee name and no count; it contains "Sign in to see who's attending".
History: RSVPs were fully public from 2024-12-26 (`supabase/migrations/20241226_001_public_rsvps.sql`); counts were hidden from guests on 2026-01-13 (commit `641d6c0a`); identities were closed to anonymous on 2026-11-11 (commit `e8452fce`).
Implication: see section 3. A signed-out "who's going" preview needs a new, deliberately limited public projection approved by the owner.

**G2. Signed-in viewers see only what each attendee allows.**
Rule: audience values `only_me`, `matches`, `members` (`20261201010000_private_dating.sql:36`). Members with no dating row (audience NULL) or `members` are visible to signed-in members; `matches` only to mutual matches; blocks (dating, People, per-person restriction) hide in both directions; the viewer, staff, the event's editors and the organizer owner always see (`:272-284`). "New dating members start with activity visible only to themselves and authorized event hosts" (`docs/product/2026-11-11-private-dating.md:37-39`).
Implication: the list a viewer gets can be shorter than the count. Design "11 going" with 8 visible faces and "+3 others" without implying who the 3 are. Never show "X hid their attendance".

**G3. Private profiles: name and avatar stay visible on RSVPs; nothing else.**
Rule: "Hides profile page and biography. Name, avatar and participation in public events remain public" (`supabase/migrations/20260912004_profile_privacy.sql:12,42`); "a minimal identity projection for RSVP/avatar links, private metadata and noindex" (`docs/product/2026-09-12-community-foundation.md:7`). Private profile pages render a "private profile" notice and `robots: noindex, nofollow` (`app/[locale]/[slug]/profile-content.tsx:237-242`; `app/[locale]/[slug]/page.tsx:208-223`).
Implication: an attendee card for a private profile shows avatar and name only, with no bio, no event history and no dead-end link styling.

**G4. Participating requires a real public name.**
Rule: RSVP going/waitlist/interested requires a display name and username that are not blank or "anonymous" (`supabase/migrations/20261208020200_event_participation_profiles.sql:89-141`; `lib/auth/event-profile.ts:8-15`; commit `8ad04dad` "Require public profiles for event participation"). Default handles are `dalat-<hash>` and "must not expose an email address, phone number or provider ID" (`...event_participation_profiles.sql:3`).
Implication: the join flow may include a "pick your name" step (`needsEventProfile`, `page.tsx:1438`). Attendee lists will not contain "Anonymous", but may contain generated handles; show the display name.

**G5. Attendance history is private by default in the product plans.**
Rule: "Event history should eventually link date/venue, actual attendance, partners and activities. Keep it private by default... Do not publish contact information, full rosters, real-time positions or recordings from event participation alone" (`docs/product/2026-11-02-language-exchange-mvp.md:193-196`). "Private profile timeline of attended event dates/venues, partners and activities, connected to actual check-in/session records, not RSVP alone" (`docs/product/2026-11-02-language-exchange-roadmap.md:120-121`). Today a public profile lists events the person organized, not attended (`supabase/migrations/20260928_001_get_profile_events.sql:29-37`), plus moments they posted.
Implication: "which other parties they went to" contradicts the written direction. If the owner now wants it, it needs opt-in or an aggregate form ("been to 4 Bonfire Nights", "regular"), and the doc must be updated. See section 3.

**G6. Event attendance is not dating or contact consent.**
Rule: "The three permissions stay distinct: eligibility allows discovery; mutual interest allows contact; agreement on a specific plan allows a meeting" (`docs/plans/2026-10-02-meet-people.md:7`). "No romantic badges or interest states in ordinary attendee lists. Event attendance is not automatically dating context" (`:79-80`). "There are no... public dating badges... or fake counts" (`docs/product/2026-11-11-private-dating.md:26-27`).
Implication: no "single", "open to dating" or "message" affordance on attendee chips. Dating is out of scope in the brief and must stay invisible here.

**G7. Attendee identities should stay out of crawler-visible HTML.**
Basis: signed-out HTML is what search and AI crawlers index (S11); profiles marked private are `noindex` (G3); the archive spec forbids naming people in recaps ("block any capitalized name not present in event/organizer/venue fields", `docs/superpowers/specs/2026-07-22-event-archives-design.md:60-61`).
Implication (my inference, no single rule states it): if a signed-out preview of attendees is approved, load it after first paint or mark it so it is not indexed, and never put attendees in JSON-LD.

**G8. Secret address.**
Rule: public view shows the area label and a lock hint, "No map pin"; the address is revealed to going guests immediately after RSVP; private details "never flow into `generateMetadata`/OG/JSON-LD" (`docs/superpowers/specs/2026-07-09-secret-address-design.md:12-17,35-38`). Enforced in Postgres (`:24-28`) and by a canary (`scripts/check-secret-address.mjs:43-52`). Not available for series or venue-based events in v1 (`:45-47`). Secret events never get a recap (`docs/superpowers/specs/2026-07-22-event-archives-design.md:59`).
Implication: the "where" block has three states: public address with map link; locked ("Exact address revealed after you RSVP", up to 61 characters in Spanish); revealed with arrival notes. Never render a map for the locked state. Note the bonfire poster says "DM to reserve and get the address" while the page publishes the address: a content conflict for the owner, not a rule.

**G9. Online meeting links are for going guests.**
Rule: link shown only when `currentRsvp.status === "going"` (`page.tsx:1364-1380`); never in JSON-LD (`lib/structured-data.tsx:178-180`).

**G10. Community events.**
Rule: members-only events are hidden from non-members by RLS, so "anyone who can see the page is entitled to see which tribe hosts it" (`docs/superpowers/specs/2026-07-20-tribes-visibility-design.md:68`; `page.tsx:1943-1945`). Join affordance only for signed-in non-members (`page.tsx:1954`).

**G11. Arrival, practice and order data are private.**
Rule: "Ordinary attendees receive only their own published group and table; complete rosters, drafts and other groups are host-only" (`docs/events/arrival.md:147-149`). Check-in status "contains only a boolean... cannot query another attendee" (`:349-351`). Cookie-dependent responses are `private, no-store` (`:181-183`). Unmatched guests' view "does not expose the rest of the waiting list" (`docs/events/practice-rehearsal.md:10`).
Implication: "who's here now" or live table views are not available for the public page.

**G12. Feedback is aggregate only.**
Rule: "Feedback comments are NEVER quoted (collected via private form; customer promise). Only aggregate verdict at n>=10" (`docs/superpowers/specs/2026-07-22-event-archives-design.md:62-63`).
Implication: social proof from past editions can show "12 went · 167 photos" and a verdict at 10 or more responses; never quotes.

**G13. Photos of people.**
Rule: recap notifications are "probabilistic ('you might be in them'); never name/face matching" (`docs/superpowers/specs/2026-07-22-event-archives-design.md:90-92`). "No AI animation of people's faces" (`docs/plans/2026-11-17-dalat-modernization-plan.md:16`). Open risk: "Auto-publishing photos of people with no approval step: keep a fast takedown path and an uploader opt-out" (`:81`).
Implication: do not caption gallery photos with attendee names or link faces to profiles.

**G14. Seeded attendance exists in the system design.**
Rule: the "Ghost Boost" spec seeds up to 2-3 RSVPs on low-attendance events from about 12 seed profiles kept in a service-only table, withdrawn 3 hours before start; "ghosts never post, comment, follow, or appear in anything but RSVP lists"; past-proof counts exclude them (`docs/superpowers/specs/2026-07-09-alive-homepage-design.md:78-99`). Kill switch `GHOST_BOOST_ENABLED` (`app/api/cron/ghost-boost/route.ts:24-25`).
Implication: whether it is on in production is unverified (section 7). An attendee module that deep-links each face to "events they went to" would put seeded profiles under a spotlight they were designed to avoid. The owner should decide this together with the "who's going" design.

**G15. New tables or RPCs need explicit Data API grants.**
Rule: `scripts/check-data-api-grants.mjs:1-17`; `supabase/migrations/README.md`; `README.md:84`.
Implication: a public attendee projection is a migration with an explicit grant decision, reviewed by the owner (R6).

---

### F. Visual truth standard

Scope note: `AGENTS.md:9` states this as "a hard user requirement for every public Activity Graph event page". The Scout/Review lane applies the same gates (`docs/handover/scout-review-ingest.md:70-75,96-109,174-177`). Organizer-posted events like the bonfire are not formally in scope, but the series image for Dec 9/16/23 is AI-generated and already carries a disclosure in data, so the design should treat the standard as page-wide.

**V1. No fake or borrowed art as a hero.**
Rule: "Never use deterministic fact-art, generic gradient cards, templated event posters, placeholder art, or imagery from another event as an event hero or promo image" (`AGENTS.md:11`).
Implication: the hero slot has no decorative fallback. For Activity Graph events with no image the page renders nothing (`page.tsx:1772-1777`); for other events it renders the default illustration (`EventDefaultImage`). A poster-first layout must define the no-poster state honestly (for example a typographic header using Fog tokens), not a stock picture. The homepage ratchet already counts default covers as a regression (`scripts/check-alive-homepage.mjs:23-27`).

**V2. Real owner-authorized image first, with source and attribution.**
Rule: `AGENTS.md:12`. The page shows a credit line under the hero when present (`components/events/event-media-display.tsx:89-104`; `page.tsx:1055-1065`). "The canonical source link and attribution remain visible on every published activity" (`docs/activity-graph.md:182`).
Implication: reserve a credit line under or on the poster. Do not crop it away.

**V3. Otherwise an event-specific realistic AI image: "no text, logos, watermarks, poster layout, or invented factual claims"** (`AGENTS.md:13`).
Implication: AI heroes are photos without text, so title and facts must be supplied by the page. Organizer posters are text-heavy. The hero component must look right for both.

**V4. AI imagery is disclosed in alt and caption, always.**
Rule: "Never present AI imagery as documentary event photography. Its alt text and promo caption must say that it is AI-generated illustrative imagery and not an actual event photo" (`AGENTS.md:14`). Code: `eventImageAlt` prefixes "AI-generated illustration; not an actual event photo." (`lib/events/image-alt.ts:12-16`), "even in small cards and future occurrences" (`:1`). Gallery items show a visible label "AI-generated illustrative cover" (`components/events/promo-media-section.tsx:543-547,587`; string `tribes.illustrativeCover`). The series page shows the same label on its cover (`app/[locale]/series/[slug]/page.tsx:296-300`).
Verified gap: on `/events/bonfire-night-at-amis-20261209` the hero alt is "AI-generated illustration of an imagined gathering around a bonfire at dusk." and JSON-LD says the same, but the event page hero has no visible label, and the same image in the Dec 2 page's "More at venue" cards has `alt=""`.
Implication: the hero and every card thumbnail need a visible "AI-generated illustration" chip state. German is 1.32x longer ("Mit KI erstelltes illustratives Titelbild").

**V5. Every published event has a visible hero; 2 to 4 promo images.**
Rule: `AGENTS.md:15-16`; a documented gap "never waives a missing hero" (`docs/handover/scout-review-ingest.md:174-177`).
Implication: the gallery module must look intentional with 2, 3, 4 and many (the bonfire has 14: 8 shown plus "+6").

**V6. Refreshes preserve compliant media.**
Rule: `AGENTS.md:17`.

**V7. Inspect the live route before handoff.**
Rule: "verify the hero and each promo-gallery image are visually appropriate, truthful, and correctly disclosed" (`AGENTS.md:18`).

**V8. Unknowns are shown as unknown.**
Rule: Lâm Viên Square exception: "render the time and unknown admission as `TBD`, and render an unknown price as `Unknown`; never guess a time, price, or claim public entry" (`AGENTS.md:26-28`). Activity Graph: "every published field that can change... must be traceable to a current observation" (`docs/activity-graph.md:34`).
Implication: the fact row needs an explicit unknown state per fact. Do not default a missing price to "Free".

**V9. Past social proof must be real.**
Rule: "Never render '0 going'": counts below 3 are hidden and replaced by past proof ("12 went · 167 photos last time") (`docs/superpowers/specs/2026-07-09-alive-homepage-design.md:46-61`; `lib/events/social-proof.ts:16-21`, `MIN_VISIBLE_GOING = 3`). "No fake moments, comments, follows, or messages" (`...alive-homepage-design.md:103`). Recap copy: "Show time actually tracked... do not invent" (`docs/product/2026-11-02-language-exchange-mvp.md:103-104`).
Implication: reuse the threshold on the event page: below 3, show last edition's proof or the organizer instead of a small number.

---

### G. Brand voice and visual language

**B1. Voice.**
Rule: "We're not a bank... We're a community app for people who love Dalat" (`VIBE.md:5`). "Warm, not corporate. Helpful, not robotic. Chill, not anxious. Playful when appropriate" (`:9-12`). Rules of vibe: "Read the room... No cringe... Respect the moment... Keep it short. Vibes die in long paragraphs... Dalat flavor. When it fits, nod to coffee, flowers, fog, motorbikes, and the endless spring" (`:46-52`).
Implication: labels answer questions in plain words ("Who's going", "Bring a jacket"). No exclamation spam. "Keep it short" supports the owner's "too much text".

**B2. Empty states invite.**
Rule: bad "No data available."; good "Nothing here yet; be the first to add something!" (`VIBE.md:38-44`). Current strings: "No comments yet. Be the first to comment!", "Be the first to share a moment from this event!".
Implication: empty modules either invite in one line or disappear. Three empty invitations stacked (comments, moments, attendees) read as a dead event; pick one.

**B3. Straight talk for money and safety.**
Rule: "Playful for uploads and social features. Straightforward for payments and security" (`VIBE.md:48`).
Implication: price, address lock and sign-in copy are literal.

**B4. Fog Hour is the live skin.**
Rule: released to everyone on 2026-11-11 (commit `e4f100ae`); `<html class="... fog">` (`app/layout.tsx:93`); old `/v3` links redirect (`lib/preview-channel.ts:3-7`; `middleware.ts:55-63`). Tokens: 3 px corners "everywhere, in every theme" (`app/globals.css:542-550`); pine and mist palettes (`:552-615`); display face for headlines only (`:617-628`); pills and round icon buttons become square "timetable cells", "Avatars, dots and form toggles keep their circle" (`:694-698`); small chips are uppercase with letter-spacing (`:700-704`); tabs read "as a timetable board" (`:641-667`); utilities `.fog-cap`, `.fog-chip`, `.fog-chip-glass`, `.fog-chip-live`, `.fog-cta`, `.fog-scrim`, `.fog-frame-line`, `.fog-scoop`, `.fog-drift` (`:706-839`).
Implication: design inside this vocabulary. Avatars stay round; everything else is 3 px. A photo treatment already exists (scrim with grain, hairline frame, scroll drift).

**B5. One sun.**
Rule: "Dã quỳ (wild sunflower): the one primary action per screen" (`app/globals.css:533-535`); "The one primary action on an event: dã quỳ yellow with a lamp glow" (`:680-692`). Practice panel: "its one primary action per state uses the sun colour" (`docs/events/arrival.md:328-332`).
Implication: one yellow control visible at a time. When the viewer is going, the yellow moves to the next real action (check in while arrival is open) or disappears. "Change RSVP" is a quiet disclosure (`docs/events/arrival.md:334-336`).

**B6. Reveal actions progressively.**
Evidence: "a going attendee now sees Cancel RSVP and Just interested behind one 'Change RSVP' disclosure. The separate 'Welcome in' card is gone: its duplicate drink summary is removed" (`docs/events/arrival.md:334-338`); commit `e7e2856d` "simplify guest invitations and reveal actions progressively"; Meet People removed from event pages because it was "not active enough to justify the extra step in the event experience" (`docs/plans/2026-10-02-meet-people.md:11`).
Implication: the owner has repeatedly removed duplicates and extra steps from this page. Every module must earn its place for the stranger; host tools belong behind one entry.

**B7. Scan order for events: what, when, where, who.**
Evidence: "When scanning a list, users care about: 1. What (title) 2. When (date/time) 3. Where (location) 4. Who (social proof (attendees))" (`docs/plans/category-discovery-feature.md:17-22`). Tags belong on the detail page as quiet "ghost style" chips, not on cards (`:28-31,113-117`).

**B8. Name and wordmark.**
Evidence: the product is written "ĐàLạt.app" in titles, schema and the header (`page.tsx:248,1209`; `lib/structured-data.tsx:27`; `components/site-header.tsx:36`). Older docs write "DaLat.app (only D and L capitalized)" (`docs/DEFAULT_EVENT_IMAGES.md:40`).
Implication: use "ĐàLạt.app" in mocks.

---

### H. Platform

**L1. Production is Vercel behind Cloudflare; the Cloudflare Worker build is kept compatible but has no routes.**
Evidence: "NO routes HERE: dalat.app is served by VERCEL (git push auto-deploys). Worker routes were re-added by `wrangler deploy` and broke prod THREE times" (`wrangler.jsonc:16-21`). Verified live: `x-vercel-id: ...::sin1::...`, `server: cloudflare`. Region `sin1` (`vercel.json:2-4`). OpenNext config remains (`open-next.config.ts`), and `optimizeCss` is off because the OpenNext bundler needs the CSS files (`next.config.ts:76-78`).
Implication: `/cdn-cgi/image` is a Cloudflare zone feature in front of Vercel, so it works on dalat.app only. Local prototypes and R2-hosted mockups will not resize images; use pre-sized files there.

**L2. Exactly one middleware entrypoint: `middleware.ts`, edge runtime.**
Rule: "Exactly ONE of middleware.ts/proxy.ts may exist; both at once crashes the app (enforced by the prebuild script)" (`middleware.ts:6-9`; `package.json:8,13`). Older docs say the opposite ("No middleware.ts: Use proxy.ts", `VENUE-WEBSITE-MASTERPLAN.md:229`); that is superseded.
Implication: none for design. Do not plan features that need Node APIs in middleware.

**L3. Content pages are public by default; only listed prefixes need sign-in.**
Rule: "Auth gating is a PROTECTED-LIST, not a public allowlist: content pages (events, venues, vanity slugs...) must stay reachable logged-out and crawlable by Googlebot" (`lib/supabase/proxy.ts:465-481`).
Implication: the whole event page must work signed out. Gate actions, not reading.

**L4. Edge and cache hygiene.**
Rule: anonymous HTML must not set cookies (`scripts/check-perf-budget.mjs:155-160`, homepage); cookie-dependent APIs bypass CDN caching (`docs/events/arrival.md:181-183`). Cloudflare's duplicate HTML cache was turned off after it "returned an English homepage to a Vietnamese-language request" (`docs/operations/mobile-access-20261110.md:19-24,43-45`).
Implication: personalised fragments are either in the per-request server render (current model) or fetched from `no-store` endpoints. Do not design for a cached shell with user data baked in.

**L5. In-app browsers are a first-class environment.**
Evidence: detection list includes Zalo, Facebook, Messenger, Instagram, Line, WeChat, TikTok and generic WebViews (`lib/hooks/use-in-app-browser.ts:28-55`). Google OAuth is blocked there; the app shows a warning with "Open in browser" and a manual hint (`components/auth/in-app-browser-warning.tsx`; `auth.inAppBrowser.*` in `messages/en.json`). WebViews "have no download manager and silently ignore blob/`a[download]` saving" (`app/api/moments/[id]/download/route.ts:13-18`). A real Zalo request on VNPT was blocked by the WAF on the sign-in return path until rules were relaxed (`docs/operations/mobile-access-20261110.md:26-42`). Native share payloads: for venues "Native sharing omits the optional title and text fields because receivers such as Zalo can concatenate them into malformed links" (`docs/seo/venue-search.md:31-35`); the event share button still sends title and text (`components/events/event-share-button.tsx:44-50`).
Implication: the stranger's path must deliver value before sign-in, and the sign-in step must offer something that works in a WebView (email, or a clear "open in Safari/Chrome" handoff that returns to the same event). Test every direction in Zalo's browser, not only Safari.

**L6. PWA.**
Evidence: `display: "standalone"` (`app/manifest.ts:9`); `appleWebApp.statusBarStyle: "black-translucent"` (`app/layout.tsx:53-57`), so content draws under the iOS status bar; bottom nav height is "fixed (4rem + safe area), never vh" with "no backdrop blur or transform: on iOS either one makes WebKit re-composite the bar while the address bar collapses" (`components/navigation/mobile-bottom-nav.tsx:142-149`).
Implication: a full-bleed poster at the top needs `env(safe-area-inset-top)` handling in the installed app. Avoid `vh`-based hero heights and blurred fixed bars on iOS; the current hero uses `max-h-[60vh]` (`components/events/event-media-display.tsx:68`), which moves when the address bar collapses. Prefer aspect-ratio boxes or `svh`.

**L7. On event pages all persistent chrome is in the document flow.**
Rule: "Event tasks use one page scroll; persistent app chrome must not cover them" (`app/[locale]/events/[slug]/layout.tsx:4`). CSS: every `[data-floating-chrome]` becomes `position: static`; the upload button is hidden; locale and install prompts and toasts are placed in the document (`event-page.css:1-62`). Marked elements: site header, bottom nav, mini-player, install prompt, locale prompt, identity indicator, upload FAB (`components/site-header.tsx:25`; `components/navigation/mobile-bottom-nav.tsx:148`; others). Rationale recorded at the time: "Live event pages and their host/arrival subpages use normal page scrolling. The site header, bottom navigation, playback controls and actionable notices stay in the document flow. The floating camera shortcut, duplicate mobile RSVP bar and completed-upload notification are removed; the page's RSVP and Moments actions remain available" (commit `c17a37ba`, diff to `docs/events/practice-rehearsal.md`; that paragraph has since been edited out of the doc, but the CSS and layout are live). `page.tsx:1416`: "RSVP remains available in the page instead of a second floating bar."
Implication: on a phone the site header (wordmark row, section tabs, history row) scrolls away, and the bottom nav sits at the very end of the page (owner screenshot 4). The design cannot assume a sticky header or a sticky join bar without asking the owner to reverse this. `components/events/floating-rsvp-bar.tsx` still exists with tests but is unused.

**L8. The site header takes real height before content.**
Evidence: wordmark row `h-14`, section nav, and a history-controls row (`components/site-header.tsx:25-52`). In the live 390 px capture the event title starts at about 180 CSS px.
Implication: with a poster-first layout, the first screen is header + breadcrumb row + poster. Decide what moves below the poster (breadcrumb, share) to keep the poster and one line of facts in the first 660 px or so of a Zalo WebView.

**L9. Realtime and freshness.**
Evidence: the app refreshes "on return, reconnect, PWA launch and every visible minute" on covered routes (`docs/product/events-live-listing.md:9`); live window is start to end, or 4 hours when no end is recorded (`:5`; same default for "past", `page.tsx:1183-1191`). Arrival opens six hours before start and closes two hours after the end (`docs/events/arrival.md:37-39`; `page.tsx:1301-1304`).
Implication: the page has time states: upcoming, arrival open (T-6h), live, just ended, past. "Tonight" is one of them and deserves its own treatment.

---

### I. Process rules for agents

**R1. Read the governing docs before touching the area.**
Rule: "Read `docs/seo/venue-search.md` before changing venue discovery, metadata, structured data, sitemap or crawler policy" (`AGENTS.md:5`). "Before adding or changing any text-bearing feature... read `scripts/translation-worker/README.md`, add its fields and visibility rules to `lib/translations/registry.ts`, install transactional invalidation, localize both the visible route and SEO metadata, and provide original access" (`AGENTS.md:36`).

**R2. Prebuild gates must pass.**
Rule (`package.json:8`): single middleware entrypoint; `check-client-namespaces`; `check-canonicals`; `check-robots-ai`; `check-recap-keyless` (no paid AI SDK in `lib/blog/`); `check-no-google-translate`; `check-data-api-grants`; `check:translations`; `check:translation-worker` (typecheck). Tests encode more ratchets (`tests/no-number-inputs.test.ts`, `tests/sw-navigation.test.ts`, `tests/venue-name-preservation.test.ts`).

**R3. Do not claim what was not verified.**
Rule: "A queue, an English fallback, a running worker or an old log is not translation completion. Report actual remaining coverage; verify a non-English production route and its original-text control before claiming it works" (`AGENTS.md:38`). "No release may claim rankings or AI citations from a successful crawl alone" (`docs/seo/venue-search.md:3`). The repo's own docs model this ("Not verified: anything visual. Nobody has seen these changes in a browser", `docs/plans/2026-11-17-dalat-modernization-plan.md:40`).

**R4. Inspect the live public route before handoff** (`AGENTS.md:18`).

**R5. Keep lanes separate.**
Rule: Scout/Review drafts are not Activity Graph (`AGENTS.md:30-32`). Activity Graph admits only starts within 45 days (`AGENTS.md:22-24`).
Implication for design: three event sources render on the same template: organizer-posted (bonfire), Scout/WhatsApp (with `WhatsAppSourceCredit`, `page.tsx:1875-1877`), Activity Graph (with `ActivityGraphQuickFacts` and `ActivitySourceFooter`, `page.tsx:1811-1826,1867-1873`). Each direction should show how the source credit and quick facts fit.

**R6. Database and policy changes need the owner's explicit approval.**
Evidence: "Tier A migration: Sacred Stop" and "explicit confirm before executing" (`docs/superpowers/specs/2026-07-22-event-archives-design.md:58,135-139`); "Approval is required before applying this migration/RLS change" (`docs/plans/2026-10-02-meet-people.md:61`); "never apply unrelated pending migrations opportunistically" (`:94`).

**R7. Parallel specialist agents are the house method.**
Rule: "Every feature is built by spawning a team of specialized agents working in parallel... speed through parallelism, accuracy through specialization, and quality through expert review" (`README.md:98`).

**R8. Record outcomes where the next agent will look.**
Rule: "Check this document... Update this document" (`docs/PERFORMANCE_IMPROVEMENTS.md:197-205`); "Future implementation should link its PR/commit and verification evidence here, move only actually delivered items into implemented status" (`docs/product/2026-11-02-language-exchange-roadmap.md:173-178`).
Implication: the permanent design document for the event page belongs in `docs/` and should be referenced from `AGENTS.md`, since that file is what every agent is handed.

**R9. Design ritual publishing.**
Evidence: `.claude/design-ritual.json` (`publisher: "r2-cdn-redirect"`, bucket `dalat-app-media`, prefix `designs/`, `cdn_url: https://cdn.dalat.app`); `/designs` and `/designs/:slug` redirect to `https://cdn.dalat.app/designs/...` (`next.config.ts:155-166`).

**R10. Reuse before building.**
Evidence: "DON'T Create new API endpoints when extending existing ones works; new card components when MomentCard can be extended" (`docs/feature-requests/comment-badges-for-moment-grids.md:183-186`). From the brief: a reference site is inspiration for feel, never a template; every existing feature and data point keeps a home (`CONTEXT.md:14`).

---

## 3. Where the owner's brief meets a standing rule (decisions needed)

1. **"Signed out, I want people to see who's going."**
   Standing rule: anonymous visitors get counts, not identities (G1), enforced in Postgres since 2026-11-11.
   Options that respect the rules as written: (a) show the count and the organizer signed out, faces after sign-in; (b) owner approves a new limited public projection (for example first name and avatar for members whose audience is `members` and who are not private or blocked), delivered so it is not indexed (G7). Option (b) changes a documented privacy promise made at the dating launch and needs a migration (R6, G15).

2. **"Which other party they went to."**
   Standing direction: attendance history private by default (G5). Nothing public shows attended events today.
   Compliant shapes: aggregate, non-identifying context ("3 of tonight's guests came last week", "regulars"), or per-member opt-in. A per-person public attendance list is a new product decision.

3. **"What's on their profile."**
   Allowed today for signed-in viewers: public profiles show name, avatar, bio (translated, with original control), events organized, moments posted (`app/[locale]/[slug]/profile-content.tsx:236-380`). Private profiles: name and avatar only (G3). An attendee peek card can reuse exactly that.

4. **Sticky join bar.**
   Standing decision: no floating chrome on event pages (L7), made by the owner four weeks ago. If a direction proposes a sticky action, present it as a reversal for the owner to accept or reject, and give the non-sticky alternative.

5. **Poster first vs. poster as the only carrier of facts.**
   S1, A4 and S8 require the same facts as text and a share card that does not double-print them.

6. **"Too much text" vs. indexing.**
   S4 requires an 80-character description per indexed locale, and T5/T7 add original-text controls. Reduce what is visible, not what is in the HTML.

7. **Conflict inside the repo: fact-art.**
   `docs/activity-graph.md:24-30` says unapproved sources "use ĐàLạt.app fact-art"; `AGENTS.md:11` (newer, commit `a56d5c5c`, 2026-09-02) says "Never use deterministic fact-art". `AGENTS.md` wins. The `/activity-art/` path is still handled in code (`components/events/event-media-display.tsx:29,77`; `next.config.ts:36-40,198-209`).

8. **Community cover exception.**
   For community (tribe) covers "The user explicitly requested no public AI label on the editable illustrative cover" (`docs/product/2026-09-12-community-foundation.md:11`). That exception is for community covers only; event heroes follow V4.

---

## 4. Existing gaps on the live page, measured against the rules

Facts found while verifying; each is something the redesign can fix. Evidence in section 8.

| # | Gap | Rule | Where |
|---|---|---|---|
| 1 | Poster renders after title, location, join card, translation note, description and tags | Owner brief; P5 | `page.tsx:1703-1777` |
| 2 | Skeleton shows image first, real page shows it fifth | P3 | `loading.tsx:10-22` |
| 3 | 8 gallery thumbnails are raw originals, not lazy, each preloaded | P6 | `promo-media-section.tsx:506-512` |
| 4 | Poster text ("DM to reserve...", "Limited spots", "All ages") absent from HTML | S1, A4 | live HTML |
| 5 | Share card overlays title/date on a poster that already has them; English-only regardless of locale | S8, T16 | `og-image/route.tsx:26,51-59,93-175` |
| 6 | Only one `h2` on the page; no headings for organizer, gallery, venue | S7 | live HTML |
| 7 | Nested `<main>`; no skip link | A7 | `page.tsx:1495`; `app/[locale]/layout.tsx:163` |
| 8 | Hardcoded English: "View full flyer", "Share event", "Promo", "TBD" | T16 | see T16 |
| 9 | Count rendered by string concatenation, not ICU plural | T8 | `page.tsx:1394-1398` |
| 10 | Dates use English-shaped patterns in all locales | T9 | `event-date-range.ts:28-37` |
| 11 | AI hero has no visible disclosure on the event page; related-card AI images have empty alt | V4 | Dec 9 page; `more-at-venue` cards |
| 12 | Signed-out: no count although the count RPC is public | G1 | `page.tsx:1385-1409` |
| 13 | Signed-out: no add-to-calendar, no comments on upcoming events (UI choices; no documented rationale found) | none | `page.tsx:1468,1880` |
| 14 | Event share sends title + text, which the venue rule says Zalo can mangle | L5 | `event-share-button.tsx:44-50` |
| 15 | Hero height uses `60vh` | L6 | `event-media-display.tsx:68` |
| 16 | Late Suspense modules with `fallback={null}` push content | P7 | `page.tsx:1453,1981-2006` |
| 17 | Series link is an icon-only control | S12 | `page.tsx:1709-1719` |
| 18 | `og:locale` missing on localized pages | T16 (minor) | `page.tsx:274-289` |
| 19 | Raw translation key in server HTML: `title="invite.share"` on the share button, all locales and crawlers | T4 | `components/events/event-share-button.tsx:22,59`; live HTML |
| 20 | Share button is 36x36 px (`h-9 w-9`), under the 44 px rule | A1 | live HTML (`/vi` capture) |

---

## 5. Product intentions relevant to the redesign

**Meet People** (`docs/plans/2026-10-02-meet-people.md`). An opt-in layer on the existing identity for finding friends, activity companions and collaborators. Phase 1 (shipped 2026-10-02) is discovery at `/people` for signed-in, opted-in, non-private members, with intentions, interests, languages and "I can help with / I'd love help with" text, blocking and reporting. It had an event feature: a going guest could share their People card with other signed-in guests (`event_people`, explicit consent, revoked on leaving). That event section was removed from event pages on 2026-11-01 because it was "not active enough to justify the extra step"; the data and rules remain. This is the closest existing model for "a little intel about who's going": consented, signed-in, revocable. Phase 2 (connection requests) and Phase 3 (dating) are separate.

**Private member dating** (`docs/product/2026-11-11-private-dating.md`). Out of scope for this redesign, but it set the attendee-visibility rules that now govern the event page: per-member activity audience, blocks, anonymous sees counts only, no public dating badges. Any attendee module must keep these invisible and intact.

**Community foundation and tribes** (`docs/product/2026-09-12-community-foundation.md`; `docs/superpowers/specs/2026-07-20-tribes-visibility-design.md`). Communities can host events; the event page shows a community chip with a one-tap join for signed-in non-members, and RSVP "offers an explicit also-join choice". Profile privacy was introduced here with the promise that RSVP identity stays visible. Share previews for communities are a single collage because chat clients do not reliably show multiple images.

**Language exchange MVP and roadmap** (`docs/product/2026-11-02-language-exchange-mvp.md`, `...-roadmap.md`). The Social House series turns the event page into a live tool on the night: "Put host start controls and each attendee's partners, physical table and timer on the event page"; "Attendee event card leads with: table number and floor, partners' display names and stable event numbers, round countdown... Keep the card above the fold." Longer term: private event memory, mutual reconnect before messaging, challenges. The roadmap wants a reusable venue template with "No hardcoded Social House IDs", while the page still has one (`page.tsx:1599`).

**Arrival, door check-in and venue orders** (`docs/events/arrival.md`; `docs/events/practice-rehearsal.md`; `docs/product/practice-roll-call.md`; `docs/product/drink-registration-cutoff.md`). Opt-in per event (`events.arrival_enabled`). Check-in appears in the top attendance card only while arrival is open; a going guest with a saved drink sees "Drink selected / View your drink"; the sponsored first drink requires a Going RSVP before 16:00 on the day; staff get a desk entry at the top of the page. The redesign must keep slots for: check-in action, drink state, preorder card, staff desk entry, practice card.

**Connected culture games** (commit `5a062609`, 2026-11-30; no doc found). Events can list planned games ("Games at this event: Clue Duel"), linking to `/games/...`. It is the only `h2` on the page today and is part of the "how does it work" answer.

**Secret address** (`docs/superpowers/specs/2026-07-09-secret-address-design.md`). House events publish an area label; the exact address and arrival notes appear after RSVP and by a morning-of message. Fast-follow items: series support, fuzzy map circle.

**Event archives** (`docs/superpowers/specs/2026-07-22-event-archives-design.md`; `docs/plans/2026-11-17-recap-video-pipeline.md`). Every ended event becomes a permanent "how it went" chapter on the same URL: a card with three real numbers, at most three sentences, and a link into the gallery. AI captions become alt text and quiet captions. A share loop notifies guests that photos are up. Past pages already put moments first (`page.tsx:1603-1699`).

**Alive homepage and social proof** (`docs/superpowers/specs/2026-07-09-alive-homepage-design.md`). Cards never show "0 going"; recurring events show last edition's real numbers; a real moment photo can stand in as cover with a photographer credit; organizers are auto-RSVP'd. The same honesty rules should carry to the detail page.

**Modernization plan** (`docs/plans/2026-11-17-dalat-modernization-plan.md`). "Uploading is fun, the cinematic view is back and better, no event is ever silent, and every event's photos and clips automatically become a promotional short." Recaps become 20 to 40 second vertical videos shown on the event page. It notes that work touching these files may collide with the Fog redesign.

**Events live listing** (`docs/product/events-live-listing.md`). "Happening now" is a defined state (start to end, or four hours). The detail page has no live treatment yet.

**Category discovery** (`docs/plans/category-discovery-feature.md`). Tags are for exploring from the detail page (quiet chips linking to `/events/tags/[tag]`), not for cards.

**Venue showcase** (`docs/product/venue-showcase.md`). "Official website/menu links also appear on each public event with a linked venue; they are ordinary venue links, not sponsorship claims." The venue page shows one upcoming occurrence per recurring activity and six past-event photo highlights.

**Audience mentions and invitations** (`docs/superpowers/specs/2026-07-09-audience-mentions-design.md`). Hosts and admins invite people with a one-tap, no-login RSVP link; dormant users "will not log in to RSVP". Precedent for joining without a sign-in wall.

**Activity Graph and Scout/Review** (`docs/activity-graph.md`; `docs/activity-graph-autonomous-scout.md`; `docs/handover/scout-review-ingest.md`). Auto-published and reviewed listings carry provenance, "last confirmed", booking and access facts, an official-source link and a visual bundle. They render on the same event template with a quick-facts block ("Plan this activity": when, where, booking, access, price).

**Follow-up emails** (`docs/handover/event-followups.md`). The day after, checked-in guests get a localized email linking back to the event, album and the next two dates in the series.

---

## 6. Documents that are stale or superseded (do not treat as rules)

| Document | Problem |
|---|---|
| `docs/i18n-handover.md` | Describes 3 locales (en, fr, vi) and about 130 keys. Reality: 12 locales, 4,249 keys. |
| `speed.md` (2026-01-24) | Predates Fog Hour, MapLibre and deferred chrome. Says fonts are `display: optional` with preload; now `swap`, no preload (`app/layout.tsx:9-15`). Still valid as intent. |
| `docs/PERFORMANCE_IMPROVEMENTS.md` | January 2026 baseline. Its "Future AI Guidelines" still apply. |
| `docs/DEFAULT_EVENT_IMAGES.md` | Presents the default image as the answer for image-less events. Superseded by the alive-homepage ratchet and `AGENTS.md:11`. |
| `docs/activity-graph.md:24-30` | Fact-art fallback, superseded by `AGENTS.md:11`. |
| `VENUE-WEBSITE-MASTERPLAN.md:229` | "No middleware.ts: Use proxy.ts" is the reverse of the current rule. |
| `HANDOVER.md` | About admin moments filters, live streaming and notifications. Skimmed: no event-page design rules. Mentions a "Watch Live" button for the event detail page (`:521`). |
| `README.md:36` | Says env vars live on Vercel: correct. Several older plans say hosting is Cloudflare Workers: not current (L1). |
| `docs/events/arrival.md:9` | Mentions a "mobile sticky bar"; removed on 2026-11-04. |
| `docs/plans/2026-10-02-meet-people.md:61` | Cites "AGENTS.md Rule 5"; the current `AGENTS.md` has no numbered rules. |
| CLAUDE.md | Quoted by many docs (44 px targets, ISR pattern, push process) but not in this checkout. Its rules are known here only through those quotes. |

---

## 7. Unverified

- Whether `GHOST_BOOST_ENABLED` is on in production, and whether any of the 11 bonfire attendees are seeded profiles. Not checkable without database or environment access.
- The exact production RLS state. I read migration files; I did not query the database. The signed-out HTML is consistent with the migrations.
- The contents of the project CLAUDE.md that other docs quote.
- Real crawler access. My requests spoofed user-agent strings from this sandbox; per `docs/seo/venue-search.md:27` that "proves delivery from the auditing machine, not real crawler access or ranking".
- Rendering in the real Zalo in-app browser. I sent a Zalo-like UA with curl; no JavaScript ran.
- Real LCP, CLS and INP for the event page. No Lighthouse or field data was collected; only bytes and HTML order.
- Whether the `/cdn-cgi/image` preload for the hero is honoured before the raw gallery preloads in a real browser.
- Whether Cloudflare's WAF currently treats Zalo traffic normally (the doc records a fix on 2026-11-10, not ongoing monitoring).
- Translation coverage for this event beyond en, vi and de. All 12 hreflang links are present, which implies readiness, but I rendered only three.
- Whether the email sign-in path completes inside Zalo's browser.
- Why counts were hidden from guests in January 2026 (commit `641d6c0a` message only says "hide attendee counts for guests").
- Whether "culture games" has documentation outside the repo.
- The signed-in state. All live checks were signed out.

---

## 8. Live verification log (2026-12-01, signed out, via curl from this session)

Target: `https://dalat.app/events/bonfire-night-at-amis-20261202`. Captures and scripts are in the ritual workspace at `scratch/rules/` (`googlebot.html`, `zalo.html`, `safari.html`, `claudebot.html`, `vi.html`, `de.html`, `dec9.html`, their `.headers`, `share-card.jpg`, `check.py`). These are working evidence, not deliverables.

| Check | Result |
|---|---|
| Hosting | `server: cloudflare`, `x-vercel-id: …::sin1::…`, `x-matched-path: /[locale]/events/[slug]` |
| Caching | `cache-control: private, no-cache, no-store, max-age=0, must-revalidate`; `cf-cache-status: DYNAMIC`; `x-vercel-cache: MISS` |
| Origin time | 317 ms, 519 ms, 1,287 ms, 1,511 ms over four requests |
| HTML size | about 301 KB uncompressed |
| Metadata in head | Googlebot yes; Zalo UA yes; Claude-SearchBot yes; iPhone Safari no (streamed in body at byte 286,179 of 302,052) |
| Content order, Safari | skeleton first; `h1` at byte 240,155; hero `<img>` at 250,458; hero preload link at 246,694 |
| Content order, Zalo UA | no skeleton phase; `h1` at 37,190; hero preload in head |
| Headings | one `h1` (event title); one `h2` ("Games at this event"); no `h3` signed out |
| JSON-LD | Event and BreadcrumbList. Event: offer price 0 VND, Place with address and geo, organizer Person "Ami", superEvent "Bonfire Night", image as plain URL array (no ImageObject, so no stored alt/description) |
| Canonical / hreflang | self-canonical; 12 locales + `x-default`; `robots: index, follow` |
| Attendee privacy | no attendee name and no count in the HTML; "Sign in to see who's attending" present |
| Poster facts | "DM to reserve", "Limited spots" not present anywhere in the HTML |
| Images | 13 `<img>`; 1 through `/cdn-cgi/image` (hero, `fetchPriority="high"`, widths 640-1920, quality 70); 8 gallery originals raw with `alt="Promo"`; 3 related-card images raw with `alt=""`; 11 image preloads of which 10 are raw |
| Vietnamese redirect | `Accept-Language: vi-VN` on the unprefixed URL returns 307 to `/vi/events/bonfire-night-at-amis-20261202` (0.2 s) |
| `/vi` page | title and `h1` "Đêm lửa trại + Giao lưu ngôn ngữ và trò chơi"; original title below; "Dịch từ 🇬🇧 English / Hiện bản gốc"; date "Thứ Tư, tháng 12 2, 2026", "6:00 PM - 9:00 PM"; CTA "Đăng nhập để tham gia"; self-canonical; indexable |
| `/de` page | `h1` "Bonfire Night + Sprach­austausch und Spiele" (contains a soft hyphen); date "Mittwoch, Dezember 2, 2026", "6:00 nachm."; CTA "Anmelden und teilnehmen"; "Share event" and "View full flyer" in English |
| Share card | 1200x630 JPEG, 108 KB, 3.0 s to first byte on a cold request; poster center-cropped; overlay text collides with the poster's own date line |
| AI hero (Dec 9 page) | alt "AI-generated illustration of an imagined gathering around a bonfire at dusk."; JSON-LD ImageObject says AI-generated; no visible label on the hero |
| Raw i18n keys | scanned visible text and `aria-label`/`title`/`alt` attributes for `namespace.key` patterns from lazy namespaces: one hit, `title="invite.share"`, in the Googlebot, Safari and `/vi` captures |

---

## 9. Files read

`AGENTS.md`, `VIBE.md`, `README.md`, `HANDOVER.md` (skim), `speed.md`, `GOLDEN_FOCUS_AUDIT.md`, `docs/seo/venue-search.md` (the only file in `docs/seo/`), `docs/seo-baseline-2026-07-20.md`, `docs/i18n-handover.md`, `scripts/translation-worker/README.md`, `lib/translations/registry.ts`, `lib/translations-readiness.ts`, `lib/i18n/{routing,locales,locale-detection,locale-url,client-namespaces}.ts`, `docs/PERFORMANCE_IMPROVEMENTS.md`, `docs/DEFAULT_EVENT_IMAGES.md`, `docs/activity-graph.md` (sections 1, 2, 9; rest by search), `docs/activity-graph-autonomous-scout.md`, `docs/handover/scout-review-ingest.md` (visual and gate sections), `docs/handover/event-followups.md`, `docs/handover-moments-ugc.md`, `docs/product/{events-live-listing,2026-09-12-community-foundation,2026-11-02-language-exchange-mvp,2026-11-02-language-exchange-roadmap,2026-11-11-private-dating,drink-registration-cutoff,practice-roll-call,venue-showcase}.md` (the brief's `docs/product/community-foundation` is `2026-09-12-community-foundation.md`), `docs/events/{arrival,practice-rehearsal}.md`, `docs/operations/mobile-access-20261110.md`, `docs/superpowers/specs/{2026-07-09-secret-address-design,2026-07-22-event-archives-design,2026-07-09-alive-homepage-design,2026-07-20-tribes-visibility-design,2026-07-09-audience-mentions-design}.md`, `docs/plans/{2026-10-02-meet-people,2026-11-17-dalat-modernization-plan,category-discovery-feature}.md`, `package.json`, all nine `scripts/check-*.mjs` named in or beside prebuild, `middleware.ts`, `lib/supabase/proxy.ts`, `next.config.ts`, `wrangler.jsonc`, `open-next.config.ts`, `vercel.json`, `public/sw.js` (header), `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts` (event parts), `app/layout.tsx`, `app/[locale]/layout.tsx`, `app/globals.css`, `page.tsx` (metadata, data wave, full render), the event `layout.tsx`, `loading.tsx`, `event-page.css`, `og-image/route.tsx`, `lib/structured-data.tsx` (event schema), `lib/metadata.ts`, `lib/seo/html-limited-bots.ts`, `lib/events/{share-preview,image-alt,schedule-time-display,event-date-range,participation-visibility,social-proof}.ts`, `lib/timezone.ts`, `lib/image-cdn.ts`, `lib/auth/event-profile.ts`, `lib/hooks/use-in-app-browser.ts`, components `events/{event-media-display,attendee-list,promo-media-section,activity-graph-quick-facts}`, `ui/{translation-badge,original-text,expandable-text}`, `deferred-chrome`, `site-header`, `navigation/mobile-bottom-nav`, migrations `20241226_001`, `20260912004`, `20260928_001`, `20261201010000`, `20261201020000`, `20261208020200`, and git history for the commits cited.

No memory notes were available for this repository; nothing in this report comes from memory.
