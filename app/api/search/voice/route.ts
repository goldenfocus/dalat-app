import { readTurn, reply } from "@/lib/voice/request";
import { issueNarration } from "@/lib/voice/narration";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { loadVoiceCatalog } from "@/lib/voice/catalog";
import {
  bridge, CapacityError, pickEvents, research, selectEvents, tonightFallback, turnSchema,
} from "@/lib/voice/turn";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const bytes = await readTurn(request, "application/json", 6144);
  if (bytes instanceof Response) return bytes;
  let payload: unknown;
  try { payload = JSON.parse(bytes.toString("utf8")); }
  catch { return reply({}, 400); }
  const turn = turnSchema.safeParse(payload);
  if (!turn.success) return reply({}, 400);
  const now = new Date();
  const call = bridge(request);
  try {
    const catalog = await loadVoiceCatalog(turn.data.locale, now);
    let selection;
    let local = !call;
    try {
      if (call) selection = await selectEvents(call, turn.data, catalog, now, request.signal);
    } catch (error) {
      if (request.signal.aborted) return reply({}, 499);
      if (error instanceof CapacityError) return reply({}, 429);
      local = true;
    }
    if (!selection) {
      const t = await getTranslations({ locale: turn.data.locale, namespace: "home.voice" });
      selection = tonightFallback(turn.data.question, t("example"), catalog.length);
      if (!selection) return reply({}, 503);
    }
    const events = pickEvents(catalog, selection, now);
    if (call && !local && selection.window !== "other") {
      const selected = selection;
      after(async () => {
        try { await research(call, selected, now); }
        catch { console.warn("[voice] web discovery unavailable"); }
      });
    }
    const clarify = selection.window === "other";
    const ticket = await issueNarration(turn.data.locale, events[0], selection.detail, clarify, now);
    return reply({ events, local, detail: selection.detail, clarify, ticket });
  } catch {
    return reply({}, 503);
  }
}
