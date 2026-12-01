# Golden Focus DaLat App — Agent Instructions

## Design work: inventory first, never copy a reference

Read `docs/design/README.md` before changing what any page shows first, the order of its sections, who can see what, or removing or hiding anything. For the event page (`app/[locale]/events/[slug]`), also read `docs/design/event-page/README.md` (the contract) and `docs/design/event-page/decisions.md`. These are hard owner requirements.

- Write the inventory before you move anything. Every row of `docs/design/event-page/feature-inventory.md` keeps a home in any new layout; retiring a feature needs the owner's recorded yes. "Simplify" is never a reason to drop a function without listing it.
- A reference site is a feeling, never a template. Do not copy another product's structure, palette, theme or assets; express the idea in Fog Hour tokens on real ĐàLạt.app content.
- The poster is first and whole. The event page must pass the first-screen contract for a signed-out stranger arriving from Zalo: poster, name, when, where, price, who, one yellow action.
- Who is going follows the tier model. Anonymous visitors get counts, the host and real photos; attendee identities, attendance history and anything from dating never reach an audience the person did not choose. Changing that needs an owner decision, a migration and updated privacy tests.
- Layout changes go through the Design Ritual, then the Prototype Ritual (`docs/design/rituals.md`): options as live mocks on a real page, the owner picks, then build by composing existing components behind a switch. Never replace a page with an early return to a new component.
- Look at the result on a phone, signed out and signed in, in English and Vietnamese, before calling it done. Put the reason and the list of what moved in the commit body.

`scripts/check-design-contract.mjs` runs before every build and fails if these documents or this section are removed.

## Venue search quality

Read `docs/seo/venue-search.md` before changing venue discovery, metadata, structured data, sitemap or crawler policy. Keep official names/slugs and sourced facts intact. Verify raw server HTML for Google and AI search crawlers; a robots allow rule or llms.txt is not proof of indexing, ranking, or citations. Preserve translation readiness, canonical entity IDs and privacy gates.

## Activity Graph visual truth standard

This is a hard user requirement for every public Activity Graph event page.

- Never use deterministic fact-art, generic gradient cards, templated event posters, placeholder art, or imagery from another event as an event hero or promo image.
- First choice: an actual event image from a canonical organizer or venue source, only when the owner has authorized reuse. Keep the source URL and any required attribution with the media record.
- If authentic owner-authorized event imagery is unavailable, create an event-specific, ultra-realistic AI illustrative image. It must be a high-converting visual hook grounded in the verified event context, with natural people/place/action; no text, logos, watermarks, poster layout, or invented factual claims.
- Never present AI imagery as documentary event photography. Its alt text and promo caption must say that it is AI-generated illustrative imagery and not an actual event photo.
- Every published event must have a visible hero image. Missing media is a publication blocker, including during refreshes; never publish or refresh an event into an image-free state.
- Add 2–4 distinct, relevant images to `promo_media` / the promo gallery for every event. Apply the same provenance and disclosure rules to every item.
- On a source refresh or reprocessing run, preserve owner-authorized and compliant generated media. Do not replace them with fact-art or generic fallbacks.
- Before handoff, inspect the live public DaLat.app route: verify the hero and each promo-gallery image are visually appropriate, truthful, and correctly disclosed.

If owner-authorized imagery is unavailable, generate a safe event-specific illustrative image before publication. Withhold the event if neither compliant path can be completed; do not substitute generic art or publish an empty hero.

## Activity Graph discovery horizon

The daily scout prioritizes activities happening this calendar month and admits only an exact future start within the next 45 days. A recurring series must have a near-term occurrence. Hold longer-range listings until they are near; never pad the current activity graph with months-away calendar entries.

## Lâm Viên Square date-known exception

Publish official Lâm Viên Square notices with a verified future date even when the exact start time, admission detail, or price is absent. Set `timePrecision: "tba"`, render the time and unknown admission as `TBD`, and render an unknown price as `Unknown`; never guess a time, price, or claim public entry. This exception is limited to Lâm Viên Square and does not relax the evidence contract anywhere else.

## Scout / Review ingest (separate from Activity Graph)

Community and WhatsApp discoveries land as drafts through `POST /api/import/scout` or `whatsapp-ingest/`, then Dalat Review publishes via `POST /api/import/review`. Do not mix those submissions into the Activity Graph auto-publish lane. Pipeline, env vars, and bot call shapes: `docs/handover/scout-review-ingest.md`.

## Translation is a release requirement

All public-facing UI and submitted prose must support the 12 locales in `CONTENT_LOCALES`. Before adding or changing any text-bearing feature (including games, admin/organizer inputs, comments, venue menus, Experiences, generated captions): read `scripts/translation-worker/README.md`, add its fields and visibility rules to `lib/translations/registry.ts`, install transactional invalidation, localize both the visible route and SEO metadata, and provide original access using the shared `Languages` icon (`OriginalText` / `TranslatedContent`). Preserve official names and source text. Never present AI review as human review.

Run `node scripts/check-translation-catalogs.mjs`, the relevant tests, and the local worker's `--audit`. A queue, an English fallback, a running worker or an old log is not translation completion. Report actual remaining coverage; verify a non-English production route and its original-text control before claiming it works. Use the local subscription worker and independent CLI reviewer; do not silently fall back to an expired or lower-quality API. Keep private drafts and private profiles out of public translation storage.

Translation verification must follow the visible journey: primary content, related cards, metadata/share previews, menus, album end screens, empty states, and accessible control names. Catalog parity alone does not detect hardcoded English. Keep original disclosures outside navigation links/buttons and text clamps; preserve author sources when localizing schema or social previews. Test ICU count templates with singular and plural counts. In Server Components, await `formatInDaLatAsync`; the synchronous date helper may use English before a locale has loaded.
