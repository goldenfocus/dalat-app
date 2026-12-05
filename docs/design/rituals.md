# The rituals

Two rituals take a page from "this is not good enough" to shipped. The first produces choices without touching production code. The second builds the chosen one. Never skip from the owner's request straight to code.

```
Design Ritual  →  owner picks a direction  →  Prototype Ritual  →  ship  →  remove the old layout
(mocks, no code)                              (real components, behind a switch)
```

The first run of both is the event page: [`event-page/ritual-2026-12/`](./event-page/ritual-2026-12/README.md).

---

## The Design Ritual

**Output:** four to six genuinely different directions for one page, as live phone mocks on a real, current piece of content, each proven to keep every existing feature; a scorecard; a recommendation; the decisions the owner must make. No production code changes.

**Use it when** a change alters what a visitor sees first, the order of sections, who can see what, or removes or hides anything.

### 1. Frame

- Write the owner's request down **verbatim**. Read it twice. Separate what was asked from what was assumed.
- Choose a **specimen**: one real, live page with real content (for the event page: tonight's event). All mocks use its real text and real photos. No lorem ipsum, no stock photos.
- State the **test** in one sentence the owner would recognise. For the event page: a stranger who tapped a link in Zalo understands the event in three seconds and knows where to tap.

### 2. Capture today

- Screenshot the live page on a phone viewport, signed out and signed in, top to bottom. Keep the captures: they are the "before".
- Measure the first screen: pixels of chrome before content, where the key image starts, words before the first image, number of tap targets, where the primary action is.

### 3. Understand (parallel research, written reports)

One report each, with file and line citations, saved under the page's `research/` folder:

| Report | Question it answers |
|---|---|
| anatomy: render | Exact render order, every condition, global chrome, data loading |
| anatomy: join | Every way to join, attend, confirm, check in; every state and label |
| anatomy: media | Poster, galleries, moments, audio, games, links, comments |
| anatomy: organizer | Host and admin tools; every event state |
| people and privacy | What data about people exists, who may see it, what the database enforces |
| design system | Tokens, type, components, rules as implemented |
| rules and constraints | Every standing rule in the repo that the page must honour |
| history and lessons | How the page changed, what was reverted, decisions on record |
| current page audit | What a stranger actually experiences, measured from screenshots |
| outside patterns | How the best comparable pages work, with sources |
| frameworks | The mental model for the visitor, with evidence grades |
| social proof and privacy | How others show people without harm; the law at designer level |

### 4. Inventory

Merge the anatomy reports into one table: **one row per feature, stable IDs**, with who sees it, in which event states, and whether it appears on the specimen. Then have two independent auditors try to prove it incomplete (one from the code's imports and branches, one from the screenshots) and patch it. This table is the single safeguard against losing features. See [`event-page/feature-inventory.md`](./event-page/feature-inventory.md).

Include three lists people forget: features that are **built but not mounted**, data that is **present but never shown**, and **decisions on record** that the request collides with.

### 5. Brief

One document that turns the research into decisions: the visitor model, a **measurable first-screen contract**, the visibility model for anything about people, hard rules, and the scoring rubric. See [`event-page/ritual-2026-12/BRIEF.md`](./event-page/ritual-2026-12/BRIEF.md).

### 6. Directions

- Write four to six **seeds**: each a different philosophy (not a different colour of the same layout), with who it serves best and what could go wrong.
- Each direction is built by its own designer as a **live mock** with the kit in `scripts/design-ritual/` (see its `CONTRACT.md`): plain HTML and CSS inside a phone viewport, the app's real tokens, the specimen's real content, at least two viewer states.
- Each direction delivers a **placement map**: every inventory ID and where it lives in that layout.
- The designer iterates on screenshots, not on imagination: `node scripts/design-ritual/shoot.mjs <id>` renders the mock at three phone sizes, both themes and both states, and measures the first-screen contract.

### 7. Critique, revise, verify

Three independent critics per direction, then one revision, then a final check:

| Critic | Sees | Looks for |
|---|---|---|
| The stranger | Screenshots only, first screen first | What they understood in three seconds, where they got lost |
| The feature auditor | The mock, its placement map, the inventory | Anything dropped, wrongly gated, untrue, or outside the privacy model |
| The design director | Everything | Hierarchy, craft, brand, accessibility, and whether the concept is delivered or diluted |

When critics conflict: a dropped feature beats everything, a stranger's confusion beats taste.

### 8. Present

One page the owner can open on a phone: the before with its numbers, the visitor model, every direction as a live mock to scroll and tap, the scorecard, a recommendation, and the decisions only the owner can make. Publish it privately and send the link.

### 9. Decide and record

The owner picks a direction (often "B, with the header from A"). Write the choice, the grafts and the answers to the open decisions into the page's `decisions.md`, and update the page contract. Only then start the Prototype Ritual.

### Definition of done

- [ ] Owner's words are quoted verbatim in the ritual folder.
- [ ] Before-captures exist, signed out and signed in.
- [ ] The inventory was audited by two independent passes and patched.
- [ ] Every direction has a placement for every inventory ID.
- [ ] Every direction passes the first-screen contract at every measured size, or says plainly where it does not.
- [ ] Nothing in any mock is invented; sample data is listed as such.
- [ ] The owner has a link, a recommendation and a list of decisions.
- [ ] No production code changed.

---

## The Prototype Ritual

**Output:** the chosen direction running in the real app, on real data, in all twelve languages, behind a switch, verified on real phones, with a ticked parity list. Then shipped, then the old layout removed.

### 1. Freeze the contract

Update the page contract with the chosen direction's layout map: inventory ID → component → position → who sees it. Resolve every open decision in `decisions.md` first. A prototype built on an undecided question gets rebuilt.

### 2. Compose, do not replace

- Build the new layout **from the existing components and queries**. Do not return a new component early from the route and leave the old page behind it. Do not rewrite shared, fragile queries to feed the layout; add data beside them.
- One layout tree with conditional sections. Parallel trees for different states have already caused omissions on this page.
- Put the new layout behind a switch the owner can flip per visit (a query parameter or a preview cookie), not behind a build flag that replaces the site.
- Data-layer changes (new functions, new consent, changed policies) are separate migrations with their own tests, reviewed on their own.

### 3. Translate

All twelve locales for every new string. Registry entries and original-text controls for user content. Run `node scripts/check-translation-catalogs.mjs` and follow the translation section of `AGENTS.md`. Check the longest locale in the tightest slot.

### 4. Prove parity

Walk the inventory row by row against the prototype. For each ID: where it is now, and a screenshot or test as evidence. Any ID without evidence blocks the release. Retiring a feature needs the owner's yes, recorded in `decisions.md`.

### 5. Verify where it will be used

- Real Zalo in-app browser, iOS and Android, signed out. Then signed in. Vietnamese and English.
- The first-screen contract as an automated check, so it cannot regress silently.
- The poster is the largest-contentful-paint element, renders in server HTML, at a reserved size.
- Hard event states from the inventory: no image, time TBA, past, cancelled, full, ticketed, secret address, online, imported listing.

### 6. Review, ship, clean up

- The owner reviews on a phone, old and new side by side.
- Ship. Remove the old layout and any component it alone used. Do not leave retired code in the tree looking alive.
- The commit body lists what moved and what, if anything, was retired, and links the decision.

### Definition of done

- [ ] Every inventory ID is ticked with evidence.
- [ ] First-screen contract passes in an automated test at 360, 390 and 440 wide.
- [ ] Twelve locales complete; translation checks pass.
- [ ] Verified in Zalo's in-app browser on a real phone, signed out and signed in.
- [ ] Privacy tests still pass; any change to who can see people has its own migration, test and owner decision.
- [ ] The old layout is deleted.
- [ ] `decisions.md` and the page contract are current.

---

## Running the mock kit

```bash
# one-time: icons (the app uses lucide 0.563)
npm i --no-save lucide-static@0.563.0

# photos for the first ritual (public CDN URLs; photos are not committed)
bash docs/design/event-page/ritual-2026-12/fetch-images.sh

# render one direction and measure its first screen
RITUAL_DIR=docs/design/event-page/ritual-2026-12 node scripts/design-ritual/shoot.mjs poster-first

# build the gallery of all directions
RITUAL_DIR=docs/design/event-page/ritual-2026-12 node scripts/design-ritual/build.mjs
```

Playwright with Chromium must be available for `shoot.mjs`. Everything the kit writes (`dist/`, `shots/`, `img/`) is ignored by git.
