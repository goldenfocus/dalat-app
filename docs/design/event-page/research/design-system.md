# dalat.app design system as implemented: "Fog Hour"

Research report for the event page design ritual. Scope: what the code and the live site actually do today, precise enough to build pixel-faithful mockups without opening the repo.

Companion file: `docs/design/event-page/research/tokens.css` (every token under `[data-theme="dark"]` and `[data-theme="light"]`, the `.fog-*` utilities, the shared-control rules without the `html.fog` prefix, and `dl-*` recipes that flatten the app's Tailwind class lists).

## How this was verified

Three independent sources, cross-checked:

1. **The repo** at `the repo root`, HEAD `5a06260`, read only. Line numbers below refer to that commit.
2. **The stylesheets production serves** (deployment `dpl_6ELHyaz9H9n8CbDKTt9KWSmBPgN1`, fetched 2026-12-01 from `https://dalat.app/_next/static/chunks/*.css`). Every `html.fog` rule, every `.fog-*` utility and the radius utilities match `app/globals.css` and `tailwind.config.ts` exactly, and the `@font-face` blocks match the `next/font` call in `app/layout.tsx`.
3. **Computed styles measured in a browser** on the live specimen page `https://dalat.app/events/bonfire-night-at-amis-20261202`, signed out, 390 CSS px wide (Playwright "iPhone 14" profile, 390 x 664 viewport), in both colour schemes. Every px value marked *measured* comes from `getComputedStyle` / `getBoundingClientRect` on that page.

`tokens.css` was also rendered in a browser in both themes; its computed colours and sizes equal the live site's (for example the sun button: 324 x 48 px, `rgb(246, 193, 60)`, 13px / 700 / 1.43px tracking in both).

Signed-in states could not be measured (no session). Those values come from the code plus the owner's screenshots and are flagged where it matters. See "Unverified" at the end.

Nothing in this report came from stored memory: the session's memory index was empty.

---

## 0. Fifteen facts a designer needs before anything else

1. The skin is called **Fog Hour**. It is live for everyone: `app/layout.tsx:93` hard-codes `class="… fog"` on `<html>`. It shipped as a preview on 2026-11-10 (PR 115) and became the default on 2026-11-11 (PR 125, commit `e4f100ae`).
2. Two themes are designed: **Pine Night** (`html.fog.dark`, page `#0A1513`) and **Morning Mist** (`html.fog.light`, page `#EBEFEC`). The default follows the phone's light/dark setting (`next-themes`, `defaultTheme="system"`).
3. **One yellow.** `--sun` (dã quỳ, the wild sunflower) is `#F6C13C` in dark and `#F2B21C` in light, with near-black text `#241B00`. It is "reserved for the single primary action on a screen" (`tailwind.config.ts:53`).
4. **Pine is everything else that is interactive**: links, default buttons, focus rings (`--primary`: `#61BD98` dark, `#20604B` light).
5. **Corners are "timetable" corners.** Buttons, chips, tiles and images are 3px; cards are 4px; bottom sheets 6px; label chips 2px. Only avatars, dots, spinners and form toggles stay round.
6. **Headlines use Bricolage Grotesque** (variable, 200 to 800, optical sizing on), tracking -0.02em. **Everything else is the system font** (SF Pro on iPhone, Roboto on Android). Body copy downloads no webfont.
7. The signature label style is **`.fog-cap`: 11px, weight 600, uppercase, +0.1em tracking**. Tabs, the section rail and the bottom nav all use it.
8. The sun button on the event page is **48px tall, full width, 13px / 700 / uppercase / +0.11em**, with a "lamp glow" shadow.
9. Text colours: ink `--foreground`, secondary `--muted-foreground` (`#A2B4AD` dark, `#4C615B` light). Both pass 4.5:1 on page and card in both themes.
10. Surfaces: page `--background`, raised `--card` (one step lighter), menus `--popover`. Hairlines `--border`. In dark mode elevation is carried by the 1px border, because the stock card shadow (black at 10%) is invisible on `#0A1513`.
11. **On event pages nothing floats.** `app/[locale]/events/[slug]/event-page.css:2-9` turns every piece of floating chrome `position: static`: the header scrolls away, the bottom nav sits at the very end of the page, the upload button is hidden. There is no sticky action bar today.
12. Icons are **lucide-react 0.563.0**, 2px stroke, round caps. Almost every icon is 12, 14, 16 or 20px. Icons inside a `<Button>` are forced to 16px.
13. Stated touch minimum is **44 x 44px** (historic `CLAUDE.md`, still cited in a dozen docs). The stock button sizes are 36, 32 and 40px, so pages add `min-h-11` by hand and several controls on the event page miss it.
14. Mobile page gutter is **16px**; the event page column is `max-w-4xl` (896px); at 390px wide the content column is **358px**.
15. The page is 3,326px tall for the signed-out specimen. The poster starts **939px** down. "Who's going" is a bare text link **2,576px** down. The photo gallery alone is 1,185px.

---

## 1. Tokens, resolved

### 1.1 How a token resolves

The served element is:

```html
<html lang="en" class="bricolage_grotesque_…__variable fog dark" style="color-scheme: dark;">
```

- `fog` is hard-coded (`app/layout.tsx:93`).
- `dark` or `light` is added before first paint by `next-themes` (`app/[locale]/layout.tsx:131-136`: `attribute="class"`, `defaultTheme="system"`, `enableSystem`).
- All colour tokens are **HSL triples without the `hsl()` wrapper**, consumed as `hsl(var(--token))` or `hsl(var(--token) / alpha)`. Tailwind maps them in `tailwind.config.ts:22-91` (`bg-background`, `text-muted-foreground`, `bg-sun`, `border-border`, and so on).

Lookup order for a token on a Pine Night page, most specific first:

| Order | Selector | `app/globals.css` | Supplies |
|---|---|---|---|
| 1 | `html.fog.dark` | 583-615 | palette, `--sun`, `--fog-shadow`, `--fog-glow` |
| 2 | `html.fog` | 543-550 | the radius scale |
| 3 | `:root` (Fog block) | 532-540 | `--sun` (light value), `--sun-foreground`, light `--fog-shadow` / `--fog-glow`, `--fog-grain` |
| 4 | `.dark` | 94-150 | anything Fog did not redefine |
| 5 | `:root` (base) | 34-92 | last resort |

Fog Hour does **not** redefine `--destructive`, `--destructive-foreground`, `--chart-4`, `--chart-5`, `--dalat-coffee*` or `--dalat-mist*`. Those fall through to the pre-Fog palette (rows marked `.dark` or `:root` below). `--sun-foreground` is defined once and shared by both themes.

### 1.2 Pine Night: `html.fog.dark` ("the hills after the fog rolls in", globals.css:582)

| Token | HSL triple | Hex | Defined in | Role |
|---|---|---|---|---|
| `--background` | `169 35% 6%` | `#0A1513` | html.fog.dark | page |
| `--foreground` | `146 19% 93%` | `#EAF1ED` | html.fog.dark | ink |
| `--card` | `167 30% 9%` | `#101E1B` | html.fog.dark | raised surface |
| `--card-foreground` | `146 19% 93%` | `#EAF1ED` | html.fog.dark | |
| `--popover` | `166 27% 12%` | `#162723` | html.fog.dark | menus, popovers |
| `--popover-foreground` | `146 19% 93%` | `#EAF1ED` | html.fog.dark | |
| `--primary` | `156 41% 56%` | `#61BD98` | html.fog.dark | pine: links, default buttons |
| `--primary-foreground` | `159 54% 5%` | `#06140F` | html.fog.dark | text on pine |
| `--secondary` | `166 22% 14%` | `#1C2C28` | html.fog.dark | quiet fill |
| `--secondary-foreground` | `146 15% 88%` | `#DCE5E0` | html.fog.dark | |
| `--muted` | `166 20% 13%` | `#1B2825` | html.fog.dark | chips, skeletons, "+N" tiles |
| `--muted-foreground` | `157 11% 67%` | `#A2B4AD` | html.fog.dark | secondary text, icons |
| `--accent` | `160 37% 14%` | `#163128` | html.fog.dark | hover fill |
| `--accent-foreground` | `156 41% 72%` | `#9AD5BD` | html.fog.dark | |
| `--destructive` | `0 50% 45%` | `#AC3939` | `.dark` (inherited) | errors |
| `--destructive-foreground` | `0 0% 95%` | `#F2F2F2` | `.dark` (inherited) | |
| `--border` | `164 18% 16%` | `#21302C` | html.fog.dark | hairlines |
| `--input` | `164 18% 16%` | `#21302C` | html.fog.dark | field borders |
| `--ring` | `156 41% 56%` | `#61BD98` | html.fog.dark | focus ring |
| `--sun` | `43 91% 60%` | `#F6C13C` | html.fog.dark | the one primary action |
| `--sun-foreground` | `45 100% 7%` | `#241B00` | `:root` (Fog block) | text on sun |
| `--chart-1` | `156 41% 56%` | `#61BD98` | html.fog.dark | |
| `--chart-2` | `43 85% 58%` | `#EFBB39` | html.fog.dark | |
| `--chart-3` | `230 70% 72%` | `#8696EA` | html.fog.dark | |
| `--chart-4` | `25 50% 50%` | `#BF7540` | `.dark` (inherited) | |
| `--chart-5` | `280 25% 55%` | `#9670A9` | `.dark` (inherited) | |
| `--dalat-pine` | `156 41% 56%` | `#61BD98` | html.fog.dark | same as primary |
| `--dalat-pine-light` | `160 37% 14%` | `#163128` | html.fog.dark | pine wash |
| `--dalat-gold` | `43 91% 60%` | `#F6C13C` | html.fog.dark | same as sun |
| `--dalat-gold-light` | `42 45% 14%` | `#342A14` | html.fog.dark | warm wash |
| `--dalat-coffee` | `25 50% 50%` | `#BF7540` | `.dark` (inherited) | |
| `--dalat-coffee-light` | `25 30% 15%` | `#32241B` | `.dark` (inherited) | |
| `--dalat-hydrangea` | `230 78% 77%` | `#97A6F2` | html.fog.dark | the one cool accent |
| `--dalat-hydrangea-light` | `229 40% 19%` | `#1D2444` | html.fog.dark | hydrangea wash |
| `--dalat-mist` | `260 20% 55%` | `#8575A3` | `.dark` (inherited) | |
| `--dalat-mist-light` | `260 15% 18%` | `#2C2735` | `.dark` (inherited) | |

### 1.3 Morning Mist: `html.fog.light` ("cool fog over pine, pine ink, one warm yellow", globals.css:552)

| Token | HSL triple | Hex | Defined in | Role |
|---|---|---|---|---|
| `--background` | `135 12% 93%` | `#EBEFEC` | html.fog.light | page |
| `--foreground` | `167 37% 10%` | `#10231F` | html.fog.light | ink |
| `--card` | `120 12% 97%` | `#F6F8F6` | html.fog.light | raised surface |
| `--card-foreground` | `167 37% 10%` | `#10231F` | html.fog.light | |
| `--popover` | `0 0% 100%` | `#FFFFFF` | html.fog.light | menus, popovers |
| `--popover-foreground` | `167 37% 10%` | `#10231F` | html.fog.light | |
| `--primary` | `161 50% 25%` | `#20604B` | html.fog.light | pine |
| `--primary-foreground` | `146 41% 97%` | `#F4FAF7` | html.fog.light | text on pine |
| `--secondary` | `144 12% 88%` | `#DDE4E0` | html.fog.light | quiet fill |
| `--secondary-foreground` | `167 30% 16%` | `#1D3530` | html.fog.light | |
| `--muted` | `140 10% 89%` | `#E0E6E2` | html.fog.light | chips, skeletons |
| `--muted-foreground` | `162 12% 34%` | `#4C615B` | html.fog.light | secondary text |
| `--accent` | `150 23% 88%` | `#D9E7E0` | html.fog.light | hover fill |
| `--accent-foreground` | `161 50% 22%` | `#1C5442` | html.fog.light | |
| `--destructive` | `0 60% 50%` | `#CC3333` | `:root` (inherited) | errors |
| `--destructive-foreground` | `0 0% 100%` | `#FFFFFF` | `:root` (inherited) | |
| `--border` | `143 10% 84%` | `#D2DAD5` | html.fog.light | hairlines |
| `--input` | `143 10% 84%` | `#D2DAD5` | html.fog.light | |
| `--ring` | `161 50% 25%` | `#20604B` | html.fog.light | focus ring |
| `--sun` | `42 89% 53%` | `#F2B21C` | `:root` (Fog block) | the one primary action |
| `--sun-foreground` | `45 100% 7%` | `#241B00` | `:root` (Fog block) | text on sun |
| `--chart-1` | `161 50% 30%` | `#26735B` | html.fog.light | |
| `--chart-2` | `42 80% 52%` | `#E7AC23` | html.fog.light | |
| `--chart-3` | `231 58% 58%` | `#5668D2` | html.fog.light | |
| `--chart-4` | `25 55% 45%` | `#B26834` | `:root` (inherited) | |
| `--chart-5` | `280 25% 55%` | `#9670A9` | `:root` (inherited) | |
| `--dalat-pine` | `161 50% 25%` | `#20604B` | html.fog.light | |
| `--dalat-pine-light` | `150 23% 88%` | `#D9E7E0` | html.fog.light | |
| `--dalat-gold` | `42 89% 53%` | `#F2B21C` | html.fog.light | same as sun |
| `--dalat-gold-light` | `44 80% 90%` | `#FAEFD1` | html.fog.light | warm wash |
| `--dalat-coffee` | `25 55% 35%` | `#8A5128` | `:root` (inherited) | |
| `--dalat-coffee-light` | `30 40% 90%` | `#F0E6DB` | `:root` (inherited) | |
| `--dalat-hydrangea` | `231 58% 58%` | `#5668D2` | html.fog.light | |
| `--dalat-hydrangea-light` | `230 71% 93%` | `#E0E5FA` | html.fog.light | |
| `--dalat-mist` | `260 20% 65%` | `#A094B8` | `:root` (inherited) | |
| `--dalat-mist-light` | `260 15% 95%` | `#F2F0F4` | `:root` (inherited) | |

Hex values are the sRGB rounding of the HSL triples. A browser confirmed the ones in use on the event page: `rgb(10, 21, 19)`, `rgb(234, 241, 237)`, `rgb(16, 30, 27)`, `rgb(97, 189, 152)`, `rgb(162, 180, 173)`, `rgb(33, 48, 44)`, `rgb(246, 193, 60)`, `rgb(36, 27, 0)`, `rgb(27, 40, 37)` in dark; `rgb(235, 239, 236)`, `rgb(16, 35, 31)`, `rgb(246, 248, 246)`, `rgb(32, 96, 75)`, `rgb(76, 97, 91)`, `rgb(210, 218, 213)`, `rgb(242, 178, 28)`, `rgb(224, 230, 226)` in light.

### 1.4 Radius scale

"Timetable corners: 3px everywhere, in every theme" (globals.css:542). The Tailwind radius utilities read an optional `--fog-*` override (`tailwind.config.ts:92-106`), so under Fog Hour:

| Tailwind class | CSS it compiles to | Fog Hour value | Before Fog | Used for |
|---|---|---|---|---|
| `rounded-sm` | `var(--fog-radius-sm, calc(var(--radius) - 4px))` | **2px** | 4px | menu items, small marks |
| `rounded` | `var(--fog-radius, .25rem)` | **3px** | 4px | thumbnails |
| `rounded-md` | `var(--fog-radius, calc(var(--radius) - 2px))` | **3px** | 6px | buttons, inputs, badges |
| `rounded-lg` | `var(--radius)` | **3px** | 8px | link chips, tiles, the poster frame |
| `rounded-xl` | `var(--fog-radius-xl, .75rem)` | **4px** | 12px | every card |
| `rounded-2xl` | `var(--fog-radius-2xl, 1rem)` | **6px** | 16px | bottom sheet top corners |
| `rounded-3xl` | `var(--fog-radius-3xl, 1.5rem)` | **8px** | 24px | rare |
| `rounded-pill` | `var(--fog-radius, 9999px)` | **3px** | full pill | "a text chip or filter: a full pill today, a timetable cell under Fog Hour" |
| `rounded-full` | `9999px` | **round** | round | "Avatars, dots and spinners stay on rounded-full" |

Two extra rules shape corners:

- `rounded-full` on anything **interactive** (`a`, `button`, `[role="button"]`) is forced to 3px, except switches, radios and checkboxes (globals.css:694-698).
- `.fog-scoop` / `.fog-scoop-lg` are 3px, but where the browser supports `corner-shape: scoop` (Chromium 139+) they become concave 9px / 18px "ticket" corners (globals.css:806-821). iPhones, including the Zalo in-app browser, get the plain 3px corner. Chrome on Android and desktop gets the scoop. The headless Chromium used for this report draws the scoop.

Hard-coded exceptions: `.fog-chip` is 2px, `.fog-frame-line` is 1px. The language-exchange practice panel (`components/practice/practice.css:35-44`) uses 1.75rem, 1.25rem and 1.5rem radii and a 50% circle, outside the system.

### 1.5 Shadows

| Token | Pine Night | Morning Mist | Used by |
|---|---|---|---|
| `--fog-shadow` | `0 1px 1px rgb(0 0 0 / 0.3), 0 6px 14px -4px rgb(0 0 0 / 0.4), 0 26px 50px -18px rgb(0 0 0 / 0.7)` | `0 1px 1px rgb(16 35 31 / 0.05), 0 4px 10px -2px rgb(16 35 31 / 0.08), 0 22px 44px -18px rgb(16 35 31 / 0.28)` | `.fog-shadow`: the home featured card, the bottom-nav "More" menu, `.practice-glass`. Nothing on the event page. |
| `--fog-glow` | `inset 0 1px 0 rgb(255 255 255 / 0.45), 0 0 0 1px hsl(var(--sun) / 0.5), 0 8px 30px -6px hsl(var(--sun) / 0.6), 0 0 80px -8px hsl(var(--sun) / 0.42)` | `inset 0 1px 0 rgb(255 255 255 / 0.5), 0 10px 26px -10px hsl(var(--sun) / 0.8)` | the sun button only |

The light shadow is tinted with the ink colour (`rgb(16 35 31)` is `#10231F`, the light `--foreground`). The dark glow has four layers: a top highlight, a 1px sun outline, a tight glow and an 80px halo. The light glow is a highlight plus one downward glow.

Everything else uses Tailwind 3.4's stock shadows, which are neutral black:

| Class | Value | Used by |
|---|---|---|
| `shadow-sm` | `0 1px 2px 0 rgb(0 0 0 / 0.05)` | outline and secondary buttons, inputs |
| `shadow` | `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)` | every `<Card>`, default buttons |
| `shadow-md` | `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` | dropdowns, popovers |
| `shadow-lg` | `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` | sheets, dialogs, card hover |
| `shadow-2xl` | `0 25px 50px -12px rgb(0 0 0 / 0.25)` | lightbox image |

The join card has its own pine-tinted shadow: `0 8px 32px -20px hsl(var(--primary) / 0.3)` (globals.css:1179).

### 1.6 Grain

`--fog-grain` (globals.css:539) is an inline SVG, a 180 x 180 tile of white fractal noise at 16% alpha, laid over photo scrims by `.fog-scrim`. "Photo scrim with a fine static grain, like a mounted print" (globals.css:779).

```css
--fog-grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .16 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
```

An older, unrelated grain (`.hero-grain`, 3% opacity overlay, globals.css:847-855) belongs to the previous homepage hero, which is no longer rendered.

### 1.7 Fixed colours that are not tokens

| Colour | Hex | Where |
|---|---|---|
| `rgb(6 16 14)` at 50% / 0% / 20% / 94% | `#06100E` | `.fog-scrim` gradient stops (top, 26%, 52%, bottom) |
| `rgb(6 16 14 / 0.55)` + `blur(10px)` + inset 1px white at 16% | `#06100E` | `.fog-chip-glass` |
| `hsl(358 71% 56%)` | `#DE3F44` | `.fog-chip-live` fill and its 22px glow |
| `hsl(169 35% 6%)` | `#0A1513` | bed behind the home featured photo (`fog-featured-card.tsx:75`); equals dark `--background` |
| white at 30% | | `.fog-frame-line` hairline, inset 8px |
| `vec3(.93, .96, .95)` | `#EDF5F2` | tint of the WebGL fog (`fog-canvas.tsx:18`) |
| Tailwind `red-500` | `#EF4444` | live dots on the home page, the footer heart. A second "live" red. |

### 1.8 Common alpha mixes, flattened

The components lean on alpha variants. Flattened against their usual backdrop:

| Mix | Pine Night | Morning Mist | Seen on |
|---|---|---|---|
| `border/40` on page | `#13201D` | `#E1E7E3` | header bottom rule, rail top rule |
| `border/50` on page | `#162220` | `#DEE4E0` | tag chips, gallery action bar |
| `border/60` on page | `#182522` | `#DCE2DE` | venue row, series button, bottom-nav rule |
| `card/50` on page | `#0D1A17` | `#F0F4F1` | venue row fill |
| `primary/16` on page | `#183028` | `#CBD8D2` | join card border |
| `primary/5.5` on card | `#142722` | `#EAF0ED` | join card gradient, top-left corner |
| `primary/20` on card | `#203E34` | `#CBDAD4` | avatar fallback disc |
| `primary/10` on card | `#182E28` | `#E1E9E5` | "followed" attendee chip |
| `primary/80` on page | `#509B7D` | `#497D6B` | map-pin icon |
| `primary/90` on page | `#58AC8B` | `#346E5B` | default button hover |
| `muted-foreground/40` on card | `#4A5A55` | `#B2BCB8` | dashed border of "interested" chips |
| `muted-foreground/30` on page | `#384541` | `#BBC4C0` | dashed reconfirmation strip |
| `muted-foreground/60` on page | `#65746F` | `#8C9A95` | footer links |
| `background/80` + `blur(8px)` | `rgba(10, 21, 19, .8)` | `rgba(235, 239, 236, .8)` | header (95% without backdrop-filter) |
| `sun/92` on card | `#E4B439` | `#F2B82D` | sun button hover |

### 1.9 Contrast (WCAG 2 ratios)

| Pair | Pine Night | Morning Mist |
|---|---|---|
| `foreground` on `background` | 16.20 | 14.11 |
| `foreground` on `card` | 14.96 | 15.35 |
| `muted-foreground` on `background` | 8.56 | 5.71 |
| `muted-foreground` on `card` | 7.90 | 6.21 |
| `muted-foreground` on `muted` | 7.02 | 5.24 |
| `primary` on `background` | 8.18 | 6.38 |
| `primary` on `card` | 7.55 | 6.94 |
| `primary-foreground` on `primary` | 8.29 | 7.00 |
| `sun-foreground` on `sun` | 10.24 | 9.06 |
| `sun` on `background` (sun used as text or line) | 11.17 | **1.62** |
| `accent-foreground` on `accent` | 8.39 | 6.87 |
| `destructive` on `card` (error text) | **2.78** | 4.81 |
| `destructive-foreground` on `destructive` | 5.52 | 5.14 |
| `border` on `background` | 1.35 | 1.23 |
| white on `.fog-chip-live` `#DE3F44` | 4.29 | 4.29 |
| footer links (`muted-foreground/60`) on `background` | **3.79** | **2.52** |

Consequences for a design: sun yellow works as a fill in both themes but can only be used as text or as a thin line in dark mode. Hairline borders are decorative (about 1.3:1), so a control that relies on its border to be found needs a fill or a label too. The inherited `--destructive` fails as text in dark mode.

### 1.10 Base (non-Fog) fallbacks that still apply

The pre-Fog palette is still in the file and still matters in three cases.

**Before the theme class exists.** The raw HTML is served with `class="… fog"` only; `light` or `dark` is added by an inline script. With scripts blocked, tokens come from the base `:root` ("Morning in the Pines", warm cream) with Fog radii and the Fog sun on top.

**The inherited tokens** listed in 1.1.

**Seven extra themes.** `app/[locale]/layout.tsx:135` registers `light, dark, midnight, forest, hydrangea, golden, coffee, misty, rose, system`, and Settings still offers all of them (`components/settings/theme-selector.tsx:10-121`). Only `light` and `dark` have a Fog palette. The other seven keep their old palette (globals.css:154-479) and receive the Fog radii, display font, timetable tabs, and the **light** values of `--sun`, `--fog-shadow` and `--fog-glow`. They also carry no `.dark` class, so Tailwind `dark:` variants do not apply to them. Treat them as unsupported for the redesign unless the owner says otherwise.

Base palette for reference:

| Token | `:root` "Morning in the Pines" | `.dark` "Evening Cafe" |
|---|---|---|
| `--background` | `40 25% 98%` `#FBFAF9` | `30 20% 7%` `#15120E` |
| `--foreground` | `160 15% 15%` `#212C28` | `35 15% 90%` `#E9E6E2` |
| `--card` | `40 20% 97%` `#F9F8F6` | `30 18% 11%` `#211C17` |
| `--popover` | `40 20% 99%` `#FDFDFC` | `30 18% 9%` `#1B1713` |
| `--primary` | `158 35% 32%` `#356E59` | `158 40% 45%` `#45A17F` |
| `--primary-foreground` | `0 0% 100%` `#FFFFFF` | `160 30% 8%` `#0E1B16` |
| `--secondary` | `35 20% 93%` `#F1EEEA` | `30 15% 18%` `#352E27` |
| `--muted` | `160 10% 94%` `#EEF1F0` | `160 10% 15%` `#222A28` |
| `--muted-foreground` | `160 8% 45%` `#6A7C76` | `160 8% 55%` `#83958F` |
| `--accent` | `200 30% 94%` `#EBF1F4` | `200 25% 20%` `#263740` |
| `--destructive` | `0 60% 50%` `#CC3333` | `0 50% 45%` `#AC3939` |
| `--border` / `--input` | `35 15% 88%` `#E5E1DC` | `30 12% 20%` `#39332D` |
| `--radius` | `0.5rem` | (same) |

---

## 2. Typography

### 2.1 Display face: Bricolage Grotesque

Loaded in `app/layout.tsx:7-15`:

```ts
// Headline face (h1–h3 and the wordmark). Not preloaded: it swaps in after
// first paint so it never competes with the LCP image.
const displayFont = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  axes: ["opsz"],
  display: "swap",
  preload: false,
  variable: "--font-display",
});
```

What production serves (`@font-face` in `41peav_5zpqns.css`):

| Property | Value |
|---|---|
| Family | `Bricolage Grotesque`, one variable file per subset (vietnamese, latin-ext, latin) |
| Weight | `200 800`, continuous. Any weight in that range is available. |
| Width | `font-stretch: 100%`. The face has a width axis (75 to 100) but the app does not request it. |
| Optical size | axis loaded (range 12 to 96, confirmed against the Google Fonts API). No `font-variation-settings` anywhere, so the browser default `font-optical-sizing: auto` picks the optical size from the font size: text at 30px gets the opsz 30 design, text at 14px the opsz 14 design. |
| `font-display` | `swap`, and not preloaded: headings paint in the fallback first, then swap. |
| Fallback | `Bricolage Grotesque Fallback` = local Arial with `size-adjust: 105.43%`, `ascent-override: 88.21%`, `descent-override: 25.61%`, `line-gap-override: 0%` |
| `--font-display` | `"Bricolage Grotesque", "Bricolage Grotesque Fallback"` |

Where it applies (globals.css:617-628):

```css
/* Display face for headlines only; body stays on the system stack.
 * Scripts the face lacks (CJK, Cyrillic, Thai) fall through to it too. */
html.fog h1,
html.fog h2,
html.fog h3,
html.fog [data-fog-wordmark] {
  font-family: var(--font-display), system-ui, -apple-system, "Segoe UI", Roboto,
    sans-serif;
  letter-spacing: -0.02em;
  /* body opts for optimizeSpeed; large headlines need their kerning back */
  text-rendering: optimizeLegibility;
}

/* Header: wordmark only, theme choice lives in Settings */
html.fog [data-fog-wordmark] {
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: -0.035em;
}
```

Four things follow from that selector:

1. The font is chosen by **element**, not by class. Any `<h1>`, `<h2>` or `<h3>` is Bricolage; an `<h4>`, a `<div>` or a `<p>` never is. shadcn's `CardTitle` is a `<div>`, so card titles built with it are system font.
2. Tailwind's preflight resets headings to `font-size: inherit; font-weight: inherit`, so a heading with no classes is 16px / 400 Bricolage. Weight and size always come from utility classes.
3. **The tracking is fixed at -0.02em.** `html.fog h1` has specificity (0,1,2) and beats every single-class utility. `tracking-tight` on the event `h1` (page.tsx:1608, 1705) and `tracking-[-0.04em]` on the home `h1` (`fog-headline.tsx:17`) have no effect. Measured: event `h1` letter-spacing is -0.6px at 30px.
4. In the scripts the face lacks (Korean, Chinese, Japanese, Thai, Russian), headings fall back to the system font while keeping the -0.02em tracking.

Weights in use with the display face: 800 (wordmark, home `h1`), 700 (event `h1`, featured card title, home section titles), 600 (card `h3`s, Comments `h2`, Games `h2`), 500 (Moments `h3`).

### 2.2 Body: the system stack

```css
/* System font stack — no webfont download (faster FCP than Geist) */
body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
}
```

(globals.css:12-23.) Plus `-webkit-font-smoothing: antialiased`, `text-rendering: optimizeSpeed` (globals.css:934-938). Root size 16px, base line-height 1.5 (24px). On an iPhone, Zalo's in-app browser included, this is SF Pro; on Android, Roboto. Vietnamese diacritics are covered by both. For mockups use the same stack; do not substitute a webfont.

### 2.3 The type scale on the event page

All sizes are Tailwind defaults on a 16px root. **Bold size/line-height values were measured** on the live page at 390px wide; the rest are read from the class lists.

| Role | Element and classes | Family | Size / line-height | Weight | Tracking | Colour | Source |
|---|---|---|---|---|---|---|---|
| Event title | `h1.text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-3` | display | **30 / 37.5px** (36 / 45 from 640px) | 700 | -0.02em (-0.6px) | foreground | page.tsx:1608, 1705 |
| Original-language title | `p.mb-3 text-base leading-relaxed text-muted-foreground` | system | 16 / 26px | 400 | 0 | muted-foreground | page.tsx:1612, 1722 |
| Breadcrumb | `ol.text-sm text-muted-foreground`; current page `font-medium text-foreground` | system | **14 / 20px** | 400 / 500 | 0 | muted / foreground | breadcrumbs.tsx:16-25 |
| Venue name | `span.block font-medium text-foreground` | system | **16 / 24px** | 500 | 0 | foreground | event-location.tsx:19 |
| Address | `span.block text-sm leading-relaxed text-muted-foreground` | system | **14 / 22.75px** | 400 | 0 | muted-foreground | event-location.tsx:20 |
| Date line | `time.font-medium` | system | **16 / 24px** | 500 | 0 | foreground | page.tsx:1319-1324 |
| Time range | `p.text-sm text-muted-foreground` | system | **14 / 20px** | 400 | 0 | muted-foreground | page.tsx:1326 |
| "Starts" / "Ends" (multi-day) | `p.text-xs font-medium uppercase tracking-wide text-muted-foreground` | system | 12 / 16px | 500 | +0.025em, uppercase | muted-foreground | page.tsx:1315, 1339 |
| Going count | `a.block font-medium`; "· 1 interested" `font-normal text-muted-foreground` | system | 16 / 24px | 500 / 400 | 0 | foreground / muted | page.tsx:1390-1400 (signed in only) |
| Contact / external link | `a.min-h-11 rounded-lg border px-3 py-2 text-sm font-medium text-primary` | system | **14 / 20px** | 500 | 0 | primary | event-contact-links.tsx:18 |
| **Primary button label** | `button.event-join-action min-h-12 w-full text-base` | system | **13 / 24px** | 700 | **+0.11em (1.43px), uppercase** | sun-foreground on sun | rsvp-button.tsx:517, globals.css:681-689 |
| "You're going!" | `p.text-sm text-green-600 font-medium text-center` | system | 14 / 20px | 500 | 0 | Tailwind green-600 `#16A34A` | rsvp-button.tsx:533 |
| "Change RSVP" | `summary.min-h-11 … text-sm text-muted-foreground` | system | 14 / 20px | 400 | 0 | muted-foreground | rsvp-button.tsx:539 |
| "Games at this event" | `h2.flex items-center gap-2 text-sm font-semibold` | display | **14 / 20px** | 600 | -0.02em (-0.28px) | foreground | event-game-plan.tsx:15 |
| Game chip | `a.min-h-11 rounded-lg border px-3 text-sm font-medium` | system | **14 / 20px** | 500 | 0 | foreground; mode name muted | event-game-plan.tsx:24 |
| "Add to calendar" | `Button variant="outline" size="sm"` | system | 12 / 16px | 500 | 0 | foreground | add-to-calendar.tsx:149 |
| Description | `div.whitespace-pre-wrap text-muted-foreground`, clamped to 3 lines (8 for Activity Graph events) | system | **16 / 24px** | 400 | 0 | **muted-foreground** | expandable-text.tsx:38, page.tsx:1738-1741 |
| "Read more" | `button.-ml-3 mt-1 min-h-11 rounded-lg px-3 py-2 text-sm text-primary` | system | **14 / 20px** | 400 | 0 | primary | expandable-text.tsx:57 |
| Tag chip | `a.px-3 py-2 rounded-lg border border-border/50 text-sm text-muted-foreground` | system | 14 / 20px | 400 | 0 | muted-foreground | clickable-tag-list.tsx:52 |
| Photo credit | `p.mt-2 text-xs text-muted-foreground text-right` | system | 12 / 16px | 400 | 0 | muted-foreground | event-media-display.tsx:90 |
| Gallery action labels | `text-xs` (hidden with `sr-only` when there is more than one photo) | system | **12 / 16px** | 400 | 0 | foreground | promo-media-actions.tsx:33-34 |
| "+6" tile | `span.text-sm font-medium` | system | 14 / 20px | 500 | 0 | muted-foreground | promo-media-section.tsx:322 |
| "Sign in to see who's attending" | `a.inline-flex min-h-11 items-center underline` | system | **16 / 24px**, underlined | 400 | 0 | foreground | page.tsx:1859 |
| "Who's going (11)" | `h3.font-semibold mb-3` | display | 16 / 24px | 600 | -0.02em | foreground | attendee-list.tsx:77 (signed in only) |
| Attendee name chip | `a.… px-3 py-1.5 rounded-pill text-sm` | system | 14 / 20px | 400 | **+0.06em, uppercase** | foreground on muted | attendee-list.tsx:36; globals.css:701-704 |
| "Interested (1)" divider | `span.text-xs text-muted-foreground` between two 1px rules | system | 12 / 16px | 400 | 0 | muted-foreground | attendee-list.tsx:107 |
| "Comments" | `h2.text-lg font-semibold` | display | 18 / 28px | 600 | -0.02em | foreground | event-comments-section.tsx:67 |
| "Organized by" label | `p.text-sm text-muted-foreground mb-2` | system | **14 / 20px** | 400 | 0 | muted-foreground | page.tsx:1897 |
| Organizer name | `span.font-medium` | system | **16 / 24px** | 500 | 0 | foreground | page.tsx:1938 |
| "Moments" card title | `h3.font-medium` | display | 16 / 24px | 500 | -0.02em | foreground | moments-preview.tsx:52 |
| "More at …" card title | `CardTitle` (a `div`) `.text-base flex items-center gap-2` | **system** | **16 / 24px** | 600 | -0.025em (-0.4px) | foreground | more-at-venue.tsx:63 |
| Related event title | `p.font-medium truncate` | system | **16 / 24px** | 500 | 0 | foreground | more-at-venue.tsx:98 |
| Related event meta | `p.text-sm text-muted-foreground` + 12px calendar icon | system | **14 / 20px** | 400 | 0 | muted-foreground | more-at-venue.tsx:99 |
| "All events at this venue" | `a.text-sm text-primary` + 12px arrow | system | **14 / 20px** | 400 | 0 | primary | more-at-venue.tsx:115 |
| Bottom-nav label | `.fog-cap … leading-tight` | system | **11 / 13.75px** | 600 | +0.1em (1.1px), uppercase | muted; foreground when current | mobile-bottom-nav.tsx:19-22 |
| Section-rail label | `[data-fog-sections] a` | system | **11 / 20px** | 600 | +0.1em (1.1px), uppercase | muted; foreground when current | globals.css:670-675 |
| Wordmark "ĐàLạt.app" | `a[data-fog-wordmark]` | display | **20 / 28px** | 800 | -0.035em (-0.7px) | foreground | site-header.tsx:28-37 |
| Header "Sign in" | `Button size="sm" variant="outline"` | system | **12 / 16px** | 500 | 0 | foreground | auth-button-client.tsx:22 |
| Footer line | `p.text-sm text-muted-foreground` | system | **14 / 20px** | 400 | 0 | muted-foreground | global-footer.tsx:41 |
| Footer links | `p.text-xs text-muted-foreground/60` | system | **12 / 16px** | 400 | 0 | muted at 60% | global-footer.tsx:53 |

In short, the event page uses eight sizes: **30, 20, 18, 16, 14, 13, 12, 11px**. 16 and 14 do almost all the work, and only the title is larger than 20px.

### 2.4 The uppercase label family

Seven label styles are uppercase and tracked. They are close but not identical:

| Style | Size | Weight | Tracking | Height | Defined |
|---|---|---|---|---|---|
| `.fog-cap` | 11px (0.6875rem) | 600 | +0.10em | text only | globals.css:708-713 |
| Tabs (`[role="tab"]`) | 11px | 600 | +0.10em | 34px inside a 36px bordered list | globals.css:650-660 |
| Section rail (`[data-fog-sections]`) | 11px | 600 | +0.10em | 44px | globals.css:670-675 |
| `.fog-chip` | 10.5px (0.65625rem) | 700 | +0.09em | 26px | globals.css:724-736 |
| `.fog-cta` | 12.5px (0.78125rem) | 700 | +0.11em | 48px min | globals.css:753-769 |
| `.event-join-action` | 13px (0.8125rem) | 700 | +0.11em | 48px via `min-h-12` | globals.css:681-689 |
| any `.rounded-pill` with `text-xs`, `text-sm` or `text-[1…]` | 12 or 14px | unchanged | +0.06em | varies | globals.css:701-704 |

### 2.5 Home page type, for reference

| Role | Classes | Result |
|---|---|---|
| Home `h1` | `text-[clamp(2.4rem,10.5vw,4.75rem)] font-extrabold leading-[0.98] [text-wrap:balance]` | 40.95px at 390px wide (floor 38.4px, cap 76px); weight 800; line-height 0.98; tracking -0.02em |
| Featured card title (`h2`) | `text-[clamp(1.9rem,7.4vw,3.2rem)] font-bold leading-[1.02] line-clamp-3 [text-shadow:0_2px_24px_rgb(6_16_14/0.6)]` | 30.4px at 390px (cap 51.2px); weight 700; white on scrim |
| Section title (`h2`) | `text-xl font-bold tracking-tight sm:text-2xl` followed by a 1px rule that fills the row | 20 / 28px, 700 |
| Event card title (`h3`) | `font-semibold text-sm sm:text-base leading-snug line-clamp-2 min-h-[2.5rem]` | 14px / 1.375, 600 |
| Card meta | `text-xs sm:text-sm text-muted-foreground`, 14px icons | 12 / 16px |

---

## 3. The `.fog-*` utilities and the shared-control rules

### 3.1 Utilities (globals.css:706-839, `@layer components`)

Copied verbatim. They are plain classes; only the tokens they read are theme-scoped.

```css
/* Small caps label: timetable headers, chips, tabs */
.fog-cap {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.fog-scoop,
.fog-scoop-lg {
  border-radius: 0.1875rem;
}

.fog-shadow {
  box-shadow: var(--fog-shadow);
}

.fog-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  height: 1.625rem;
  padding: 0 0.5625rem;
  border-radius: 2px;
  font-size: 0.65625rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  white-space: nowrap;
}

.fog-chip-glass {
  background: rgb(6 16 14 / 0.55);
  color: #fff;
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.16);
}

.fog-chip-live {
  background: hsl(358 71% 56%);
  color: #fff;
  box-shadow: 0 0 22px -2px hsl(358 71% 56%);
}

/* The one primary action: dã quỳ yellow with a lamp glow */
.fog-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 3rem;
  padding: 0 1.5rem;
  background: hsl(var(--sun));
  color: hsl(var(--sun-foreground));
  font-size: 0.78125rem;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-transform: uppercase;
  white-space: nowrap;
  box-shadow: var(--fog-glow);
  transition: transform 150ms ease, box-shadow 250ms ease;
}

.group:hover .fog-cta {
  transform: translateY(-1px);
}

.group:active .fog-cta {
  transform: translateY(1px) scale(0.98);
}

/* Photo scrim with a fine static grain, like a mounted print */
.fog-scrim {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: var(--fog-grain),
    linear-gradient(
      180deg,
      rgb(6 16 14 / 0.5) 0%,
      rgb(6 16 14 / 0) 26%,
      rgb(6 16 14 / 0.2) 52%,
      rgb(6 16 14 / 0.94) 100%
    );
}

/* Inset hairline frame on photos */
.fog-frame-line {
  position: absolute;
  inset: 8px;
  z-index: 3;
  pointer-events: none;
  border: 1px solid rgb(255 255 255 / 0.3);
  border-radius: 1px;
}

/* Ticket scoop where the browser can draw it (Chromium 139+); everything
 * else keeps the crisp 3px corner from the rules above. */
@supports (corner-shape: scoop) {
  .fog-scoop { border-radius: 9px; corner-shape: scoop; }
  .fog-scoop-lg { border-radius: 18px; corner-shape: scoop; }
  .fog-frame-line { border-radius: 11px; corner-shape: scoop; }
}

/* The featured photo sinks behind its frame as the page scrolls.
 * Compositor-only (transform), and off entirely under reduced motion. */
@keyframes fog-drift {
  to { transform: scale(1.12) translateY(4%); }
}

@supports (animation-timeline: scroll()) {
  @media (prefers-reduced-motion: no-preference) {
    .fog-drift {
      animation: fog-drift linear both;
      animation-timeline: scroll(root);
      animation-range: 0 700px;
    }
  }
}
```

What each one does:

| Class | Effect | Notes |
|---|---|---|
| `.fog-cap` | 11px / 600 / uppercase / +0.1em label | sets no colour or line-height; pair with `text-muted-foreground` or `text-primary` |
| `.fog-scoop` | 3px corner; concave 9px ticket corner in Chromium 139+ | on the featured card's button and the time board |
| `.fog-scoop-lg` | 3px corner; concave 18px in Chromium 139+ | on the featured card itself |
| `.fog-shadow` | applies `--fog-shadow` | the only deep elevation in the system |
| `.fog-chip` | 26px label chip, 2px corners, 10.5px / 700 / +0.09em | carries no colour; add `-glass` or `-live` |
| `.fog-chip-glass` | dark glass for a chip on a photo | white text; 55% ink + 10px blur + 1px white-16% inner line |
| `.fog-chip-live` | red LIVE chip with glow | the app puts a 6px `animate-pulse` dot inside |
| `.fog-cta` | the sun button as a non-interactive `span` inside a `.group` link | 48px min, 24px side padding; no radius of its own, always written `fog-cta fog-scoop` |
| `.fog-scrim` | full-bleed gradient + grain over a photo, z-index 2 | darkest at the bottom (94%), a 50% band at the top for chips |
| `.fog-frame-line` | hairline 8px inside the photo edge, z-index 3 | white 30% |
| `.fog-drift` | scroll-driven zoom (to 1.12) and sink (4%) over the first 700px of scroll | only with `animation-timeline` support and no reduced-motion preference |

### 3.2 Where they are used today

| Class | Files |
|---|---|
| `.fog-cap` | `components/home/v3/fog-featured-card.tsx:142`, `fog-headline.tsx:30`, `fog-time-board.tsx:47,66`, `components/navigation/mobile-bottom-nav.tsx:20` |
| `.fog-chip`, `-glass`, `-live` | `fog-featured-card.tsx:126,134` only |
| `.fog-cta` | `fog-featured-card.tsx:161` only |
| `.fog-scrim`, `.fog-frame-line`, `.fog-drift`, `.fog-scoop-lg` | `fog-featured-card.tsx` only |
| `.fog-scoop` | `fog-featured-card.tsx:161`, `fog-time-board.tsx:42` |
| `.fog-shadow` | `fog-featured-card.tsx:75`, `mobile-bottom-nav.tsx:58` |

**None of the `.fog-*` utilities is used on the event page.** The event page gets its Fog Hour look entirely from the token swap, the radius scale, the heading rule and the shared-control rules below.

### 3.3 Shared-control rules (globals.css:639-704)

"Shared controls, so every page reads as Fog Hour, not only /v3" (globals.css:639). These restyle stock markup by attribute or class, with the `html.fog` prefix.

```css
/* Tabs and view switches read as a timetable board */
html.fog [role="tablist"] {
  gap: 0;
  padding: 0;
  overflow: hidden;
  background: transparent;
  border: 1px solid hsl(var(--foreground));
  border-radius: var(--radius);
}
html.fog [role="tablist"] > [role="tab"] {
  align-self: stretch;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  color: hsl(var(--muted-foreground));
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
html.fog [role="tablist"] > [role="tab"] + [role="tab"] {
  border-left: 1px solid hsl(var(--border));
}
html.fog [role="tablist"] > [role="tab"][aria-selected="true"] {
  background: hsl(var(--foreground));
  color: hsl(var(--background));
}

/* Section navigation under the header: ruled timetable tabs */
html.fog [data-fog-sections] :is(a, button) {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
html.fog [data-fog-sections] a[aria-current="page"] {
  border-color: hsl(var(--foreground));
}

/* The one primary action on an event: dã quỳ yellow with a lamp glow */
html.fog .event-join-action {
  background: hsl(var(--sun));
  color: hsl(var(--sun-foreground));
  box-shadow: var(--fog-glow);
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}
html.fog .event-join-action:hover {
  background: hsl(var(--sun) / 0.92);
}

/* Interactive pills and round icon buttons become timetable cells too.
 * Avatars, dots and form toggles keep their circle. */
html.fog :is(a, button, [role="button"]).rounded-full:not([role="switch"], [role="radio"], [role="checkbox"]) {
  border-radius: var(--radius);
}

/* Small chips and filters read as timetable labels */
html.fog .rounded-pill:is(.text-xs, .text-sm, [class*="text-[1"]) {
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
```

And two unprefixed rules at the end of the file (globals.css:1175-1183):

```css
/* Event joining: restrained light, clear hierarchy, no moving decoration. */
.event-join-card {
  border-color: hsl(var(--primary) / 0.16);
  background: linear-gradient(135deg, hsl(var(--primary) / 0.055), transparent 65%), hsl(var(--card));
  box-shadow: 0 8px 32px -20px hsl(var(--primary) / 0.3);
}
.event-join-action {
  box-shadow: 0 4px 18px -7px hsl(var(--primary) / 0.5), inset 0 1px 0 rgb(255 255 255 / 0.15);
}
```

The second one is a leftover: `html.fog .event-join-action` always wins.

---

## 4. Component recipes

Class lists are quoted from the source. "Resolved" is what they compute to under Fog Hour. Each recipe has a `dl-*` equivalent in `tokens.css`.

### 4.1 The primary sun action

There are two implementations with slightly different numbers.

**A. `.event-join-action` on a shadcn `<Button>`: the event page.**

```tsx
<Button onClick={handleRsvp} disabled={isPending} className="event-join-action min-h-12 w-full text-base">
  {isPending ? "..." : t("signInToJoin")}
</Button>
```

(`components/events/rsvp-button.tsx:517`.) Measured on the live page:

| Property | Value |
|---|---|
| Size | 324 x 48px (full width of the card's content box, `min-height: 48px`) |
| Padding | 8px 16px |
| Fill | `hsl(var(--sun))`: `rgb(246, 193, 60)` dark, `rgb(242, 178, 28)` light |
| Text | `rgb(36, 27, 0)`; 13px / 24px line-height / 700 / uppercase / 1.43px tracking |
| Radius | 3px |
| Shadow | `--fog-glow` (see 1.5) |
| Hover | fill at 92% alpha |
| Press | `scale(0.97)`, `opacity: 0.9`, 150ms; haptic "light" |
| Disabled | `opacity: 0.5`, no pointer events; the label becomes `"..."` while pending |
| Focus | **none visible.** The glow `box-shadow` (specificity 0,2,1) outranks Tailwind's `focus-visible:ring-1` (0,2,0), which is also a box-shadow, and `focus-visible:outline-none` removes the outline. |

The same class is used on the arrival check-in buttons (`components/arrival/event-arrival-card.tsx:35-36`, `guest-arrival.tsx:231,252`).

**B. `.fog-cta`: the home featured card.** A `<span class="fog-cta fog-scoop">` inside a whole-card link with class `group` (`fog-featured-card.tsx:161-164`): 48px min height, 24px side padding, **12.5px** label, an `ArrowUpRight` icon at 16px after the label, lifts 1px on card hover and presses to `translateY(1px) scale(0.98)`.

**Where the sun actually appears on the event page today**

| Viewer state | Main button | Style |
|---|---|---|
| Signed out | "SIGN IN TO JOIN" | sun, 48px |
| Signed in, no RSVP | "I'm going" (or "Join waitlist") | **default pine button, 36px** (`rsvp-button.tsx:641-647`) |
| Signed in, interested | "I'm going" | default pine button, 36px (`rsvp-button.tsx:613-619`) |
| Going | none. "You're going!" in green text, "Change RSVP" disclosure | text |
| Going, arrival window open | "Check in" | sun, 48px |
| Past event | feedback UI | no sun |

### 4.2 Button (`components/ui/button.tsx`)

Base: `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.97] active:opacity-90 touch-manipulation select-none`

| Variant | Classes | Resolved |
|---|---|---|
| `default` | `bg-primary text-primary-foreground shadow hover:bg-primary/90` | pine fill, dark-pine text |
| `outline` | `border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground` | 1px `--input` border on page colour; ink text |
| `secondary` | `bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80` | quiet fill |
| `ghost` | `hover:bg-accent hover:text-accent-foreground` | text only until hover |
| `link` | `text-primary underline-offset-4 hover:underline` | pine text |
| `destructive` | `bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90` | red fill |

| Size | Classes | Height | Text |
|---|---|---|---|
| `default` | `h-9 px-4 py-2` | 36px | 14 / 20px, 500 |
| `sm` | `h-8 rounded-md px-3 text-xs` | 32px | 12 / 16px, 500 |
| `lg` | `h-10 rounded-md px-8` | 40px | 14 / 20px, 500 |
| `icon` | `h-9 w-9` | 36 x 36px | icon 16px |

All are 3px-cornered under Fog Hour. Icons inside are forced to 16px by `[&_svg]:size-4`, whatever class the icon carries. Every click fires a 3ms "light" haptic (`lib/haptics.ts`). A `loading` prop prepends a spinning `Loader2`.

Outline button measured in the header ("Sign in"): 65 x 32px, 1px border `rgb(33, 48, 44)`, padding 0 12px, 12px / 500, `shadow-sm`.

### 4.3 Card (`components/ui/card.tsx`)

`rounded-xl border bg-card text-card-foreground shadow` resolves to a 4px radius, a 1px `--border` line, the `--card` fill and Tailwind's `shadow`. Parts: `CardHeader` `p-6` with `space-y-1.5`; `CardTitle` (a `div`) `font-semibold leading-none tracking-tight`; `CardDescription` `text-sm text-muted-foreground`; `CardContent` `p-6 pt-0`; `CardFooter` `flex items-center p-6 pt-0`.

On the event page every card overrides the padding to **`p-4` (16px)**: the join card, Who's going, Organizer, Moments. "More at …" keeps the stock header (`p-6 pb-3`) and content (`p-6 pt-0`), so its text sits 25px from the card edge while its neighbours sit 17px in.

**Join card** = `<Card className="event-join-card">` with `<CardContent className="p-4 space-y-4">` (page.tsx:1307-1308). Measured: 358 x 341px signed out, border `rgba(97, 189, 152, 0.16)`, radius 4px, a diagonal pine wash from the top-left (5.5% to transparent at 65%) over `--card`, shadow `rgba(97, 189, 152, 0.3) 0 8px 32px -20px`. Rows inside are separated by 16px: date and time (20px `Calendar` icon, 12px gap), online indicator, going count (signed in only), contact links, an `<hr>`, the RSVP control, the games block, the check-in card, feedback badge, "Add to calendar" (signed in only).

Inner bordered blocks without the Card component use `rounded-xl border bg-card p-4` (games: `event-game-plan.tsx:14`) or `rounded-lg border p-3` (community opt-in: `community-rsvp.tsx:33`).

### 4.4 Chips, pills and badges

| Chip | Classes (source) | Resolved |
|---|---|---|
| Label chip on a photo | `fog-chip fog-chip-glass` (`fog-featured-card.tsx:134`) | 26px, 2px corners, 10.5px / 700 / uppercase, white on blurred ink; optional 14px icon |
| LIVE chip | `fog-chip fog-chip-live` + `<span class="h-1.5 w-1.5 animate-pulse rounded-full bg-current">` (`fog-featured-card.tsx:126-131`) | red `#DE3F44`, white text, 6px pulsing dot |
| Attendee chip | `flex items-center gap-2 px-3 py-1.5 rounded-pill text-sm transition-colors bg-muted hover:bg-muted/80` (`attendee-list.tsx:36-42`) | **32px tall**, 3px corners, 20px avatar + name, **uppercase +0.06em** (side effect of the pill rule), name truncated at 100px, "+N" for plus-ones in muted |
| ... followed person | `bg-primary/10 ring-1 ring-primary/30 hover:bg-primary/15` | pine wash with a 1px pine ring; followed people sort first |
| ... waitlist / interested | `bg-transparent border border-dashed border-muted-foreground/40 text-muted-foreground`, avatar at 60% opacity | dashed outline |
| Tag chip | `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border/50 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-95 transition-all` (`clickable-tag-list.tsx:52`) | 38px tall, 16px icon + label; up to 5 tags |
| Contact link chip | `inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-primary hover:bg-muted` (`event-contact-links.tsx:18`) | 44px, pine text, 20px platform icon (or a 40px round community image) |
| Game chip | `inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg border px-3 text-sm font-medium hover:bg-accent` (`event-game-plan.tsx:24`) | 44px; game name in ink, mode in muted |
| Overlay chip on event cards | `px-2 py-0.5 bg-black/60 backdrop-blur-sm text-white text-xs font-medium rounded-pill` (`event-card-framed-server.tsx:105-124`) | 20px tall, uppercase; `bg-orange-500/90` when full, `bg-amber-500/90` for "Popular" |
| Series badge | `inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium`; `bg-secondary text-secondary-foreground` or overlay `bg-black/60 text-white backdrop-blur-sm` (`series-badge.tsx:30-34`) | 12px `Repeat` icon + a short recurrence label (the file's example: "Weekly on Tuesday") |
| Badge | `inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold`; variants default / secondary / destructive / outline (`badge.tsx:7-19`) | 22px tall, 3px corners |
| Divider label | 1px rule, `text-xs text-muted-foreground` label, 1px rule (`attendee-list.tsx:105-111`) | "Interested (1)" |

### 4.5 Tabs, time board, section rail

**Tabs** (`components/ui/tabs.tsx` + globals.css:642-667). `TabsList` is `inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1`; Fog turns it into a 36px-tall box with a 1px **ink** border, 3px corners, no padding, no gap. Each tab: `px-3 py-1`, 11px / 600 / uppercase / +0.1em, muted text, a 1px `--border` divider between neighbours. Selected: ink fill, page-colour text (an inverted cell). No animation between tabs.

**Time board** (`components/home/v3/fog-time-board.tsx:42-57`), the larger sibling: `fog-scoop grid w-full auto-cols-fr grid-flow-col overflow-hidden border border-foreground`; cells `fog-cap flex min-h-12 items-center justify-center gap-2 border-l border-border px-4 text-center leading-tight text-muted-foreground hover:bg-foreground hover:text-background active:bg-foreground active:text-background`. 48px cells, equal widths, inverted on hover and press, a 6px red pulsing dot with a 10px glow in front of the "live" cell.

**Section rail** (`components/navigation/content-nav.tsx:9-11, 26`): a row under the header, `border-t border-border/40`, 8px side padding, horizontally scrollable. Items `min-h-11 … border-b-2 px-2 text-sm font-medium`, restyled by `[data-fog-sections]` to 11px / 600 / uppercase / +0.1em. Current item: ink text and a **2px ink underline** (the class says `border-primary`; the Fog rule replaces it with `--foreground`). On phones there are four equal-width items: Events, Experiences, Moments, Dating. Rentals and a "More" dropdown appear from 1024px. Measured: 44px tall, labels `rgb(162, 180, 173)`, current `rgb(234, 241, 237)`.

### 4.6 Avatar

`components/ui/avatar.tsx` (Radix) + `components/ui/user-avatar.tsx`: `relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full`, image `object-cover`, served through the image CDN.

| Size | Class | px | Used |
|---|---|---|---|
| `xs` | `h-5 w-5` | 20 | attendee chips |
| `sm` | `h-8 w-8` | 32 | comment authors, stacked faces |
| `md` | `h-10 w-10` | 40 | default; organizer row |
| `lg` | `h-12 w-12` | 48 | lists |
| `xl` | `h-24 w-24` | 96 | profile header |

Fallback: a `bg-primary/20` disc holding up to two initials taken from the `alt` text, or a `User` icon at half the avatar's size in muted colour when there is no name. Stacked faces use `-space-x-2` with `ring-2 ring-background` (`event-comments-section.tsx:184-190`). The header avatar is 36px with `ring-2 ring-border/50` (`user-menu.tsx:99`). Verified users get a gold glow ring and a diamond badge (`components/ui/verified-badge.tsx`, hard-coded ambers `#fbbf24`, `#f59e0b`, `#d97706`).

Avatars are always circles. That is the one deliberate exception to the timetable corners.

The organizer row on the event page does not use this component: it is a raw `<img class="w-10 h-10 rounded-full object-cover">` or a `bg-primary/20` disc with one initial (page.tsx:1910-1937).

### 4.7 Header (`components/site-header.tsx`)

`sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80`. Measured on the event page: 102px tall in total, background `rgba(10, 21, 19, 0.8)`.

| Row | Height | Contents |
|---|---|---|
| 1 | 56px (`h-14`), 16px side padding from 360px wide | Left: wordmark "ĐàLạt.app" (display, 20px, 800, -0.035em, links home) and a 36px language button showing the locale's flag emoji at 20px. Right: search (40px, 20px `Search` icon, muted), create "+" (44px, signed in only), then "Sign in" (outline, 32px) or a notification bell and a 36px avatar. |
| 2 | 44px + 1px top rule | the section rail (4.5) |
| 3 | 44px + 1px top rule, only when in-app history exists | "← Back" and "Forward →": `min-h-11 px-2.5 text-sm font-medium rounded-md hover:bg-muted`, 16px arrows (`history-controls.tsx:8`) |

There is no theme toggle in the header ("theme choice lives in Settings"), no hamburger and no page title.

**On event pages the header is not sticky.** `event-page.css:2-9` sets `position: static`, `backdrop-filter: none` on everything marked `data-floating-chrome`.

### 4.8 Bottom navigation (`components/navigation/mobile-bottom-nav.tsx`)

`fixed inset-x-0 bottom-0 z-50 border-t border-border/60 bg-background pb-[env(safe-area-inset-bottom)] lg:hidden`. The inner row is `h-16 max-w-md px-2`: 64px tall, centred, capped at 448px.

Four equal tabs: **Map** (`MapPin`), **Calendar** (`Calendar`), **Rentals** (`House`), **More** (`Ellipsis`). Each is `fog-cap flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-center leading-tight transition-colors active:scale-95`: a 20px icon above an 11px uppercase label. Inactive is muted; active is ink with the icon stroke raised to 2.5. No pill, no fill, no dot.

"More" opens a panel above the bar: `absolute inset-x-0 bottom-full border-t border-border/60 bg-background px-4 py-2 fog-shadow`, rows `min-h-12 gap-3 px-2 text-sm font-medium` with 20px icons (Venues, News, People when that feature is enabled, Games, Activity, Loyalty; `secondary-links.ts:4-13`), over a `bg-black/40` backdrop. Escape and backdrop tap close it.

The file states its own constraint: "Deliberately no backdrop blur or transform: on iOS either one makes WebKit re-composite the bar while the address bar collapses mid-scroll, which reads as the bar jumping. Height is fixed (4rem + safe area), never vh." (`mobile-bottom-nav.tsx:142-145`.)

The page reserves room with `pb-[calc(4rem+env(safe-area-inset-bottom))]` on `main[data-app-content]`. **On event pages** the bar is static, sits after the content (measured at y = 3168 of 3326) and the reserved padding is removed.

### 4.9 Footer (`components/global-footer.tsx`)

`border-t py-4 lg:py-6 mt-auto mb-20 lg:mb-0` (the 80px bottom margin is dropped on event pages). Line one: "Made with ♥ for Đà Lạt, Vietnam", 14px muted, with a filled `red-500` heart at 16px. Line two: About · Blog · News · Discover · Rentals · goldenfocus.io · RSS, 12px at 60% muted. Measured 93px tall.

### 4.10 Venue row, organizer row, related-event rows

**Venue row** (`components/events/event-location.tsx:25-33`): `group flex min-h-14 items-start gap-3 rounded-xl border border-border/60 bg-card/50 p-3 transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring`, 16px above and below. A 20px `MapPin` in `primary/80`, the name (16 / 24, 500), the address (14 / 22.75, muted), a 16px `ArrowUpRight` in muted that turns pine on hover. The whole row is one link to Google Maps directions in a new tab. Measured 358 x 99.5px with a two-line address. Guests-only lines can follow: arrival notes (14px muted), and `Lock` + "Exact address revealed after you RSVP".

**Organizer row** (page.tsx:1895-1941): a Card with `p-4`; label "Organized by" (14px muted, 8px below); a link row `flex items-center gap-3 hover:bg-muted p-2 -m-2 rounded-lg` with a 40px round avatar and the name (16px, 500). Measured 358 x 102px.

**Related events** (`more-at-venue.tsx`, `more-from-organizer.tsx`): Card; title row with a 16px `MapPin` and "More at <venue link>"; up to three rows `block p-3 -mx-3 rounded-lg hover:bg-muted`, each a 48px square thumbnail (3px corners), a title (16px, 500, one line) and a meta line (12px `Calendar` + "Dec 9 · Tiệm Ăn Nhà Làm", 14px muted); a centred pine link "All events at this venue →". Measured 358 x 366px for three rows; each row 72px.

### 4.11 Poster frame and photo gallery

**Poster** (`components/events/event-media-display.tsx:65-87`): a `<button>` with `w-full rounded-lg overflow-hidden relative group cursor-pointer aspect-[3/4] max-h-[60vh] md:aspect-video md:max-h-none`; image `object-contain md:object-cover`, `transition-transform group-hover:scale-[1.02]`; on hover a 20% black veil and a centred `Expand` icon in a round black-50% disc. Tap opens a lightbox (`bg-black/95`, blurred copy of the image behind at 40%, close button top right, image `max-w-[95vw] max-h-[90vh] object-contain`, hint text at the bottom in white 50%).

Measured: **358 x 398.4px**. The 3:4 box would be 477px tall, but `max-h-[60vh]` caps it at 60% of the 664px viewport. A 4:5 poster shown with `object-contain` in that box is 318.7 x 398.4px with a 19.6px empty band on each side, and the band is the page colour because the frame has no fill. From 768px the frame is 16:9 with `object-cover`, which crops a 4:5 poster to its middle 45%.

Sponsored events wrap the poster in `rounded-xl ring-2 ring-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.25)]` (page.tsx:1672, 1758). A credit line may follow: `© name`, 12px muted, right-aligned.

**Gallery** (`components/events/promo-media-section.tsx:304-325`): `grid gap-3 grid-cols-2 sm:grid-cols-4`, first 8 items, then a "+N" tile. Measured: two 173px columns, 12px gap. Each cell is a square thumbnail (`aspect-square rounded-lg bg-muted`, `object-cover`, hover `scale-105`, a 40px round play disc on videos) and, 8px below it, an action bar: `flex items-center gap-1 rounded-xl border border-border/50 p-1` holding three icon buttons (`Share2`, `Download`, `Images`, 16px each, `min-h-11 min-w-11 flex-1 rounded-lg px-2 text-xs hover:bg-emerald-500/10`). The bar is 173 x 54px. The "+N" tile is `aspect-square rounded-lg bg-muted text-muted-foreground` with the count at 14px / 500. Nine cells cost **1,185px** of page height.

### 4.12 Sheets, dialogs, menus

| Surface | Classes | Notes |
|---|---|---|
| Overlay | `fixed inset-0 z-50 bg-black/80`, fades in and out | sheets and dialogs |
| Sheet (`ui/sheet.tsx`) | `fixed z-50 gap-4 bg-background p-6 shadow-lg`; bottom variant `inset-x-0 bottom-0 border-t`, slides from the bottom, **500ms in, 300ms out** | close "X" 16px at top right, 32px hit area, 70% opacity |
| RSVP questionnaire sheet | `side="bottom"` + `h-[90vh] p-0 rounded-t-2xl` (`rsvp-button.tsx:480`) | 90% of the viewport, 6px top corners |
| Dialog (`ui/dialog.tsx`) | centred, `w-full max-w-lg border bg-background p-6 shadow-lg sm:rounded-lg`, zoom 95% + fade, 200ms | square corners below 640px |
| Dropdown / popover | `z-50 min-w-[8rem] rounded-md border bg-popover p-1 text-popover-foreground shadow-md`; items `rounded-sm px-2 py-1.5 text-sm focus:bg-accent`, 16px icons | uses `--popover`, the third surface tone |
| Toast (sonner) | top centre, page-colour fill, 1px border | on event pages toasts are placed in the document flow, not over it (`event-page.css:32-62`) |
| Photo lightbox | `fixed inset-0 z-50 bg-black/95` | round close button becomes 3px-cornered via the pill rule |

### 4.13 Fields

Input (`ui/input.tsx`): `flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring md:text-sm`. 36px tall, 16px text on phones (so iOS does not zoom) and 14px from 768px. The comment box is a textarea `min-h-[44px] max-h-[120px]` beside a 44 x 44px send button (`Send` 20px). Skeletons are `animate-pulse rounded-md bg-muted`.

### 4.14 Event cards (home and lists)

`components/events/event-card-framed-server.tsx`: a Card `overflow-hidden rounded-xl transition-all duration-200 active:scale-[0.98] active:opacity-90 border-border/50 hover:border-foreground/20 hover:shadow-lg`; photo `aspect-[4/5]`. `image_fit === "cover"` fills the frame with `object-cover` and an optional focal point; otherwise the whole image is shown with `object-contain` **over a blurred, 110%-scaled, 60%-opacity copy of itself**, so there are no empty bands. Body `p-3 sm:p-4`: title (`h3`, 14px, 600, two lines), then meta rows with 14px icons (`Calendar`, `MapPin`, `Users`) at 12px muted. Grid: `grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5`. Sponsored cards get `border-2 border-amber-400/80` and an amber glow.

**Home featured card** (`fog-featured-card.tsx:72-167`): `fog-scoop-lg fog-shadow group relative isolate block aspect-[4/5] max-h-[36rem] w-full overflow-hidden bg-[hsl(169_35%_6%)] text-white sm:aspect-[16/9] lg:aspect-[2/1]`. Layers bottom to top: photo (`fog-drift` when it fills the frame), WebGL fog canvas (z 1), `.fog-scrim` (z 2), `.fog-frame-line` (z 3), content (z 5). Chips sit at `top-5 inset-x-5`; the bottom block is `p-6`: venue in `.fog-cap` at 85% opacity, the title, then a row with "N going" (16px `Users`, 14px / 500) on the left and the `.fog-cta` on the right.

### 4.15 Touch targets

| Control | Size | Meets 44px |
|---|---|---|
| Sun button | 324 x 48 | yes (measured) |
| Section-rail items | about 90 x 44 | yes (measured) |
| Bottom-nav tabs | 93.5 x 64 | yes (measured) |
| Series icon button | 44 x 44 | yes (measured) |
| Venue row | 358 x 99.5 | yes (measured) |
| Contact link chip, game chip | 44 tall | yes (measured) |
| "Read more" | 95 x 44 | yes (measured) |
| Gallery action buttons | 51.7 x 44 | yes (measured) |
| "Sign in to see who's attending" | 227 x 44 | yes (measured) |
| Related-event rows | 332 x 72 | yes (measured) |
| "Change RSVP", "Show original" | `min-h-11` | yes (code) |
| Comment send | 44 x 44 | yes (code) |
| Time-board cells, "More" menu rows | 48 tall | yes (code) |
| Header search | 40 x 40 | **no** (measured) |
| Language button | 36 x 36 | **no** (measured) |
| Share button | 36 x 36 | **no** (measured) |
| Header "Sign in" | 65 x 32 | **no** (measured) |
| Wordmark (home link) | 93 x 28 | **no** (measured) |
| Breadcrumb "Events" | 31 x 36 | **no** (measured) |
| "All events at this venue" | 308 x 28 | **no** (measured) |
| Venue name link inside "More at …" | 130 x 20 | **no** (measured) |
| Footer links | 16 tall | **no** (measured) |
| "I'm going", "Interested", "Cancel RSVP" | 36 tall | **no** (code: default `Button`) |
| "Add to calendar" | 32 tall | **no** (code: `size="sm"`) |
| Attendee chips | 32 tall | **no** (code; 32px confirmed on the owner's screenshot) |
| Tag chips | 38 tall | **no** (code; the file's comment claims 44px) |
| "Just interested" / "Not interested" text buttons in the waitlist and interested states | 20 tall | **no** (`rsvp-button.tsx:588-592, 620-624`; the same button in the going state has `min-h-11`) |
| Sheet and dialog close "X" | 32 x 32 | **no** (code) |
| Tabs | 34 tall | **no** (code) |

### 4.16 Layout, spacing and the page as built

- Page container: `container max-w-4xl mx-auto px-4 py-8`. 16px gutters, 32px top and bottom, 896px cap.
- Grid: `grid grid-cols-1 gap-8 lg:grid-cols-3`. One column below 1024px; from 1024px a two-thirds main column and a one-third sidebar.
- Main column: `space-y-6` (24px between blocks). Sidebar: `space-y-4` (16px).
- The spacing steps actually in use: 4, 6, 8, 12, 16, 24, 32px.
- Breakpoints are Tailwind's defaults: 640, 768, 1024, 1280, 1536px. Header padding also changes at 360px.
- Z-order: header and bottom nav 50, overlays 50, search dialog 100 / 101, celebration 9999.
- `scrollbar-gutter: stable` on `html`; anchor targets use `scroll-mt-20`.

Measured block positions, signed out, Pine Night, 390 x 664 viewport:

| Block | Top (px) | Height (px) |
|---|---|---|
| Header: wordmark row + section rail | 0 | 102 |
| Breadcrumb and share button | 126 | 36 |
| Title (`h1`, three lines, 302px wide beside the series button) | 178 | 112.5 |
| Venue row | 318.5 | 99.5 |
| Join card | 434 | 341 |
| ... date and time | 453 | 42 |
| ... external link chip | 511 | 44 |
| ... **sun button** | **588** | 48 |
| ... games block | 652 | 106 |
| Description, clamped to three lines | 795 | 72 |
| "Read more" | 871 | 44 |
| **Poster** | **939** | 398.4 |
| Photo gallery (8 tiles + "+6") | 1367 | 1185 |
| **"Sign in to see who's attending"** | **2576** | 44 |
| Organizer card | 2652 | 102 |
| More at venue | 2770 | 366 |
| Bottom nav (in flow) | 3168 | 65 |
| Footer | 3233 | 93 |
| **Page total** | | **3326** |

The first 664px hold the header, breadcrumb, title, venue, date and the sun button. The poster begins 1.4 screens down and who-is-going 3.9 screens down. After the join card leaves the screen (around 640px) no action is visible for the remaining 2,700px.

---

## 5. The rules of the system, as written down

Quoted from code comments, docs and commit messages. These are the stated intentions; section 8 lists where the build departs from them.

| Rule | Source |
|---|---|
| "Dã quỳ (wild sunflower): the one primary action per screen" | globals.css:533 |
| "Dã quỳ yellow — reserved for the single primary action on a screen" | tailwind.config.ts:53 |
| "The one primary action on an event: dã quỳ yellow with a lamp glow" | globals.css:680 |
| "its one primary action per state uses the sun colour"; a secondary link "is an outline link so it does not compete with Start" | docs/events/arrival.md:329-331 |
| "Timetable corners: 3px everywhere, in every theme" | globals.css:542 |
| "rounded-pill = a text chip or filter: a full pill today, a timetable cell under Fog Hour. Avatars, dots and spinners stay on rounded-full." | tailwind.config.ts:95-96 |
| "Interactive pills and round icon buttons become timetable cells too. Avatars, dots and form toggles keep their circle." | globals.css:694-695 |
| "Tabs and view switches read as a timetable board"; "Section navigation under the header: ruled timetable tabs"; "Small chips and filters read as timetable labels"; "Small caps label: timetable headers, chips, tabs" | globals.css:641, 669, 700, 707 |
| "Display face for headlines only; body stays on the system stack." | globals.css:617 |
| "Headline face (h1–h3 and the wordmark). Not preloaded: it swaps in after first paint so it never competes with the LCP image." | app/layout.tsx:7-8 |
| "System font stack — no webfont download (faster FCP than Geist)" | globals.css:12 |
| "Header: wordmark only, theme choice lives in Settings" | globals.css:630 |
| "Photo scrim with a fine static grain, like a mounted print"; "Inset hairline frame on photos" | globals.css:779, 795 |
| "Ticket scoop where the browser can draw it (Chromium 139+); everything else keeps the crisp 3px corner" | globals.css:806-807 |
| "The featured photo sinks behind its frame as the page scrolls. Compositor-only (transform), and off entirely under reduced motion." | globals.css:823-824 |
| "Event joining: restrained light, clear hierarchy, no moving decoration." | globals.css:1175 |
| "Event tasks use one page scroll; persistent app chrome must not cover them." | app/[locale]/events/[slug]/layout.tsx:4 |
| "RSVP remains available in the page instead of a second floating bar." | app/[locale]/events/[slug]/page.tsx:1416 |
| "Keep actionable notices, but place them in the document instead of over it." | event-page.css:32 |
| "Changing your mind is rare: keep it one tap away, not two buttons deep in the card." | rsvp-button.tsx:537 |
| "Check-in is the one thing to do on the night: show it here, only while arrival is open." | page.tsx:1452 |
| Bottom bar: "Deliberately no backdrop blur or transform … Height is fixed (4rem + safe area), never vh." | mobile-bottom-nav.tsx:142-145 |
| Fog canvas: "Decorative only. Budget: starts when the browser is idle (never competes with LCP), draws at half resolution, stops while off screen or in a background tab, holds one still frame under reduced motion, and stays off on Save-Data." | fog-canvas.tsx:40-45 |
| Time board: "links to existing discovery routes and never invents activity when the lifecycle query says nothing is live" | fog-time-board.tsx:11-13 |
| "All interactive elements must have a minimum touch target of 44x44px for mobile usability." "Add `active:` states for immediate touch feedback on mobile." "Use negative margins to maintain visual alignment when adding padding." | `CLAUDE.md` as of commit `46361eb9` (the file was deleted on 2026-08-28 in `08d6cca6`; a dozen docs still cite it) |
| Palette philosophy before Fog: "Distinctive, calm, nature-forward. Pine green primary makes this instantly recognizable." | globals.css:30-31 |

Rules from `AGENTS.md` that bind any event-page design:

- **Visual truth.** No "deterministic fact-art, generic gradient cards, templated event posters, placeholder art, or imagery from another event as an event hero". "Every published event must have a visible hero image." AI imagery "must say that it is AI-generated illustrative imagery and not an actual event photo" in its alt text and caption. "Add 2–4 distinct, relevant images to `promo_media`".
- **Translation is a release requirement.** Twelve locales. Original text is reachable through "the shared `Languages` icon (`OriginalText` / `TranslatedContent`)". "Keep original disclosures outside navigation links/buttons and text clamps."
- **Lâm Viên Square exception.** Unknown time or admission renders as `TBD`, unknown price as `Unknown`.

Voice rules from `VIBE.md`: "Warm, not corporate." "Chill, not anxious." "Keep it short. Vibes die in long paragraphs." "No cringe. Skip the 'Oopsie!' energy." "Dalat flavor. When it fits, nod to coffee, flowers, fog, motorbikes, and the endless spring." Empty states read like "Nothing here yet — be the first to add something!"

The metaphor that ties these together is a **station timetable in the fog**: ruled cells, small capitals, squared corners, quiet ink on mist, and one lamp-yellow light that marks where to go.

---

## 6. Iconography

- **Library:** `lucide-react` `^0.563.0`; the lockfile resolves 0.563.0 (`package.json:60`). `components.json` sets `"iconLibrary": "lucide"`.
- **Drawing style:** lucide defaults: 24 x 24 viewBox, `stroke="currentColor"`, **2px stroke**, round caps and joins, no fill. Measured on the bottom nav: 20 x 20px, `stroke-width: 2px`.
- **Stroke exceptions:** active bottom-nav icon `stroke-[2.5]`; `strokeWidth={1.4}` for large empty-state glyphs in the drink menu and the practice play button; `strokeWidth={3}` for confirmation ticks.
- **Fills:** the footer heart and the play triangles on video tiles are filled. Everything else is outline.
- **Colour:** icons inherit text colour. Meta icons are `text-muted-foreground`; the map pin is `text-primary/80`; icons on photos are white.
- **No emoji as icons,** with one exception that ships today: the language button shows a flag emoji. The share text also starts with 🎉 and 📅 (`event-share-button.tsx:44`).

Sizes in use:

| Class | px | Where |
|---|---|---|
| `w-3 h-3` | 12 | inline with 12 to 14px meta text (calendar in related rows, arrows after text links, series badge) |
| `w-3.5 h-3.5` | 14 | series button glyph, lock hint, card meta on phones, chips |
| `w-4 h-4` / `size-4` | 16 | **everything inside a Button**, tag chips, gallery actions, breadcrumb chevron, back arrow |
| `w-5 h-5` / `size-5` | 20 | row-leading icons (calendar, users, map pin), header actions, bottom nav, section headers, send |
| `w-6 h-6` | 24 | lightbox close and expand, carousel arrows |
| `w-8 h-8` | 32 | empty-state glyphs at 50 to 60% opacity |

Icons on the event page: `Calendar`, `MapPin`, `ArrowUpRight`, `Users`, `Video`, `ExternalLink`, `Lock`, `Repeat` (series), `Music`, `Play`, `Share2`, `Check`, `Gamepad2`, `CalendarPlus`, `Expand`, `Share2` / `Download` / `Images` (gallery), `MessageCircle`, `Send`, `Camera`, `ChevronRight`, `ArrowRight`, `ClipboardCheck`, `Languages` and `Bot` (translation), `Loader2`, `X`, `UserPlus`, `Settings`, `MoreHorizontal`. Tags map to: `Music, Flower2, Brain, Dumbbell, Footprints, Palette, Camera, ChefHat, Wrench, GraduationCap, Compass, Mountain, Trophy, Users, Handshake, PartyPopper, Sparkles, UtensilsCrossed, Coffee, Store, Wine, Tent, Mic2, Frame, Theater, Film, Heart, Droplets, Baby, Sun, Home, Gift, HeartHandshake, CircleDot, Dices` (`clickable-tag-list.tsx:6-12`).

Custom marks: Zalo is a blue-600 rounded square with a white "Z"; WhatsApp is a green-600 composite of two lucide glyphs (`event-link-icon.tsx:13-14`). The verified badge is a hand-drawn diamond SVG on an amber gradient.

---

## 7. Motion

### 7.1 What moves

| Thing | Motion | Duration and curve | Source |
|---|---|---|---|
| Any `<Button>` press | `scale(0.97)` + `opacity: 0.9` | `transition-all`, 150ms, `cubic-bezier(.4,0,.2,1)` | button.tsx:12 |
| `.fog-cta` | lifts 1px on card hover; `translateY(1px) scale(.98)` on press | transform 150ms ease, box-shadow 250ms ease | globals.css:768-777 |
| Event cards | `scale(0.98)` + `opacity: 0.9` on press; photo `scale(1.05)` on hover; border and shadow on hover | 200ms | event-card-framed-server.tsx:94, 165 |
| Tag chips, nav tabs | `active:scale-95` | 150ms | clickable-tag-list.tsx:52, mobile-bottom-nav.tsx:20 |
| Poster hover | `scale(1.02)`, 20% veil, expand icon fades in | 150ms | event-media-display.tsx:77-86 |
| Sheet | slide from edge + overlay fade | **500ms in, 300ms out**, ease-in-out | sheet.tsx:55 |
| Dialog | zoom 95% to 100% + fade | 200ms | dialog.tsx:42 |
| Dropdown / popover | fade + zoom 95% + 8px slide from its side | tailwindcss-animate defaults | dropdown-menu.tsx |
| Theme switch | colour, background, border, shadow, fill, stroke cross-fade; images and video excluded | 300ms ease-out, only while `html.theme-switching` is set (350ms window) | globals.css:496-521, theme-selector.tsx:123-137 |
| Featured photo | scroll-driven `scale(1.12) translateY(4%)` over the first 700px | tied to scroll position | globals.css:825-839 |
| Fog canvas | drifting WebGL noise that clears around the pointer | continuous, half resolution | fog-canvas.tsx |
| LIVE dot, skeletons | `animate-pulse`: opacity 1 to 0.5 to 1 | 2s, `cubic-bezier(.4,0,.6,1)`, infinite | Tailwind |
| Spinners | `animate-spin` | 1s linear | Tailwind |
| `Touchable` wrapper | ripple from the touch point + `scale(0.97)` | ripple 600ms ease-out | ui/touchable.tsx, tailwind.config.ts:108-111 |
| Flip cards (older feeds) | `rotateY(180deg)` | 300ms | event-card.tsx:130 |

Other named animations in `tailwind.config.ts:107-157`: `press-in` 0.1s, `press-out` 0.2s, `shimmer` 2s, `pulse-ring` 1.5s, `bounce-gentle` 2s, `hero-breathe` 20s, `hero-fade-up` 0.6s, `marquee` 20s. Cinema mode has its own set (Ken Burns, crossfade 800ms, slide 700ms).

Haptics accompany motion (`lib/haptics.ts`, Vibration API, so Android only): `light` 3ms on every Button, `selection` 5ms on navigation and tags, `success` 10-50-10ms, `error` 50-100-50ms.

### 7.2 The stated restraint

- Event joining has "no moving decoration" (globals.css:1175).
- The bottom bar never uses transform or blur (iOS re-compositing).
- Decorative motion must be compositor-only and must not compete with the LCP image.
- Under Fog Hour the always-on universal colour transition is switched off, because "the universal rule outranks Tailwind's transition utilities and turns off every transform transition" (globals.css:496-499).

### 7.3 Reduced motion

Handled: `.fog-drift` (only runs under `prefers-reduced-motion: no-preference`), the fog canvas (one still frame), `animate-hero-breathe` and `animate-hero-fade-up` (off), cinema Ken Burns (off) and cinema fades and slides (0.01ms).

Not handled: there is no global reduced-motion rule. Button and card press scaling, hover zooms, sheet and dialog slides, `animate-pulse`, `animate-spin`, ripples and flips all still run.

### 7.4 Global performance rules that affect layout

- `.fixed { contain: layout style; }` (globals.css:941-943): every element with Tailwind's `fixed` class gets layout and style containment.
- `img { content-visibility: auto; }` (globals.css:921-923).
- `.transition-transform, .transition-all, .animate-pulse, .animate-spin { will-change: transform; }` (globals.css:926-931).
- Speculation rules prerender event pages on hover or touch (`app/[locale]/layout.tsx:39-55`), so navigating to an event can feel instant in Chrome.

---

## 8. Inconsistencies and debts on the event page

Grouped so the design brief and the permanent design document can each take what they need. Each item is a fact about today's build.

### 8.1 Hierarchy: what a stranger meets first

1. **The poster is the sixth block.** Order in the upcoming-event branch (page.tsx:1703-1777): title, playlist, venue, join card, description, tags, then the poster. Measured top: 939px on a 664px-tall screen.
2. **The poster frame wastes or crops the poster.** On phones `aspect-[3/4] max-h-[60vh]` with `object-contain` and no fill leaves empty side bands (19.6px each for a 4:5 poster). From 768px, `aspect-video` with `object-cover` cuts a 4:5 poster to its middle 45%, which removes poster text. The home cards already solve this with a blurred copy behind a contained image; the event page does not use that pattern (`event-media-display.tsx:68, 77`).
3. **Who is going is invisible to a stranger.** Signed out, the whole section is one underlined sentence 2,576px down with no card, no faces and no count (page.tsx:1859). The going count in the join card is also hidden: "Spots - only show counts to logged-in users" (page.tsx:1385-1409).
4. **The description is styled as secondary text.** The one paragraph that says what the event is renders in `--muted-foreground`, clamped to three lines (`expandable-text.tsx:38`; page.tsx:1738-1741).
5. **The gallery is 36% of the page.** Each of nine tiles carries its own 54px action bar (share, save, moments), so 1,185px of 3,326px is gallery.
6. **No action stays in reach.** Floating chrome is static on event pages and the floating RSVP bar was removed on 2026-11-04 (commit `c17a37ba`). `components/events/floating-rsvp-bar.tsx` still exists but only tests import it. Below roughly 640px of scroll there is no join control on screen.
7. **The title shares its row with an unlabeled icon.** The series link is a 44px bordered square with a 14px `Repeat` glyph and no visible text (page.tsx:1709-1719). It takes 56px from the title's width (302 of 358px), which pushes this title to three lines.
8. **Price has no home.** The specimen is free, and the page says so only inside the description. The join card has rows for date, online, count and links, but none for price (page.tsx:1306-1488). The data exists (`price_type` and `ticket_tiers` are set in `components/events/event-form.tsx:476-477`), but the page passes `price_type` only to `ActivityGraphQuickFacts`, which renders for Activity Graph events alone (page.tsx:1811-1826).

### 8.2 The "one sun" rule is not applied where it matters most

9. **The signed-in main action is not sun.** "I'm going" is a default pine button, 36px tall (`rsvp-button.tsx:641-647`; also 613-619 for the interested state). The sun style exists only on "Sign in to join" and on check-in.
10. **Three specs for one button.** `.fog-cta` is 12.5px; `.event-join-action` is 13px; `.practice-primary` is declared as sun at 13px (`components/practice/practice.css:14-22`) and then overridden to a neutral glass button at line 49 of the same file, which contradicts `docs/events/arrival.md:329-331`.
11. **The sun button shows no keyboard focus.** The glow box-shadow outranks the focus ring, and the outline is removed (4.1).
12. **Sun cannot be a text or line colour in light mode** (1.62:1 on the page colour). Any design that uses yellow for anything other than a filled button needs a different treatment in Morning Mist.

### 8.3 Type and labels

13. **Six different section-title styles on one page:** "Games at this event" (`h2`, display, 14px / 600), "Comments" (`h2`, display, 18px / 600), "Who's going" (`h3`, display, 16px / 600), "Moments" (`h3`, display, 16px / 500), "More at …" (`div`, system, 16px / 600), "Organized by" (`p`, system, 14px muted). The font differs because the display face is bound to `h1`-`h3` elements and `CardTitle` is a `div`.
14. **Heading outline is thin.** Signed out, the page has one `h1`, one `h2` ("Games at this event", which sits inside the join card) and no `h3`.
15. **People's names are capitalised.** Attendee chips use `rounded-pill text-sm`, so the "timetable label" rule turns "the owner's account" into "the owner's account" and truncates at 100px ("[guest]"). Confirmed on the owner's signed-in screenshot. Nothing in the code suggests this was intended for names.
16. **Dead tracking classes.** `tracking-tight` on the event `h1` and `tracking-[-0.04em]` on the home `h1` are overridden by `html.fog h1` (2.1).
17. **A 20px icon class that renders at 16px.** `Share2` is given `h-5 w-5` (`event-share-button.tsx:62-64`) but Button's `[&_svg]:size-4` wins. Measured 16 x 16.
18. **The display face is still loaded as a preview.** `preload: false` and `display: swap` mean every heading paints in the Arial-metric fallback and then swaps. globals.css:528-529 says to "turn the display font's preload back on" when Fog becomes the default; it is the default and preload is still off. The block comment at globals.css:523-530 still calls it "FOG HOUR PREVIEW … opt-in: /v3".

### 8.4 Colour outside the token set

19. **RSVP states use raw Tailwind colours:** `text-green-600` "You're going!" (3.09:1 on the light card), `text-blue-600` "interested" (3.32:1 on the dark card), `text-orange-600` waitlist (3.34:1 light), `text-red-500` errors (3.53:1 light). `rsvp-button.tsx:533, 573, 609, 558`.
20. **Two error colours in one component.** The signed-out error is `text-destructive` (line 520); the signed-in errors are `text-red-500` (lines 558, 595, 627, 656). `--destructive` itself fails in dark mode (2.78:1) because Fog Hour never re-tuned it.
21. **Emerald, amber, green and two reds.** Gallery actions hover `emerald-500/10` and the save button is `emerald-700` (`promo-media-actions.tsx:33, 91-98`); the sponsor ring is `amber-400` with an `rgba(251,191,36,…)` glow (page.tsx:1672, 1758); the reconfirmation bar is `green-500`; "copied" ticks are `green-500`; live dots are `red-500` while `.fog-chip-live` is `hsl(358 71% 56%)`.
22. **There is no semantic success, warning or info token.** That is why items 19 to 21 exist. The unused `--dalat-hydrangea` and `--dalat-gold-light` pairs are the nearest thing to accent washes in the Fog palette.
23. **Browser chrome colours are pre-Fog.** `themeColor` is `#ffffff` / `#000000` (`app/layout.tsx:32-35`) and the manifest is `#ffffff` (`app/manifest.ts:10-11`), against page colours `#EBEFEC` / `#0A1513`.

### 8.5 Shape and elevation

24. **"3px everywhere" is really 2, 3, 4, 6 and 8px** plus scooped 9 / 18px corners in Chromium and 20 to 28px radii in the practice panel (1.4). Cards are 4px while everything inside them is 3px.
25. **Scoop corners split the audience.** Chrome 139+ draws ticket corners on the home featured card, its button and the time board; iPhones do not. Mockups rendered in Chromium will show scoops that the owner's phone will not.
26. **Cards have no visible elevation in Pine Night.** `Card` uses Tailwind's black 10% `shadow`; `--fog-shadow` is applied to three elements site-wide and none on the event page.
27. **Round buttons around round avatars become square.** The expandable avatar wrapper is `button.rounded-full` (`user-avatar.tsx:80`), so the pill rule gives it 3px corners and a square focus ring around a circular photo. Lightbox close and arrow buttons are squared the same way.
28. **Three avatar implementations:** `UserAvatar`, the organizer's raw `<img>` and initial disc (page.tsx:1910-1937), and a 20px `<img class="w-5 h-5 rounded-full">` in More from organizer (`more-from-organizer.tsx:71`).

### 8.6 Controls and accessibility

29. **Sixteen kinds of control are under 44px** (4.15), including the header's Sign in (32px), Share (36px), "I'm going" (36px), "Add to calendar" (32px) and attendee chips (32px).
30. **Stock button sizes are all under 44px**, so each screen patches height by hand: `min-h-11`, `min-h-12` or `min-h-14` appear on 393 lines of `.tsx` under `app/` and `components/`.
31. **Card padding is inconsistent:** 16px in four cards, 24px in "More at …".
32. **Reduced motion is partial** (7.3).
33. **Hard-coded English in accessible names and labels:** `aria-label="View full flyer"` (`event-media-display.tsx:69`), `Share event` (`event-share-button.tsx:66`), `RSVP Questions` (`rsvp-button.tsx:482`), `Change language (currently …)` (`locale-picker.tsx:128`), `Choose your vibe` (`theme-toggle.tsx:60`), `Notifications` (`notification-bell.tsx:194`). AGENTS.md requires accessible control names to be localized.
34. **Nested `<main>` elements.** The locale layout's `main[data-app-content]` wraps the page's own `<main class="min-h-screen">` (two in the live DOM).
35. **Footer links are 12px at 2.52:1 (light) and 3.79:1 (dark)** and 16px tall.

### 8.7 Leftovers that can mislead a future reader

36. Seven extra themes still selectable, half-skinned, with preview swatches and the name "Evening Cafe" from before Fog (`theme-selector.tsx:10-121`); CSS calls dark "Pine Night".
37. Unprefixed `.event-join-action` shadow (globals.css:1181-1183), `.hero-grain`, `.hero-light-leak`, `hero-breathe` and `hero-fade-up`: styles for a homepage hero that commit `e4f100ae` stopped rendering.
38. Several event-card variants coexist (`event-card.tsx` flip card, `-compact`, `-static`, `-framed`, `-framed-server`, `-immersive`, `event-list-card.tsx`) with different title sizes (14, 16, 18, 24px) and both `rounded-lg` and `rounded-xl` shells.
39. Bottom nav contents changed after the release note: commit `e4f100ae` says "Map, Calendar, News and More"; the code now has Map, Calendar, Rentals, More (commit `8cf3ee65`). There is no Home or Events tab in the bar; the wordmark is the only home link, and on an event page it scrolls away.

---

## 9. Notes for whoever maintains the ritual kit

`$R/kit/base.css` mirrors the tokens correctly. Five small differences from the app, in case pixel fidelity matters:

| Kit `base.css` | App |
|---|---|
| `.fog-cta` font-size `0.8125rem`, with `border-radius: var(--radius)` and its own `:active` | `.fog-cta` is `0.78125rem`, has no radius (it relies on `.fog-scoop`) and reacts to `.group:hover` / `.group:active`. 0.8125rem is `.event-join-action`. |
| `--live` token | no token; `hsl(358 71% 56%)` is hard-coded in `.fog-chip-live` |
| `--radius-sm`, `--radius-xl`, `--radius-2xl`, `--radius-3xl` | named `--fog-radius-sm`, `--fog-radius-xl`, `--fog-radius-2xl`, `--fog-radius-3xl` |
| CONTRACT.md says display weights "400–800" | the variable font covers 200 to 800 |
| `h1, h2, h3, .display { text-wrap: balance }` and a 2px outline focus style | the app balances only the home `h1`; focus is a 1px or 2px ring drawn with box-shadow |

`tokens.css` defines both sets of names, so it works with either. One mechanical caveat: `tokens.css` scopes everything to `[data-theme="dark"]` / `[data-theme="light"]` on an element in the same tree. The kit puts `data-theme` on a shadow host, which an attribute selector inside the shadow root cannot see, so there either wrap the fragment in `<div data-theme="dark">` or rewrite the selectors as `:host([data-theme="…"])` (the file's header says how).

---

## Unverified

- **Signed-in rendering.** No session was available. "I'm going", "You're going!", the going count, Add to calendar, the attendee list, comments and the organizer tools are described from code. The attendee chips' 32px height and capitalised names were confirmed against the owner's screenshot `[owner screenshot 8]`.
- **The Zalo in-app browser's viewport.** Measurements use Playwright's iPhone 14 profile (390 x 664). Zalo's visible height on the owner's phone is not known, and his phone is 440pt wide, where the title wraps to two lines instead of three. Block tops will differ by tens of px.
- **Fonts on a real iPhone.** The captures ran on Linux Chromium, where `system-ui` is not SF Pro. Sizes, weights, line-heights and colours are exact; text widths and wrap points are not.
- **`corner-shape: scoop` on iOS WebKit.** Assumed unsupported, on the strength of the comment at globals.css:806. Not tested on a device.
- **Hex rounding.** A browser may round a channel one step differently from the hex here. The colours in use on the event page were checked and match.
- **Local build.** The repo has no `node_modules`, so Tailwind was not compiled locally. Production CSS stood in for it and matched the source wherever compared.
- **The seven non-Fog themes and layouts from 640px upward** are described from code only.
- **lucide defaults** (24px box, round caps and joins) are from knowledge of the library; only the 2px stroke and 20px size were measured.
- **Vietnamese capitals in chips.** Whether uppercase names such as "[guest]" hurt legibility on real devices was not tested.

## Sources

| Source | Path or URL |
|---|---|
| Tokens, utilities, shared rules | `app/globals.css` (1,183 lines, read in full) |
| Tailwind mapping | `tailwind.config.ts` |
| Fonts, root class, viewport colours | `app/layout.tsx` |
| Theme provider, shell | `app/[locale]/layout.tsx` |
| Event page | `app/[locale]/events/[slug]/page.tsx`, `event-page.css`, `layout.tsx`, `loading.tsx` |
| Primitives | `components/ui/` (`button`, `card`, `badge`, `avatar`, `user-avatar`, `tabs`, `sheet`, `dialog`, `input`, `skeleton`, `touchable`, `expandable-text`, `verified-badge`, `original-text`, `translation-badge`, `dropdown-menu`, `popover`, `image-lightbox`) |
| Fog Hour home | `components/home/v3/` (`fog-canvas`, `fog-featured-card`, `fog-feed`, `fog-headline`, `fog-time-board`) |
| Event components | `components/events/` (`rsvp-button`, `event-location`, `attendee-list`, `event-media-display`, `promo-media-section`, `promo-media-actions`, `more-at-venue`, `more-from-organizer`, `event-game-plan`, `add-to-calendar`, `event-share-button`, `clickable-tag-list`, `series-badge`, `reconfirmation-badge`, `event-contact-links`, `event-link-icon`, `floating-rsvp-bar`, the `event-card*` family) |
| Chrome | `components/site-header.tsx`, `site-header-deferred.tsx`, `global-footer.tsx`, `components/navigation/*`, `components/settings/theme-selector.tsx` |
| Docs | `docs/events/arrival.md` (lines 326-342), `docs/plans/2026-11-17-dalat-modernization-plan.md`, `VIBE.md`, `AGENTS.md`, `components/practice/practice.css`, `lib/preview-channel.ts` |
| History | commits `58794556` (Fog Hour preview, 2026-11-10), `b52f19ba` (square the pills), `e4f100ae` (release, 2026-11-11), `c17a37ba` (remove floating controls, 2026-11-04), `8cf3ee65` (rentals in nav), `46361eb9:CLAUDE.md` (touch-target rule) |
| Production CSS | `https://dalat.app/_next/static/chunks/0ah0mmw7p6a24.css`, `41peav_5zpqns.css`, `0_zd67ydk0qz-.css`, `0d19i_f8k18c8.css` (deployment `dpl_6ELHyaz9H9n8CbDKTt9KWSmBPgN1`) |
| Live page | `https://dalat.app/events/bonfire-night-at-amis-20261202` |
| Evidence images | `[owner screenshots 1-9]` (owner's nine screenshots), `[session capture, not kept] live/shots/live-fold.png` |
| Working files for this report | `[session scratch, not kept] ds-work/` (`resolved.json` token values, `verify/live-computed.json` measured styles in both themes, `verify/verify-dark.png` render of `tokens.css`, `verify/live-light-fold.png`) |
