import type { NextRequest } from "next/server";
import { z } from "zod";
import { arrivalContext } from "@/lib/arrival/server";
import { arrivalFailure, arrivalJson, arrivalMutationAllowed, readArrivalBody } from "@/lib/arrival/http";
import { isGaneyaLaunchOffer } from "@/lib/arrival/ganeya-offer";

export const dynamic = "force-dynamic";
const bodySchema = z.object({ requestId: z.uuid(), userId: z.uuid() }).strict();
const sapporoSourceKey = "ganeya-drink-v1:sapporo-draft";

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  if (!arrivalMutationAllowed(request)) return arrivalJson({ code: "forbidden" }, 403);
  const parsed = bodySchema.safeParse(await readArrivalBody(request));
  if (!parsed.success) return arrivalJson({ code: "invalid_request" }, 400);
  try {
    const { slug } = await params;
    if (!isGaneyaLaunchOffer(slug)) return arrivalJson({ code: "event_not_found" }, 404);
    const { admin, user, event, access } = await arrivalContext(slug);
    if (!user) return arrivalJson({ code: "not_authenticated" }, 401);
    if (!access.canWelcome || !access.canOrder) return arrivalJson({ code: "forbidden" }, 403);
    if (!event.sponsorship) return arrivalJson({ code: "invalid_sponsor" }, 400);

    const target = parsed.data.userId;
    const [participant, drink] = await Promise.all([
      admin.from("event_arrival_participants").select("id").eq("event_id", event.id).eq("user_id", target).maybeSingle(),
      admin.from("venue_menu_items").select("id").eq("source_key", sapporoSourceKey)
        .in("id", event.sponsorship.eligibleItemIds).eq("is_available", true).eq("is_sold_out", false).maybeSingle(),
    ]);
    if (participant.error) throw participant.error;
    if (drink.error) throw drink.error;
    if (!participant.data) return arrivalJson({ code: "arrival_required" }, 400);
    if (!drink.data) return arrivalJson({ code: "item_unavailable" }, 400);
    const sponsoredItemId = drink.data.id;
    // Use the same order transaction and one-per-guest ledger as self-service.
    const { error } = await admin.rpc("arrival_reserve", {
      p_event_id: event.id,
      p_actor_id: target,
      p_request_id: parsed.data.requestId,
      p_payload: { addItems: true, sponsoredItemId, items: [{ item_id: sponsoredItemId, qty: 1 }] },
    });
    if (error) throw error;
    return arrivalJson({ success: true });
  } catch (error) { return arrivalFailure(error); }
}

