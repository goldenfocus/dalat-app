import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  triggerTranslationServer: vi.fn(async () => ({
    ok: true,
    localesWritten: 0,
  })),
}));

vi.mock("@/lib/translations", () => ({
  triggerTranslationServer: mocks.triggerTranslationServer,
}));

import {
  evaluateDraftQuality,
  publishReviewEvent,
  qaReviewEvent,
  rejectReviewEvent,
  isChatSentenceTitle,
  normalizePossessiveWeekday,
  isGreetingTitle,
  isScheduleLine,
  isSectionHeaderLine,
  isUrlOrCtaTitle,
  implausibleSingleNightDuration,
  hasMultiDayEvidence,
  hasStoredMultiDayEvidence,
  hasDistinctDatesInRange,
  personalPhotoHeroWaiver,
  implausibleDurationWaiver,
  readReviewOverrides,
  type ReviewEventSnapshot,
  whatsappPmTimeMismatch,
} from "./review-gate";
import { reviewIngestSchema } from "./scout-schema";

const now = new Date("2026-09-11T05:00:00.000Z");

describe("reviewIngestSchema", () => {
  it("accepts evaluate, publish, qa, and reject", () => {
    expect(
      reviewIngestSchema.safeParse({ action: "evaluate", slug: "x" }).success,
    ).toBe(true);
    expect(
      reviewIngestSchema.safeParse({
        action: "publish",
        id: "11111111-1111-4111-8111-111111111111",
      }).success,
    ).toBe(true);
    expect(
      reviewIngestSchema.safeParse({ action: "qa", slug: "x" }).success,
    ).toBe(true);
    expect(
      reviewIngestSchema.safeParse({
        action: "reject",
        slug: "x",
        reasons: ["Wrong city night time"],
      }).success,
    ).toBe(true);
  });

  it("requires reasons for reject", () => {
    const parsed = reviewIngestSchema.safeParse({
      action: "reject",
      slug: "x",
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(
      parsed.error.issues.some((issue) => issue.path.includes("reasons")),
    ).toBe(true);
  });
});

function event(
  overrides: Partial<ReviewEventSnapshot> = {},
): ReviewEventSnapshot {
  return {
    id: "evt-1",
    slug: "sunset-hike",
    title: "Sunset hike Langbiang",
    description:
      "Canonical facts from source: 20 Sep 19:00 at Langbiang, Đà Lạt.",
    starts_at: "2026-09-20T12:00:00.000Z",
    ends_at: null,
    location_name: "Langbiang, Đà Lạt",
    address: "Lạc Dương, Lâm Đồng",
    venue_id: null,
    is_online: false,
    online_link: null,
    image_url: "https://cdn.dalat.app/event-media/hike.jpg",
    image_alt: "Event image from the organizer or venue source.",
    external_chat_url: "https://ticketbox.vn/event/sunset-hike",
    tribe_id: null,
    tribe_visibility: null,
    source_locale: "en",
    source_platform: "scout",
    source_metadata: { source_url: "https://ticketbox.vn/event/sunset-hike" },
    status: "draft",
    updated_at: "2026-09-11T00:00:00.000Z",
    ...overrides,
  };
}

function qualityOptions(
  overrides: { publishedDuplicate?: boolean; promoCount?: number } = {},
) {
  return {
    publishedDuplicate: overrides.publishedDuplicate ?? false,
    now,
    promoCount: overrides.promoCount ?? 2,
  };
}

describe("evaluateDraftQuality", () => {
  it("passes a complete Đà Lạt draft", () => {
    expect(evaluateDraftQuality(event(), qualityOptions())).toEqual([]);
  });

  it("keeps Activity Graph events out of this lane", () => {
    const reasons = evaluateDraftQuality(
      event({ source_platform: "activity-graph" }),
      qualityOptions(),
    );
    expect(reasons.map((reason) => reason.code)).toContain(
      "activity_graph_lane",
    );
  });

  it("fails junk / non-local events", () => {
    const reasons = evaluateDraftQuality(
      event({
        title: "HCMC rooftop party",
        description: "District 1 only",
        location_name: "Saigon",
        address: "D1",
      }),
      qualityOptions(),
    );
    expect(reasons.map((reason) => reason.code)).toContain(
      "not_dalat_locality",
    );
  });

  it("holds a missing hero even when visual_gap.covers includes hero", () => {
    const missing = evaluateDraftQuality(
      event({ image_url: null }),
      qualityOptions(),
    );
    expect(missing.map((reason) => reason.code)).toContain("missing_image");

    const documentedHeroGap = evaluateDraftQuality(
      event({
        image_url: null,
        source_metadata: {
          source_url: "https://lululola.vn/acoustic-live-band",
          visual_gap: {
            reason: "Organizer page has no reusable image",
            covers: ["hero", "promo"],
          },
        },
      }),
      qualityOptions({ promoCount: 0 }),
    );
    expect(documentedHeroGap.map((reason) => reason.code)).toContain(
      "missing_image",
    );
    expect(documentedHeroGap.map((reason) => reason.code)).toContain(
      "missing_promo",
    );

    const legacyGap = evaluateDraftQuality(
      event({
        image_url: null,
        source_metadata: {
          source_url: "https://ticketbox.vn/event/sunset-hike",
          visual_gap: { reason: "Organizer page has no reusable image" },
        },
      }),
      qualityOptions({ promoCount: 0 }),
    );
    expect(legacyGap.map((reason) => reason.code)).toContain("missing_image");
  });

  it("allows a promo gap only when a hero exists and visual_gap covers promo", () => {
    const missing = evaluateDraftQuality(
      event(),
      qualityOptions({ promoCount: 0 }),
    );
    expect(missing.map((reason) => reason.code)).toContain("missing_promo");

    const documented = evaluateDraftQuality(
      event({
        source_metadata: {
          source_url: "https://ticketbox.vn/event/sunset-hike",
          visual_gap: {
            reason: "Organizer posted only one reusable image",
            covers: ["promo"],
          },
        },
      }),
      qualityOptions({ promoCount: 0 }),
    );
    expect(documented.map((reason) => reason.code)).not.toContain(
      "missing_image",
    );
    expect(documented.map((reason) => reason.code)).not.toContain(
      "missing_promo",
    );
  });

  it("accepts WhatsApp message provenance without a web URL", () => {
    const reasons = evaluateDraftQuality(
      event({
        external_chat_url: "whatsapp:120363@g.us/ABCD",
        source_platform: "whatsapp",
        description: "TECHNO CALLING\nOctober 3 from 8pm at Cù Rú, Đà Lạt.",
        source_metadata: {
          message_id: "ABCD",
          group_jid: "120363@g.us",
          time_inferred: false,
          source_text_evidence: "TECHNO CALLING\nOctober 3 from 8pm at Cù Rú",
          is_event_flyer: true,
          extraction: "vision",
        },
      }),
      qualityOptions(),
    );
    expect(reasons.map((reason) => reason.code)).not.toContain(
      "missing_source",
    );
    expect(reasons.map((reason) => reason.code)).not.toContain(
      "missing_source_text",
    );
    expect(reasons.map((reason) => reason.code)).not.toContain("inferred_time");
  });

  it("flags WhatsApp drafts titled with a chat sentence or placeholder", () => {
    for (const title of [
      "Sunday is coming soon, which means it's time to rustle some",
      "Looking forward to seeing everyone tomorrow!",
      "Fresh coffee, good music and",
    ]) {
      expect(isChatSentenceTitle(title)).toBe(true);
    }
    for (const title of [
      "Weekend Sketch Club",
      "TECH CIRCUS !!!",
      "MUSIC AND BRIDGES between the Visible and Invisible Worlds",
      "Văn Mai Hương Live in DaLat | 24.10.2026 tại La Maritza",
      "Coffee Meetup at ThichnMore Café",
    ]) {
      expect(isChatSentenceTitle(title)).toBe(false);
    }
    const sentence = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Sunday is coming soon, which means it's time to rustle some",
        source_metadata: {
          message_id: "AC31",
          time_inferred: false,
          source_text_evidence:
            "Join us at Vui Va Cafe on 25 of October at 10:30 AM",
        },
      }),
      qualityOptions(),
    );
    expect(sentence.map((reason) => reason.code)).toContain(
      "title_sentence_like",
    );
    const placeholder = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Event at Vui Va Cafe",
        source_metadata: {
          message_id: "AC31",
          time_inferred: false,
          title_needs_review: true,
          source_text_evidence: "x at 10:30 AM",
        },
      }),
      qualityOptions(),
    );
    expect(placeholder.map((reason) => reason.code)).toContain(
      "title_sentence_like",
    );
  });

  it("does not flag a possessive weekday event name as sentence-like", () => {
    const evidence = `As this week's host of this Saturday's Coffee Meetup, I invite all you coffee and lovely time lovers at 10:00 @ Rừng Na Ui https://maps.app.goo.gl/1SKj3RKN8BmZVbjp8 . A place with great views, a laid back vibe, where you will find one of the best Egg Coffees in Da Lat and for sure the most amazing Egg Cocoa. Also can find Brûlée Egg Coffee and Cocoa.

I will be there from 09:30 to greet you all, and then at 12:30 we will have lunch at Lẩu Gà Rau Lỗ Bình
https://maps.app.goo.gl/RMxUdzG2ouifUmRN6 (Where we will be serving together delicious Chicken Hot Pot with Lobelia a refreshing wild mountain green native to Vietnam's Northwest and Central Highlands))`;
    expect(normalizePossessiveWeekday("Saturday's Coffee Meetup")).toBe(
      "Saturday Coffee Meetup",
    );
    expect(isChatSentenceTitle("Saturday's Coffee Meetup")).toBe(false);
    expect(isChatSentenceTitle("Saturday Coffee Meetup")).toBe(false);
    expect(isChatSentenceTitle("Saturday is almost here")).toBe(true);
    for (const title of [
      "Saturday's Coffee Meetup",
      "Saturday Coffee Meetup",
    ]) {
      const reasons = evaluateDraftQuality(
        event({
          source_platform: "whatsapp",
          title,
          location_name: "Rừng Na Ui",
          address: "Đà Lạt, Lâm Đồng",
          starts_at: "2026-11-28T03:00:00.000Z",
          source_metadata: {
            message_id: "3BE9A4851E73B0D30AE8",
            time_inferred: false,
            source_text_evidence: evidence,
          },
        }),
        qualityOptions(),
      );
      expect(reasons.map((reason) => reason.code)).not.toContain(
        "title_sentence_like",
      );
    }
  });

  it("flags section-header titles/venues, URL titles, and ambiguous times", () => {
    expect(isSectionHeaderLine("Food & Drinks")).toBe(true);
    expect(isSectionHeaderLine("📍 EVENT DETAILS")).toBe(true);
    expect(isSectionHeaderLine("Food & Drinks Festival")).toBe(false);
    expect(isSectionHeaderLine("Full description and map link")).toBe(true);
    expect(isSectionHeaderLine("Full description and map link:")).toBe(true);
    expect(isSectionHeaderLine("More info:")).toBe(true);
    expect(isSectionHeaderLine("Nature walks in Cau Dat, Da Lat")).toBe(false);
    expect(isGreetingTitle("Hey artists and art enthusiasts!")).toBe(true);
    expect(isGreetingTitle("Calling all photographers!")).toBe(true);
    expect(isGreetingTitle("Hi cả nhà")).toBe(true);
    expect(isGreetingTitle("Weekend Sketch Club – Sunday Sketching")).toBe(
      false,
    );
    expect(isGreetingTitle("Hello Kitty Party")).toBe(false);
    expect(
      isUrlOrCtaTitle(
        "Details here: https://www.facebook.com/share/1HncP1adB8/",
      ),
    ).toBe(true);
    expect(isUrlOrCtaTitle("Paint With BRIGHT WATER!")).toBe(false);
    const headerTitle = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Food & Drinks",
        location_name: "Nông trại của mẹ",
        source_metadata: {
          message_id: "AC4753",
          time_inferred: false,
          source_text_evidence: "Time: Sunday, 15th Nov | 4–7 PM",
        },
      }),
      qualityOptions(),
    );
    expect(headerTitle.map((reason) => reason.code)).toContain(
      "title_section_header",
    );
    const colonHeader = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Full description and map link:",
        location_name: "Mia Mai Art",
        source_metadata: {
          message_id: "AC1C8327411EB15687E094AE6B0EC4C8",
          time_inferred: false,
          source_text_evidence:
            "Full description and map link\nHi friends\n\nOur next 14 km free Nature walks in Cau Dat, Da Lat will take place on this Sunday, November 22, at 9:00 AM",
        },
      }),
      qualityOptions(),
    );
    expect(colonHeader.map((reason) => reason.code)).toContain(
      "title_section_header",
    );
    const greetingTitle = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Hey artists and art enthusiasts!",
        location_name: "Vui Va cafe",
        source_metadata: {
          message_id: "AC68FA8D3DC610F6015FE64E5F3243C5",
          time_inferred: false,
          source_text_evidence:
            "Hey artists and art enthusiasts!\n\nAnother Sunday, another time to rustle some paper, pose and draw!\n\n🗓 When: Sundays, at 10:30 AM\n📍 Where: Vui Va cafe",
        },
      }),
      qualityOptions(),
    );
    expect(greetingTitle.map((reason) => reason.code)).toContain(
      "title_greeting",
    );
    const headerVenue = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "DANCE TALK",
        location_name: "Event Details",
        source_metadata: {
          message_id: "ACD8CC",
          time_inferred: false,
          source_text_evidence: "Indochinois House, 81 An Binh",
        },
      }),
      qualityOptions(),
    );
    expect(headerVenue.map((reason) => reason.code)).toContain(
      "venue_section_header",
    );
    const cta = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Details here: https://www.facebook.com/share/1HncP1adB8/",
        location_name: "Loisongdep",
        source_metadata: {
          message_id: "ACCB62",
          time_inferred: false,
          source_text_evidence: "Paint With BRIGHT WATER! Sat 14 Dec, 2 pm",
        },
      }),
      qualityOptions(),
    );
    expect(cta.map((reason) => reason.code)).toContain("title_url_or_cta");
    const amb = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        title: "Free trial workshop",
        location_name: "Open Studio",
        source_metadata: {
          message_id: "AC8EE7",
          time_inferred: false,
          ambiguous_time: true,
          source_text_evidence: "workshop tomorrow at 8:00",
        },
      }),
      qualityOptions(),
    );
    expect(amb.map((reason) => reason.code)).toContain("ambiguous_time");
  });

  it("flags WhatsApp drafts whose stored time contradicts PM times in the text", () => {
    const text =
      "TECH CIRCUS !!!\nHAPPY OUR> BUY 2 GET 1 - 5pm to 7pm\n🎧 Three Bears · 6–10 PM\n🍺 Bar opens at 3 PM · Closes at 11 PM";
    expect(whatsappPmTimeMismatch("2026-10-23T06:00:00Z", text)).toBe(true);
    expect(whatsappPmTimeMismatch("2026-10-23T11:00:00Z", text)).toBe(false);
    expect(whatsappPmTimeMismatch("2026-10-23T08:00:00Z", text)).toBe(false); // 3 PM bar open is in the text
    expect(
      whatsappPmTimeMismatch("2026-10-03T13:00:00Z", "from 8pm at Cù Rú"),
    ).toBe(false);
    expect(
      whatsappPmTimeMismatch("2026-10-03T03:00:00Z", "Market 10:00, see you"),
    ).toBe(false);
    const reasons = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        starts_at: "2026-10-23T06:00:00Z",
        description: text,
        source_metadata: {
          message_id: "TC",
          time_inferred: false,
          source_text_evidence: text,
        },
      }),
      qualityOptions(),
    );
    expect(reasons.map((reason) => reason.code)).toContain(
      "time_text_mismatch",
    );
  });

  it("holds WhatsApp drafts without source text or with inferred times", () => {
    const noText = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        external_chat_url: "whatsapp:120363@g.us/SELFIE",
        description:
          'Shared in the "Garden of Mindfulness" WhatsApp group of the Life in Đà Lạt community.',
        source_metadata: {
          message_id: "SELFIE",
          time_inferred: false,
          extraction: "vision",
          is_event_flyer: false,
          image_kind: "photo_of_people",
          personal_photo_hero: true,
        },
      }),
      qualityOptions(),
    );
    expect(noText.map((reason) => reason.code)).toEqual(
      expect.arrayContaining(["missing_source_text", "personal_photo_hero"]),
    );

    const inferred = evaluateDraftQuality(
      event({
        source_platform: "whatsapp",
        external_chat_url: "whatsapp:120363@g.us/CAP",
        description: "Join us this Saturday at The Hideout, Đà Lạt",
        source_metadata: {
          message_id: "CAP",
          time_inferred: true,
          source_text_evidence: "Join us this Saturday at The Hideout",
        },
      }),
      qualityOptions(),
    );
    expect(inferred.map((reason) => reason.code)).toContain("inferred_time");
  });

  it("flags a published duplicate", () => {
    const reasons = evaluateDraftQuality(
      event(),
      qualityOptions({ publishedDuplicate: true }),
    );
    expect(reasons.map((reason) => reason.code)).toContain(
      "duplicate_published",
    );
  });
});

function mockSupabase(
  options: {
    duplicate?: boolean;
    promoCount?: number;
    promoRows?: Array<Record<string, unknown>>;
    translationRows?: Array<Record<string, unknown>>;
  } = {},
) {
  const updates: unknown[] = [];
  const from = vi.fn((table: string) => {
    const builder: Record<string, unknown> = {};
    const chain = () => builder;
    builder.select = vi.fn(chain);
    builder.update = vi.fn((row: unknown) => {
      updates.push(row);
      return builder;
    });
    builder.eq = vi.fn(chain);
    builder.neq = vi.fn(chain);
    builder.ilike = vi.fn(chain);
    builder.gte = vi.fn(chain);
    builder.lt = vi.fn(chain);
    builder.in = vi.fn(chain);
    builder.limit = vi.fn(chain);
    builder.maybeSingle = vi.fn(async () => ({
      data: options.duplicate ? { id: "other" } : null,
      error: null,
    }));
    builder.then = (
      resolve: (value: {
        data: unknown;
        count: number | null;
        error: null;
      }) => unknown,
      reject: (reason: unknown) => unknown,
    ) => {
      if (table === "promo_media") {
        return Promise.resolve({
          data: options.promoRows ?? [],
          count: options.promoCount ?? options.promoRows?.length ?? 2,
          error: null,
        }).then(resolve, reject);
      }
      if (table === "content_translations") {
        return Promise.resolve({
          data: options.translationRows ?? [],
          count: options.translationRows?.length ?? 0,
          error: null,
        }).then(resolve, reject);
      }
      return Promise.resolve({ data: null, count: null, error: null }).then(
        resolve,
        reject,
      );
    };
    return builder;
  });
  return { from, updates };
}

describe("publishReviewEvent translation trigger", () => {
  beforeEach(() => {
    mocks.triggerTranslationServer.mockClear();
  });

  it("awaits triggerTranslationServer once after a successful publish", async () => {
    const draft = event();
    const supabase = mockSupabase();

    const result = await publishReviewEvent(supabase as never, draft, { now });

    expect(result).toMatchObject({
      passed: true,
      published: true,
      event: { id: draft.id, status: "published" },
    });
    expect(supabase.updates[0]).toMatchObject({
      status: "published",
      source_locale: "en",
      updated_at: now.toISOString(),
      source_metadata: expect.objectContaining({
        review_result: "published",
        translation_needed_at: now.toISOString(),
        needs_review: false,
      }),
    });
    expect(mocks.triggerTranslationServer).toHaveBeenCalledOnce();
    expect(mocks.triggerTranslationServer).toHaveBeenCalledWith(
      "event",
      draft.id,
      [
        { field_name: "title", text: draft.title },
        { field_name: "description", text: draft.description },
      ],
    );
  });

  it("persists an inferred source_locale when the draft stored null", async () => {
    const supabase = mockSupabase();
    const draft = event({
      source_locale: null,
      title: "Hà Nhi live in Dalat tại La Maritza",
      description:
        "Đêm nhạc tại Đà Lạt. Canonical facts from the organizer page.",
    });

    const result = await publishReviewEvent(supabase as never, draft, { now });

    expect(result.published).toBe(true);
    expect(supabase.updates[0]).toMatchObject({
      status: "published",
      source_locale: "vi",
      updated_at: now.toISOString(),
    });
    expect(mocks.triggerTranslationServer).toHaveBeenCalledOnce();
  });

  it("does not publish when a hero is missing even if visual_gap covers hero", async () => {
    const supabase = mockSupabase({ promoCount: 0, promoRows: [] });
    const result = await publishReviewEvent(
      supabase as never,
      event({
        image_url: null,
        source_metadata: {
          source_url: "https://lululola.vn/acoustic-live-band",
          visual_gap: {
            reason: "Organizer page has no reusable image",
            covers: ["hero", "promo"],
          },
        },
      }),
      { now },
    );

    expect(result.published).toBe(false);
    expect(result.passed).toBe(false);
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "missing_image",
    );
    expect(supabase.updates).toHaveLength(0);
    expect(mocks.triggerTranslationServer).not.toHaveBeenCalled();
  });

  it("does not trigger translation when evaluate fails", async () => {
    const supabase = mockSupabase();
    const result = await publishReviewEvent(
      supabase as never,
      event({
        title: "HCMC rooftop party",
        description: "District 1 only",
        location_name: "Saigon",
        address: "D1",
      }),
      { now },
    );

    expect(result.published).toBe(false);
    expect(result.passed).toBe(false);
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "not_dalat_locality",
    );
    expect(supabase.updates).toHaveLength(0);
    expect(mocks.triggerTranslationServer).not.toHaveBeenCalled();
  });

  it("does not trigger translation when the event is not a draft", async () => {
    const supabase = mockSupabase();
    const result = await publishReviewEvent(
      supabase as never,
      event({ status: "published" }),
      { now },
    );

    expect(result).toMatchObject({
      passed: false,
      published: false,
      reasons: [{ code: "not_a_draft" }],
    });
    expect(supabase.updates).toHaveLength(0);
    expect(mocks.triggerTranslationServer).not.toHaveBeenCalled();
  });
});

describe("rejectReviewEvent", () => {
  it("persists structured reject reasons on the draft without publishing", async () => {
    const supabase = mockSupabase();
    const draft = event();

    const result = await rejectReviewEvent(
      supabase as never,
      draft,
      ["Wrong city night time", "Near-duplicate of an existing listing"],
      { now },
    );

    expect(result).toMatchObject({
      rejected: true,
      event: { id: draft.id, status: "draft" },
    });
    expect(result.reasons).toEqual([
      { message: "Wrong city night time" },
      { message: "Near-duplicate of an existing listing" },
    ]);
    expect(supabase.updates[0]).toMatchObject({
      source_metadata: {
        source_url: "https://ticketbox.vn/event/sunset-hike",
        needs_review: false,
        review_result: "rejected",
        rejected_at: now.toISOString(),
        reject_reasons: [
          "Wrong city night time",
          "Near-duplicate of an existing listing",
        ],
      },
      updated_at: now.toISOString(),
    });
    expect(supabase.updates[0]).not.toMatchObject({ status: "published" });
    expect(mocks.triggerTranslationServer).not.toHaveBeenCalled();
  });

  it("does not reject a published event", async () => {
    const supabase = mockSupabase();
    const result = await rejectReviewEvent(
      supabase as never,
      event({ status: "published" }),
      ["Already live"],
      { now },
    );

    expect(result).toMatchObject({
      rejected: false,
      reasons: [{ code: "not_a_draft" }],
    });
    expect(supabase.updates).toHaveLength(0);
  });
});

describe("qaReviewEvent images", () => {
  it("fails missing_promo when the gallery is empty and no gap is documented", async () => {
    const result = await qaReviewEvent(
      mockSupabase({ promoCount: 0, promoRows: [] }) as never,
      event(),
    );
    expect(result.images.passed).toBe(false);
    expect(result.images.promoCount).toBe(0);
    expect(result.images.gaps.map((gap) => gap.code)).toContain(
      "missing_promo",
    );
  });

  it("fails missing_hero when image_url is empty even if visual_gap covers hero", async () => {
    const result = await qaReviewEvent(
      mockSupabase({ promoCount: 0, promoRows: [] }) as never,
      event({
        image_url: null,
        source_metadata: {
          source_url: "https://lululola.vn/acoustic-live-band",
          visual_gap: {
            reason: "Organizer page has no reusable image",
            covers: ["hero", "promo"],
          },
        },
      }),
    );
    expect(result.images.heroPresent).toBe(false);
    expect(result.images.gaps.map((gap) => gap.code)).toContain("missing_hero");
    expect(result.images.gaps.map((gap) => gap.code)).toContain(
      "documented_visual_gap",
    );
    expect(result.images.passed).toBe(false);
  });

  it("covers a missing promo gallery when hero exists and visual_gap documents it", async () => {
    const result = await qaReviewEvent(
      mockSupabase({ promoCount: 0, promoRows: [] }) as never,
      event({
        source_metadata: {
          source_url: "https://ticketbox.vn/event/sunset-hike",
          visual_gap: {
            reason: "Organizer posted only one reusable image",
            covers: ["promo"],
          },
        },
      }),
    );
    expect(result.images.heroPresent).toBe(true);
    expect(result.images.promoCount).toBe(0);
    expect(result.images.gaps.map((gap) => gap.code)).not.toContain(
      "missing_promo",
    );
    expect(result.images.gaps.map((gap) => gap.code)).not.toContain(
      "documented_visual_gap",
    );
    expect(result.images.passed).toBe(true);
  });
});

describe("isScheduleLine", () => {
  it.each([
    "6:30–7:30 PM — Dance class",
    "💃 6:30–7:30 PM — Dance class",
    "🕕 6:00 PM — Drinks, music & social time",
    "🪩 7:30 PM onwards — Social dancing & party",
    "18h-19h: Yoga",
    "7pm - Open mic",
    "19h30 • Live music",
    "From 8pm: DJ set",
    "10:00 - 12:00 Workshop: pottery",
  ])("flags %s", (title) => {
    expect(isScheduleLine(title)).toBe(true);
  });

  it.each([
    "Dance Night at INN Đà Lạt",
    "Dance Night with Jess & Matt",
    "Weekend Sketch Club",
    "TECH CIRCUS | Da Lat",
    "24/7 Hackathon",
    "Open Mic Night: Vol. 3",
  ])("keeps %s", (title) => {
    expect(isScheduleLine(title)).toBe(false);
  });
});

describe("personal_photo_hero waiver", () => {
  const evidence =
    "A FREE COMMUNITY ART WORKSHOP — PAINT WITH ARTIST HÀ MINH!\n📍 Location: Loisongdep, 71 Hùng Vương, Đà Lạt\n🗓️ Date: 28 December 2026\n⏰ Time: 9 AM – 8 PM";
  const photoDraft = (meta: Record<string, unknown> = {}, extra: Partial<ReviewEventSnapshot> = {}) =>
    event({
      source_platform: "whatsapp",
      title: "Free Community Art Workshop — Paint with Artist Hà Minh",
      external_chat_url: "whatsapp:120363@g.us/PAINT",
      spam_score: 0,
      source_metadata: {
        message_id: "PAINT",
        extraction: "vision",
        is_event_flyer: false,
        image_kind: "photo_of_people",
        personal_photo_hero: true,
        time_inferred: false,
        price_inferred: false,
        source_text_evidence: evidence,
        ...meta,
      },
      ...extra,
    });
  const codes = (e: ReviewEventSnapshot) =>
    evaluateDraftQuality(e, qualityOptions()).map((r) => r.code);

  it("still blocks a personal photo with no structured signal or override", () => {
    expect(codes(photoDraft())).toContain("personal_photo_hero");
  });

  it("waives an activity photo when every detail is backed by source text", () => {
    const draft = photoDraft({ hero_kind: "activity_photo" });
    expect(codes(draft)).not.toContain("personal_photo_hero");
    expect(personalPhotoHeroWaiver(draft)?.via).toBe("hero_kind");
  });

  it("keeps blocking portraits/selfies and unbacked details", () => {
    expect(codes(photoDraft({ hero_kind: "personal_portrait" }))).toContain("personal_photo_hero");
    expect(codes(photoDraft({ hero_kind: "activity_photo", time_inferred: true }))).toContain("personal_photo_hero");
    expect(codes(photoDraft({ hero_kind: "activity_photo", price_inferred: true }))).toContain("personal_photo_hero");
    expect(codes(photoDraft({ hero_kind: "activity_photo" }, { spam_score: 0.6 }))).toContain("personal_photo_hero");
    expect(codes(photoDraft({ hero_kind: "activity_photo", source_text_evidence: "" }, { description: "" }))).toContain("personal_photo_hero");
  });

  it("honors a reviewer override with a reason", () => {
    const draft = photoDraft({
      review_overrides: [
        { code: "personal_photo_hero", reason: "Source photo of people painting the mural canvases" },
      ],
    });
    expect(codes(draft)).not.toContain("personal_photo_hero");
    expect(personalPhotoHeroWaiver(draft)?.via).toBe("review_override");
  });

  it("ignores overrides without a reason or for non-overridable codes", () => {
    expect(
      readReviewOverrides({
        review_overrides: [
          { code: "personal_photo_hero", reason: "" },
          { code: "inferred_time", reason: "looks fine" },
        ],
      }),
    ).toEqual([]);
    expect(
      codes(photoDraft({ review_overrides: [{ code: "personal_photo_hero" }] })),
    ).toContain("personal_photo_hero");
  });

  it("accepts the override action only with code + reason", () => {
    expect(
      reviewIngestSchema.safeParse({
        action: "override",
        id: "7c7c92a7-68e6-4b92-9beb-9ff54f896b7f",
        overrides: [{ code: "personal_photo_hero", reason: "activity photo" }],
      }).success,
    ).toBe(true);
    expect(
      reviewIngestSchema.safeParse({
        action: "override",
        id: "6f186e32-069c-45aa-8ee0-59d62986e23b",
        overrides: [
          {
            code: "implausible_duration",
            reason: "Official five-day race schedule in the organiser graphic",
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      reviewIngestSchema.safeParse({
        action: "override",
        id: "7c7c92a7-68e6-4b92-9beb-9ff54f896b7f",
      }).success,
    ).toBe(false);
    expect(
      reviewIngestSchema.safeParse({
        action: "override",
        id: "7c7c92a7-68e6-4b92-9beb-9ff54f896b7f",
        overrides: [{ code: "inferred_time", reason: "looks fine" }],
      }).success,
    ).toBe(false);
  });
});

describe("CTA urgency titles", () => {
  it("flags slogan/CTA lines as titles", () => {
    expect(isUrlOrCtaTitle("FREE COMMUNITY WORKSHOP — Limited spots!")).toBe(true);
    expect(isUrlOrCtaTitle("Salsa Night — Register now")).toBe(true);
    expect(isUrlOrCtaTitle("Don't miss it!")).toBe(true);
    expect(
      isUrlOrCtaTitle("Free Community Art Workshop — Paint with Artist Hà Minh"),
    ).toBe(false);
  });
});


describe("implausible single-night duration", () => {
  it("flags a 17-hour overnight end (1am stored as 1pm)", () => {
    const ev = event({
      source_platform: "whatsapp",
      title: "D.L.T. × Phonolith",
      starts_at: "2026-12-05T13:00:00.000Z", // 20:00 ICT
      ends_at: "2026-12-06T06:00:00.000Z", // 13:00 ICT — 17h
      source_metadata: {
        time_inferred: false,
        source_text_evidence: "DECEMBER 5\n20:00 – 01:00\n📍 CÙ RÚ",
      },
    });
    const reasons = evaluateDraftQuality(ev, qualityOptions());
    expect(reasons.map((r) => r.code)).toContain("implausible_duration");
    expect(implausibleSingleNightDuration(ev)).toBe(true);
  });

  it("does not flag a correct 20:00–01:00 range", () => {
    const ev = event({
      source_platform: "whatsapp",
      title: "D.L.T. × Phonolith",
      starts_at: "2026-12-05T13:00:00.000Z",
      ends_at: "2026-12-05T18:00:00.000Z", // 01:00 ICT Dec 6, 5h
      source_metadata: {
        time_inferred: false,
        source_text_evidence: "DECEMBER 5\n20:00 – 01:00\n📍 CÙ RÚ",
      },
    });
    expect(implausibleSingleNightDuration(ev)).toBe(false);
    expect(
      evaluateDraftQuality(ev, qualityOptions()).map((r) => r.code),
    ).not.toContain("implausible_duration");
  });

  it("does not flag a multi-day festival with date-span evidence", () => {
    const ev = event({
      title: "Flower Festival",
      starts_at: "2026-12-19T13:00:00.000Z",
      ends_at: "2026-12-21T15:00:00.000Z",
      description: "Official programme 19–21 December 2026 in Đà Lạt.",
    });
    expect(hasMultiDayEvidence(ev.description ?? "")).toBe(true);
    expect(implausibleSingleNightDuration(ev)).toBe(false);
  });

  const prennStart = "2026-12-09T07:00:00.000Z"; // 09/12 14:00 ICT
  const prennEnd = "2026-12-13T08:00:00.000Z"; // 13/12 15:00 ICT
  const prennStages =
    "Lịch trình sự kiện dự kiến / Expected Event Schedule\nexpo 09/12, 250km 10/12, 100mi and 100km 11/12, 75/55km 12/12, short races, awards and close 13/12";

  it("does not flag a multi-day race with dated stages in the source text", () => {
    const ev = event({
      title: "Prenn Trail Summit 2026",
      starts_at: prennStart,
      ends_at: prennEnd,
      description: prennStages,
      location_name: "Tea Resort Prenn, Đà Lạt",
      source_metadata: {
        source_url: "https://prenntrailchallenge.vn/vi/information",
      },
    });
    expect(hasDistinctDatesInRange(prennStages, prennStart, prennEnd)).toBe(true);
    expect(hasStoredMultiDayEvidence(ev)).toBe(true);
    expect(implausibleSingleNightDuration(ev)).toBe(false);
    expect(
      evaluateDraftQuality(ev, qualityOptions()).map((r) => r.code),
    ).not.toContain("implausible_duration");
  });

  it("accepts compact and Vietnamese date-span wording", () => {
    expect(hasMultiDayEvidence("Official programme 09–13/12 in Đà Lạt.")).toBe(true);
    expect(hasMultiDayEvidence("Race week from 9 to 13 December 2026")).toBe(true);
    expect(hasMultiDayEvidence("Lịch trình từ 09/12 đến 13/12 tại Tea Resort Prenn")).toBe(
      true,
    );
    const ev = event({
      title: "Prenn Trail Summit 2026",
      starts_at: prennStart,
      ends_at: prennEnd,
      description: "Five-stage race at Tea Resort Prenn, Đà Lạt.",
      source_metadata: { source_text_evidence: "09/12–13/12" },
    });
    expect(implausibleSingleNightDuration(ev)).toBe(false);
  });

  it("accepts OCR / extraction text stored on source_metadata", () => {
    const ev = event({
      title: "Prenn Trail Summit 2026",
      starts_at: prennStart,
      ends_at: prennEnd,
      description: "A trail race at Tea Resort Prenn, Đà Lạt.",
      source_metadata: {
        source_url: "https://prenntrailchallenge.vn/vi/information",
        hero_ocr: prennStages,
      },
    });
    expect(hasStoredMultiDayEvidence(ev)).toBe(true);
    expect(implausibleSingleNightDuration(ev)).toBe(false);
  });

  it("accepts an explicit multi-day / race extraction flag", () => {
    const ev = event({
      title: "Prenn Trail Summit 2026",
      starts_at: prennStart,
      ends_at: prennEnd,
      description: "A trail event at Tea Resort Prenn, Đà Lạt.",
      source_metadata: { event_kind: "race", multi_day: true },
    });
    expect(hasStoredMultiDayEvidence(ev)).toBe(true);
    expect(implausibleSingleNightDuration(ev)).toBe(false);
  });

  it("still flags a long single night with no multi-day evidence", () => {
    const ev = event({
      title: "Prenn Trail Summit 2026",
      starts_at: prennStart,
      ends_at: prennEnd,
      description: "A trail event at Tea Resort Prenn, Đà Lạt.",
      source_metadata: {
        source_url: "https://prenntrailchallenge.vn/vi/information",
        source_text_evidence: "Tea Resort Prenn, Quốc lộ 20, Phường 3, Đà Lạt",
      },
    });
    expect(hasStoredMultiDayEvidence(ev)).toBe(false);
    expect(implausibleSingleNightDuration(ev)).toBe(true);
    expect(
      evaluateDraftQuality(ev, qualityOptions()).map((r) => r.code),
    ).toContain("implausible_duration");
  });

  it("ignores a date that falls outside the start–end range", () => {
    const ev = event({
      title: "D.L.T. × Phonolith",
      starts_at: "2026-12-05T13:00:00.000Z",
      ends_at: "2026-12-06T06:00:00.000Z",
      description: "Tickets on sale 01/12. Show: DECEMBER 5, 20:00 – 01:00 at Cù Rú, Đà Lạt.",
    });
    expect(implausibleSingleNightDuration(ev)).toBe(true);
  });

  it("honors a reviewer override for implausible_duration", () => {
    const ev = event({
      title: "Prenn Trail Summit 2026",
      starts_at: prennStart,
      ends_at: prennEnd,
      description: "A trail event at Tea Resort Prenn, Đà Lạt.",
      source_metadata: {
        source_url: "https://prenntrailchallenge.vn/vi/information",
        review_overrides: [
          {
            code: "implausible_duration",
            reason:
              "Organiser schedule graphic covers expo 09/12 through close 13/12",
          },
        ],
      },
    });
    expect(implausibleSingleNightDuration(ev)).toBe(false);
    expect(
      evaluateDraftQuality(ev, qualityOptions()).map((r) => r.code),
    ).not.toContain("implausible_duration");
    expect(implausibleDurationWaiver(ev)?.via).toBe("review_override");
  });
});
