# Event page design ritual — shared context

Repo: `the repo root` (Next.js 16 + Supabase + next-intl, 12 locales, deployed at https://dalat.app).
Ritual workspace: `docs/design/event-page/ritual-2026-12` (call it `$R`).
Research reports go in `$R/research/`.

## The owner's brief (verbatim, voice-dictated — read it twice)

> So we've been working on a redesign on my desktop, but I was not happy, and yeah, I told you to make it look like Go Market, but you literally copy-pasted Go Market, missing a lot of functions and data. And now I'm looking at an event that I click via Zalo, and I try to put myself in someone who doesn't know that app. When I open this, it's like, whoa, what is this? Where do I look? Too much text. And then, for some reason, the poster is like in the middle, which I think is one of the most valuable piece of the content that you might want to see first. And the second thing would be, who else is going there? Now, if we think of the 4 types of people, we should design the app that we answer all the questions. Like, I think one is what's in it for me. The other one is how does that work. The other one is who else is going there. And I don't know. Maybe I forgot. Maybe there are more type of person. But it's time for a real redesign to make it like, okay, if I send this to a complete stranger, he can understand everything in 3 seconds, and he knows where to click or when to scroll to see more data, more information about what they exactly need. So I want you to run a complete prototype ritual. Actually, maybe we start with the design ritual, simpler, without code, and then I'll tell you which one I like, and we'll run a prototype with this, using all the existing features of that app, and putting this all in a beautiful way. So, also I think, before we're designing the whole site, let's start by the event page, which is currently the most important. Now, in the image I share, one is click via Zalo, not logged in. I could not even see who's going. And I want people to see and to browse and to be a bit, I don't want to become creepy like Facebook, but give them a few intel, like, okay, who's going? Which other party they went to? What's on their profile? What's on dating? Well, let's skip dating for now [...] I want to make sure I'm not gonna have to explain this ever again to another AI. So we need a solid basis that's gonna stand the test of time and document everything so the future AI don't do the same sloppy mistakes. Now please make me say wow, and run as many agents as you need, and surprise me. When you're done, give me the link of that bonfire event of tonight, and make me proud.

What this means:
- **Scope now:** the public event detail page (`app/[locale]/events/[slug]/page.tsx`), mobile first. Design only, no production code. Whole-site redesign comes later.
- **The test:** a complete stranger who tapped a link in Zalo, has never heard of dalat.app, and is not signed in understands the event in 3 seconds and knows where to tap or scroll for what they personally need.
- **Hard lesson from the failed attempt:** a reference site is inspiration for feel, never a template. The last redesign copied a reference and silently dropped existing functions and data. Every existing feature and data point must keep a home.
- **Wants:** poster first; "who else is going" visible even when signed out, with a little intel (which other events they went to, what is on their profile) without becoming creepy. Dating is out of scope.
- **Durability:** document so no future AI needs this explained again.

## The specimen event (real, live)

- URL: https://dalat.app/events/bonfire-night-at-amis-20261202
- Title: "Bonfire Night + Language Exchange and Games"
- When: Wednesday, December 2, 2026 · 6:00 PM – 9:00 PM (Asia/Ho_Chi_Minh). Today is Dec 2 in Đà Lạt — the event is tonight.
- Where: Tiệm Ăn Nhà Làm · 3 Trần Khánh Dư, Lâm Viên - Đà Lạt, Lâm Đồng, Việt Nam (geo 11.9585328, 108.4397441)
- Price: free entry (schema.org offer price 0 VND)
- Organizer: Ami (https://dalat.app/ami), default flower avatar
- Series: "Bonfire Night" weekly (https://dalat.app/series/bonfire-night-at-amis); next dates Dec 9, Dec 16, Dec 23 at the same venue
- Description (full):
  "Join Ami for a cozy evening around the fire. Meet locals and international friends, share stories, and enjoy free grilled sweet potatoes, corn, and rice paper.

  We'll also play casual Vietnamese–English language games around the fire. All levels are welcome.

  Everyone is welcome. Entry is free. Wear something warm."
- Poster copy (image text): "CENTRAL ĐÀ LẠT · Bonfire Night · An international get-together · Wed, Dec 2 · 6–9 PM · English quizzes, team games & puzzles · Free roasted corn & sweet potatoes · DM to reserve and get the address · All ages welcome · Limited spots"
- Games at this event: "Clue Duel" (team captains)
- Linked past edition: "November 28 Moments" (photo gallery from the previous bonfire night)
- Promo gallery: 14 photos from the Nov 28 edition (8 shown + "+6")
- Signed-in view (owner's screenshots): "11 going · 1 interested", "You're going! / Change RSVP", "Add to calendar", "0/11 confirmed · View reconfirmation", "Who's going (11)": the host and ten guests (names withheld); "Interested (1)": [guest]; Comments (empty: "No comments yet. Be the first to comment!"); "Organized by Ami"; Moments ("Be the first to share a moment from this event!"); "More at Tiệm Ăn Nhà Làm" (Bonfire Night Dec 9 / Dec 16 / Dec 23, "All events at this venue").
- Signed-out view: no counts, "SIGN IN TO JOIN", "Sign in to see who's attending".

## Evidence files

Owner's phone screenshots (iPhone, dark mode), in order:
1. `[owner screenshot 1]` — Zalo in-app browser, signed out, first screen
2. `[owner screenshot 2]` — signed out, poster appears after the description
3. `[owner screenshot 3]` — signed out, gallery end, "Sign in to see who's attending", organizer, more at venue
4. `[owner screenshot 4]` — signed out, page end, bottom nav, footer
5. `[owner screenshot 5]` — Brave, signed in, first screen ("11 going · 1 interested", "You're going!")
6. `[owner screenshot 6]` — signed in, games, add to calendar, description, poster
7. `[owner screenshot 7]` — signed in, gallery, reconfirmation strip
8. `[owner screenshot 8]` — signed in, Who's going (11), comments
9. `[owner screenshot 9]` — signed in, organizer, moments, more at venue, footer

Fresh captures of the live page, signed out, iPhone 14 viewport (390 CSS px wide), dark:
- `[session capture, not kept] live/shots/live-fold.png` (first screen)
- `[session capture, not kept] live/shots/live-full.png` (full page, 3326 CSS px tall)
- `[session capture, not kept] live/shots/live-text.txt`, `live-links.txt`
- Raw HTML: `[session capture, not kept] live/event.html`

Real photos (compressed, ≤1080 px wide) in `$R/img/`:
- `poster.jpg` (1080×1350, 4:5) — the event poster, the single most valuable piece of content
- `crowd-selfie.jpg` (3:4) — the photo the poster is built on: guests around a table, one taking a group selfie
- `crowd-wide.jpg` (4:3) — same scene, landscape
- `venue-wide.jpg` (4:3) — whole venue: string lights, sail canopies, fire pit tables
- `firepit-circle.jpg` (3:4) — guests seated in a circle on gravel around the fire pit
- `fire-smoke-crowd.jpg` (3:4) — smoke rising, guests around the fire
- `crowd-tent.jpg` (3:4) — long view of guests under the canopy
- `crowd-phones.jpg` (3:4) — guests huddled over phones playing the team game
- `entrance-lights.jpg` (3:4) — venue entrance, lit canopy sculpture and ferns
- `entrance-dalat-sign.jpg` (3:4) — glowing "Đà Lạt" sign in the garden
- `selfie-peace.jpg`, `selfie-smile.jpg`, `selfie-smile-2.jpg` (3:4) — two guests' selfies
- `series-hero-ai.jpg` (16:9) — the AI-generated illustrative image used by the other "Bonfire Night" dates (must always be disclosed as AI-generated, never shown as a real photo)
- `avatar-ami.svg` — Ami's (default flower) avatar

## Known facts about the current implementation

- `app/layout.tsx` puts class `fog` on `<html>`: the "Fog Hour" skin (3px corners, Bricolage Grotesque display font, pine/mist palette, one dã quỳ yellow `--sun` reserved for the single primary action) is live sitewide. Tokens live in `app/globals.css` (search `html.fog`).
- The event page route is 2,015 lines; event components live in `components/events/`.
- No Supabase access from this session: use the code, migrations in `supabase/`, and the live public pages.
