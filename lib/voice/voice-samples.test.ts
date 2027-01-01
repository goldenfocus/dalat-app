// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { locales } from "@/lib/i18n/locales";
import { VOICES } from "./voices";

it("ships a distinct playable MP3 sample for every voice and app language", () => {
  const samples = new Set<string>();
  for (const locale of locales) {
    for (const voice of VOICES) {
      const clip = readFileSync(join(process.cwd(), "public/sounds/voice/v1", locale, voice + ".mp3"));
      expect(clip.length).toBeGreaterThan(5000);
      // MPEG sync word or an ID3 tag. A misplaced HTML error page must fail.
      expect(clip.toString("ascii", 0, 3) === "ID3" || (clip.readUInt16BE(0) & 0xffe0) === 0xffe0).toBe(true);
      samples.add(createHash("sha256").update(clip).digest("hex"));
    }
  }
  expect(samples.size).toBe(locales.length * VOICES.length);
});
