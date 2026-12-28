import { describe, expect, it } from "vitest";
import { attribution, CURATOR } from "./attribution";
import { generateEventSchema } from "@/lib/structured-data";
import type { Event, Profile } from "@/lib/types";

const imported = {
  title: "Coffee", slug: "coffee", starts_at: "2027-01-01T12:00:00Z",
  source_platform: "whatsapp", created_by: "custodian",
  profiles: { id: "custodian", display_name: "Private account" } as Profile,
} as Event & { profiles: Profile };

describe("public attribution", () => {
  it("never promotes a discovery account to organizer, even on incomplete selects", () => {
    for (const source_platform of ["whatsapp", "scout", "activity-graph", "facebook", "future-feed"]) {
      const row = { ...imported, source_platform };
      expect(attribution(row)).toBe("curator");
      const schema = generateEventSchema(row, "vi");
      expect(schema).not.toHaveProperty("organizer");
      expect(JSON.stringify(schema)).not.toContain("Private account");
    }
  });
  it("accepts only explicitly confirmed creators", () => {
    const row = { ...imported, attribution_kind: "creator" as const };
    expect(attribution(row)).toBe("curator");
    expect(generateEventSchema({ ...row, event_creator_id: "custodian" }, "en").organizer)
      .toMatchObject({ "@type": "Person", name: "Private account" });
  });
  it("distinguishes hosts from locations, respecting private addresses", () => {
    const row = { ...imported, hostVenue: { name: "Studio", slug: "studio" } };
    expect(generateEventSchema(row, "en")).not.toHaveProperty("organizer");
    expect(generateEventSchema({ ...row, attribution_kind: "venue" }, "vi").organizer)
      .toMatchObject({ name: "Studio", url: "https://dalat.app/vi/studio" });
    expect(attribution({ ...row, attribution_kind: "venue", has_private_details: true })).toBe("curator");
    expect(attribution({ ...row, curator_id: CURATOR.id })).toBe("curator");
  });
});
