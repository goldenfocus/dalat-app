# People and privacy on the event page: what "who else is going" can truthfully show

Research for the dalat.app event page redesign. Repo `the repo root` at commit `5a062609` (2026-11-30), read-only. Live pages fetched signed out on 2026-12-01 22:34 UTC (05:34 on Dec 2 in Đà Lạt). No Supabase access: everything below comes from code, migrations, checked-in docs, the owner's screenshots and the public site. Anything I could not confirm is listed under "Unverified" at the end.

Paths are relative to the repo root unless they start with `/`.

---

## 0. The ten things a designer must know

1. **The database forbids showing attendee identities to signed-out visitors.** A restrictive row policy returns zero RSVP rows when nobody is signed in (`supabase/migrations/20261201010000_private_dating.sql:263-285`), a SQL security test asserts it (`supabase/tests/dating-security.sql:38`, message `'anonymous attendee exposure'`, run by `scripts/test-dating-sql.sh`), and the product doc states the rule in one line: "Anonymous callers see counts, not identities." (`docs/product/2026-11-11-private-dating.md:41`). The "Sign in to see who's attending" link is the visible end of that rule.
2. **Counts are explicitly allowed for signed-out visitors, and the detail page hides them anyway.** `get_event_counts` is granted to `anon` (`supabase/migrations/20261201020000_activity_privacy_functions.sql:368`) and the same test requires it to work (`dating-security.sql:39`, `'anonymous counts broken'`). The live signed-out **homepage** prints "11 going" on this very event's card. The event detail page hides the number behind `isLoggedIn` (`app/[locale]/events/[slug]/page.tsx:1385-1409`). A stranger who lands on the event from Zalo sees less than one who lands on the homepage.
3. **The count gate is a cosmetic fix from January 2026, not a privacy decision.** It was added on 2026-01-13 to stop imported Facebook events from showing "0 going" (commit `641d6c0a`). The homepage solved the same problem in July with a threshold: hide counts below 3 (`lib/events/social-proof.ts:17`).
4. **The number is already in the signed-out HTML.** The live signed-out event page carries `"goingSpots":11` in its payload, and the signed-out homepage carries `going_count 11, going_spots 11, waitlist_count 0, interested_count 1` for this event. Showing "11 going" to a stranger needs no backend work and reveals nothing new.
5. **There is no "events this person attended" feature anywhere.** Profile pages list events a person *hosted* (`get_profile_events`, `supabase/migrations/20260928_001_get_profile_events.sql`), never events they went to. "Which other party they went to" is new backend work, and an existing doc says to keep that history private by default (`docs/product/2026-11-02-language-exchange-mvp.md:193-196`).
6. **The profiles table is thin.** There is no hometown, no languages, no interests, no social links, no badges on `profiles`. Languages and interests live in a separate opt-in table (`people_profiles`) that only signed-in members can read.
7. **A signed-out face pile would be mostly empty circles.** In the owner's signed-in screenshot, 2 of the 11 people going have a real photo, 1 has the default flower avatar, and 8 have the generic placeholder icon.
8. **The count can be larger than the list.** Counts include plus-ones and people who hide their activity (dating members default to "only me"). A signed-in viewer can see "11 going" above fewer than 11 names. The design must tolerate that without implying who is hidden.
9. **A seeded-attendance mechanism exists in the codebase** (`supabase/migrations/20260926_001_ghost_boost.sql`, `app/api/cron/ghost-boost/route.ts`). When its switch is on, synthetic profiles RSVP to events with fewer than 3 real attendees and withdraw 3 hours before start. Whether it is on in production is unverified. Any per-attendee "intel" must exclude `is_ghost` profiles or it will present invented people as real.
10. **Signed-in pages over-fetch.** The attendee query is `select("*, profiles(*)")` (`page.tsx:532`) and hands whole rows to a client component, so by code inspection every signed-in viewer's page payload carries each attendee's full profile row (role, last-activity time, phone and chat handles if set) and operational RSVP columns (check-in, no-show, reminder timestamps). A redesign should define a minimal attendee projection.

---

## 1. How the page decides today

All line numbers are in `app/[locale]/events/[slug]/page.tsx` (2,015 lines).

| What | Where | Behaviour |
| --- | --- | --- |
| "Is this viewer signed in?" | `546-552` `getCurrentUserId` | `user && !user.is_anonymous ? user.id : null`. `isLoggedIn = !!currentUserId` at `1170`. |
| Counts | `387-395` `getEventCounts` → RPC `get_event_counts` | Runs for everyone. Returns `going_count`, `going_spots` (people plus their plus-ones), `waitlist_count`, `interested_count`. |
| Attendee rows | `527-544` `getAllRsvps` | `from("rsvps").select("*, profiles(*)")`, statuses going / waitlist / interested, oldest first. Runs for everyone; row security returns nothing to signed-out visitors. |
| Count line "11 going · 1 interested" | `1385-1409` | Comment in code: `{/* Spots - only show counts to logged-in users */}`. Signed out: renders nothing. The line links to `#attendees`. |
| RSVP button | `1418-1446` | Receives `goingSpots={counts?.going_spots ?? 0}` for everyone. This is why `"goingSpots":11` is in the signed-out HTML. |
| Add to calendar | `1468` | `!isPast && isLoggedIn` only. |
| Reconfirmation strip "0/11 confirmed" | `1849-1856` | `canManageEvent && !isPast`: creator, admin or event editor only. |
| The gate | `1859` | Signed out: a plain underlined link, `t("signInToSeeAttendees")` → `/auth/login?next=/events/<slug>#attendees`. |
| Attendee list | `1860-1865` | `isLoggedIn && <AttendeeList …>`. `followedUserIds` is **not** passed. |
| Comments | `1880` | `isLoggedIn \|\| isPast`. |
| Organizer card | `1895-1941` | Public. Hidden only when no real name resolves (`publicEventName`). |
| Hosting community chip | `1946-1958` | Public when set. Join button only when signed in and not a member. |

`components/events/attendee-list.tsx` (122 lines, `"use client"`):

- Each person is a pill: avatar (extra small), name truncated to 100px, `+N` when they bring plus-ones (`53-55`).
- Name is `publicEventName(display_name) ?? publicEventName(username)`, falling back to the string "Community member" (`30`, `51`; `messages/en.json` key `people.emptyName`).
- Every pill links to `/<username or user id>` (`35`), the person's public profile.
- Heading: "Who's going ({count})" or "Who went ({count})" using `attendees.length`, the number of *visible* rows (`78`).
- Waitlist and Interested render as dashed, dimmed pills under divider labels (`86-118`).
- It can sort and highlight people the viewer follows (`65-72`, `39-40`), but the page never passes `followedUserIds`, so this never happens.

`components/events/friends-attending.tsx` (74 lines): an avatar stack plus "{name} + N others you follow". It has a `compact` and an `expanded` variant. The comment says expanded is "for event detail pages" (`14`), but no file uses `variant="expanded"`. It is only used on cards (`components/events/event-card.tsx:340-347`), fed by the RPC `get_friends_attending_batch` from two homepage sections (`components/home/for-you-section.tsx:81`, `components/home/your-events-section.tsx:144`).

`components/people/event-people.tsx` ("Meet people at this event") exists and is tested but is **not mounted** on the event page. The plan doc records the decision: "As of November 1, 2026, event pages no longer display the Meet People sharing control or event People section." (`docs/plans/2026-10-02-meet-people.md:11`).

### 1.1 Statuses and the ways someone ends up "going"

| Thing | How it works | Counted in "11 going"? | Named in the list? |
| --- | --- | --- | --- |
| **Going** | `rsvps.status = 'going'`, with optional `plus_ones`. Needs an account with a real display name and username (section 5.4). | Yes. Spots = person + plus-ones. | Yes, to members. |
| **Interested** | `rsvps.status = 'interested'`. "Interested users don't count toward capacity but receive reminders" (`supabase/migrations/20260111_001_interested_status.sql:2`). Plus-ones forced to 0. | Separately, as `interested_count`. | Yes, dashed pill. |
| **Waitlist** | `rsvps.status = 'waitlist'` when a capacity event is full; first-in, first-out promotion. | Separately. | Yes, dashed pill. The viewer's own position is computed at `page.tsx:456-476`. |
| **Cancelled** | `rsvps.status = 'cancelled'`. | No. | No. |
| **Host** | The creator is auto-RSVP'd as going (spec `2026-07-09-alive-homepage-design.md` section 1.4). | Yes. | Yes, first in the list (oldest RSVP). |
| **Reconfirmation** | `rsvps.confirmed_at`, set when a guest answers the 24-hour "still coming?" prompt (`20241229_001_rsvp_confirmation.sql`). Host and admin see "0/11 confirmed" and a dashboard at `/events/<slug>/reconfirmation`. | No effect on the count. | Host surfaces only. |
| **Signed-out visitor taps the button** | There is no guest RSVP. The single button reads "Sign in to join"; `startSignupIntent({kind:'event', slug})` carries the intent through sign-up and the RSVP completes afterwards (`components/events/rsvp-button.tsx`, `complete_signup_intent`). Test: `components/events/guest-join.test.tsx`. | Only after the account exists. | Same. |
| **Email invitation answered without an account** | `/api/invite/[token]/rsvp` records the answer on `event_invitations.rsvp_status`. An `rsvps` row is written only when the invitation is claimed by an account (`route.ts:83-112`). | **No**, until claimed. | No. |
| **Walk-in at the door** | `event_arrival_participants` with a nickname and a token, no account needed (`docs/events/arrival.md`). | **No.** Separate table. | Staff desk only. |
| **Staff checks in an existing account** | Creates the RSVP and the check-in together. | Yes. | Yes. |

So the public number undercounts real attendance in three ways (unclaimed email answers, walk-ins, people who simply turn up) and the design should present it as "going on dalat.app", not as a headcount.

---

## 2. When and why the gate was added

Three commits touched the gate, for three different reasons. `git log -S"signInToSeeAttendees"` finds all of them. Dates below are commit dates; migration filename dates are ordering keys and often differ from the day the work was done.

| Date | Commit | What changed | Stated reason |
| --- | --- | --- | --- |
| 2025-12-25 | `c8ca6888` "feat: make events and attendees publicly viewable" (`supabase/migrations/20241226_001_public_rsvps.sql`) | RSVP rows made readable by everyone, one day after the project started. | Migration comment: "Make RSVPs publicly readable (for event attendee lists). Anyone can see who's going". |
| 2026-01-13 | `641d6c0a` "feat: improve FB import + hide attendee counts for guests" | The count line became signed-in only. Signed-out visitors got the text "Sign in to see who's attending" in its place. The attendee list itself stayed public. | Commit body: `Hide "0 going" from guests - show "Sign in to see who's attending" instead`. Cosmetic: imported events looked dead. |
| 2026-09-12 | `6df93445`, `supabase/migrations/20260912004_profile_privacy.sql` | `is_private` profiles introduced. | Line 12: "Names/avatars remain on public RSVP rows; private biographies never do." Doc: "Preserve current public RSVP identity. No anonymous-RSVP setting" (`docs/product/2026-09-12-community-foundation.md:3`). |
| 2026-10-27 | `e7e2856d` "feat(events): simplify guest invitations and reveal actions progressively" | Attendee list wrapped in `isLoggedIn`. The signed-out text line was removed, so signed-out visitors saw nothing about attendance. | No commit body. The title frames it as progressive reveal. |
| 2026-11-11 | `7fbc715b` "fix(privacy): use aggregate RPCs for public attendance counts", then `e8452fce` "feat(dating): launch private member matching and messaging" | The restrictive row policy on `rsvps`. The "Sign in to see who's attending" link added back at `#attendees` (one line in the dating commit). Counts moved to aggregate RPCs so they no longer need row access. | Migration comment `private_dating.sql:263-264`: "Future activity audience is independent from dating visibility. An anonymous visitor never gets attendee identities, including for non-dating members." |
| 2026-11-23 | `8ad04dad` "Require public profiles for event participation (#158)" | Nobody can RSVP, mark interested, subscribe to a series or publish an event without a real display name and username. | See section 5.4. |

Reading: the *count* gate is a leftover from January and has been superseded by the "hide below 3" rule (commit `9c15bbda`, 2026-07-09, "social-proof helpers — cover fallback, hidden low counts, past-proof"). The *identity* gate is a deliberate, tested privacy contract from November 11, three weeks old, made by the owner as part of the dating release. For the first ten months of the app's life attendee lists were fully public; the brief asks to revisit a decision the owner made three weeks ago, so it should be put to him as a decision, not treated as a bug.

---

## 3. Data availability table

"Anonymous" means signed out. "Signed-in" means any member who is not the host. "Safe" is my recommendation for a signed-out preview, grounded in the flags cited.

### 3.1 About the event's crowd

| Datum | Exists? Where | Anonymous today | Signed-in today | What governs it | Safe to show signed out? |
| --- | --- | --- | --- | --- | --- |
| Going count (people) | `get_event_counts.going_count` | In the page payload, **not rendered** on the detail page. Rendered on homepage cards when ≥ 3 (live: "11 going" on this event's card). | Rendered ("11 going"). | RPC granted to `anon`; event must be visible (`dating_private.event_visible`). | **Yes.** Explicitly allowed. Apply the existing ≥ 3 rule. |
| Going spots (people + plus-ones) | `get_event_counts.going_spots` | Same as above. This is the number the UI prints. | Rendered. | Same. | Yes. Say "going", not "people", when plus-ones are included. |
| Interested count | `get_event_counts.interested_count` | In homepage payload, not rendered on detail page. | Rendered ("· 1 interested"). | Same. | Yes. |
| Waitlist count | `get_event_counts.waitlist_count` | Not rendered. | Rendered when > 0. | Same. | Yes (it is scarcity information, not identity). |
| Capacity / spots left | `events.capacity` | Public. In schema.org as `remainingAttendeeCapacity` when capacity is set (`lib/structured-data.tsx:274-278`). | Public. | None. | Yes. Specimen has no capacity. |
| "N went last time" | `events.last_occurrence_went`, nightly job `refresh_fallback_covers()` | Rendered on cards when ≥ 3 (`messages/en.json` `events.pastProofWent`). | Same. | Excludes no-shows and seed profiles by spec (`docs/superpowers/specs/2026-07-09-alive-homepage-design.md:51`). | Yes. Null for the specimen. |
| "N went" on a past event | `components/events/event-recap-card.tsx:57-60` | Rendered to everyone on past events. | Same. | Public recap card. | Yes. |
| Attendee names | `rsvps` ⨝ `profiles.display_name / username` | **No.** Zero rows from the database. | Yes, as pills. Hidden per person by dating audience and blocks. | `dating_rsvp_privacy` restrictive policy. | **No, not without a new consent flag and a changed contract.** See section 6. |
| Attendee avatars | `profiles.avatar_url` | No (no rows to join). The avatar *files* are public assets. | Yes. | Same policy. | No, same reason. A face is an identity. |
| Interested / waitlist names | `rsvps.status` | No. | Yes, dashed pills. | Same policy. | No. |
| Plus-one counts per person | `rsvps.plus_ones` | No. | Yes ("+1" on the pill). | Same policy. | Only inside the aggregate. |
| Plus-one guest names and emails | `plus_one_guests` | No. | No. RSVP owner, host and admin only (`20261002_001_restrict_plus_one_guests_select.sql`, titled "PII fix"). | Row policy. | **Never.** |
| People you follow who are going | RPC `get_friends_attending(p_user_id, p_event_id)` | No. Not granted to `anon`. | Available, but only wired on homepage cards. | Caller-bound; applies the activity predicate. | Not applicable (needs a viewer identity). |
| Meet People cards for this event | `event_people` + `people_profiles` | No. | Built, currently unmounted. | Per-event opt-in checkbox; requires a "going" RSVP; revoked on leaving. | No. Copy promises "signed-in members only". |
| Reconfirmed count | `rsvps.confirmed_at` | No. | Host and admin only. | Page-level check; RPC `get_reconfirmation_status`. | Aggregate only, and only if the host wants it. |
| Checked in / "here now" | `rsvps.checked_in_at`, `event_arrival_participants` | No. | Staff only (`/events/<slug>/host`, `/checkin`). | Service-role tables; staff authority. | **No.** "Do not publish … full rosters, real-time positions" (`docs/product/2026-11-02-language-exchange-mvp.md:195-196`). |
| No-show flags | `rsvps.no_show_at`, `rsvps.marked_no_show` | No. | Not displayed, but present in the over-fetched row. | None beyond row policy. | **Never.** |
| Walk-in guests without an account | `event_arrival_participants.nickname` (token-based) | No. | Staff only. | Table revoked from `anon` and `authenticated` (`20261121_001_event_arrival.sql:37`). | Never by name. |
| Email invitations | `event_invitations` (email, name, rsvp_status) | Not shown. | Host tools. | See hazard H7. | Never. |
| Questionnaire answers | `/events/<slug>/responses` | No. | Host only. | Page check. | Never. |

### 3.2 About one person

| Datum | Exists? Where | Anonymous today | Signed-in today | What governs it | Safe to show signed out? |
| --- | --- | --- | --- | --- | --- |
| Display name, username | `profiles` | Yes, on the profile page if you know the URL. | Yes. | Row policy `USING (true)` since day one (`20241224_001_initial_schema.sql:118-119`). | On the person's own profile page: yes (already public). **As "this person is going to event X": no.** The link between a person and an event is the protected fact. |
| Avatar | `profiles.avatar_url` | Yes on profile page. Shown even on a private profile's placeholder page. | Yes. | "Existing profile avatars remain public assets" (`private-dating.md:50`). | Same distinction as above. |
| Bio | `profiles.bio`, translated | Yes unless `is_private`. | Same. | `is_private` moves the bio to `private_profile_details` (owner-only). | On the profile page. |
| Follower / following counts | `profiles.follower_count`, `following_count` | Yes on profile page. | Yes. | None. | Low value, mildly status-anxious. Not recommended on an event page. |
| Member since | `profiles.created_at` | Column is readable; **not displayed anywhere**. | Same. | None. | Needs a product decision; it is a new disclosure in practice. |
| Events hosted (upcoming, past) | RPC `get_profile_events` | Yes on profile page. | Yes. | Granted to `anon`. Only published events the person created or whose organizer they own. | Yes, for the **host**. This is the strongest truthful "intel" available today. |
| Events attended | No feature. Derivable from `rsvps`. | No. | No. | Would fall under the activity predicate. | **No per person.** Aggregate only, with a threshold. See 4.1. |
| Moments posted | RPC `get_user_moments_grouped` | Yes on profile page and on moment pages (author name shown). | Yes. | Granted to `anon`. Does not check `is_private` (the profile *page* does). | Yes as authorship on public photos. Careful as "proof this person attended". |
| Public communities | RPC `get_user_public_tribes` | Yes on profile page, with role (leader / admin / member). | Yes. | Only listed public/request communities; honours `tribe_members.show_on_profile`. Granted to `anon`. | On profile page. On an event page only for the hosting community. |
| Experiences authored | `ExperienceList authorId` | Yes on profile page. | Yes. | Public content. | Yes. |
| Loyalty tier badge | `user_loyalty_status.current_tier` | No. | No. Row policy returns only your own row or an admin's view, so the badge on other people's profiles never renders. | `loyalty_status_select_own` / `_admin`. | No. There is no public badge today. |
| Meet People: intentions, interests, languages, "I can help with", "I'd love help with" | `people_profiles` | **No.** Section returns nothing without a viewer. | Yes if the person enabled it and is not private, ghost or blocked. | `people_profiles.enabled` (default off) + `can_view_people_profile()`. UI promise: "Meet People details are shared with signed-in members only." | **No.** That promise is on screen in 12 languages. |
| Languages spoken / learning, with levels | `event_language_profiles.preferences`, `language_exchange_preferences`, `event_arrival_participants.language_preferences` | No. | No. Owner only, or service role only. | Migration comment: "Never publish or translate this private profile through the public content/translation registry." (`20261124_002_private_event_language_profiles.sql:1-2`) | **Never per person.** |
| Interface language | `profiles.locale` | Readable column, not displayed. | Same. | None. | No. A UI setting is not "speaks". Showing it as a spoken language would be untrue. |
| Phone, Zalo, WhatsApp, Telegram | `profiles.phone / zalo / whatsapp / telegram` | Readable columns. Intended for rental listings only. | Same. | Column comments: "shown on rental listings" (`20261208010000_profile_public_contact.sql`). | **Never on an event page.** |
| Last active | `profiles.last_action_at` | Readable column, used only in admin. | Same. | None. | **Never.** This is the Facebook-style creepiness the brief rejects. |
| Role (admin, moderator…) | `profiles.role` | Readable column. | Same. | None. | No. |
| Ghost / seed status | `profiles.is_ghost`; `seed_profiles` (service role only) | `is_ghost` readable. Seed membership is not. | Same. | "Membership must NEVER be exposed on a public table." (`20260925_001_alive_homepage.sql:25`) | Use `is_ghost` to **exclude**, never to label. |
| Dating profile, likes, matches, age, gender | `dating_*` tables | No. | Only to mutually eligible members inside `/dating`. | All tables revoked from the Data API. | **Never.** Out of scope and a hard boundary. |
| Who follows whom | `user_follows` | Policy says public; migration marks the table "data-api-grant: none". | Via RPCs. | See Unverified. | No. |

### 3.3 About the host

| Datum | Anonymous today | Source |
| --- | --- | --- |
| Name, avatar, link to profile | Yes ("Organized by Ami") | `page.tsx:1895-1941` |
| Host's other events | Yes on `/ami`: upcoming and past | `get_profile_events` |
| Series cadence and next dates | Yes on `/series/bonfire-night-at-amis` | public page |
| Series subscriber count | Yes ("0 subscribers" for the specimen) | series page |
| Photos from the previous edition | Yes, 14, with the author's name on each | Moments pages |

---

## 4. Every profile field

`profiles` as built up across migrations. There are 21 columns.

| Column | Added in | Meaning | Displayed where |
| --- | --- | --- | --- |
| `id` | `20241224_001_initial_schema.sql:9` | Same as the auth user id. | URLs when no username. |
| `username` | initial; `NOT NULL` since `20261208020200_event_participation_profiles.sql:83` | Handle. Auto-assigned `dalat-` + 12 hex chars so it never exposes an email or phone (same file, lines 3, 27). | `@handle` on profile, pill fallback. |
| `display_name` | initial | Public name. | Everywhere. |
| `bio` | initial | Free text. | Profile page; People cards. |
| `avatar_url` | initial | Photo. | Everywhere. |
| `created_at`, `updated_at` | initial | Timestamps. | Not displayed. |
| `locale` | `20241228_001_user_locale.sql`, widened to 12 in `20260214_001` | Interface language. | Not displayed. |
| `role` | `20250111_001_user_roles.sql` | user … superadmin. | Admin only. |
| `bio_source_locale` | `20260211_001_content_translations.sql:44` | Language the bio was written in. | Translation badge. |
| `is_ghost` | `20260217_001_ghost_profiles.sql` | Auto-created from imported events, claimable; since `20261022001` also set on seed profiles. | "Ghost" badge and claim banner on profile. |
| `can_blog` | `20260309_001` | Permission. | No. |
| `last_action_at` | `20260625_001_user_activity_tracking.sql` | Last activity, 5-minute resolution. | Admin user list only. |
| `follower_count`, `following_count` | `20260722_001_user_follows.sql:21-22` | Maintained by trigger. | Profile page. |
| `is_private` | `20260912004_profile_privacy.sql` | "Hides profile page and biography. Name, avatar and participation in public events remain public." | Private placeholder page, noindex. |
| `discoverable` | `20261018_001_tribe_invitations.sql:33-34` | Opt-out of invite-by-name search for community leaders and event creators. Default true. | No user-facing toggle found. |
| `zalo`, `whatsapp`, `telegram`, `phone` | `20261208010000_profile_public_contact.sql` | Public contact for landlords and realtors. | Rental listings; settings form. |

Not on `profiles`, despite being natural guesses: hometown, nationality, languages, interests, social links, badges, verification mark, age, gender.

Related per-person tables:

| Table | Fields | Who can read |
| --- | --- | --- |
| `people_profiles` (`20261107_001_meet_people.sql:40-52`) | `enabled`, `intentions[]` (9 options: friendship, business, projects, creative, activities, community, language_exchange, events, families), `interests[]` (12: coffee, hiking, music, art, food, technology, wellness, sports, photography, gardening, books, travel), `languages[]` (the 12 site locales), `help_offered`, `help_wanted` (≤ 500 chars each) | Signed-in members, if enabled and the owner is not private, ghost or blocked. |
| `event_people` (same file, `166-171`) | `(event_id, user_id)`: "share my Meet People profile at this event" | Signed-in members who can see the person's People profile, while the person is still going. |
| `private_profile_details` | The bio of a private profile | Owner only. |
| `event_language_profiles`, `language_exchange_preferences` | Speaks / learning / levels | Owner only, or service role only. |
| `dating_profiles`, `dating_activity_privacy`, `dating_actions`, `dating_activity_blocks` | Dating | No Data API access at all. |
| `people_blocks` | Who blocked whom | The blocker only. |
| `tribe_members` | Role, status, `show_on_profile` | The member, fellow members, the creator. Public reads go through two explicit RPCs. |
| `user_loyalty_status` | Tier and points | Owner or admin. |

---

## 5. Row security, grants and the consent a user actually gave

### 5.1 `rsvps`

Two policies combine. A row is visible only if both agree.

- Permissive, `rsvps_select_public` (`20260912003_community_security.sql:185-186`): your own row, or any row whose event you can see. Comment: "Attendance remains public for public events, hidden when the event is hidden."
- Restrictive, `dating_rsvp_privacy` (`private_dating.sql:285`): `dating_private.can_view_activity(user_id, event_id)`.

`can_view_activity` (`private_dating.sql:272-284`), in order:

1. Nobody signed in → **false**.
2. It is you, or you are staff (superadmin, admin, moderator) → true.
3. You can edit this event, or you own its organizer → true. Hosts always keep their roster.
4. Either of you blocked the other (dating block, People block, or a "hide my activity from this person" entry) → false.
5. The person's audience setting is absent or `members` → true. This is everyone who never opened dating.
6. The person's audience is `matches` and you are a mutual match → true. Otherwise false.

Dating members start at `only_me` (`private_dating.sql:36`; doc line 37: "New dating members start with activity visible only to themselves and authorized event hosts").

Table grants (`20261106_001_least_privilege_data_api_grants.sql:262-265`): `anon` still has SELECT on `rsvps`; the restrictive policy is what returns zero rows. The same policy pattern covers `series_rsvps` and `event_people` (`private_dating.sql:286-288`).

### 5.2 Counts

`get_event_counts(uuid)` and `get_event_counts_batch(uuid[])` are `SECURITY DEFINER`, granted to `anon` and `authenticated` (`activity_privacy_functions.sql:335-387`). They return null or skip events the caller cannot see. They count **all** RSVP rows, including people whose activity is hidden: "Public aggregate count RPCs remain independent of hidden users; the UI no longer calculates public counts by downloading RSVP rows." (`private-dating.md:45-46`). They do not exclude seed profiles.

### 5.3 `profiles`

- Row policy: `profiles_select_public … USING (true)` (`initial_schema.sql:118-119`). No later migration narrows it.
- Table grant: `grant select on table public.profiles to anon` (`least_privilege…sql:238`). No column-level restriction exists in any migration.
- Result, by reading the migrations: every column in section 4 is readable by anyone holding the public API key. The "privacy" of `is_private` is implemented by moving the bio out of the row, not by hiding the row.

### 5.4 What a person agreed to when they RSVP'd

- Since #158 (`8ad04dad`, 2026-11-23) the database refuses a going / waitlist / interested RSVP, a series subscription, event creation or publication unless the account is non-anonymous and has a display name and username that are not blank and not "anonymous" (`event_participation_profiles.sql:89-106`, trigger `require_rsvp_profile` at `134-136`). The client mirrors it: `hasEventProfile` (`lib/auth/event-profile.ts:13-15`) routes people to `/onboarding/event-profile`.
- The onboarding form asks for a display name and username. I found **no sentence at RSVP time** telling the person where their name will appear.
- The only explicit statements are: profile settings, "Your profile page and bio will be private. Your name, avatar and participation in public events remain visible." (`messages/en.json` `profile.privacyHint`); Meet People, "Your name may still appear in the event's existing attendee list." (`people.eventAttendeeNotice`); dating, "Hosts retain their event roster. Public posts and photos can still identify you." (`dating.privacyHint`).
- So the consent basis for names in front of **signed-in members** is real but thin. There is no consent basis for names in front of the open web, and since November 11 the system has been telling users the opposite.

### 5.5 `scripts/check-data-api-grants.mjs`

A build ratchet. Every table created by a migration must carry an explicit `GRANT` or the opt-out comment `-- data-api-grant: none public.<table>` in the same file. Any table added for an attendee preview must pass it. The established pattern for controlled public reads is a named `SECURITY DEFINER` function, described in `20261015_001_tribe_public_visibility.sql:13-20`: "Exposure stays explicit and auditable in one place instead of being an emergent property of a policy predicate."

### 5.6 Other people-lists that *are* public today

Useful precedents for what the product already considers acceptable in front of strangers:

- **Community rosters.** `get_tribe_public_members(slug)` is granted to `anon` and returns name, username, avatar, role and join date for listed public/request communities (`20261015_001…sql:135`). Joining a public community is treated as public; RSVPing to an event is not.
- **Moment authors.** Every public photo shows who posted it.
- **Comment authors.** `get_comments` is granted to `anon` (`20260413_001_comments_system.sql:422`); the UI shows comments to signed-out visitors on past events only.
- **Hosts.** Always public.

### 5.6b What a stranger sees on a public profile page today

Route `app/[locale]/[slug]/page.tsx` → `profile-content.tsx`. Checked live on `/ami`, signed out.

- A "Join DaLat" button at the top for signed-out visitors (`profile-content.tsx:271`).
- Avatar (tap to enlarge), display name, `@username`, bio with its translation, follower and following counts (`282-321`). A Follow button appears only for signed-in viewers (`330-338`).
- "Upcoming Events" and "Past Events": events this person **hosts**, never events they attend (`36-55`, `346-450`).
- Experiences they wrote, public communities with their role, and their Moments timeline (`453-465`).
- The Meet People section returns nothing without a signed-in viewer (`components/people/people-profile-section.tsx:35`).
- Public profile pages are **indexable**: live `/ami` sends `<meta name="robots" content="index, follow">`. Private profiles send noindex and show only the avatar and "This profile is private" (`profile-content.tsx:237-243`; `[slug]/page.tsx:208-222`). `/people` sends `noindex, nofollow`.

Consequence: anything added to the profile page, such as an attended-events list, becomes searchable on the open web unless it is rendered for signed-in viewers only.

### 5.7 Search

`c7a0f89` "search Dalat across public content and discoverable people" (2026-11-21). Public content search runs for everyone. People search (`lib/search/dalat-server.ts:35-52`) returns nothing without a signed-in viewer and sets `signin: true` when the scope is People; for members it only returns people with an enabled Meet People profile. "Discoverable" in that commit title means the Meet People opt-in, not the `profiles.discoverable` column. The plan doc is explicit that the column "is not consent to join People" (`meet-people.md:17`). `/people` is noindex.

### 5.8 Privacy and consent settings a user has today

| Setting | Where the user sets it | Default | Effect |
| --- | --- | --- | --- |
| Make my profile private (`profiles.is_private`) | Settings → Profile | Off | Hides profile page and bio, noindex. Name, avatar and attendance stay visible to members. Disables dating and People. |
| Meet People on/off (`people_profiles.enabled`) | `/people/edit` | Off | Shows intentions, interests, languages and help text to signed-in members. |
| Share Meet People at this event (`event_people`) | Checkbox on the event page | Off | Per event; UI currently unmounted. |
| Who can see your activities (`dating_activity_privacy.audience`) | `/dating` settings; only exists for people who created a dating profile | `only_me` | `only_me` / "Mutual connections and event hosts" / "Signed-in members". Controls the attendee list for that person. |
| Also hide my activities from this person | On passing someone in dating | On | Per-person hide. |
| Block | People or dating | — | Hides activity both ways. |
| `tribe_members.show_on_profile` | No UI found; read by one API route | True | Hides a community from your profile. |
| `profiles.discoverable` | No UI found | True | Removes you from invite-by-name search. |

There is no "show me on public attendee lists" setting and no "RSVP anonymously" setting. The second was explicitly ruled out in September (`community-foundation.md:3`).

---

## 6. Per-attendee "intel": what can be derived, from where, at what cost

"New backend" means a new database function at minimum. Because signed-out callers get zero RSVP rows, **every** signed-out item below that depends on who is going needs a `SECURITY DEFINER` function with its own explicit rules.

### 6.1 The requested items

| Intel | Source and query | Exists today? | Truthfulness notes | Verdict |
| --- | --- | --- | --- | --- |
| **Events attended count** | `count(*)` over `rsvps` joined to `events` where `status = 'going'`, event published and ended, `no_show_at IS NULL`. | No. New function. | An RSVP is a promise, not attendance. `checked_in_at` is only set where the host used check-in. Honest label: "RSVP'd to N events here", or count only checked-in rows and accept small numbers. Must skip events the viewer cannot see and people whose audience hides them. | Signed-in only, per person. Never signed out per person. |
| **Been to this series before** | Same, restricted to `events.series_id = this.series_id AND starts_at < this.starts_at`; should also follow `events.linked_past_event_id`, because the specimen's previous edition is linked that way. | No. New function. | For the specimen the answer is nearly empty: the Nov 28 edition has 1 RSVP in the app. | Best used as an **aggregate**: "N of tonight's guests came last time", shown only when N ≥ 3. |
| **Moments shared** | `get_user_moments_grouped(p_user_id, …)` exists and is public; a plain count would be a small new function or a column. | Partly. | Public and user-authored, so low risk. Does not check `is_private`; an intel card must add that check to match the profile page. | Fine for members. For signed-out, only as authorship on photos already shown. |
| **Languages** | Three sources. (a) `people_profiles.languages`: opt-in, members only. (b) `event_language_profiles`: private by written rule. (c) `profiles.locale`: a UI preference. | (a) exists. | Only (a) is both truthful and consented, and only for members. A signed-out aggregate ("English · Tiếng Việt spoken tonight") is possible from (a) for attendees who enabled People, but needs a new function and new consent wording, since the current promise is "signed-in members only". | Members: yes, from (a). Signed out: describe the *event's* languages from the host's own description instead. The specimen says "Vietnamese–English language games"; that is truthful and free. |
| **Member since** | `profiles.created_at`. | Column exists, never shown. | Accurate. Not sensitive on its own, but new. | Acceptable for members on a profile card ("Joined Nov 2026"). Low value signed out. |
| **Mutual friends** | "People you follow who are going": `get_friends_attending(viewer, event)` returns `{friends:[{id, display_name, username, avatar_url}], total}`. "You follow each other": `get_follow_status(user)` per person, or a new batch function. | First: yes, unwired on this page. Second: per-person only. | Follows are one-directional; say "people you follow", not "friends", unless mutual. | Members: wire it up; no backend change. Meaningless signed out. |
| **Communities** | `get_user_public_tribes(user)` per person (public). "N guests are members of the hosting community" needs a new function. | Per person: yes. | Already filtered to listed public communities and `show_on_profile`. One call per attendee is 11 calls for the specimen; batch it. | Members: yes. Signed out: only the hosting community chip, already public. |

### 6.2 Other cheap, truthful signals

| Intel | Source | Cost | Verdict |
| --- | --- | --- | --- |
| "Hosted by someone who has run events before" | `get_profile_events` (public). Specimen: Ami's profile lists 1 upcoming and 3 past. The function collapses a recurring series to one row and caps the lists (6 upcoming, 5 past), so it gives "at least N", not an exact total. An exact "Nth event" needs a small new count. | None for the list. | **Use signed out.** The host is the one person a stranger is entitled to know. |
| "N going · M interested" | Already in the payload. | None. Remove one condition. | **Use signed out**, with the ≥ 3 rule. |
| Real photos of the last edition's crowd | Promo gallery and linked Moments (14 photos for the specimen). | None. | **Use signed out.** This is the honest answer to "who goes to this?" today. People in photos are not named. |
| "Weekly since …" / next dates | Series row and its events. | None. | Use signed out. |
| How many people have a photo | Derivable from the attendee rows. | — | Design constraint, not a feature: 3 of 11 in the specimen. |
| Who brings guests | `rsvps.plus_ones`. | Exists for members ("+1"). | Keep. |
| Meet People card on tap | `getPeopleProfile(userId, locale)` (`lib/people/server.ts:164-181`). | Exists, members only. | Members: this is the richest consented intel in the app and it is currently one page away from the attendee pill. |
| First-timer / regular labels | Derived from 6.1. | New. | Members only, and only as a positive label ("Regular"), never "first time" on a named person. |

### 6.3 Signals that exist and must stay off the page

Last active time; phone and chat handles; role; check-in status and time; no-show marks; RSVP timestamp per person ("joined 2 hours ago" lets someone track another person's evening); reconfirmation per person; anything from dating, including whether a person has a dating profile, which the list would leak if hidden people were marked as hidden; ghost or seed status as a label; plus-one guest names; interface language presented as a spoken language.

---

## 7. Privacy red lines already written down

Each is quoted from the repo. A design that crosses one needs the owner's explicit decision and a matching change to the source cited.

1. **No attendee identities for signed-out visitors.** "An anonymous visitor never gets attendee identities, including for non-dating members." (`private_dating.sql:263-264`) · "Anonymous callers see counts, not identities." (`private-dating.md:41`) · test `'anonymous attendee exposure'` (`dating-security.sql:38`).
2. **Counts must keep working signed out.** Test `'anonymous counts broken'` (`dating-security.sql:39`).
3. **A person's activity audience wins.** Default for dating members is only-me; friend and feed functions obey the same rule (`dating-security.sql:45-46`, `'default activity not private'`, `'friend RPC leaked private attendance'`).
4. **Hosts always keep the roster.** Test `'host roster broken'` (`dating-security.sql:60`). "Hosts retain their event roster." (`dating.privacyHint`).
5. **Never reveal that someone uses dating, or their dating privacy state.** "the public RPC list cannot be used to query another account's privacy status. Never expose that schema" (`private-dating.md:33-35`). "No romantic badges or interest states in ordinary attendee lists." (`meet-people.md:79`). "Event attendance is not automatically dating context. Reusing attendance for dating requires separate consent." (`meet-people.md:80`). There are no "public dating badges … or fake counts" (`private-dating.md:27`).
6. **Meet People details are for signed-in members.** "Meet People details are shared with signed-in members only." (`people.privacyNotice`). "Private data is not globally cached or placed in SEO metadata. Discovery pages are noindex" (`meet-people.md:55`). Code: "React cache is request-scoped. No shared ISR cache may hold People data." (`lib/people/server.ts:22`).
7. **Leaving revokes.** "Leaving attendance or withdrawing profile visibility revokes event-specific introduction consent. Rejoining later never silently restores that consent." (`meet_people.sql:310-311`).
8. **Three permissions never collapse.** "eligibility allows discovery; mutual interest allows contact; agreement on a specific plan allows a meeting. None implies the next." (`meet-people.md:7`). "Existing follows are not connections." (`meet-people.md:67`). Contact details "require deliberate sharing after acceptance" (same line).
9. **Private profiles.** Bio and profile page hidden, noindex; "Name, avatar and participation in public events remain public" to members (`20260912004…sql:42`). People and dating switch off automatically (`meet_people.sql:328-337`, `private_dating.sql:289-296`).
10. **Language preferences are private.** "Never publish or translate this private profile" (`20261124_002…sql:1-2`).
11. **Event history is private by default.** "Event history should eventually link date/venue, actual attendance, partners and activities. Keep it private by default. … Do not publish contact information, full rosters, real-time positions or recordings from event participation alone." (`language-exchange-mvp.md:193-196`).
12. **Plus-one guests are personal data.** `20261002_001_restrict_plus_one_guests_select.sql` ("PII fix").
13. **No handle derived from private data.** "A default handle must not expose an email address, phone number or provider ID." (`event_participation_profiles.sql:3`).
14. **Seed membership is never exposed, and history numbers exclude it.** `20260925_001_alive_homepage.sql:22-25`; spec lines 51 and 96-97.
15. **Never print "0 going".** Counts below 3 are hidden and replaced with past proof (`social-proof.ts:16-21`; spec section 1.3).
16. **Secret addresses and meeting links unlock on "going".** `event_private_details` policy (`20260930_001_secret_address.sql:40-55`); `page.tsx:1364-1380`.
17. **Private text never enters public translation storage** (`AGENTS.md`, "Keep private drafts and private profiles out of public translation storage"), and all new UI copy needs the 12 locales.
18. **Publicly posted material stays public.** "Publicly authored events, existing public posts, photos, screenshots and other accounts can still identify someone. This release does not claim to retract those." (`private-dating.md:48-49`). The photo gallery is therefore legitimate signed-out social proof.

---

## 8. Recommended tiered visibility model

Built from flags that exist. New pieces are marked **NEW**. The model answers "who else is going?" at every tier without crossing section 7.

### Tier 0 · Anonymous (the stranger from Zalo)

Goal: enough to feel the crowd and trust the host in three seconds. No named attendee.

Available today, no backend work:

- **The number.** "11 going · 1 interested". Rule: show when `going_spots ≥ 3` (existing `MIN_VISIBLE_GOING`); below that, show past proof or nothing.
- **The host as a person.** Avatar, name, her earlier events by name (three are listed on `/ami`), link to `/ami`.
- **The real crowd, in photos.** Last edition's gallery (14 photos). This is the truthful face pile.
- **Scarcity, when real.** Capacity and spots left; waitlist count.
- **The hosting community**, when the event has one.
- **A neutral crowd mark.** If a visual token per attendee is wanted, use identical anonymous marks sized to the count. No initials, no avatars: both are derived from identity.
- **An honest reason to sign in.** "Sign in to see who's going" becomes an offer attached to the number rather than a bare link at the bottom.

Possible with **NEW** backend, still without naming anyone:

- **Crowd facts as aggregates** from one `SECURITY DEFINER` function, e.g. "4 came to the last Bonfire Night", "6 are part of <community>", "3 bringing a friend". Rules for the function: published and visible event only; exclude `is_ghost` profiles; never return a fact whose count is below 3 (it would point at a person); return counts and labels only, no ids. Cacheable like the counts are (30 s today, `lib/cache/server-cache.ts:228-243`).

Requires the owner's decision, a migration and a changed contract:

- **Opt-in public faces.** **NEW** per-person consent ("Show me on public guest lists"), default off, stated at RSVP time, revocable, and revoked automatically by `is_private`, by leaving the event, and by any dating audience other than `members`. Served by a **NEW** function returning at most a handful of `{first name, avatar}` with no profile id and no link for signed-out visitors. This reverses red line 1 for consenting people only, so `dating-security.sql:38`, `private-dating.md:41` and the `dating.privacyHint` copy must change in the same release. It also does little for the specimen: 8 of 11 have no photo.

I recommend shipping Tier 0 without opt-in faces first. The number, the host and the photos already answer the stranger's question, and they are all truthful today.

### Tier 1 · Signed-in member

Everything in Tier 0, plus what exists:

- Names and avatars of everyone whose audience allows it, as today. Waitlist and Interested as separate groups.
- Tap a person → a compact card instead of a full page jump. Contents by consent: name, avatar, bio and public communities (public profile fields); Meet People intentions, interests, languages and help text if the person enabled it; "also going to …" only for upcoming events the viewer can already see and the person's audience allows.
- **People you follow, first and highlighted.** `get_friends_attending` and the `followedUserIds` prop exist; only the wiring is missing.
- Handle the gap honestly: when the count exceeds visible names, say "11 going" above the names and do not add "+2 hidden". The number already tells the truth; a label would turn privacy into a signal.

**NEW**, members only: per-person "RSVP'd to N events" and "been to this series", each passed through `can_view_activity` per row.

### Tier 2 · Attendee (viewer is going)

Everything in Tier 1, plus what exists: secret address and meeting link, arrival and check-in, drink preorder, posting rights where the host limits moments to guests.

Worth restoring here: the per-event Meet People share ("Share my Meet People profile here"). It is built, consented, revocable and reciprocal in spirit. Putting it behind "going" keeps the event page clean for strangers and gives guests a reason to fill in a profile. This is the natural home for "what's on their profile".

### Tier 3 · Friend (viewer follows the person, or they follow each other)

Exists: friend activity feed, friends-going line on cards. On the event page: highlight and sort first; "[guest] and 2 others you follow are going" directly under the number.

Follows are one-directional and public-ish, so do not unlock anything private on a one-way follow. If a "friends" unlock is ever wanted, require `is_mutual` from `get_follow_status`. Blocks always win.

### Tier 4 · Host, co-host, event staff, site staff

Exists: the full roster regardless of audience settings; reconfirmation status ("0/11 confirmed"); check-in and no-show; questionnaire responses; plus-one guest names; invite and "add who was there" tools; arrival desk search. Keep all of it on host surfaces. None of it should appear in a shared layout slot where a guest's page could inherit it.

### Rules that apply at every tier

- Exclude `is_ghost` profiles from any named or per-person display, and from any **NEW** aggregate.
- Signed-in people data is per-viewer: render it dynamically, never from a shared cache.
- One minimal attendee shape for the client: `{ id, username, display_name, avatar_url, status, plus_ones }`, plus booleans the server computed (`followed`, `has_people_profile`). Nothing else leaves the server.
- Past events keep the same tiers; the label becomes "went".

---

## 9. Real numbers for the specimen

Event `bonfire-night-at-amis-20261202`, id `7add9f01-5619-45c5-8517-de5a1a5914c9`.

| Fact | Value | Source |
| --- | --- | --- |
| Going (people) | **11** | Signed-out homepage payload: `"going_count":11` (`[session capture, not kept] live/home.html`, captured 2026-12-01 22:13 UTC). |
| Going (spots) | **11**, so nobody is bringing a plus-one | Same payload `"going_spots":11`; signed-out event page payload `"goingSpots":11` (re-fetched 22:34 UTC). |
| Interested | **1** | Same payload `"interested_count":1`; owner's screenshot "11 going · 1 interested". |
| Waitlist | 0 | Same payload. |
| Capacity | none | `"capacity":null`. The poster says "Limited spots"; the app has no limit set. |
| Visible to the owner signed in | 11 names: the host and ten guests (names withheld). Interested: [guest]. | Screenshot `[owner screenshot 8]`. The owner is an admin, so nobody is hidden from this view: count and list match. |
| Avatars among the 11 going | 2 photos (the owner's account, [guest]), 1 default flower (Ami), **8 generic placeholders** | Same screenshot. |
| The host is counted | Ami is first in the list | Creators are auto-RSVP'd (spec section 1.4). "11 going" is 10 guests plus the host. |
| Reconfirmed | 0 of 11 | Screenshot `[owner screenshot 7]`. Host/admin view only. |
| Signed-out view of all of the above | Nothing. One link: "Sign in to see who's attending". No number. | Live fetch; screenshot `[owner screenshot 3]`. |
| Previous edition (`bonfire-night-20261128`) | **1** RSVP in the app (`"wentCount":1`), **14** moments | Live signed-out fetch of that page. |
| "N went last time" for tonight | null: not available | Homepage payload `"last_occurrence_went":null`. |
| Who posted the 14 photos | One account, the app owner's (`username "yan"`, 14 of 14) | Live signed-out Moments page payload. |
| Series subscribers | 0 | Live `/series/bonfire-night-at-amis`. |
| Host profile `/ami` | 0 followers, 0 following; 1 upcoming event; 3 past: "Bonfire Night at Ami's" (Nov 28), "Badminton Meet up" (Nov 19), "Potluck around the lake" (Nov 17) | Live signed-out fetch. |
| Comments | 0 | Screenshot. |

What this means for the specimen:

- Signed out, truthfully and today: **"11 going · 1 interested"**, **"Hosted by Ami"** with her three earlier events (a bonfire, a badminton meet-up, a lakeside potluck), and 14 real photos of last week's crowd.
- The homepage already tells strangers "11 going" for this event (live signed-out homepage text: "Next in Đà Lạt · Weekly on Wednesday · Bonfire Night + Language Exchange and Games · Wed, Dec 2 · 6:00 PM · Tiệm Ăn Nhà Làm · 11 going"). The event page is the only place that withholds it.
- "Been to this series before" would light up for at most one guest. In-app history is one week deep; the real history is in the photos.
- Per-attendee intel is close to empty for most of these 11: 8 have no photo, and Meet People adoption among them is unknown. The design has to look good with names only.

---

## 10. Hazards and inconsistencies found on the way

- **H1 · Over-fetch into the client.** `page.tsx:532` `select("*, profiles(*)")` → `AttendeeList` is a client component, so the serialized props include every column of both rows for each attendee. By code inspection only; I could not capture a signed-in payload. The creator join does the same (`page.tsx:334`, `profiles!events_created_by_fkey(*)`); I checked the signed-out HTML of four pages for `last_action_at`, `phone`, `zalo`, `telegram`, `role`, `is_ghost`, `checked_in_at`, `confirmed_at` and found none.
- **H2 · `profiles` is fully readable.** Section 5.3. `last_action_at`, `role` and contact fields are one API call away for anyone with the public key, if production grants match the migrations.
- **H3 · Count ≠ list.** Section 5.2. Heading uses `attendees.length`; the summary line uses `going_spots`.
- **H4 · Seeded attendance.** `ghost_boost_tick()` adds up to 2–3 seed RSVPs to published, no-capacity events starting in 6 hours to 7 days with fewer than 3 real going, and deletes them when the event is within 3 hours. It runs only when `GHOST_BOOST_ENABLED === "true"` (`app/api/cron/ghost-boost/route.ts:24`). Cron entries exist in `vercel.json:39` and `cloudflare/worker.ts:25`. Seed profiles are ordinary rows flagged `is_ghost` (`20261022001_ghost_email_safety.sql`); the 12-name roster is in `scripts/ghosts/setup-ghosts.mjs:19-32`. `get_event_counts` does not exclude them. None of the 11 names in the specimen screenshot equals a roster display name, and with 11 going the specimen is not eligible for seeding. Consequence for the redesign: the more the page says about each attendee, the more a seeded profile becomes a false statement about a specific person, so the exclusion rule in section 8 matters.
- **H5 · Three different answers to "may a stranger see the count?"** Homepage cards: yes when ≥ 3 (live: "11 going" for the specimen). Past-event recap card: yes ("N went"). Upcoming event detail page: no.
- **H6 · Wrong tense.** Signed-out visitors on a *past* event read "Sign in to see who's attending" (live fetch of `bonfire-night-20261128`).
- **H7 · `event_invitations` is wide open by the migrations' own note.** "Anon can read every invitation row and update any column." (`least_privilege…sql:368-370`). Invitation rows hold email, name and RSVP status. Outside the event page, but it is attendee data.
- **H8 · Possible gap for anonymous sessions.** `can_view_activity` checks `auth.uid() IS NULL`; newer code also checks the JWT's `is_anonymous` claim (`event_participation_profiles.sql:95`, `page.tsx:551`). No app code calls `signInAnonymously`. If anonymous sign-ins are enabled on the Supabase project, such a session would pass the row policy. Unverified; worth one look by someone with project access.
- **H9 · Raw message keys in server HTML.** Without JavaScript the live pages print `recap.wentCount`, `recap.howItWent`, `comments.title`, `feedback.eventEnded`, `profile.joinDalat`, `calendar.addToCalendar` as literal text. So the "N went" social proof is not readable by crawlers or link-preview bots today. Any new "who's going" text should be server-rendered or have its namespace in the server-provided messages. Observed in raw `curl` output; not checked in a hydrated browser.
- **H10 · Dormant code.** `FriendsAttendingDisplay` `expanded` variant, `AttendeeList.followedUserIds`, `EventPeople`, `tribe_members.show_on_profile` and `profiles.discoverable` have no UI entry point. The redesign can either use them or remove them, but should not rebuild them.
- **H11 · No social proof in the link preview.** The event OG image route has no count or crowd element. The Zalo preview is the stranger's real first screen.

---

## 11. Unverified

- **Production state of row policies and grants.** I read migrations, not the live database. The grants migration itself warns that production keeps older, wider grants on tables created before October 30 (`least_privilege…sql:358-365`).
- **Whether `GHOST_BOOST_ENABLED` is set in production**, and whether seed RSVPs exist on any current event. The roster names could also have been edited after creation.
- **Whether Supabase anonymous sign-ins are enabled** (H8).
- **The signed-in page payload** (H1). Derived from code.
- **Why exactly the attendee list was gated on 2026-10-27** (`e7e2856d` has no commit body).
- **Whether the Nov 28 edition belongs to the `bonfire-night-at-amis` series** or is only attached through `linked_past_event_id`. Its slug differs from the series pattern.
- **Per-attendee facts for the 11 guests**: profile privacy, Meet People opt-in, dating audience, communities, past RSVPs. I did not probe individual guests' profile URLs.
- **`user_follows` readability.** The policy is `USING (true)` (`20260722_001_user_follows.sql:28-29`) while the grants migration marks the table `data-api-grant: none` (`least_privilege…sql:356`).
- **`get_user_moments_grouped` and `is_private`.** The function has no privacy check in its `WHERE` clause; I did not test whether a private profile's moments are returned.
- **Whether `tribe_members.show_on_profile` and `profiles.discoverable` have a UI** somewhere I did not grep (I searched `app/`, `components/`, `lib/`).
- **`get_reconfirmation_status`.** The reconfirmation page calls this function (`app/[locale]/events/[slug]/reconfirmation/page.tsx:64`); I found no definition of it in `supabase/migrations/`.
- **Whether the two SQL security suites run automatically.** `scripts/test-dating-sql.sh` and `scripts/test-people-sql.sh` exist; I found no reference to them in `package.json` or `.github/workflows/`.
- **User memory**: the memory store for this session was empty. Nothing in this report comes from memory.
