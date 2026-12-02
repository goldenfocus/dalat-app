# Design brief — the event page

For every designer and critic in this ritual. CONTEXT.md holds the owner's words and the specimen; this brief turns them, plus twelve research reports in `research/`, into decisions. Where this brief and a research report disagree, this brief wins.

## 1. The job

A stranger taps a link in a Zalo group. They have never heard of ĐàLạt.app and are not signed in. Within three seconds they must know what this is, whether it is for them, when and where it happens, what it costs, who is behind it and who else is coming, and see exactly one obvious thing to tap. Everything else they might need is one scroll or one tap away, in the order they are likely to want it.

The page is a landing page for an invitation first, and a screen of an app second.

Scope: the public event detail page on a phone. Design only. Nothing may be lost: every row of `research/FEATURE-INVENTORY.md` keeps a home.

## 2. What research found (the facts that shape the design)

- **The poster was the first thing on this page for ten months.** One "simplify" commit five weeks ago (`e7e2856d`) moved it under the title, location, join card, description and tags, and in the same stroke dropped tap-to-copy address, the venue link, calendar for guests and the "See all photos" button. Today the poster starts 1.1 to 1.4 screens down. Screen one is 83 words, 10 icons, 8 nested boxes, 15 tap targets and no photograph.
- **27% of the first screen is navigation**: header (56px), section tabs EVENTS / EXPERIENCES / MOMENTS / DATING (45px), then padding and a breadcrumb that repeats the title. The title appears three times before any content.
- **A stranger sees nothing about people.** No count, no faces; one text link "Sign in to see who's attending" 3.4 to 3.9 screens down (0.5% of the page). Yet the homepage card for this same event already tells signed-out visitors "11 going".
- **Price is not shown anywhere in the UI.** "Entry is free" is words 44-46 of the description, behind "Read more". It exists as data (free, 0 VND) and is only used in structured data.
- **"How does it work" is never answered.** Instead three cryptic objects sit in prime positions: a "November 28 Moments" chip with a globe icon inside the date card, a "Games at this event / Clue Duel / Team captains" box, and an unlabelled repeat icon (the series link).
- **The primary action states a cost**: "SIGN IN TO JOIN". It exists only on screen one; screens two to five have no action at all. Nothing on event pages is sticky, on purpose: floating app chrome was removed on 2026-11-04 because it covered tasks and duplicated the in-page RSVP.
- **The gallery is 36% of the page** and unlabelled: photos of the Nov 28 edition, each tile followed by three bare icon buttons (24 in total), then an empty "+6" square.
- **The bottom of the page erodes trust**: one undisclosed AI image used for three "Bonfire Night" rows under the heading "More at Tiệm Ăn Nhà Làm" (it is a weekly series, never called one), a host with a default avatar and no story, two "be the first" empty states.
- **Joining takes at least four screens for a new person** (page → sign in → name and username → back). Inside Zalo, Google sign-in does not work; email does.
- **Signed in, 8 of the 11 guests have no photo.** A guest list has to look good with names alone.

Worth keeping exactly as they are: one yellow thing; the real photos; the full address with one tap to directions (never gated); unambiguous date and time; the next dates of the series; games tied to the event; "You're going!" feedback where the button was; solid versus dashed for going versus interested.

## 3. The visitor model: four questions, a doubt, and one action

The owner remembers "four types of people", each arriving with a different question. Research (`research/web-frameworks.md`) traced this to the What / Why / How / Who family of typologies (best fit: the Eisenberg buyer modalities, built for web pages). The frameworks disagree about which personality asks which question, so the rule is: **design for the questions, not the types.** Every visitor asks all of them, in a different order and with different patience. The one the owner forgot is the plain WHAT.

| | They ask | Patience | Give them | On the bonfire |
|---|---|---|---|---|
| **WHAT** | "What is this? When, where, how much?" | 3 seconds | the image, the name once, three hard facts readable at arm's length | Bonfire Night · Tonight 6-9 PM · Tiệm Ăn Nhà Làm, central Đà Lạt · Free |
| **WHY** | "What's in it for me? Why this, why tonight?" | 10 seconds | the poster's promise, concrete nouns, the vibe in real photos | a fire, free grilled corn and sweet potatoes, new friends, language games |
| **WHO** | "Who's behind it? Who else is going?" | a glance in 3-5 seconds, depth on demand | the host as a person, the size and feel of the room, last time's crowd | Ami hosts (three events before this one) · 11 going · last Saturday's photos |
| **HOW** | "How does it work?" | 30 seconds, scanning headings | what happens, what to bring, how to get there, what tapping the button does | games around the fire, all levels, wear something warm, 3 Trần Khánh Dư |
| **WHAT IF** | "What if I come alone? Can't make it? Do I need an account?" | the instant of deciding | reassurance right beside the action: free, reversible, next dates | free · change your mind anytime · it runs every Wednesday |
| **DO** | "What do I tap?" | always | one action, named by its outcome, always within reach | "I'm in" |

Three seconds can physically hold one image, an aesthetic verdict and about twelve words. So the layers are: **3 seconds** for WHAT and where to tap; **10 seconds** for WHY and a first glance at WHO; **30 seconds** for HOW; everything else on demand. A visitor never has to read an answer meant for someone else to reach their own.

## 4. The first-screen contract

Measured by `node kit/shoot.mjs <id>` on the signed-out state.

**At 390×720** (Zalo's in-app browser on a current iPhone), all of these are on screen and none is covered by a pinned bar:

1. `poster` — the eye lands here first. At least 60% of the poster's height is visible and its headline area is readable. Never crop the poster's own text.
2. `title` — the event name as real text (the page's only h1).
3. `when` — relative first ("Tonight"), then the time. The full date is available but is not the headline.
4. `where` — venue name plus the area a local would recognise. Not the full postal address.
5. `price` — "Free" as a fact, not a sentence.
6. `host` and `who` — at minimum one line: who hosts and how many are going.
7. `cta` — the one yellow action.
8. `brand` — a small wordmark so a stranger knows whose page this is. It is a signature, not a navigation bar.

**At 360×640** (small Android): poster, title, when, price and cta are fully on screen; where, host and who at least start on screen.

**At 440×822** (a large iPhone inside Zalo: the owner's own phone): everything above holds, and the layout uses the extra room well (a bigger poster, not a stranded column or a sea of padding). Layouts are fluid from 360 to 440 wide.

9. A scroll cue — something visibly continues past the bottom edge. A first screen that looks complete is a false floor and people stop.

**Budgets for the first screen**: the must-read facts (name, when, where, price) total about 14 words; at most 45 words of page text in all (the poster's own words do not count); each fact appears once; at most 6 tap targets; at most 48px of chrome above the event content; one focal image; one yellow element.

**Message match.** The Zalo link preview shows the poster's photo with the title. The first screen must continue that picture: same image family, same name. The facts also exist as live text beside the poster, because poster text cannot be translated or read aloud; where poster text and page data disagree, page data is the truth.

A direction that cannot meet the contract with its concept intact must change the concept's execution, not the contract.

## 5. Below the first screen

- **Order by urgency, label by question.** Each section has a heading a skimmer can read (today the page has two headings). Suggested default order: who → how → photos from last time → conversation → more dates → the venue → source and credits. A direction may reorder with a reason.
- **Photos carry provenance.** The gallery is "From the last bonfire · Sat 28 Nov", not an anonymous grid. Per-photo actions (share, save, open in Moments) appear when a photo is opened, not as 24 icons under 8 tiles. The "+N" overflow is an obvious "See all 14" control. The "November 28 Moments" link merges into this section.
- **The series is called a series**: "Every Wednesday" with the next dates (Dec 9, 16, 23), separate from other things at the venue. `img/series-hero-ai.jpg` always carries a visible "AI illustration" label.
- **The description is the host's voice** and is quoted as written. Pull its facts up into scannable form (free entry, all levels, wear something warm, what's served), keep the full text one tap away, and keep the "translated from / show original" control with it.
- **Empty states never advertise emptiness.** No "0 going", no "be the first" billboards. An empty comments section is a single quiet prompt.
- **Nothing covers the task.** At most one pinned element: the event's own action bar. It belongs to the page, not the app; it is no taller than 72px plus the safe area; the page reserves its space; it never duplicates an identical action already visible on screen. A direction may instead keep the action in flow, but then the action must reappear wherever conviction happens (after the people, after the photos). Either way, say which you chose and why: this reopens a recorded decision (2026-11-04) and the owner will be asked to confirm it.
- **Global chrome on this page**: a slim signature row (wordmark linking home, language, share, sign in or the member's avatar). The four section tabs do not sit above an invitation; site navigation stays reachable from a menu and at the end of the page. The breadcrumb's structured data stays; its visible form can be a single quiet "Events" link.

## 6. Who's going: warm, not creepy

The owner wants a stranger to see who is going and learn a little about them. The product currently forbids showing attendee identities to signed-out visitors: a database policy and a security test enforce "anonymous callers see counts, not identities" (shipped 2026-11-11 with private dating), and each member has an activity-audience setting. Event history is "private by default" in the product docs. So this ritual designs a **consent-based tier model** and marks clearly what needs the owner's decision. Follow it exactly in the mocks.

**Tier 0 — the stranger (signed out; the `guest` state of your mock)**

Allowed, true today, no backend work:
- The number: "11 going · 1 interested" (rule: show when at least 3 are going; otherwise show proof from the last edition or nothing; never "0 going").
- The host as a person: Ami, her avatar, a link to her profile, and her track record: she has hosted three events before this one ("Bonfire Night at Ami's", Nov 28; "Badminton Meet up", Nov 19; "Potluck around the lake", Nov 17).
- The real crowd in real photos from the last edition (people in photos are never named or tagged).
- What the event itself says about the crowd: "locals and international friends", Vietnamese-English, all levels, all ages.
- A crowd mark: identical neutral marks sized to the count if you want a visual. No initials, no avatars, no names: each is derived from identity.
- An honest reason to join, attached to the number: joining shows you who is coming and lets them see you.

Allowed in the mock only as a clearly separate, labelled proposal (it needs the owner's decision, a new per-person opt-in "Show me on public guest lists", and a changed privacy contract): up to three **public faces** of guests who opted in. In the mock these may only be the host (Ami) and the owner's own account (the owner's account). List it under `newBackend`.

Never at Tier 0: any other guest's name, avatar or initials; anything per-person (history, languages, interests, when they joined); anything that reveals who is hidden.

**Tier 1 — signed-in member, and Tier 2 — a fellow guest (the `going` state of your mock)**

- Names of everyone going whose own settings allow it, as today: Ami (host), the owner's account (the viewer: mark as "You"), [guests]. Interested: [guest]. Going is solid, interested is dashed.
- Only Ami has an avatar file (`img/avatar-ami.svg`). Everyone else gets a designed monogram or mark. The list must look good with names alone.
- If the count is larger than the visible names, show the count and the names and say nothing about the difference.
- People the viewer follows come first and are highlighted (exists in code, not wired up).
- Tapping a guest opens a compact profile peek instead of leaving the page. Real content exists only for Ami (hosted events above). For the peek's richer content (the opt-in "Meet People" card: what they are here for, interests, languages; exists in the product, not mounted on this page) you may show sample content on **one** card, the owner's account's own, and must list it under `newBackend` as sample data. Do not invent facts about any other named person.
- Gentle per-person labels are allowed as a pattern on at most three people and must be listed under `newBackend`: "Host", "You", "Regular". Never "first time", never a timestamp, never anything from dating.
- Host tools (reconfirmation "0/11 confirmed", check-in, invites, questionnaire answers) live on host surfaces only and never appear in the guest or going state.

Never at any tier: last active time, phone or chat handles, check-in or no-show status, RSVP timestamps, plus-one guest names, anything from dating (including whether someone uses it), interface language presented as a spoken language, seeded or system accounts presented as people.

## 7. Joining, and the state after joining

**The join step (stranger).** Tapping the action opens your proposed join step in place (a bottom sheet is typical). It is honest about what happens: joining is free; you get reminders and the guest list; your name is shown to other members; it takes about a minute. It offers the sign-in methods that actually work where the visitor is: email works inside Zalo; Google works in a normal browser and is blocked inside in-app browsers. A new person must give a display name (the product requires a public name and username to attend). Today this costs four screens; a one-sheet join is a proposal: list it under `newBackend`. The secondary answer "Interested" (maybe) exists for members today and may be offered. The step ends with `kit.setState('going')`.

**The going state.** A designed state, not a relabelled button:
- Unmistakable confirmation where the action was ("You're going"), with the way to change your mind tucked behind one tap (Cancel RSVP, Just interested).
- The next useful things, in this order of likelihood: add to calendar, get directions, tell a friend (share, Zalo first), see who else is in.
- The guest list by name (Tier 1/2 above), comments open for writing ("RSVP to join the conversation" is now satisfied), the games, the photos, sharing a moment after the event.
- A place for the things this specimen does not have but other events do: door check-in and QR on the day, drink or food preorder, "still coming?" reconfirmation, secret address reveal, online meeting link, questionnaire. Say where each lives.
- No yellow remains unless there is a new single primary action (for example check-in on the day).

## 8. Hard rules

1. **Nothing lost.** Every feature ID gets a placement. Moving, merging and tucking behind a tap are fine. Vanishing is not. Features that exist in code but are not mounted (series subscribe, friends going, plus-ones, Meet People at this event, live badge, live stream entry) each get an explicit decision: place it or say "stays unmounted" with a reason.
2. **Truth.** Facts come from CONTEXT.md and this brief. Do not invent a schedule, quotes, reviews, counts or capacity. The poster says "DM to reserve and get the address" and "Limited spots" while the page data has a public address and no limit: do not echo those claims in page copy, and make the real action unmistakable next to the poster. Say unknown things honestly (TBD), never "live" unless it is.
3. **Visual truth.** The hero is a real, owner-authorised image when one exists. AI imagery is always labelled where it appears and never mixed unmarked with real photos. No placeholder art, no gradient cards as heroes.
4. **Twelve languages.** Every string will be translated; measured growth is 1.3x typical and up to 2x (the join label is 1.9x in Spanish). Design each label for its longest locale; never truncate a fact. A Vietnamese-language phone is redirected to the Vietnamese page, where the title is translated, the original title sits under it and a "show original" control (the Languages icon) appears: the first screen must survive a two-line translated title plus an original-title line, and that control stays outside links, buttons and clamped text.
5. **One h1, real text, real headings.** Title, date, place, price and description are server-rendered text, not pixels and not client-only widgets. The poster is the largest-contentful-paint image: it must be able to render first, at a reserved size, with no layout shift. Effects on it must be cheap (a heavy live blur of a large image is a risk on low-end Android: note it under tradeoffs if you use one). Attendee names and faces never go into structured data, share images or other indexable markup.
6. **One yellow.** Exactly one `--sun` element per screen.
7. **Phones first, thumbs first.** 44px targets, 16px gutters, no hover-only affordances, nothing that requires precision.
8. **Calm.** Fewer boxes, fewer rules, fewer icons than today. Group by space and type before reaching for a border. No box inside a box inside a box.
9. **The voice** (VIBE.md): warm, chill, a little cheeky, short. "I'm in", not "Submit RSVP".
10. **All states.** The layout must have an obvious answer for: no image, time TBA, past event with recap and photos, cancelled, full with waitlist, ticketed or paid, secret address, online, series occurrence, live now, an imported listing with source credit and no human host. The mock shows one event; your notes say how the others fit.

## 9. How directions are judged

Six criteria, 1 to 5 each:

1. **Clarity** — the three-second test with a real stranger's eyes.
2. **Poster** — does the page's best asset get the impact it deserves.
3. **Who** — warm, useful, inside the tier model.
4. **How** — the methodical visitor is answered without digging.
5. **Completeness** — every existing feature has a credible home.
6. **Craft** — hierarchy, rhythm, brand, restraint, and the thing that makes the owner say wow.

A direction that breaks the first-screen contract, the tier model or the truth rules cannot score above 2 on the affected criterion, whatever else it does well.
