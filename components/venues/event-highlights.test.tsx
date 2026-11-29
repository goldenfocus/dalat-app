import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import enMessages from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import { CORE_CLIENT_NAMESPACES } from "@/lib/i18n/client-namespaces";
import { ProgressiveIntlProvider } from "@/components/progressive-intl-provider";
import type { VenueHighlight } from "@/lib/venues/highlights";
import { EventHighlights } from "./event-highlights";

vi.mock("next/navigation", () => ({ usePathname: () => "/phuong-lily-academy" }));
vi.mock("next-intl/navigation", () => ({ createNavigation: () => ({ Link: "a" }) }));

const photos: VenueHighlight[] = Array.from({ length: 7 }, (_, index) => ({
  id: `moment-${index}`,
  media_url: `https://cdn.example/${index}.jpg`,
  thumbnail_url: null,
  event_id: `event-${index}`,
  event_slug: `event-${index}`,
  event_title: `Event ${index}`,
  created_at: "2026-11-01T00:00:00Z",
  featured_priority: 0,
  view_count: 0,
}));

// Mirrors app/[locale]/layout.tsx: server HTML only ever sees the core slice.
// renderToString runs no effects, so a lazy route island can never fill a gap.
function serverHtml(locale: "en" | "vi", messages: Record<string, unknown>) {
  const coreMessages = Object.fromEntries(
    CORE_CLIENT_NAMESPACES.map((ns) => [ns, messages[ns]]),
  );
  return renderToString(
    <ProgressiveIntlProvider locale={locale} coreMessages={coreMessages}>
      <EventHighlights venueId="venue" photos={photos} selectedIds={[]} canManage={false} />
    </ProgressiveIntlProvider>,
  );
}

describe("EventHighlights server HTML", () => {
  it.each([
    ["en", enMessages],
    ["vi", viMessages],
  ] as const)("ships translated %s labels, never raw keys", (locale, messages) => {
    const html = serverHtml(locale, messages);
    const copy = messages.venueHighlights;

    expect(html).not.toContain("venueHighlights.");
    expect(html).toContain(`>${copy.title}</h2>`);
    expect(html).toContain(`alt="${copy.photo}"`);
    expect(html).toContain(`aria-label="${copy.open.replace("{number}", "1")}"`);
    expect(html).toContain(`>${copy.all.replace("{count}", "7")}</button>`);
  });
});
