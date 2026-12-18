import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { fetchSourceText } from "@/lib/activity-graph/fetch";
import { extractSchemaOrgEvents, parseSitemap } from "@/lib/activity-graph/parsers";
import { evaluateDalatLocality, normalizeForMatch, scoreActivity } from "@/lib/activity-graph/scoring";
import { isSoftNotFoundPage } from "@/lib/activity-graph/source-removal";
import type { ActivitySource, ExtractedActivity } from "@/lib/activity-graph/types";
import { isDuplicateOf, isSeriesInstanceDuplicate, type SeriesInstanceCandidate } from "@/lib/import/duplicate-key";
import { evaluateDiscoveryHorizon } from "@/lib/import/horizon";
import { canonicalizeSourceUrl } from "@/lib/import/safe-url";
import { ingestScoutEvent } from "@/lib/import/scout-ingest";
import { scoutIngestSchema } from "@/lib/import/scout-schema";

const TZ = "Asia/Ho_Chi_Minh";
const LEASE = "scheduled-activity-graph-sync";
const FETCH_LIMITS = { timeoutMs: 3_000, maxBytes: 1_000_000, followRedirects: false };
type Discovery = "created" | "existing" | "withheld";
type Window = { start: Date; end: Date };

// Registry approval is necessary but insufficient. Some manually registered
// sites are press outlets or have "/" as their prefix. Permit only individual
// event pages on known organizer sites. No search, account or checkout paths.
const DIRECT_EVENT_PAGES = new Map<string, RegExp>([
  ["https://irace.vn", /^\/su-kien\/[a-z0-9-]+$/i],
  ["https://pace8.vn", /^\/su-kien\/[a-z0-9-]+$/i],
  ["https://www.lululola.com.vn", /^\/[a-z0-9-]+-pd[a-f0-9]+$/i],
]);

async function readSource(db: SupabaseClient, page: URL): Promise<ActivitySource | null> {
  const sitemap = page.origin === "https://maylangthang.com.vn" && /^\/shows\/[a-z0-9_-]+$/i.test(page.pathname);
  if (!sitemap && !DIRECT_EVENT_PAGES.get(page.origin)?.test(page.pathname)) return null;
  const { data: source, error } = await db.from("activity_sources")
    .select("*")
    .eq("canonical_url", page.origin)
    .maybeSingle<ActivitySource>();
  if (error || !source || source.canonical_url !== page.origin ||
    source.fetch_mode !== (sitemap ? "json_ld_sitemap" : "manual") ||
    source.source_kind !== "first_party_venue" || source.access_basis !== "first_party_page" ||
    source.policy_status !== "approved" || !["active", "degraded"].includes(source.status) ||
    !source.auto_publish_enabled || !source.page_path_prefix ||
    !page.pathname.startsWith(source.page_path_prefix)) return null;
  return source;
}

async function verifyPage(source: ActivitySource, page: URL, trailingSlash: boolean, window: Window, now: Date) {
  let target = page.href + (trailingSlash ? "/" : "");
  if (source.fetch_mode === "json_ld_sitemap") {
    if (!source.discovery_url || new URL(source.discovery_url).origin !== page.origin) return null;
    const sitemap = await fetchSourceText(source, source.discovery_url, FETCH_LIMITS);
    if (sitemap.url !== source.discovery_url) return null;
    const item = parseSitemap(sitemap.text, source.canonical_url, source.page_path_prefix, source.max_items_per_run)
      .find(({ url }) => canonicalizeSourceUrl(url) === page.href && !new URL(url).search);
    if (!item) return null;
    target = item.url;
  }
  const doc = await fetchSourceText(source, target, FETCH_LIMITS);
  if (doc.url !== target || isSoftNotFoundPage(doc.text)) return null;
  const events = extractSchemaOrgEvents(doc.text, doc.url);
  if (events.length !== 1) return null;
  const event = events[0];
  if (!event.startsAt || !event.locationName || event.timePrecision !== "exact" ||
    event.eventStatus !== "scheduled" || event.publicAccess !== "confirmed" ||
    !event.ticketTiers?.length || !event.ticketUrl || new URL(event.ticketUrl).origin !== page.origin ||
    (event.organizerUrl && new URL(event.organizerUrl).origin !== page.origin) ||
    typeof event.structuredPayload.url !== "string" ||
    canonicalizeSourceUrl(new URL(event.structuredPayload.url, doc.url).href) !== page.href ||
    canonicalizeSourceUrl(event.sourceUrl) !== page.href ||
    new URL(event.sourceUid).origin !== page.origin) return null;

  // An offer URL alone can describe a sold-out, members-only or expired offer.
  const raw = event.structuredPayload.offers;
  const offers = Array.isArray(raw) ? raw : [raw];
  if (!offers.some(o => o?.["@type"] === "Offer" && o.url && !o.eligibleCustomerType &&
    new URL(o.url, doc.url).href === event.ticketUrl &&
    event.ticketTiers?.some(t => t.price === Number(o.price)) &&
    (!o.availability || /^(?:https?:\/\/schema\.org\/)?(?:InStock|LimitedAvailability|PreOrder)$/i.test(o.availability)) &&
    (!o.validThrough || Date.parse(o.validThrough) > now.getTime()))) return null;

  const start = new Date(event.startsAt);
  if (!(start > now && start >= window.start && start < window.end) ||
    !evaluateDiscoveryHorizon(start, now).ok) return null;
  const place = normalizeForMatch([event.locationName, event.address].join(" "));
  if (!/\bda ?lat\b/.test(place)) return null;
  const quality = scoreActivity(event, source, evaluateDalatLocality(event), now);
  if (quality.hardGateFailures.length || quality.score < Math.max(97, source.auto_publish_threshold)) return null;
  return event;
}

type ExistingRow = SeriesInstanceCandidate & {
  external_chat_url: string | null;
  source_url: string | null;
  venue: { name: string | null } | null;
};

async function checkDuplicates(
  db: SupabaseClient,
  source: ActivitySource,
  event: ExtractedActivity,
  page: URL,
): Promise<"existing" | "withheld" | null> {
  // Never recreate a suppressed or previously processed graph candidate.
  const graph = await db.from("activity_candidates").select("id")
    .eq("source_id", source.id).eq("source_uid", event.sourceUid).limit(1);
  if (graph.error || !graph.data) return "withheld";
  if (graph.data.length) return "existing";

  const day = formatInTimeZone(new Date(event.startsAt!), TZ, "yyyy-MM-dd");
  const midnight = fromZonedTime(day + "T00:00:00", TZ);
  // Include drafts, hidden and cancelled listings in this internal check.
  // Never surface any of these rows in a voice reply.
  const { data, error, count } = await db.from("events")
    .select(`id,title,starts_at,ends_at,location_name,series_id,venue_id,venue:venues(name),
      external_chat_url,source_url:source_metadata->>source_url`, { count: "exact" })
    .gte("starts_at", midnight.toISOString())
    .lt("starts_at", new Date(midnight.getTime() + 86_400_000).toISOString())
    .limit(500)
    .overrideTypes<ExistingRow[], { merge: false }>();
  if (error || !data || count !== data.length) return "withheld";
  const proposed = {
    id: "", title: event.title, location_name: event.locationName, venue_id: source.venue_id,
    starts_at: event.startsAt, ends_at: event.endsAt,
  };
  for (const row of data) {
    if ([row.external_chat_url, row.source_url].some(url => url && canonicalizeSourceUrl(url) === page.href) ||
      isDuplicateOf(proposed, row) || isSeriesInstanceDuplicate(proposed, { ...row, venue_name: row.venue?.name })) {
      return "existing";
    }
  }
  return null;
}

/** A created result is a private Scout draft. Only Review can publish it. */
export async function discoverVoiceEvent(
  db: SupabaseClient,
  url: string,
  window: Window,
  now: Date,
): Promise<Discovery> {
  try {
    const canonical = url.length <= 2_000 && canonicalizeSourceUrl(url);
    if (!canonical || !(window.start < window.end)) return "withheld";
    const page = new URL(canonical);
    if (page.protocol !== "https:" || page.port || page.search) return "withheld";
    const source = await readSource(db, page);
    if (!source) return "withheld";
    const event = await verifyPage(source, page, new URL(url).pathname.endsWith("/"), window, now);
    if (!event) return "withheld";

    // Only store extracted facts. No user text, model prose, image URLs,
    // organizer creation or inferred media permissions enter this lane.
    const input = scoutIngestSchema.safeParse({
      source_url: page.href,
      source_platform: "scout",
      title: event.title,
      description: [event.title, formatInTimeZone(new Date(event.startsAt!), TZ, "HH:mm · dd/MM/yyyy"),
        event.locationName, event.address].filter(Boolean).join("\n"),
      starts_at: event.startsAt,
      ends_at: event.endsAt ?? undefined,
      location_name: event.locationName,
      address: event.address ?? undefined,
      visual_gap_reason: "Voice discovery has no verified image reuse rights. Review needs authorized media.",
    });
    if (!input.success) return "withheld";

    // Serialize only the duplicate check and insert with other voice jobs
    // and scheduled graph publication. No network research under the lease.
    const lease = { p_name: LEASE, p_owner_id: randomUUID() };
    const claim = await db.rpc("claim_activity_sync_lease", {
      ...lease, p_now: new Date().toISOString(), p_ttl_seconds: 60,
    });
    if (claim.error || claim.data !== true) return "withheld";
    try {
      const duplicate = await checkDuplicates(db, source, event, page);
      if (duplicate) return duplicate;
      const saved = await ingestScoutEvent(db, input.data, { now, insertOnly: true });
      if (!saved.ok) {
        return saved.code === "duplicate_draft" || saved.code === "duplicate_published" ? "existing" : "withheld";
      }
      return saved.created ? "created" : "existing";
    } finally {
      const release = await db.rpc("release_activity_sync_lease", lease);
      if (release.error) console.warn("[voice] Discovery lease will expire automatically");
    }
  } catch {
    // Remote pages, parser errors and unavailable DB checks all fail closed.
    return "withheld";
  }
}
