import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchSourceText } from "@/lib/activity-graph/fetch";
import { extractSchemaOrgEvents } from "@/lib/activity-graph/parsers";
import {
  rewriteDateMentions,
  rewriteSlugDate,
  scheduleChanged,
  withScheduleChangeLog,
} from "@/lib/activity-graph/schedule-change";
import {
  hasLockedSchedule,
  mayUnlistLockedSchedule,
  otherConfirmingSourceUrls,
} from "@/lib/activity-graph/schedule-lock";
import {
  classifySourcePage,
  isHomepagePath,
  shouldUnlistForRemovedSource,
} from "@/lib/activity-graph/source-removal";
import type {
  ActivitySource,
  ExtractedActivity,
} from "@/lib/activity-graph/types";
import { TRANSLATION_NEEDED_AT_KEY } from "@/lib/translation-sweep";
import { canonicalizeSourceUrl } from "./safe-url";

/**
 * Daily re-check of published, upcoming events whose source is a per-event
 * ticketing/venue page (schema.org Event JSON-LD: Mây Lang Thang, Nextix,
 * Ticketbox, TicketGo, ...; LuLuLoLa product pages for removal only).
 * Activity-graph events are skipped; that sync already refreshes them hourly.
 * Series instances are included only when they carry their own per-night
 * source_metadata.source_url (e.g. one LuLuLoLa product page per night).
 *
 * Safety: a fetch error, missing/ambiguous structured data, a non-exact time,
 * or a new date in the past never changes the event and never unpublishes it.
 *
 * Removed source pages (404/410/451, or a redirect to the site homepage) are
 * flagged, not unpublished: source_metadata.source_unavailable_since plus
 * post_publish_review {reason: "source_page_removed"}. Only when the removal
 * has persisted (>= SOURCE_REMOVED_MIN_AGE_HOURS) and the night is within
 * SOURCE_REMOVED_UNLIST_WINDOW_HOURS (the last daily run before ~24h out) is
 * that night unlisted (status draft, never deleted). A page that comes back
 * clears the flag.
 */

const LOOKAHEAD_DAYS = 180;
const DEFAULT_LIMIT = 80;
const DETECTOR = "source-schedule-refresh";
// Hosts that never carry schema.org Event data for a single show.
const UNSTRUCTURED_HOSTS =
  /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|zalo\.me|t\.me|wa\.me|whatsapp\.com|tiktok\.com|youtube\.com|youtu\.be|goo\.gl|google\.com|x\.com|twitter\.com|threads\.net)$/i;

export interface RefreshableEvent {
  id: string;
  slug: string | null;
  title: string | null;
  description: string | null;
  starts_at: string;
  ends_at: string | null;
  status: string;
  external_chat_url: string | null;
  source_metadata: Record<string, unknown> | null;
  series_id?: string | null;
}

export type RefreshOutcome =
  | { eventId: string; status: "unchanged" }
  | { eventId: string; status: "skipped"; reason: string }
  | { eventId: string; status: "error"; reason: string }
  | { eventId: string; status: "source_removed"; evidence: string }
  | { eventId: string; status: "unlisted"; evidence: string }
  | { eventId: string; status: "source_restored" }
  | {
      eventId: string;
      status: "updated";
      from: string;
      to: string;
      slug: string | null;
    };

export function refreshSourceUrl(event: RefreshableEvent): string | null {
  const metadataUrl = event.source_metadata?.source_url;
  const candidates = [
    typeof metadataUrl === "string" ? metadataUrl : null,
    // A series instance's chat URL may be the series' generic page.
    event.series_id ? null : event.external_chat_url,
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const canonical = canonicalizeSourceUrl(candidate);
    if (!canonical) continue;
    const url = new URL(canonical);
    if (url.protocol !== "https:") continue;
    if (UNSTRUCTURED_HOSTS.test(url.hostname)) continue;
    // A homepage is not a per-event page (and is where removed pages land).
    if (isHomepagePath(url.pathname)) continue;
    return canonical;
  }
  return null;
}

function normalizeTitle(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Choose the one structured occurrence that describes this event. */
export function pickSourceOccurrence(
  activities: ExtractedActivity[],
  pageUrl: string,
  title: string | null,
): ExtractedActivity | null {
  if (activities.length === 0) return null;
  if (activities.length === 1) return activities[0];
  const page = canonicalizeSourceUrl(pageUrl);
  const byUrl = activities.filter(
    (activity) => canonicalizeSourceUrl(activity.sourceUrl) === page,
  );
  if (byUrl.length === 1) return byUrl[0];
  const wanted = normalizeTitle(title);
  const byTitle = (byUrl.length ? byUrl : activities).filter(
    (activity) => normalizeTitle(activity.title) === wanted,
  );
  return byTitle.length === 1 ? byTitle[0] : null;
}

export interface PlannedScheduleUpdate {
  startsAt: string;
  endsAt: string | null;
  title: string | null;
  description: string | null;
  slug: string | null;
}

/** Decide whether and how to move a published event to the source schedule. */
export function planScheduleUpdate(
  event: RefreshableEvent,
  occurrence: ExtractedActivity,
  now: Date,
): PlannedScheduleUpdate | { skip: string } | null {
  if (occurrence.timePrecision !== "exact" || !occurrence.startsAt) {
    return { skip: `source time precision ${occurrence.timePrecision}` };
  }
  const newStartMs = new Date(occurrence.startsAt).getTime();
  if (Number.isNaN(newStartMs)) return { skip: "unparseable source start" };
  if (
    occurrence.eventStatus === "cancelled" ||
    occurrence.eventStatus === "postponed"
  ) {
    // Left for a human: never auto-unpublish from a refresh.
    return { skip: `source eventStatus ${occurrence.eventStatus}` };
  }
  let endsAt = occurrence.endsAt;
  if (!endsAt && event.ends_at) {
    const duration =
      new Date(event.ends_at).getTime() - new Date(event.starts_at).getTime();
    if (duration > 0) endsAt = new Date(newStartMs + duration).toISOString();
  }
  if (
    !scheduleChanged(
      { startsAt: event.starts_at, endsAt: event.ends_at },
      { startsAt: occurrence.startsAt, endsAt },
    )
  ) {
    return null;
  }
  if (newStartMs <= now.getTime()) {
    return { skip: "source start is in the past" };
  }
  if (newStartMs > now.getTime() + 400 * 86_400_000) {
    return { skip: "source start is implausibly far out" };
  }
  if (endsAt && new Date(endsAt).getTime() < newStartMs) {
    return { skip: "source end precedes start" };
  }
  const startsAt = new Date(newStartMs).toISOString();
  return {
    startsAt,
    endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    title: event.title
      ? rewriteDateMentions(event.title, event.starts_at, startsAt)
      : event.title,
    description: event.description
      ? rewriteDateMentions(event.description, event.starts_at, startsAt)
      : event.description,
    slug: event.slug
      ? rewriteSlugDate(event.slug, event.starts_at, startsAt)
      : null,
  };
}

async function defaultFetchHtml(
  url: string,
): Promise<{ text: string; url: string }> {
  const origin = new URL(url).origin;
  const document = await fetchSourceText(
    { canonical_url: origin } as ActivitySource,
    url,
    { timeoutMs: 12_000 },
  );
  return { text: document.text, url: document.url };
}

export async function refreshPublishedSourceSchedules(
  supabase: SupabaseClient,
  options: {
    now?: Date;
    limit?: number;
    deadlineMs?: number;
    fetchHtml?: (url: string) => Promise<{ text: string; url: string }>;
  } = {},
): Promise<RefreshOutcome[]> {
  const now = options.now ?? new Date();
  const fetchHtml = options.fetchHtml ?? defaultFetchHtml;
  const horizon = new Date(now.getTime() + LOOKAHEAD_DAYS * 86_400_000);
  const { data, error } = await supabase
    .from("events")
    .select(
      "id,slug,title,description,starts_at,ends_at,status,external_chat_url,source_metadata,series_id",
    )
    .eq("status", "published")
    .or("source_platform.is.null,source_platform.neq.activity-graph")
    .gt("starts_at", now.toISOString())
    .lt("starts_at", horizon.toISOString())
    .order("starts_at", { ascending: true })
    .limit(options.limit ?? DEFAULT_LIMIT);
  if (error)
    throw new Error(`Refresh candidate query failed: ${error.message}`);

  const outcomes: RefreshOutcome[] = [];
  for (const event of (data ?? []) as RefreshableEvent[]) {
    if (options.deadlineMs && Date.now() > options.deadlineMs) break;
    const sourceUrl = refreshSourceUrl(event);
    if (!sourceUrl) continue;
    let page: { text: string; url: string } | null = null;
    let fetchError: unknown = null;
    try {
      page = await fetchHtml(sourceUrl);
    } catch (error) {
      fetchError = error;
    }
    const pageState = classifySourcePage(
      sourceUrl,
      page
        ? { ok: true, finalUrl: page.url, html: page.text }
        : { ok: false, error: fetchError },
    );
    if (pageState.state === "unknown") {
      // Never unpublish or edit on a transient fetch failure.
      outcomes.push({
        eventId: event.id,
        status: "error",
        reason: pageState.reason,
      });
      continue;
    }
    if (pageState.state === "removed") {
      let forceFlagOnly = false;
      if (hasLockedSchedule(event.source_metadata)) {
        const otherRemoved = await countOtherRemovedConfirmingPages(
          event.source_metadata,
          sourceUrl,
          fetchHtml,
        );
        forceFlagOnly = !mayUnlistLockedSchedule(otherRemoved);
      }
      outcomes.push(
        await handleRemovedSource(
          supabase,
          event,
          sourceUrl,
          pageState.evidence,
          now,
          forceFlagOnly,
        ),
      );
      continue;
    }
    if (event.source_metadata?.[SOURCE_UNAVAILABLE_KEY]) {
      outcomes.push(await clearRemovedSource(supabase, event, sourceUrl, now));
    }
    const occurrence = pickSourceOccurrence(
      extractSchemaOrgEvents(page!.text, page!.url),
      page!.url,
      event.title,
    );
    if (!occurrence) {
      outcomes.push({
        eventId: event.id,
        status: "skipped",
        reason: "no unambiguous schema.org Event",
      });
      continue;
    }
    const plan = planScheduleUpdate(event, occurrence, now);
    if (!plan) {
      outcomes.push({ eventId: event.id, status: "unchanged" });
      continue;
    }
    if ("skip" in plan) {
      outcomes.push({
        eventId: event.id,
        status: "skipped",
        reason: plan.skip,
      });
      continue;
    }
    if (hasLockedSchedule(event.source_metadata)) {
      outcomes.push({
        eventId: event.id,
        status: "skipped",
        reason: "schedule_locked",
      });
      continue;
    }
    const detectedAt = now.toISOString();
    const metadata = {
      ...withScheduleChangeLog(event.source_metadata ?? {}, {
        from: { startsAt: event.starts_at, endsAt: event.ends_at },
        to: { startsAt: plan.startsAt, endsAt: plan.endsAt },
        detectedAt,
        sourceUrl,
        detector: DETECTOR,
      }),
      [TRANSLATION_NEEDED_AT_KEY]: detectedAt,
    };
    const update: Record<string, unknown> = {
      starts_at: plan.startsAt,
      ends_at: plan.endsAt,
      title: plan.title,
      description: plan.description,
      source_metadata: metadata,
    };
    if (plan.slug) update.slug = plan.slug;
    const write = (values: Record<string, unknown>) =>
      supabase
        .from("events")
        .update(values)
        .eq("id", event.id)
        .eq("status", "published")
        .eq("starts_at", event.starts_at)
        .select("id")
        .maybeSingle();
    let result = await write(update);
    let slugWritten = Boolean(plan.slug);
    if (result.error && plan.slug) {
      // Slug collision or similar: move the date anyway, keep the slug.
      delete update.slug;
      slugWritten = false;
      result = await write(update);
    }
    if (result.error || !result.data) {
      outcomes.push({
        eventId: event.id,
        status: "error",
        reason:
          result.error?.message ?? "event changed concurrently; not updated",
      });
      continue;
    }
    const { error: deleteError } = await supabase
      .from("content_translations")
      .delete()
      .eq("content_type", "event")
      .eq("content_id", event.id);
    if (deleteError) {
      console.warn(
        "[source-schedule-refresh] translation reset failed",
        event.id,
        deleteError.message,
      );
    }
    console.info("[source-schedule-refresh] published event schedule changed", {
      eventId: event.id,
      from: event.starts_at,
      to: plan.startsAt,
    });
    outcomes.push({
      eventId: event.id,
      status: "updated",
      from: event.starts_at,
      to: plan.startsAt,
      slug: slugWritten ? plan.slug : null,
    });
  }
  return outcomes;
}

export const SOURCE_UNAVAILABLE_KEY = "source_unavailable_since";

function writePublished(
  supabase: SupabaseClient,
  event: RefreshableEvent,
  values: Record<string, unknown>,
) {
  return supabase
    .from("events")
    .update(values)
    .eq("id", event.id)
    .eq("status", "published")
    .eq("starts_at", event.starts_at)
    .select("id")
    .maybeSingle();
}

/** Flag a removed source page; unlist the night only once it is close. */
async function countOtherRemovedConfirmingPages(
  metadata: Record<string, unknown> | null,
  knownDeadUrl: string,
  fetchHtml: (url: string) => Promise<{ text: string; url: string }>,
): Promise<number> {
  let removed = 0;
  for (const url of otherConfirmingSourceUrls(metadata, knownDeadUrl)) {
    let observation:
      | { ok: true; finalUrl: string; html?: string }
      | { ok: false; error: unknown };
    try {
      const page = await fetchHtml(url);
      observation = { ok: true, finalUrl: page.url, html: page.text };
    } catch (error) {
      observation = { ok: false, error };
    }
    if (classifySourcePage(url, observation).state === "removed") {
      removed += 1;
    }
  }
  return removed;
}

async function handleRemovedSource(
  supabase: SupabaseClient,
  event: RefreshableEvent,
  sourceUrl: string,
  evidence: string,
  now: Date,
  forceFlagOnly = false,
): Promise<RefreshOutcome> {
  const metadata = event.source_metadata ?? {};
  const nowIso = now.toISOString();
  const since =
    typeof metadata[SOURCE_UNAVAILABLE_KEY] === "string"
      ? (metadata[SOURCE_UNAVAILABLE_KEY] as string)
      : null;
  const readyToUnlist = shouldUnlistForRemovedSource({
    unavailableSince: since,
    startsAt: event.starts_at,
    now,
  });
  if (forceFlagOnly && readyToUnlist) {
    const { error } = await writePublished(supabase, event, {
      source_metadata: {
        ...metadata,
        source_unavailable_last_checked_at: nowIso,
        source_unavailable_evidence: evidence,
        post_publish_review: {
          reason: "locked_source_removed",
          requested_at: nowIso,
          detector: DETECTOR,
          source_url: sourceUrl,
          unavailable_since: since,
          resolution: "kept_published_schedule_locked",
        },
      },
    });
    if (error) {
      return { eventId: event.id, status: "error", reason: error.message };
    }
    return { eventId: event.id, status: "source_removed", evidence };
  }
  if (!forceFlagOnly && readyToUnlist) {
    const { data, error } = await writePublished(supabase, event, {
      status: "draft",
      source_metadata: {
        ...metadata,
        source_unavailable_last_checked_at: nowIso,
        source_unavailable_evidence: evidence,
        unlisted_at: nowIso,
        unlisted_reason: `Source page still removed ${Math.round(
          (Date.parse(event.starts_at) - now.getTime()) / 3_600_000,
        )}h before the event (${evidence}); unlisted automatically, not deleted`,
        post_publish_review: {
          reason: "source_page_removed_unlisted",
          requested_at: nowIso,
          detector: DETECTOR,
          source_url: sourceUrl,
          unavailable_since: since,
        },
      },
    });
    if (error || !data) {
      return {
        eventId: event.id,
        status: "error",
        reason: error?.message ?? "event changed concurrently; not unlisted",
      };
    }
    console.warn("[source-schedule-refresh] unlisted: source page removed", {
      eventId: event.id,
      since,
      evidence,
    });
    return { eventId: event.id, status: "unlisted", evidence };
  }
  const update: Record<string, unknown> = {
    ...metadata,
    source_unavailable_last_checked_at: nowIso,
    source_unavailable_evidence: evidence,
  };
  if (!since) {
    update[SOURCE_UNAVAILABLE_KEY] = nowIso;
    update.post_publish_review = {
      reason: "source_page_removed",
      requested_at: nowIso,
      detector: DETECTOR,
      source_url: sourceUrl,
    };
  }
  const { error } = await writePublished(supabase, event, {
    source_metadata: update,
  });
  if (error) {
    return { eventId: event.id, status: "error", reason: error.message };
  }
  return { eventId: event.id, status: "source_removed", evidence };
}

/** The source page answers again: drop the removal flag. */
async function clearRemovedSource(
  supabase: SupabaseClient,
  event: RefreshableEvent,
  sourceUrl: string,
  now: Date,
): Promise<RefreshOutcome> {
  const nowIso = now.toISOString();
  const metadata = { ...(event.source_metadata ?? {}) };
  const since = metadata[SOURCE_UNAVAILABLE_KEY];
  delete metadata[SOURCE_UNAVAILABLE_KEY];
  delete metadata.source_unavailable_last_checked_at;
  delete metadata.source_unavailable_evidence;
  metadata.source_restored_at = nowIso;
  metadata.post_publish_review = {
    reason: "source_page_restored",
    requested_at: nowIso,
    detector: DETECTOR,
    source_url: sourceUrl,
    unavailable_since: since,
  };
  const { error } = await writePublished(supabase, event, {
    source_metadata: metadata,
  });
  if (error) {
    return { eventId: event.id, status: "error", reason: error.message };
  }
  event.source_metadata = metadata;
  return { eventId: event.id, status: "source_restored" };
}
