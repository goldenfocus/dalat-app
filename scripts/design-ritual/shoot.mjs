#!/usr/bin/env node
/* Ritual kit screenshots + objective lint for one direction.
 *   RITUAL_DIR=<ritual folder> node scripts/design-ritual/shoot.mjs <id>
 * Writes <ritual>/shots/<id>/:
 *   guest-fold.png        first screen, 390x720 (Zalo in-app browser on an iPhone), dark, signed out
 *   guest-fold-small.png  first screen, 360x640 (small Android), dark, signed out
 *   guest-fold-large.png  first screen, 440x822 (large iPhone inside Zalo: the owner's phone), dark, signed out
 *   guest-p1..pN.png      the whole page, one screen per file, dark, signed out
 *   going-fold.png, going-p1..pN.png   signed in + going
 *   light-fold.png        first screen, light theme, signed out
 *   guest-strip.png, going-strip.png, light-strip.png   all screens side by side (overview)
 *   report.json           landmarks, words on first screen, overflow, small tap targets, errors */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const KIT = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(process.env.RITUAL_DIR || process.cwd());
const id = process.argv[2];
if (!id) { console.error("usage: RITUAL_DIR=<ritual folder> node scripts/design-ritual/shoot.mjs <direction-id>"); process.exit(1); }

const build = spawnSync(process.execPath, [path.join(KIT, "build.mjs"), "--only", id], { encoding: "utf8", env: process.env });
process.stderr.write(build.stderr || "");
if (build.status === 1) process.exit(1);
const buildWarnings = (build.stderr || "").split("\n").filter(Boolean);

const OUT = path.join(R, "shots", id);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const url = pathToFileURL(path.join(R, "dist", `preview-${id}.html`)).href;

const FOLD = { width: 390, height: 720 };
const SMALL = { width: 360, height: 640 };
const LARGE = { width: 440, height: 822 };
const MAX_PAGES = 12;

const browser = await chromium.launch();
const errors = [];

async function open(viewport, scale) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: "dark", hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => { if (!/fonts\.g/.test(r.url())) errors.push("requestfailed: " + r.url()); });
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
  await page.waitForTimeout(500);
  return { ctx, page };
}

const setDevice = (page, o) => page.evaluate((o) => window.__setDevice(o), o);
const scrollTo = (page, y) => page.evaluate((y) => {
  const s = document.getElementById("dev").shadowRoot.querySelector(".scroll");
  if (s) { s.style.scrollBehavior = "auto"; s.scrollTop = y; }
  return s ? s.scrollTop : 0;
}, y);
const metrics = (page) => page.evaluate(() => {
  const s = document.getElementById("dev").shadowRoot.querySelector(".scroll");
  return s ? { scrollHeight: s.scrollHeight, clientHeight: s.clientHeight, scrollWidth: s.scrollWidth, clientWidth: s.clientWidth } : null;
});

async function pages(page, prefix) {
  const m = await metrics(page);
  if (!m) return [];
  const files = [];
  const step = m.clientHeight - 96; // overlap so pinned bars never hide content between shots
  const count = Math.min(MAX_PAGES, Math.max(1, Math.ceil((m.scrollHeight - m.clientHeight) / step) + 1));
  for (let i = 0; i < count; i++) {
    await scrollTo(page, i * step);
    await page.waitForTimeout(220);
    const f = path.join(OUT, `${prefix}-p${i + 1}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
  await scrollTo(page, 0);
  return files;
}

async function strip(files, name) {
  if (!files.length) return;
  const ctx = await browser.newContext({ viewport: { width: files.length * 400 + 10, height: 740 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const tmp = path.join(OUT, "_strip.html");
  fs.writeFileSync(tmp, `<body style="margin:0;background:#222;display:flex;gap:10px;padding:10px">${files.map((f) => `<img src="${path.basename(f)}" style="width:390px;height:720px;display:block">`).join("")}</body>`);
  await p.goto(pathToFileURL(tmp).href, { waitUntil: "load" });
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, name) });
  await ctx.close();
  fs.rmSync(tmp);
}

function lint() {
  const dev = document.getElementById("dev");
  const root = dev.shadowRoot;
  const s = root.querySelector(".scroll");
  const vw = dev.clientWidth, vh = dev.clientHeight;
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  // Pinned bars cover part of the page: content under them is not visible.
  let coverTop = 0, coverBottom = 0;
  [...root.children].forEach((el) => {
    if (el === s || /^(STYLE|SCRIPT)$/.test(el.tagName) || !visible(el)) return;
    const cs = getComputedStyle(el);
    if (cs.position !== "absolute" || cs.pointerEvents === "none") return;
    const r = el.getBoundingClientRect();
    if (r.width < vw * 0.6 || r.height > vh * 0.5) return;
    if (r.top <= 1) coverTop = Math.max(coverTop, r.bottom);
    else if (r.bottom >= vh - 1) coverBottom = Math.max(coverBottom, vh - r.top);
  });
  const landmarks = {};
  root.querySelectorAll("[data-landmark]").forEach((el) => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    const name = el.getAttribute("data-landmark");
    const inPage = s && s.contains(el);
    const winTop = inPage ? coverTop : 0, winBottom = inPage ? vh - coverBottom : vh;
    const entry = { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), fullyInFirstScreen: r.top >= winTop - 1 && r.bottom <= winBottom + 1, startsInFirstScreen: r.top < winBottom && r.bottom > winTop, visibleShare: Math.max(0, Math.min(r.bottom, winBottom) - Math.max(r.top, winTop)) / Math.max(1, r.height) };
    entry.visibleShare = Math.round(entry.visibleShare * 100) / 100;
    if (!landmarks[name] || entry.top < landmarks[name].top) landmarks[name] = entry;
  });
  let wordsFirstScreen = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim();
    if (!t || !n.parentElement || /^(STYLE|SCRIPT|TEMPLATE)$/.test(n.parentElement.tagName) || !visible(n.parentElement)) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.height > 0 && r.top < vh && r.bottom > 0 && r.left < vw && r.right > 0) wordsFirstScreen += t.split(/\s+/).length;
  }
  const smallTargets = [];
  root.querySelectorAll("a, button, [role=button], input, select, summary, label[for]").forEach((el) => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) smallTargets.push(`${(el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40)} (${Math.round(r.width)}x${Math.round(r.height)})`);
  });
  const wide = [];
  s && s.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 && visible(el) && !el.closest("[data-hscroll]")) wide.push(`${el.tagName.toLowerCase()}.${(el.className && el.className.baseVal === undefined ? el.className : "").toString().split(" ")[0]} right=${Math.round(r.right)}`);
  });
  const brokenImages = [...root.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src"));
  const imagesNoAlt = [...root.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src"));
  const unlabeled = [...root.querySelectorAll("button, a")].filter((el) => visible(el) && !(el.textContent || "").trim() && !el.getAttribute("aria-label")).length;
  return {
    viewport: { vw, vh, coveredByPinnedTop: Math.round(coverTop), coveredByPinnedBottom: Math.round(coverBottom) },
    pageHeight: s ? s.scrollHeight : null,
    screens: s ? Math.round((s.scrollHeight / vh) * 10) / 10 : null,
    landmarks,
    wordsFirstScreen,
    horizontalOverflow: s ? s.scrollWidth > s.clientWidth + 1 : null,
    elementsPastRightEdge: wide.slice(0, 12),
    smallTapTargets: smallTargets.slice(0, 25),
    smallTapTargetCount: smallTargets.length,
    brokenImages, imagesNoAlt,
    unlabeledControls: unlabeled,
    missingIcons: [...root.querySelectorAll("[data-missing-icon]")].map((e) => e.getAttribute("data-missing-icon")),
    headings: [...root.querySelectorAll("h1,h2,h3")].filter(visible).map((h) => h.tagName + ": " + h.textContent.trim().replace(/\s+/g, " ").slice(0, 60)),
    h1Count: root.querySelectorAll("h1").length,
  };
}

const report = { id, buildWarnings, states: {} };

// Signed out, dark: the stranger from Zalo.
{
  const { ctx, page } = await open(FOLD, 2);
  await setDevice(page, { state: "guest", theme: "dark" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, "guest-fold.png") });
  report.states.guest = await page.evaluate(lint);
  await strip(await pages(page, "guest"), "guest-strip.png");

  await setDevice(page, { state: "going", theme: "dark" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, "going-fold.png") });
  report.states.going = await page.evaluate(lint);
  await strip(await pages(page, "going"), "going-strip.png");
  await ctx.close();
}
// Small Android.
{
  const { ctx, page } = await open(SMALL, 2);
  await setDevice(page, { state: "guest", theme: "dark" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, "guest-fold-small.png") });
  report.states.guestSmall = await page.evaluate(lint);
  await ctx.close();
}
// Large phone (the owner's: 440x822 inside Zalo on an iPhone Pro Max).
{
  const { ctx, page } = await open(LARGE, 2);
  await setDevice(page, { state: "guest", theme: "dark" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, "guest-fold-large.png") });
  report.states.guestLarge = await page.evaluate(lint);
  await ctx.close();
}
// Light theme sanity.
{
  const { ctx, page } = await open(FOLD, 1);
  await setDevice(page, { state: "guest", theme: "light" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, "light-fold.png") });
  const files = await pages(page, "light");
  await strip(files, "light-strip.png");
  files.forEach((f) => fs.rmSync(f));
  await ctx.close();
}
await browser.close();

report.errors = [...new Set(errors)];
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));

const g = report.states.guest, gs = report.states.guestSmall, gl = report.states.guestLarge;
const mark = (l) => (l ? (l.fullyInFirstScreen ? "FULL" : l.startsInFirstScreen ? `PARTIAL ${Math.round(l.visibleShare * 100)}%` : `BELOW (top ${l.top}px)`) : "MISSING");
console.log(`\n== ${id} ==  page ${g.pageHeight}px = ${g.screens} screens; words on first screen: ${g.wordsFirstScreen}`);
console.log("landmark        390x720        360x640        440x822 (owner's phone)");
for (const name of ["brand", "poster", "title", "when", "where", "price", "host", "who", "cta"]) {
  console.log(`${name.padEnd(15)} ${mark(g.landmarks[name]).padEnd(14)} ${mark(gs.landmarks[name]).padEnd(14)} ${mark(gl.landmarks[name])}`);
}
if (gl.horizontalOverflow) console.log("! horizontal overflow at 440px: " + gl.elementsPastRightEdge.join(" | "));
const extra = Object.keys(g.landmarks).filter((k) => !["brand", "poster", "title", "when", "where", "price", "host", "who", "cta"].includes(k));
if (extra.length) console.log("other landmarks: " + extra.join(", "));
if (g.horizontalOverflow) console.log("! horizontal overflow: " + g.elementsPastRightEdge.join(" | "));
if (g.smallTapTargetCount) console.log(`! ${g.smallTapTargetCount} tap targets under 44px: ` + g.smallTapTargets.slice(0, 8).join(" | "));
if (g.brokenImages.length) console.log("! broken images: " + g.brokenImages.join(", "));
if (g.imagesNoAlt.length) console.log("! images without alt: " + g.imagesNoAlt.join(", "));
if (g.missingIcons.length) console.log("! missing icons: " + g.missingIcons.join(", "));
if (g.unlabeledControls) console.log(`! ${g.unlabeledControls} icon-only controls without aria-label`);
if (g.h1Count !== 1) console.log(`! expected exactly one h1, found ${g.h1Count}`);
if (report.errors.length) console.log("! errors: " + report.errors.join(" | "));
if (buildWarnings.length) console.log("! build: " + buildWarnings.join(" | "));
console.log(`shots: ${OUT}`);
