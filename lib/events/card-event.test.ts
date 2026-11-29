import { describe, expect, it } from "vitest";
import { eventImageAlt } from "./image-alt";
import { formatEventClockLabel } from "./schedule-time-display";
import { cardSourceMetadata, toCardEvent } from "./card-event";
import type { EventWithSeriesData } from "@/lib/types";

const ingest = {
  sender: "70000000000000@lid",
  group_jid: "120000000000000000@g.us",
  group_name: "Private group",
  source_url: "whatsapp:120000000000000000@g.us/ABC",
  review_result: "published",
};

describe("card event payload", () => {
  it("never carries ingest bookkeeping into card props", () => {
    const kept = cardSourceMetadata({ ...ingest, time_precision: "tba" });
    expect(kept).toEqual({ time_precision: "tba" });
    expect(JSON.stringify(kept)).not.toMatch(/@lid|@g\.us|whatsapp/);
    expect(cardSourceMetadata(ingest)).toBeNull();
    expect(cardSourceMetadata(null)).toBeNull();
  });

  it("keeps what the clock label and image alt read", () => {
    const metadata = {
      ...ingest,
      schedule_policy: "lam_vien_date_known_time_tbd",
      activity_media_url: "https://cdn.dalat.app/a.webp",
      activity_media_alt: "Lanterns over the square",
      activity_media_provenance: "ai_generated",
    };
    const event = toCardEvent({
      id: "1", slug: "s", title: "Title", image_url: "https://cdn.dalat.app/a.webp",
      starts_at: "2026-12-01T12:00:00Z", source_metadata: metadata,
    } as unknown as EventWithSeriesData);

    expect(formatEventClockLabel(event.source_metadata, event.starts_at, "7:00 PM"))
      .toBe(formatEventClockLabel(metadata, event.starts_at, "7:00 PM"));
    expect(eventImageAlt(event, "Title")).toBe(
      eventImageAlt({ image_url: event.image_url, source_metadata: metadata }, "Title"),
    );
    expect(eventImageAlt(event, "Title")).toContain("AI-generated");
  });
});
