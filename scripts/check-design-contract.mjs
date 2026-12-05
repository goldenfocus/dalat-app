#!/usr/bin/env node
/**
 * Design contract ratchet — the design rules must stay where agents read them.
 *
 * Why: on 2026-08-28 the repo's CLAUDE.md (394 lines of accumulated warnings)
 * was deleted and its rules were lost. Two months later one "simplify" commit
 * moved the event poster to the middle of the page and dropped four functions
 * without listing them, and a reference app was copied as a new shell with no
 * feature inventory. See docs/design/README.md.
 *
 * Invariants enforced:
 *  1. The design documents exist and are not hollowed out.
 *  2. AGENTS.md still points agents at docs/design.
 *  3. The event page feature inventory still has its ID table.
 *  4. The event page contract still states its measurable parts.
 */
import { existsSync, readFileSync } from "node:fs";

const errors = [];
const read = (path) => (existsSync(path) ? readFileSync(path, "utf8") : null);

const required = [
  ["docs/design/README.md", 1500],
  ["docs/design/rituals.md", 3000],
  ["docs/design/event-page/README.md", 5000],
  ["docs/design/event-page/feature-inventory.md", 5000],
  ["docs/design/event-page/decisions.md", 2000],
];

for (const [path, minChars] of required) {
  const text = read(path);
  if (text === null) errors.push(`${path} is missing.`);
  else if (text.length < minChars) errors.push(`${path} has been cut down to ${text.length} characters (expected at least ${minChars}).`);
}

const agents = read("AGENTS.md");
if (agents === null) {
  errors.push("AGENTS.md is missing.");
} else {
  if (!agents.includes("docs/design/README.md")) errors.push("AGENTS.md no longer points to docs/design/README.md.");
  if (!agents.includes("docs/design/event-page/feature-inventory.md")) {
    errors.push("AGENTS.md no longer names the event page feature inventory.");
  }
}

const inventory = read("docs/design/event-page/feature-inventory.md");
if (inventory !== null) {
  const ids = new Set(inventory.match(/\bF\d{2,3}\b/g) ?? []);
  if (ids.size < 60) errors.push(`feature-inventory.md lists only ${ids.size} feature IDs (expected at least 60).`);
}

const contract = read("docs/design/event-page/README.md");
if (contract !== null) {
  for (const phrase of ["first-screen contract", "Who's going", "Nothing lost", "390×720"]) {
    if (!contract.includes(phrase)) errors.push(`docs/design/event-page/README.md no longer contains "${phrase}".`);
  }
}

if (errors.length > 0) {
  console.error(`\x1b[31mcheck-design-contract FAILED:\n  ${errors.join("\n  ")}\n  These files are the design rules agents must read. Restore them, or change this check in the same commit with the reason.\x1b[0m`);
  process.exit(1);
}

console.log("✓ check-design-contract: design rules, event page contract and feature inventory are in place");
