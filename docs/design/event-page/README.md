# The event page contract

**Route:** `app/[locale]/events/[slug]/page.tsx` · **Status:** Design Ritual run in December 2026, direction awaiting the owner's choice (see [`ritual-2026-12/`](./ritual-2026-12/README.md)) · **Owner:** Yan

This is the contract any version of the event page must meet. It is deliberately independent of which visual direction is chosen. If you are about to change the event page, read this file, then [`feature-inventory.md`](./feature-inventory.md), then [`decisions.md`](./decisions.md).

## 1. The job

> "If I send this to a complete stranger, he can understand everything in 3 seconds, and he knows where to click or when to scroll to see more."
> — the owner, 2 December 2026

A stranger taps a link in a Zalo group. They have never heard of ĐàLạt.app and are not signed in. The event page is the most important page of the product because it is where almost every new person meets it. It is a landing page for an invitation first and a screen of an app second.

In three seconds a person can take in one image, form a verdict on how the page looks, and read about twelve words. So the job is layered:

| By | The stranger can say | Carried by |
|---|---|---|
| 3 seconds | what this is, when, where, that it is free, and what to tap | the poster, the name once, three facts, one action |
| 10 seconds | why they might go, and roughly who goes | the promise, the host, the size of the room, real photos |
| 30 seconds | how the evening works and how to get there | headed sections they can scan |
| on demand | everything else | one obvious tap or scroll away |

## 2. The visitor model

The owner's "four types of people" is the What / Why / How / Who family of typologies (closest: the Eisenberg buyer modalities). The frameworks disagree about which personality asks which question, so the rule is **design for the questions, not the types**: every visitor asks all of them, in a different order and with different patience. Evidence and sources: [`research/web-frameworks.md`](./research/web-frameworks.md).

| | The visitor asks | Patience | The page answers with |
|---|---|---|---|
| **WHAT** | "What is this? When, where, how much?" | 3 seconds | The image, the name once, three hard facts readable at arm's length |
| **WHY** | "What's in it for me? Why this, why tonight?" | 10 seconds | The poster's promise, concrete nouns, the vibe in real photos |
| **WHO** | "Who's behind it? Who else is going?" | a glance, then depth on demand | The host as a person, the size and feel of the room, last time's crowd |
| **HOW** | "How does it work?" | 30 seconds, scanning headings | What happens, what to bring, how to get there, what tapping the button does |
| **WHAT IF** | "What if I come alone? Can't make it? Do I need an account?" | the instant of deciding | Reassurance beside the action: free, reversible, next dates |
| **DO** | "What do I tap?" | always | One action, named by its outcome, always within reach |

A visitor never has to read an answer meant for someone else to reach their own.

## 3. The first-screen contract

Measured on the signed-out page. The mock kit measures it with `scripts/design-ritual/shoot.mjs`; the shipped page must measure it in an automated test.

**At 390×720** (Zalo's in-app browser on an iPhone) all of these are on screen and none is covered:

1. **The poster.** The eye lands here first. At least 60% of its height is visible and its headline is readable. Its own text is never cropped.
2. **The event name**, once, as real text: the page's only `h1`.
3. **When**, relative first ("Tonight"), then the time. The full date is available but is not the headline.
4. **Where**: venue name and the area a local recognises. Not the postal address.
5. **Price**: "Free" (or the price) as a fact, not a sentence in a paragraph.
6. **Who**: at least one line saying who hosts and how many are going.
7. **The action**: the only yellow element.
8. **Whose page this is**: a small wordmark. A signature, not a navigation bar.
9. **A scroll cue**: something visibly continues past the bottom edge.

**At 360×640** (small Android): poster, name, when, price and action fully on screen; where and who at least start on screen.

**At 440×822** (large iPhone in Zalo): all of the above, and the extra room goes to the poster, not to padding.

**Budgets:** the must-read facts (name, when, where, price) total about 14 words; at most 45 words of page text on the first screen (the poster's own words do not count); each fact once; at most 6 tap targets; at most 48px of chrome above event content; one focal image; one yellow element.

**Message match:** the link preview in Zalo shows the poster's photo and the title. The first screen continues that picture. The facts also exist as live text beside the poster, because poster text cannot be translated or read aloud. Where poster text and page data disagree, page data is the truth.

For comparison, the page as of 2 December 2026 ([`research/current-page-audit.md`](./research/current-page-audit.md)): no image on the first screen; the poster starts 1.1 to 1.4 screens down; 27% of the first screen is header, section tabs and breadcrumb; the title appears three times; no price anywhere; nothing about people; 83 words, 8 nested boxes and 15 tap targets on screen one.

## 4. Below the first screen

- **Order by urgency, label by question.** Every section has a heading a skimmer can read. Default order: who → how → photos from last time → conversation → more dates → the venue → source and credits.
- **Photos carry provenance.** A gallery says what it shows ("From the last bonfire · Sat 28 Nov"). Per-photo actions (share, save, open in Moments) appear when a photo is opened. The overflow is an obvious "See all N" control.
- **A series is called a series** ("Every Wednesday", next dates), separate from other events at the venue.
- **The description is the host's voice**, quoted as written. Its facts are pulled up into scannable form; the full text and the "translated from / show original" control stay one tap away.
- **Empty states never advertise emptiness.** No "0 going", no "be the first" billboards.
- **Nothing covers the task.** At most one pinned element: the event's own action bar, no taller than 72px plus the safe area, with its space reserved, never duplicating an action already visible. See [`decisions.md`](./decisions.md) D-02: this reopens a recorded decision.
- **Global chrome on this page** is a slim signature row (wordmark, language, share, sign in or avatar). Section tabs do not sit above an invitation; site navigation stays reachable from a menu and at the end of the page. Breadcrumb structured data stays.

## 5. Who's going: warm, not creepy

"Who else is going" is the owner's second priority and the question most visitors to a social event ask. It is also where a community app becomes a stalking tool if it is careless: a name plus a place plus a time is the sensitive unit.

The product currently enforces, in the database and in a security test, that **anonymous callers see counts, not identities** (`supabase/migrations/20261201010000_private_dating.sql:263-285`, `supabase/tests/dating-security.sql`, `docs/product/2026-11-11-private-dating.md`). Each member also has an activity-audience setting. The owner has asked for more to be visible to strangers; that is decision D-01 in [`decisions.md`](./decisions.md). Until it is made, the model below is the contract. Full analysis: [`research/people-privacy.md`](./research/people-privacy.md), [`research/web-social-proof-privacy.md`](./research/web-social-proof-privacy.md).

| Tier | Viewer | Sees |
|---|---|---|
| **0** | Stranger, signed out (also crawlers and link scrapers) | The number going and interested, when at least 3 are going (below that: proof from the last edition, or nothing; never "0 going"). The host as a person: name, avatar, profile link, events they have hosted. Real photos of past editions (people in them are never named). What the event says about its crowd. Neutral crowd marks if a visual is wanted (no initials, no avatars). An honest reason to join. **Only with D-01 approved:** a few "public faces" of guests who opted in. |
| **1** | Signed-in member | Names and avatars of everyone going whose own settings allow it; interested and waitlist as separate groups; people the viewer follows first; a compact profile peek on tap (public profile fields, plus the opt-in Meet People card when that person enabled it). |
| **2** | Fellow guest (going) | Tier 1, plus whatever unlocks on going: secret address, meeting link, check-in, preorder, and the per-event "share my Meet People profile here" opt-in. |
| **3** | Host, co-host, staff | The full roster regardless of audience settings, reconfirmation, check-in, no-shows, questionnaire answers, plus-one names. On host surfaces only, never in a slot a guest's page could inherit. |

At every tier:

- Never: last-active time, phone or chat handles, check-in or no-show status, RSVP timestamps, plus-one guest names, anything from dating (including whether someone uses it), interface language presented as a spoken language.
- If the count is larger than the visible names, show both and say nothing about the difference. A label like "+2 hidden" turns privacy into a signal.
- Seeded or system accounts are never presented as people, and are excluded from any per-person display and any aggregate (see D-06).
- A person's attendance history is theirs. "Which other events they went to" is at most "events you both attended" and a count, for members, per that person's settings; never a list for strangers.
- Attendee names and faces never appear in structured data, share images or other indexable markup.
- The client receives a minimal attendee shape (`id, username, display_name, avatar_url, status, plus_ones` plus server-computed booleans). Today the page over-fetches whole profile rows (`page.tsx:532`); fix it when the list is rebuilt.
- Most guests have no photo (8 of 11 on the specimen). The list must look good with names alone.

## 6. Joining

- The action is named by its outcome and says what it costs: nothing, a minute, your name on the guest list.
- A new person today passes through at least four screens (page → sign in → name and username → back). Inside Zalo, Google sign-in is blocked; email works; following the "open in browser" advice loses the RSVP intent. The join step should happen in place, offer only the methods that work where the visitor is, and hold the intent across sign-in. See [`research/anatomy-join.md`](./research/anatomy-join.md) sections 5 and 13.
- Joining requires a public display name and username (`8ad04dad`, enforced by a database trigger). That rule stays.
- "Interested" is the reversible, low-commitment answer and may be offered beside the primary action.
- After joining: unmistakable confirmation where the action was; the next useful things in order (calendar, directions, tell a friend, see who else is in); changing your mind is one tap away but not in the way; no yellow remains unless there is a new single primary action (for example check-in on the day).

## 7. Hard rules

1. **Nothing lost.** Every ID in [`feature-inventory.md`](./feature-inventory.md) has a home. Retiring a feature needs the owner's yes in `decisions.md`.
2. **Truth.** No invented schedule, quotes, counts or capacity. Unknown is "TBD". Nothing is "live" unless it is.
3. **Visual truth** (`AGENTS.md`, Activity Graph visual truth standard). Real, authorised image first; AI imagery always visibly labelled; no placeholder art; every published event has a visible hero.
4. **Twelve languages.** Strings grow 1.3x typically and up to 2x. A Vietnamese phone is redirected to `/vi`, where the title is translated, the original sits under it and a "show original" control appears: the first screen must survive that. The control stays outside links, buttons and clamped text.
5. **Server-rendered facts.** Title, date, place, price and description are text in the server HTML. One `h1`. Real headings. Structured data stays complete.
6. **The poster is the largest-contentful-paint image**: first, at a reserved size, no layout shift, cheap effects only.
7. **One yellow.** Exactly one `--sun` element per screen.
8. **Thumbs.** 44px targets, 16px gutters, nothing hover-only.
9. **Calm.** Fewer boxes, rules and icons than content. No box inside a box inside a box.
10. **Voice** (`VIBE.md`): warm, chill, a little cheeky, short.
11. **Every state has an answer**: no image, time TBA, past with recap, cancelled, full with waitlist, ticketed, secret address, online, series occurrence, live now, imported listing with source credit and no human host.
12. **One layout tree.** Conditional sections, not parallel trees per state.

## 8. Things this page got wrong before (do not repeat)

| Mistake | When | Lesson |
|---|---|---|
| Poster moved below title, location, join card, description and tags | `e7e2856d`, 2026-10-27 | The poster is first. It was first for ten months and both attempts to demote it were rejected by the owner. |
| Poster hidden in a collapsed "Event flyer" disclosure | `3dd154ff`, reverted the same day | Never hide the poster. |
| Features removed under the word "simplify" with no list | `e7e2856d` | List every removal in the commit body. Better: do not remove without a decision. |
| Count hidden from strangers to avoid "0 going" | `641d6c0a`, 2026-01-13 | The fix for small numbers is the at-least-3 rule and past proof, not a login wall. |
| A login wall in front of proof ("Sign in to see who's attending", nothing shown) | 2026-10 to 2026-12 | Give before you ask. |
| A reference app copied as a new shell | `proto/cho-tot`, 2026-11-29 | A reference is a feeling, never a template. Inventory first. |
| Two parallel layout trees (past with moments, everything else) | since 2026-02 | Features get added to one tree and forgotten in the other. |
| A skin released as a redesign | Fog Hour, 2026-11 | Tokens changed; what a visitor sees first did not. |
| Visual changes shipped without being looked at | several | Look at it on a phone, signed out and in, before calling it done. |
| Rules kept only in a prose file that was later deleted | `CLAUDE.md`, 2026-08-28 | Rules live here, in `AGENTS.md`, and behind a build check. |

## 9. Acceptance checklist

Before any change to this page ships:

- [ ] First-screen contract passes at 360, 390 and 440 wide, signed out, in English and Vietnamese.
- [ ] Every inventory ID is accounted for; nothing was retired without a recorded decision.
- [ ] Who's-going output matches the tier model for all four viewer tiers; privacy SQL tests pass.
- [ ] One `h1`; facts in server HTML; structured data unchanged or better.
- [ ] One yellow element per screen; AI imagery labelled; no invented content.
- [ ] Twelve locales complete; original-text control present where content is translated.
- [ ] Looked at on a real phone inside Zalo, signed out and signed in, light and dark.
- [ ] Commit body lists what moved and why; `decisions.md` is current.
