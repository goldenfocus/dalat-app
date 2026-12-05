import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  FLOWER_FESTIVAL_2026_DATES,
  FLOWER_FESTIVAL_2026_OPENING,
  FLOWER_FESTIVAL_2026_PATH,
  FLOWER_FESTIVAL_EVENT_PATH,
  FLOWER_FESTIVAL_LAST_CHECKED,
  FLOWER_FESTIVAL_PAST_PHOTOS,
  FLOWER_FESTIVAL_PATH,
  FLOWER_FESTIVAL_SOURCES,
} from "./da-lat-flower-festival";

type Messages = {
  events?: { starts?: string; ends?: string };
  flowerFestivalGuide?: Record<string, unknown>;
};

const ROOT = path.resolve(__dirname, "../..");
const SUPPORTED_LOCALES = [
  "en",
  "vi",
  "ko",
  "zh",
  "ru",
  "fr",
  "ja",
  "ms",
  "th",
  "de",
  "es",
  "id",
] as const;

const localizedDates = {
  en: ["20 December", "13 December"],
  vi: ["20/12", "13/12"],
  de: ["20. Dezember", "13. Dezember"],
  es: ["20 de diciembre", "13 de diciembre"],
  fr: ["20 décembre", "13 décembre"],
  id: ["20 Desember", "13 Desember"],
  ja: ["12月20日", "12月13日"],
  ko: ["12월 20일", "12월 13일"],
  ms: ["20 Disember", "13 Disember"],
  ru: ["20 декабря", "13 декабря"],
  th: ["20 ธันวาคม", "13 ธันวาคม"],
  zh: ["12 月 20 日", "12 月 13 日"]
} as const;

function leafKeys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [prefix];
  }

  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    leafKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

function readMessages(locale: string): Messages {
  return JSON.parse(
    readFileSync(path.join(ROOT, "messages", `${locale}.json`), "utf8")
  ) as Messages;
}

describe("Da Lat Flower Festival guide", () => {
  it("uses stable hierarchical routes and the corrected event canonical", () => {
    expect(FLOWER_FESTIVAL_PATH).toBe("/festivals/da-lat-flower-festival");
    expect(FLOWER_FESTIVAL_2026_PATH).toBe(
      "/festivals/da-lat-flower-festival/2026"
    );
    expect(FLOWER_FESTIVAL_EVENT_PATH).toBe(
      "/events/da-lat-flower-festival-2026"
    );
  });

  it("keeps the official 2026 core dates and source audit explicit", () => {
    expect(FLOWER_FESTIVAL_2026_DATES).toEqual({
      editionStart: "2026-12-19",
      closing: "2026-12-31",
    });
    expect(FLOWER_FESTIVAL_LAST_CHECKED).toBe("2026-12-05");
    expect(FLOWER_FESTIVAL_2026_OPENING).toEqual({
      startsAt: "2026-12-20T20:00:00+07:00",
      lastChecked: "2026-12-05",
      sources: {
        visitorGuide: "https://festivalhoadalat.lamdong.gov.vn/thong-tin-can-biet/",
        livestream: "https://festivalhoadalat.lamdong.gov.vn/livestream/",
      },
    });

    const sources = Object.values(FLOWER_FESTIVAL_SOURCES).map(
      (source) => new URL(source)
    );
    expect(sources).toHaveLength(4);
    expect(sources.every((source) => source.protocol === "https:")).toBe(true);
    expect(sources.some((source) => source.hostname === "bvhttdl.gov.vn")).toBe(
      true
    );
    expect(
      sources.every(
        (source) =>
          source.hostname.endsWith("gov.vn") ||
          source.hostname === "vietnamtourism.gov.vn"
      )
    ).toBe(true);
  });

  it("labels every historical photo with a year, creator, license and original source", () => {
    expect(FLOWER_FESTIVAL_PAST_PHOTOS).toHaveLength(3);

    for (const photo of FLOWER_FESTIVAL_PAST_PHOTOS) {
      expect(photo.src).toMatch(/^https:\/\/cdn\.dalat\.app\//);
      expect(photo.year).toMatch(/^20\d{2}$/);
      expect(photo.photographer).toBeTruthy();
      expect(photo.license).toBe("CC BY-SA 3.0");
      expect(new URL(photo.sourceUrl).hostname).toBe("commons.wikimedia.org");
    }
  });

  it("ships the complete guide, archival disclosure and date labels in all 12 locales", () => {
    const english = readMessages("en");
    const expectedKeys = leafKeys(english.flowerFestivalGuide).sort();

    expect(expectedKeys.length).toBeGreaterThan(100);

    for (const locale of SUPPORTED_LOCALES) {
      const messages = readMessages(locale);
      const actualKeys = leafKeys(messages.flowerFestivalGuide).sort();
      const guide = messages.flowerFestivalGuide as {
        common?: { imageAlt?: string; imageCaption?: string };
        edition2026: {
          details: { openingValue: string; openingNote: string };
          faq: { datesAnswer: string };
        };
      };

      expect(actualKeys, locale).toEqual(expectedKeys);
      expect(messages.events?.starts, locale).toBeTruthy();
      expect(messages.events?.ends, locale).toBeTruthy();
      expect(guide.common?.imageAlt, locale).toContain("2024");
      expect(guide.common?.imageCaption, locale).toContain("2024");
      const [ceremony, player] = localizedDates[locale];
      expect(guide.edition2026.details.openingValue, locale).toContain(ceremony);
      expect(guide.edition2026.faq.datesAnswer, locale).toContain(ceremony);
      expect(guide.edition2026.details.openingNote, locale).toContain(player);
      expect(guide.edition2026.details.openingNote, locale).toMatch(
        /<schedule>[^<]+<\/schedule>.*<livestream>[^<]+<\/livestream>/,
      );
      expect(guide.edition2026.faq.datesAnswer, locale).not.toContain("19");
    }
  });
});
