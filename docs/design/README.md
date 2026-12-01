# Design at ĐàLạt.app

Read this before you change how any page looks, what it shows first, or what it stops showing. It applies to people and to AI agents alike. It exists because the same mistakes were made twice in five weeks, and the owner should never have to explain them again.

- **Page contracts** (what a page must do, measured): [`event-page/`](./event-page/README.md)
- **How design work is run here**: [`rituals.md`](./rituals.md)
- **The mock kit** used by the rituals: `scripts/design-ritual/`

## Why this folder exists

Two failures, both documented in [`event-page/research/history-lessons.md`](./event-page/research/history-lessons.md):

1. **2026-10-27, commit `e7e2856d`** ("simplify guest invitations and reveal actions progressively"). One commit with no body moved the event poster from the top of the page to the middle, where it had not been for ten months, and in the same stroke removed tap-to-copy address, the link from the venue name to the venue, calendar export for guests, the "See all photos" button and every hint of who is going for signed-out visitors. Nothing in the commit lists what was removed.
2. **2026-11-29, branch `proto/cho-tot`** (the "Go Market" attempt). A reference app's look was copied as a new shell: another brand's red hard-coded about twenty times, light mode forced on a site whose owner uses dark mode, and structured data, the page `h1`, going counts, translated titles, fallback covers, the footer and four home sections dropped on the way. It had no inventory, no parity list and no written intent.

Both skipped the same step: nobody wrote down what the page already did before changing it.

A third fact makes this folder necessary: on 2026-08-28 the repository's `CLAUDE.md` (394 lines of accumulated warnings, including the 44px touch-target rule) was deleted. Rules that live only in prose get lost. The rules below are therefore also referenced from `AGENTS.md` and guarded by `scripts/check-design-contract.mjs`, which runs before every build.

## The ten rules

1. **Inventory before layout.** Before moving anything on a page, list every feature, control, state and data point it has today, with an ID, and give every ID a home in the new layout. Moving, merging and tucking behind a tap are fine. Vanishing is not. A redesign that cannot show its placement map is not ready for review.
2. **A reference is a feeling, never a template.** When the owner says "make it feel like X", extract what X does well (clarity, density, energy) and express it in this product's own system, on this product's own content. Never copy another product's structure, palette, theme or assets.
3. **Design for the stranger from a shared link.** Most first visits start in Zalo's in-app browser, signed out, from a link a friend sent. That visitor has never heard of the app. Every page reachable by a shared link is a landing page first and an app screen second.
4. **Show the thing before describing it.** The poster or the real photo is the fastest answer to "what is this". It goes first and whole. Posters carry text and logos: never crop them, never hide them behind a disclosure, never push them under paragraphs.
5. **Answer the visitor's questions in the order they ask them.** What is this, when, where, how much; why should I go; who is behind it and who else is going; how does it work; what if. Then one action. See the [visitor model](./event-page/README.md#2-the-visitor-model).
6. **One primary action per screen.** The dã quỳ yellow (`--sun`) marks exactly one thing. Label it by its outcome ("I'm in"), not by its cost ("Sign in to join").
7. **Truth over polish.** No invented facts, counts, schedules or people. No placeholder art. AI imagery is always labelled where it appears. Unknown is written as unknown. Small numbers are replaced by real history, never by fake numbers.
8. **People, with consent.** Who is going is the second most valuable thing on an event page and the easiest to get wrong. Follow the [tier model](./event-page/README.md#5-whos-going-warm-not-creepy). Nothing about a person appears to an audience they did not choose.
9. **Twelve languages, every string.** Design each label for its longest translation, keep original text reachable, and keep facts as real text rather than pixels.
10. **Look at it on a phone before calling it done, and write the reason down.** Signed out and signed in, light and dark, Vietnamese and English, in a real in-app browser. Then put the reason for the change in the commit body and the decision in the page's decision log.

## The visual system of record

The live skin is **Fog Hour** (`html.fog`, tokens in `app/globals.css`): "Morning Mist" in light, "Pine Night" in dark, one dã quỳ yellow reserved for the single primary action, 3px "timetable" corners everywhere except avatars and dots, Bricolage Grotesque for `h1`–`h3` and the wordmark only, the system font stack for everything else, small uppercase tracked labels (`.fog-cap`). Extracted token tables and component recipes: [`event-page/research/design-system.md`](./event-page/research/design-system.md).

Do not introduce a second palette, a second yellow, a second corner radius scale or a second theme model. If a design needs a new token, add it to the system and say why.

## How to change a page

Small change (a label, a spacing fix, a bug): check it against the page contract, look at it on a phone, ship it.

Anything that changes what a visitor sees first, the order of sections, what is visible to whom, or removes or hides something: run the [Design Ritual](./rituals.md#the-design-ritual), let the owner choose, then run the [Prototype Ritual](./rituals.md#the-prototype-ritual).

## Contents

| Path | What it is |
|---|---|
| `docs/design/README.md` | This file: the rules. |
| `docs/design/rituals.md` | The Design Ritual and the Prototype Ritual, step by step. |
| `docs/design/event-page/README.md` | The event page contract. |
| `docs/design/event-page/feature-inventory.md` | Every feature of the event page, with stable IDs. |
| `docs/design/event-page/decisions.md` | Decisions on record, decisions reopened, decisions waiting for the owner. |
| `docs/design/event-page/research/` | The evidence: twelve research reports from December 2026. |
| `docs/design/event-page/ritual-2026-12/` | The first ritual run: brief, six directions, scores, verdict. |
| `scripts/design-ritual/` | The mock kit: phone viewport, build and screenshot tools, the mock contract. |
| `scripts/check-design-contract.mjs` | Fails the build if these documents or the `AGENTS.md` pointer disappear. |
