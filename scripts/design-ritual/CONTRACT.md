# Ritual kit — mock contract

A *direction* is one self-contained phone mock of a page. It is design, not production code: plain HTML + CSS (+ a little vanilla JS), real content, real photos. The kit mounts it inside a shadow root shaped like a phone viewport, so a direction cannot break the gallery and the gallery cannot style the direction.

`$R` = the ritual folder (it contains `directions/`, `img/`, `shots/`, `gallery.json`), for example `docs/design/event-page/ritual-2026-12`. The kit itself lives in `scripts/design-ritual/`.

## You write two files

- `$R/directions/<id>.html` — the fragment (rules below)
- `$R/directions/<id>.json` — the notes shown beside the mock (schema below)

## Fragment rules

Structure (top-level children of the fragment):

```html
<style> /* all your CSS */ </style>
<main class="scroll"> ...the page... </main>          <!-- required: the only thing that scrolls -->
<div class="pin-bottom"> ...sticky action bar... </div> <!-- optional pinned chrome: siblings of .scroll -->
<div class="my-sheet" hidden> ...bottom sheet / lightbox... </div>
<script> /* optional */ </script>
```

1. **No document tags.** No doctype, `<html>`, `<head>`, `<body>`, `<link>`, external CSS/JS/fonts/images.
2. **The device is a container, not the window.** It is `position: relative; overflow: hidden` and about 390×720. Never use `position: fixed` or `vh/dvh/svh` units. Pinned bars are `position: absolute` siblings of `.scroll` (helpers `.pin-top`, `.pin-bottom`); full-device overlays are `position: absolute; inset: 0`. For "one screen tall" use `height: 100cqh` (the host is a size container) or `height: 100%`. `position: sticky` works inside `.scroll`.
3. **Leave room for pinned bars**: pad the end of `.scroll` so the last content clears a bottom bar; add `env(safe-area-inset-bottom, 0px)` to a bottom bar's padding.
4. **Tokens only.** Colors come from the app's tokens as HSL triples: `hsl(var(--background))`, `--foreground`, `--card`, `--popover`, `--primary` (pine), `--primary-foreground`, `--secondary`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--border`, `--ring`, `--sun` / `--sun-foreground` (dã quỳ yellow), `--dalat-gold-light`, `--dalat-hydrangea`, `--dalat-hydrangea-light`, `--live`, `--destructive`. Alpha: `hsl(var(--foreground) / 0.6)`. Both themes (Pine Night dark, Morning Mist light) must work, so no literal colors for surfaces or text. Exceptions: scrims and text laid over photos (white on dark scrim), and an event-specific ambient tint you derive from the poster (define it once as your own custom property and make sure it works in both themes).
5. **Type.** Body is the system stack (already set, 16px). `h1`–`h3` and `.display` use Bricolage Grotesque (`var(--font-display)`, weights 400–800, already loaded). Small uppercase labels use `.fog-cap`. Do not load other fonts.
6. **Shape.** 3px corners (`var(--radius)`) on cards, buttons, chips, images: the "timetable" look. Avatars, dots and spinners stay round. Larger radii are allowed only on bottom sheets (top corners) and a phone-like poster frame if your concept needs it.
7. **One sun.** `--sun` yellow marks exactly one primary action per screen (`.fog-cta`). Everything else is pine, ink or outline.
8. **Utilities available** (from the app): `.fog-cap`, `.fog-chip` (+ `.fog-chip-glass`, `.fog-chip-live`), `.fog-cta`, `.fog-shadow`, `.fog-scrim`, `.fog-frame-line`.
9. **Icons.** `<i data-i="calendar"></i>` becomes an inline lucide icon (lucide 0.563, the app's set) sized by `font-size`, colored by `color`. Use real lucide names (`map-pin`, `users`, `flame`, `gamepad-2`, `share-2`, `calendar-plus`, `languages`, `chevron-right`, ...). No emoji as icons. Custom inline `<svg>` is fine for art.
10. **Images.** Only `img/<file>` from `$R/img/` (the ritual's CONTEXT.md lists them). Every `<img>` has `alt`. Never stretch: `object-fit: cover` with a deliberate `object-position`. The poster is 4:5; never crop its text.
11. **Viewer states.** The host has `data-state="guest"` (signed-out stranger) or `"going"` (signed in and RSVP'd). Mark variants with `data-when="guest"` / `data-when="going"`; untagged content shows in both. In CSS: `:host([data-state="going"]) .x { ... }`. Both states must be complete and designed.
12. **Scripts.** Your `<script>` runs as a function with three arguments: `root` (the ShadowRoot: use `root.querySelector`, `root.getElementById`), `host` (the device element; `host.dataset.state`, `host.dataset.theme`), `kit` (`kit.setState('going' | 'guest')`, `kit.getState()`, `kit.hydrateIcons()` after you insert `<i data-i>` markup). Never touch `document`, `window.scrollTo`, `location`, `localStorage`, timers that run forever, or network. Listen for state changes with `host.addEventListener('kit:state', ...)` if you need to.
13. **Landmarks (required).** Tag the first occurrence of each with `data-landmark="..."` so the kit can measure the first screen: `brand` (how a stranger learns this is ĐàLạt.app), `poster`, `title`, `when`, `where`, `price`, `host`, `who` (who else is going), `cta` (the primary action). Add your own extra landmarks if useful.
14. **Accessibility is part of the design.** Real `<button>` and `<a href>`; `aria-label` on icon-only controls; one `<h1>`; tap targets at least 44×44 px; text contrast 4.5:1 (3:1 for 24px+); visible focus; respect `prefers-reduced-motion` (the base already damps animation).
15. **Translation-proof.** The app ships in 12 locales (Vietnamese, German, Russian run 30–40% longer; CJK shorter). No fixed-width text boxes, no text baked into images you create, labels must be allowed to wrap or truncate gracefully, numbers and dates are separate from prose.
16. **Truth.** Use only facts in CONTEXT.md and the design brief. Do not invent schedules, prices, quotes, reviews or counts. Where a design needs data the product does not have yet, use plausible sample values and list them under `newBackend` in your JSON. `img/series-hero-ai.jpg` is AI-generated: wherever it appears it carries a visible "AI illustration" disclosure and matching alt text.
17. **No fake device chrome.** No status bar, no notch, no browser bar: the viewer supplies the frame.

## Interactions a mock should demonstrate

Keep them light but real (a mock that only scrolls is half a design):

- Primary action as a stranger: tapping it opens your proposed join step (a bottom sheet is typical) and ends in the going state via `kit.setState('going')`.
- "Who's going": open the fuller guest list / a profile peek.
- Poster: tap to view it full-screen.
- Whatever is specific to your concept (tabs, snap scrolling, expanding the description...).

## Notes file: `<id>.json`

```json
{
  "name": "Poster First",
  "tagline": "One line a non-designer understands (max 110 chars).",
  "concept": "Two or three sentences: the philosophy and who it serves best.",
  "signature": "The one bold move that makes this direction itself.",
  "firstScreen": ["What a stranger sees without scrolling, in visual priority order (4-7 items)"],
  "answers": { "why": "where and how 'what's in it for me' is answered", "what": "...", "how": "...", "who": "..." },
  "tryThis": ["2-4 interactions worth tapping in the mock"],
  "tradeoffs": ["honest costs and risks"],
  "newBackend": ["data or features this needs that the product does not have today"],
  "placement": { "F01": "where this inventory feature lives in your design", "F02": "..." }
}
```

`placement` must cover every feature ID in the feature inventory: a feature may move, merge, collapse behind a tap or sit in a menu, but it may not vanish. If you believe one should be retired, say so explicitly in its value ("RETIRE: reason").

## The loop

```bash
RITUAL_DIR=$R node scripts/design-ritual/shoot.mjs <id>
```

This builds your direction alone and writes `shots/<id>/`: `guest-fold.png` (first screen at 390×720, the Zalo in-app browser on an iPhone), `guest-fold-small.png` (360×640), `guest-fold-large.png` (440×822, the owner's own phone: the layout must be fluid from 360 to 440 wide and must not look stranded on the larger screen), `guest-p1…pN.png` (every screen of the page), `going-fold.png`, `going-p1…pN.png`, `light-fold.png`, the `*-strip.png` overviews, and `report.json`. It prints which landmarks are on the first screen, the word count of the first screen, overflow, tap targets under 44px, broken images, missing icons and script errors.

Look at the PNGs with the Read tool after every meaningful change. Judge them the way a stranger would: is it obvious in three seconds? Then fix and shoot again. A direction is not done until the printout is clean and you have looked at every screen in both states.
