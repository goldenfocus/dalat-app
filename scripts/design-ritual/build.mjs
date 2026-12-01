#!/usr/bin/env node
/* Ritual kit build.
 *   RITUAL_DIR=<ritual folder> node scripts/design-ritual/build.mjs --only <id>   -> dist/preview-<id>.html (one direction, bare device, for screenshots)
 *   RITUAL_DIR=<ritual folder> node scripts/design-ritual/build.mjs               -> dist/index.html (publishable page body) + dist/local.html (same, wrapped for local viewing)
 * A ritual folder holds directions/<id>.html + <id>.json, img/, gallery.json. See docs/design/rituals.md.
 * Env: RITUAL_DIR (defaults to the current directory), LUCIDE_DIR (defaults to node_modules/lucide-static/icons;
 *      install once with: npm i --no-save lucide-static@0.563.0). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KIT = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(process.env.RITUAL_DIR || process.cwd());
const LUCIDE = path.resolve(process.env.LUCIDE_DIR || "node_modules/lucide-static/icons");
const DIST = path.join(R, "dist");
const DIRS = path.join(R, "directions");

const ALWAYS_ICONS = [
  "arrow-left", "arrow-right", "arrow-up-right", "arrow-down", "calendar", "calendar-plus", "calendar-check",
  "check", "check-check", "chevron-down", "chevron-left", "chevron-right", "chevron-up", "clock", "copy",
  "download", "ellipsis", "external-link", "flame", "gamepad-2", "globe", "heart", "house", "images", "info",
  "languages", "lock", "map", "map-pin", "menu", "message-circle", "music", "navigation", "play", "plus",
  "qr-code", "repeat", "search", "send", "settings", "share-2", "sparkles", "star", "ticket", "user",
  "user-plus", "users", "x", "camera", "bell", "bookmark", "eye", "eye-off", "shield-check", "utensils",
  "shirt", "hand", "smile", "trophy", "zap", "moon", "sun", "circle-help", "badge-check", "log-in",
];

const read = (p) => fs.readFileSync(p, "utf8");
const exists = (p) => fs.existsSync(p);

if (!fs.existsSync(LUCIDE)) {
  console.error(`lucide icons not found at ${LUCIDE}. Run: npm i --no-save lucide-static@0.563.0 (or set LUCIDE_DIR).`);
  process.exit(1);
}

function iconInner(name) {
  const file = path.join(LUCIDE, name + ".svg");
  if (!exists(file)) return null;
  const svg = read(file);
  const m = svg.match(/<svg[\s\S]*?>([\s\S]*)<\/svg>/);
  return m ? m[1].replace(/\s+/g, " ").trim() : null;
}

function listDirections(only) {
  if (!exists(DIRS)) return [];
  const order = exists(path.join(R, "gallery.json")) ? JSON.parse(read(path.join(R, "gallery.json"))).order || [] : [];
  let ids = fs.readdirSync(DIRS).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));
  if (only) ids = ids.filter((id) => id === only);
  ids.sort((a, b) => {
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
  });
  return ids.map((id) => {
    const html = read(path.join(DIRS, id + ".html"));
    const metaPath = path.join(DIRS, id + ".json");
    let meta = { id, name: id };
    if (exists(metaPath)) {
      try { meta = { id, ...JSON.parse(read(metaPath)) }; } catch (e) { console.error(`! ${id}.json is not valid JSON: ${e.message}`); }
    }
    return { id, html, meta };
  });
}

function collectIcons(dirs) {
  const names = new Set(ALWAYS_ICONS);
  const missing = [];
  for (const d of dirs) {
    for (const m of d.html.matchAll(/data-i\s*=\s*["']([a-z0-9-]+)["']/g)) names.add(m[1]);
    for (const n of d.meta.icons || []) names.add(n);
  }
  const out = {};
  for (const n of names) {
    const inner = iconInner(n);
    if (inner) out[n] = inner; else missing.push(n);
  }
  return { icons: out, missing };
}

function lintFragment(d) {
  const problems = [];
  if (/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(d.html)) problems.push("fragment must not contain doctype/html/head/body");
  if (/position\s*:\s*fixed/i.test(d.html)) problems.push("position: fixed is not allowed (use .pin-top/.pin-bottom or position:absolute siblings of .scroll)");
  if (/\bdocument\.(querySelector|getElementById|getElementsBy|body|documentElement)/.test(d.html)) problems.push("scripts must use `root`, not `document`");
  if (/\b(100vh|100dvh|100svh)\b/.test(d.html)) problems.push("use 100cqh / height:100% instead of viewport units (the device is a container, not the window)");
  if (!/class\s*=\s*["'][^"']*\bscroll\b/.test(d.html)) problems.push('missing <main class="scroll">');
  if (/https?:\/\/(?!dalat\.app|maps\.google|www\.google\.com\/maps|zalo\.me)[^"' )]+\.(png|jpe?g|webp|gif|svg|css|js|woff2?)/i.test(d.html)) problems.push("external asset URL found: only img/* local files are allowed");
  const imgs = [...d.html.matchAll(/(?:src|href)\s*=\s*["'](img\/[^"']+)["']|url\(\s*["']?(img\/[^"')]+)["']?\s*\)/g)].map((m) => m[1] || m[2]);
  for (const i of new Set(imgs)) if (!exists(path.join(R, i))) problems.push(`image not found: ${i}`);
  return problems;
}

const safeTpl = (html) => html.replace(/<\/template/gi, "<\\/template");
const jsString = (s) => JSON.stringify(s).replace(/</g, "\\u003c");

const FONTS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=swap">`;
const wrap = (body) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>
</head><body>
${body}
</body></html>`;

function runtimeBlock(dirs) {
  const { icons, missing } = collectIcons(dirs);
  if (missing.length) console.error("! unknown lucide icons: " + missing.join(", "));
  const templates = dirs.map((d) => `<template id="frag-${d.id}">\n${safeTpl(d.html)}\n</template>`).join("\n");
  const script = `<script>window.__KIT_BASE__=${jsString(read(path.join(KIT, "base.css")))};window.__KIT_ICONS__=${jsString(icons)};</script>\n<script>${read(path.join(KIT, "device.js"))}</script>`;
  return { templates, script, missingIcons: missing };
}

function ensureLink(name) {
  const dst = path.join(DIST, name);
  const src = path.join(R, name);
  if (!exists(src)) return;
  try { if (fs.lstatSync(dst)) return; } catch { /* create below */ }
  try { fs.symlinkSync(src, dst, "dir"); } catch { /* another build won the race */ }
}

fs.mkdirSync(DIST, { recursive: true });
ensureLink("img");
ensureLink("shots");

const onlyIdx = process.argv.indexOf("--only");
const only = onlyIdx > -1 ? process.argv[onlyIdx + 1] : null;
const dirs = listDirections(only);
if (only && !dirs.length) { console.error(`No direction "${only}" in ${DIRS}`); process.exit(1); }

let failed = false;
for (const d of dirs) {
  const problems = lintFragment(d);
  if (problems.length) { failed = true; console.error(`! ${d.id}: ` + problems.join("; ")); }
}

if (only) {
  const { templates, script } = runtimeBlock(dirs);
  const body = `${FONTS}
<style>html,body{height:100%;margin:0;background:#000}:root{padding:0!important}#dev{width:100%;height:100%}</style>
<div id="dev"></div>
${templates}
${script}
<script>
(function(){var dev=document.getElementById('dev');RitualDevice.mount(dev,{id:${JSON.stringify(only)},state:'guest',theme:'dark'});
window.__setDevice=function(o){if(o.state)dev.dataset.state=o.state;if(o.theme)dev.dataset.theme=o.theme;};})();
</script>`;
  const out = path.join(DIST, `preview-${only}.html`);
  fs.writeFileSync(out, wrap(body));
  console.log(out);
} else {
  const shellPath = path.join(KIT, "shell.html");
  if (!exists(shellPath)) { console.error("kit/shell.html missing"); process.exit(1); }
  const gallery = exists(path.join(R, "gallery.json")) ? JSON.parse(read(path.join(R, "gallery.json"))) : {};
  const { templates, script } = runtimeBlock(dirs);
  const data = { gallery, directions: dirs.map((d) => d.meta) };
  const page = read(shellPath)
    .replace("<!--KIT:FONTS-->", () => FONTS)
    .replace("<!--KIT:TEMPLATES-->", () => templates)
    .replace("<!--KIT:RUNTIME-->", () => script)
    .replace("/*KIT:DATA*/", () => `window.__RITUAL__=${jsString(data)};`);
  fs.writeFileSync(path.join(DIST, "index.html"), page);
  fs.writeFileSync(path.join(DIST, "local.html"), wrap(page));
  console.log(`${path.join(DIST, "index.html")} (${(page.length / 1024).toFixed(0)} KB, ${dirs.length} directions)`);
}
process.exit(failed ? 2 : 0);
