# Event page decisions

A decision log, so the next person does not "fix" something back. Three parts: what is already decided and on record, what the December 2026 redesign brief reopens, and what is waiting for the owner.

Status values: **open** (needs the owner), **recommended** (within existing rules; do it unless the owner objects), **decided** (date and who), **superseded**.

## A. Decisions on record before December 2026

| What | Decided | Where it lives | Still stands? |
|---|---|---|---|
| Anonymous visitors see attendance counts, never attendee identities | 2026-11-11, with private dating | `supabase/migrations/20261201010000_private_dating.sql:263-285` (restrictive policy), `supabase/tests/dating-security.sql` ("anonymous attendee exposure", "anonymous counts broken"), `docs/product/2026-11-11-private-dating.md:41` | Yes. D-01 proposes an opt-in exception. |
| Each member chooses who sees their activity (only me / mutual connections and hosts / signed-in members); blocks hide both ways; hosts keep the roster | 2026-11-11 | same migration and tests | Yes |
| Event history is private by default; no full rosters, real-time positions or contact details published from participation | 2026-11-02 | `docs/product/2026-11-02-language-exchange-mvp.md:193-196` | Yes. D-04 narrows the owner's new request to fit. |
| Joining requires a public display name and username | 2026-11-23, `8ad04dad` (#158) | trigger in `supabase/migrations/20261208020200_event_participation_profiles.sql` | Yes |
| Never print "0 going"; hide counts under 3 and show past proof instead | 2026-07-09 | `lib/events/social-proof.ts:16-21`, `docs/superpowers/specs/2026-07-09-alive-homepage-design.md` | Yes. The event page does not use these helpers yet; it should. |
| No floating or sticky chrome on event routes: header, bottom nav, mini player and toasts sit in the page flow; the floating RSVP bar was removed | 2026-11-04, `c17a37ba` | `app/[locale]/events/[slug]/event-page.css`, `docs/events/practice-rehearsal.md` | Reopened by D-02 |
| Posters are shown whole (contain, not crop), with a height cap, and open full size on tap | 2026-01, `98052a15`, `a1e54aff`, `0d4f052f`, `4a015dc5` | `components/events/event-media-display.tsx` | Yes |
| The poster stays visible (not collapsed) | 2026-02-02, `08d01083` | — | Yes, and strengthened: the poster is first |
| Titles get their own panel, not text over the poster | `e9eb76fc` | — | Yes |
| One yellow primary action per screen | 2026-11-10, Fog Hour | `app/globals.css:533, 680-692` | Yes |
| AI imagery is disclosed; no placeholder or fact-art heroes; every event has a visible hero | 2026-08/09 | `AGENTS.md`, Activity Graph visual truth standard | Yes. Event heroes and series rows currently lack a visible label: fix with the redesign. |
| Photos from a previous edition may be borrowed only by series, pin or admin link | 2026-07-20, `2243ec7f` | — | Yes |
| Meet People details are for signed-in members only, opt-in, revocable; attendance is not dating context | 2026-10-02 | `docs/plans/2026-10-02-meet-people.md`, `people.privacyNotice` | Yes |
| The Event People section was unmounted as "not active enough to justify the extra step" | 2026-11-01, `cb714df3` | — | Reopened by D-08 |
| Twelve locales are a release requirement | standing | `AGENTS.md` | Yes |

## B. Decisions the December 2026 brief needs

### D-01 · What a signed-out stranger sees about who is going — **open**

The owner asked that strangers can "see and browse" who is going, with "a few intel", without becoming "creepy like Facebook". The database forbids identities for anonymous callers by a rule the owner shipped three weeks earlier.

| Option | What a stranger sees | Cost | Recommendation |
|---|---|---|---|
| **a. The room** | Count (when ≥ 3), the host with their hosting record, real photos of the last edition, what the event says about its crowd, an honest reason to join | None in the data layer. One UI condition removed, host card enriched. | **Ship this first.** It answers the stranger's question truthfully today. |
| **b. The room + opt-in public faces** | (a) plus up to a handful of first names and avatars of guests who chose "Show me on public guest lists" | New per-person consent (default off, asked at RSVP, revocable, auto-revoked by private profile, leaving the event, or any dating audience other than members); a new `SECURITY DEFINER` function returning first name and avatar only, no profile id or link; the security test, the dating doc and the privacy hint copy change in the same release | Worth doing second, once guests have photos. On the specimen 8 of 11 guests have no avatar, so it would add little today. |
| **c. Names for everyone** | The full guest list | Reverses the 2026-11-11 privacy contract for people who never agreed to it. Publishing existing guests' names is a new purpose; under Vietnam's Personal Data Protection Law (in force since 2026-01-01) that points to fresh, active consent from each person (orientation in `research/web-social-proof-privacy.md` section 4, not legal advice) | **Do not.** |

### D-02 · A pinned action bar on event pages — **open**

The redesign puts the poster first, which pushes the join action down. Either the action is pinned (one bar, the event's own, space reserved, never duplicating a visible action) or it stays in flow and reappears where conviction happens. Pinning reverses the 2026-11-04 decision, whose reasons were that the floating bar duplicated the in-page card and floating chrome covered tasks. The proposed bar is the page's only pinned element and replaces, rather than duplicates, the in-page action. **Recommendation: allow exactly one pinned action bar on the event page itself; keep the no-floating rule for app chrome and for the host, arrival and play sub-routes.** If approved, update `event-page.css` and `docs/events/practice-rehearsal.md` in the same change.

### D-03 · Show the going count to signed-out visitors on the event page — **recommended**

Allowed by policy, already shown on the homepage card for the same event, already present in the signed-out page payload. The gate dates from January 2026 and was cosmetic ("hide 0 going"). Use `shouldShowGoingCount` and past proof from `lib/events/social-proof.ts`.

### D-04 · "Which other events they went to" — **open**

Not available today in any form; profile pages list events a person hosted, never attended. Recommended shape, members only and per person's settings: "you were both at …" and a count. Never a list for strangers, never upcoming events. Needs a new function that passes every row through `can_view_activity`.

### D-05 · Joining in place — **open**

One sheet on the event page instead of four screens: what joining means, the sign-in methods that work in the visitor's browser (email inside Zalo; Google outside in-app browsers), the required display name, and the RSVP completed automatically afterwards. Requires changes to the sign-in round trip (hold the intent without depending on a cookie that is lost when the visitor leaves Zalo; prefer a typed code over an emailed link). Scope and method are the owner's call.

### D-06 · Seeded attendance ("Ghost Boost") and public counts — **open**

`supabase/migrations/20260926_001_ghost_boost.sql` and `app/api/cron/ghost-boost/route.ts` implement seeded profiles that RSVP to quiet events. Whether the switch is on in production was not verified. Any per-person display and any new aggregate must exclude `is_ghost` profiles. Whether counts shown to strangers may include them is a truth question for the owner; the standing rule in this repo is truth over polish, and the at-least-3 rule plus past proof already solves the "looks dead" problem honestly. **Recommendation: seeded profiles never count toward numbers shown on the event page.**

### D-07 · Section tabs above an invitation — **open**

On the event page, replace the 102px header-plus-tabs with a slim signature row; section navigation moves to a menu and stays at the end of the page. This is a site-chrome decision that starts on this page. Note that a stranger's first view currently includes a "DATING" tab above a community bonfire.

### D-08 · Meet People at this event — **open**

The consented, per-event profile share exists (`components/people/event-people.tsx`, `event_people`) and is unmounted. The redesign's natural home for "what's on their profile" is the guest list of a going guest. Remount it there, or leave it unmounted with a reason.

### D-09 · Price as a visible fact — **recommended**

`price_type` and `ticket_tiers` exist and reach only structured data. Show "Free" or the price beside when and where.

### D-10 · Restore what `e7e2856d` removed without a stated reason — **recommended**

Tap-to-copy address, the link from the venue name to the venue page, calendar export for signed-out visitors (it is client-side and needs no account), and an obvious "See all photos" control.

### D-11 · The single-sign-on probe reloads the page — **recommended**

`components/deovia/AccountBridge.tsx` replaces the page about three seconds after a first signed-out visit unless the visitor has tapped. On the page whose job is to be understood in three seconds, defer the probe until the visitor acts, or skip it on event routes for visitors arriving from a shared link.

### D-12 · The share card — **recommended**

The 1200×630 card crops the 4:5 poster and prints the title and date over the poster's own date line. Rework it with the redesign so the Zalo preview and the first screen are the same picture. Front-load the page `<title>` (Zalo shows about 30 characters of it and no address bar): "Bonfire Night · Tonight 6 PM" says more than the full title truncated.

### D-13 · Address disclosure is the host's choice — **open**

The specimen's poster says "DM to reserve and get the address" while the page prints the address to everyone. The secret-address feature exists. Make the choice explicit in the event form, and never let the page contradict the poster silently.

### D-14 · Which direction — **decided 2026-12-05 (Yan): Quiet**

After the six directions, the owner asked to cut cognitive load further. `ritual-2026-12/directions/quiet.html` was built from Poster First with everything said once: poster, one fact line, one people line, one action, four answer rows that open on tap. Owner: "I love this. Ship fast." Prototype it behind a switch. Original entry follows.

Six directions were designed in the December 2026 ritual (gallery and scores: `ritual-2026-12/README.md`). Recommendation: A (Poster First) with grafts from F, C, E and B. The owner picks one (and any grafts). Record the choice here with the date, then run the Prototype Ritual.

## C. How to add a decision

Add a numbered entry under B with the question, the options, the cost, a recommendation and the status. When the owner decides, write the date and the answer in the entry and move standing rules into the page contract. Do not delete old entries; mark them superseded and link the new one.

### 2026-12-28 · Event attribution (decided by owner)

Keep the existing page order. F72 keeps verified hosts, confirmed creators and
confirmed hosting venues. The owner retired the F79 group promotion and invite.
Its replacement in the credits area is the system curator with claim, correction
and removal actions when no host is established. F74 still requires a real
organizer. F75–78 retain their venue and public evidence roles. No change to
guest privacy, joining, media, calendar or navigation.
