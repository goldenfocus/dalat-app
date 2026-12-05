# Design ritual mock kit

Tooling for the Design Ritual described in `docs/design/rituals.md`. It turns a set of design *directions* (plain HTML and CSS fragments) into live phone mocks, measures each one's first screen, and builds a gallery page the owner can open on a phone.

It is design tooling, not production code. Nothing here is imported by the app. `scripts/**` is ignored by ESLint and excluded from the TypeScript project.

| File | What it does |
|---|---|
| `CONTRACT.md` | The rules a direction must follow (structure, tokens, states, landmarks, truth). Read this before writing a mock. |
| `base.css` | The phone viewport and the app's Fog Hour tokens and utilities, injected into every mock. Keep it in step with `app/globals.css`. |
| `device.js` | Mounts a direction inside a shadow root (so its CSS cannot leak), turns `<i data-i="name">` into lucide icons, runs the direction's script with `(root, host, kit)`. |
| `shell.html` | The gallery page: the "before", the visitor model, a contact sheet of live mini phones, a full-screen viewer with stranger / going and theme switches, scorecard, verdict. Content comes from the ritual's `gallery.json`. |
| `build.mjs` | Assembles one direction (`--only <id>`) or the whole gallery into `dist/`. Lints fragments against the contract. |
| `shoot.mjs` | Renders one direction with Playwright at 390×720, 360×640 and 440×822, both states and both themes, one screenshot per screen, and prints which landmarks are on the first screen, the first-screen word count, overflow, small tap targets, broken images and script errors. |

## Use

```bash
npm i --no-save lucide-static@0.563.0              # icons, once (the app uses lucide 0.563)
bash docs/design/event-page/ritual-2026-12/fetch-images.sh   # photos for that ritual (not committed)

export RITUAL_DIR=docs/design/event-page/ritual-2026-12
node scripts/design-ritual/shoot.mjs poster-first   # screenshots + first-screen report in $RITUAL_DIR/shots/poster-first/
node scripts/design-ritual/build.mjs                # $RITUAL_DIR/dist/index.html (page body) and dist/local.html (open this one locally)
```

`shoot.mjs` needs Playwright with Chromium (`require("playwright")` must resolve).

## A ritual folder

```
<ritual>/
  CONTEXT.md        the owner's words, the specimen, the evidence
  BRIEF.md          visitor model, first-screen contract, visibility tiers, rules, rubric
  SEEDS.json        the philosophies handed to each designer
  gallery.json      the gallery's copy, scores and verdict
  directions/<id>.html   the mock (a fragment; see CONTRACT.md)
  directions/<id>.json   its notes and its placement map (every feature ID → where it lives)
  img/  shots/  dist/    generated or fetched; ignored by git
```

## Starting a ritual for another page

1. Copy the structure above into `docs/design/<page>/ritual-<yyyy-mm>/`.
2. Follow `docs/design/rituals.md` from step 1. The research and inventory steps are not optional.
3. Adjust the landmark names in `shoot.mjs` (`brand`, `poster`, `title`, `when`, `where`, `price`, `host`, `who`, `cta`) if the page's first-screen contract differs.
