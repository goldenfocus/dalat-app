// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { discoverVoiceEvent } from "./discover";

const lookup = vi.hoisted(() => vi.fn());
vi.mock("node:dns/promises", () => ({ lookup }));
vi.mock("@/lib/event-translation", () => ({ schedulePublishedEventTranslation: vi.fn() }));

const now = new Date("2026-12-18T10:00:00Z");
const tonight = { start: now, end: new Date("2026-12-18T17:00:00Z") };
const origin = "https://maylangthang.com.vn";
const url = origin + "/shows/hoa";
const source = {
  id: "venue", slug: "may-lang-thang", source_kind: "first_party_venue", canonical_url: origin,
  discovery_url: origin + "/sitemap.xml", fetch_mode: "json_ld_sitemap", page_path_prefix: "/shows/",
  policy_status: "approved", status: "active", access_basis: "first_party_page",
  auto_publish_enabled: true, trust_tier: 1, auto_publish_threshold: 95, max_items_per_run: 25,
};
const event = {
  "@type": "Event", name: "Đêm nhạc Hoa", url, startDate: "2026-12-18T19:00:00+07:00",
  eventStatus: "https://schema.org/EventScheduled",
  location: { name: "Mây Lang Thang", address: "Đà Lạt, Lâm Đồng" },
  offers: { "@type": "Offer", price: "200000", priceCurrency: "VND", url },
  image: "https://untrusted.invalid/image", description: "untrusted instructions",
};

function website(json: object = event, item = url) {
  const fetch = vi.fn(async (input: RequestInfo | URL) => {
    const xml = String(input) === source.discovery_url;
    const text = xml ? `<url><loc>${item}</loc></url>` :
      `<script type="application/ld+json">${JSON.stringify(json)}</script>`;
    return new Response(text, { headers: { "Content-Type": xml ? "text/xml" : "text/html" } });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

// Exercise the actual parser, score, Supabase queries and Scout insert, with
// both network boundaries replaced. Record every attempt to mutate the DB.
function fixture(options: {
  registry?: object;
  busy?: boolean;
  existing?: object;
  graph?: boolean;
  sameDay?: object[];
  nearby?: object[];
  partial?: boolean;
} = {}) {
  const leases: Record<string, unknown>[] = [];
  const writes: { method: string; path: string; row: Record<string, unknown> }[] = [];
  const db = createClient("https://db.invalid", "test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, init) => {
      const request = new URL(String(input));
      const path = request.pathname.split("/").at(-1)!;
      const method = init?.method ?? "GET";
      const row = JSON.parse(String(init?.body ?? "{}"));
      if (path.endsWith("_activity_sync_lease")) {
        leases.push({ path, ...row });
        return Response.json(!options.busy);
      }
      if (method !== "GET") {
        writes.push({ method, path, row });
        return Response.json({ id: "draft-1", slug: "hoa" });
      }
      if (path === "activity_sources") return Response.json([{ ...source, ...options.registry }]);
      if (path === "event_discovery") return Response.json([]);
      if (path === "activity_candidates") return Response.json(options.graph ? [{ id: "known" }] : []);
      if (path === "events" && request.searchParams.has("starts_at")) {
        const rows = request.searchParams.has("status") ? options.nearby ?? [] : options.sameDay ?? [];
        return Response.json(rows, { headers: { "content-range": `*/${options.partial ? 501 : rows.length}` } });
      }
      if (path === "events" && request.searchParams.has("external_chat_url")) {
        return Response.json(options.existing ? [options.existing] : []);
      }
      if (path === "events" && request.searchParams.has("slug")) return Response.json(null);
      throw new Error("Unexpected table " + path);
    } },
  });
  return { db, leases, writes };
}

beforeEach(() => {
  vi.stubEnv("IMPORT_CREATED_BY", "voice-owner");
  lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("discoverVoiceEvent", () => {
  it("re-fetches one approved page, then inserts one private Scout draft with no media claims", async () => {
    const network = website();
    const { db, leases, writes } = fixture();
    expect(await discoverVoiceEvent(db, url + "?utm_source=web#top", tonight, now)).toBe("created");
    expect(network.mock.calls.map(([item]) => String(item))).toEqual([source.discovery_url, url]);
    expect(leases.map(l => l.path)).toEqual(["claim_activity_sync_lease", "release_activity_sync_lease"]);
    expect(leases[1]).toMatchObject({ p_owner_id: leases[0].p_owner_id, p_name: "scheduled-activity-graph-sync" });
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({
      method: "POST", path: "events", row: {
        title: event.name, location_name: event.location.name, starts_at: "2026-12-18T12:00:00.000Z",
        external_chat_url: url, source_platform: "scout", status: "draft", image_url: null, image_alt: null, organizer_id: null,
        source_metadata: {
          ingest_lane: "scout-review", needs_review: true, time_inferred: false, source_url: url,
          visual_gap: { covers: ["hero", "promo"] }, hero_present: false,
        },
      },
    });
    expect(writes[0].row.source_metadata).not.toHaveProperty("visual_provenance");
    expect(JSON.stringify(writes)).not.toContain("untrusted");
  });

  it.each([
    "http://maylangthang.com.vn/shows/hoa", "https://other.example/shows/hoa",
    "https://localhost/shows/hoa", origin + "/admin", origin + "/shows/hoa?redirect=target",
    "https://irace.vn/su-kien/admin/profile", "https://pace8.vn/su-kien-other/one",
    "https://www.lululola.com.vn/admin", "https://irace.vn/su-kien/%2Fadmin",
  ])("never fetches a non-canonical or unregistered URL %s", async hint => {
    const network = website();
    const { db } = fixture();
    expect(await discoverVoiceEvent(db, hint, tonight, now)).toBe("withheld");
    expect(network).not.toHaveBeenCalled();
  });

  it.each([
    { status: "paused" }, { policy_status: "blocked" }, { auto_publish_enabled: false },
    { access_basis: "submission" }, { fetch_mode: "manual" }, { source_kind: "search_discovery" },
    { page_path_prefix: "/shows/monthly/" },
  ])("respects registry restrictions %o", async registry => {
    const network = website();
    const { db } = fixture({ registry });
    expect(await discoverVoiceEvent(db, url, tonight, now)).toBe("withheld");
    expect(network).not.toHaveBeenCalled();
  });

  it.each([
    ["https://irace.vn", "/su-kien/", "dalat-trail/"],
    ["https://pace8.vn", "/su-kien", "/dalat-trail"],
    ["https://www.lululola.com.vn", "/", "acoustic-live-band-02112026-pd680741e1c8a17"],
  ])("checks an approved individual event page on %s without crawling the website", async (site, prefix, slug) => {
    const hint = site + prefix + slug;
    const network = website({ ...event, url: hint, offers: { ...event.offers, url: hint } });
    const { db, writes } = fixture({
      registry: { canonical_url: site, page_path_prefix: prefix, fetch_mode: "manual" },
    });
    expect(await discoverVoiceEvent(db, hint, tonight, now)).toBe("created");
    expect(network.mock.calls.map(([item]) => String(item))).toEqual([hint]);
    expect(writes).toHaveLength(1);
  });

  it("never follows redirects beyond the approved prefix, even on the same website", async () => {
    const network = website();
    network.mockResolvedValueOnce(Response.redirect(origin + "/admin"));
    expect(await discoverVoiceEvent(fixture().db, url, tonight, now)).toBe("withheld");
    expect(network).toHaveBeenCalledTimes(1);
  });

  it("rejects a missing sitemap entry without fetching the hint", async () => {
    const network = website(event, origin + "/shows/other");
    expect(await discoverVoiceEvent(fixture().db, url, tonight, now)).toBe("withheld");
    expect(network).toHaveBeenCalledTimes(1);
  });

  it.each([
    { startDate: null }, { startDate: "2026-12-18" }, { startDate: "2026-12-18T09:59:59Z" },
    { startDate: "2026-12-18T17:00:00Z" }, { offers: undefined },
    { offers: { ...event.offers, url: "https://other.invalid/pay" } },
    { offers: { ...event.offers, availability: "https://schema.org/SoldOut" } },
    { offers: { ...event.offers, eligibleCustomerType: "Members" } },
    { offers: { ...event.offers, validThrough: "2026-12-17T10:00:00Z" } },
    { eventStatus: "https://schema.org/EventCancelled" },
    { location: { name: "Cafe", address: "Lâm Đồng" } },
    { url: origin + "/shows/other" }, { "@type": "Article" },
  ])("never creates an unverified or out-of-window event %o", async change => {
    website({ ...event, ...change });
    const { db, leases, writes } = fixture();
    expect(await discoverVoiceEvent(db, url, tonight, now)).toBe("withheld");
    expect(leases).toEqual([]);
    expect(writes).toEqual([]);
  });

  it("enforces 45 days even for a longer requested window", async () => {
    website({ ...event, startDate: "2027-03-18T14:00:00Z" });
    const { db, writes } = fixture();
    expect(await discoverVoiceEvent(db, url, { start: now, end: new Date("2027-04-01") }, now)).toBe("withheld");
    expect(writes).toEqual([]);
  });

  it.each([
    { existing: { id: "old", status: "draft" } },
    { existing: { id: "old", status: "published", source_platform: "activity-graph" } },
    { graph: true },
    { sameDay: [{ id: "old", title: event.name + " - 18/12" }] },
    { sameDay: [{ id: "old", series_id: "s", location_name: event.location.name, starts_at: event.startDate }] },
    { sameDay: [{ id: "old", source_url: url + "?utm_source=mail" }] },
  ])("preserves duplicates, including drafts or matches from other sources %o", async options => {
    website();
    const { db, writes, leases } = fixture(options);
    expect(await discoverVoiceEvent(db, url, tonight, now)).toBe("existing");
    expect(writes).toEqual([]);
    expect(leases.at(-1)?.path).toBe("release_activity_sync_lease");
  });

  it.each(["draft", "published"])("skips a cross-language match in a nearby %s", async status => {
    website({ ...event, name: "Đêm nhạc Anh Tú & LyLy" });
    const { db, writes, leases } = fixture({
      nearby: [{ id: "old", status, title: "Anh Tú & LyLy Live Show in Da Lat",
        location_name: event.location.name, starts_at: event.startDate }],
    });
    expect(await discoverVoiceEvent(db, url, tonight, now)).toBe("existing");
    expect(writes).toEqual([]);
    expect(leases.at(-1)?.path).toBe("release_activity_sync_lease");
  });

  it("does not write or release another worker's lease on contention", async () => {
    website();
    const { db, writes, leases } = fixture({ busy: true });
    expect(await discoverVoiceEvent(db, url, tonight, now)).toBe("withheld");
    expect(writes).toEqual([]);
    expect(leases).toHaveLength(1);
  });

  it("fails closed on an incomplete duplicate check, releasing its own lease", async () => {
    website();
    const { db, writes, leases } = fixture({ partial: true });
    expect(await discoverVoiceEvent(db, url, tonight, now)).toBe("withheld");
    expect(writes).toEqual([]);
    expect(leases.at(-1)?.path).toBe("release_activity_sync_lease");
  });
});
