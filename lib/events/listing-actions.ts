"use server";

import { createClient as service } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CURATOR } from "./attribution";

function adminDb() {
  return service(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const request = z.object({
  eventId: z.string().uuid(),
  kind: z.enum(["claim", "correct", "remove"]),
  details: z.string().trim().min(10).max(1200),
});

export async function submitListingRequest(input: z.infer<typeof request>) {
  const parsed = request.safeParse(input);
  if (!parsed.success) return false;
  const { eventId, kind, details } = parsed.data;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user || user.is_anonymous) return false;
  // Check visibility with the caller's session, before using service access.
  const { data } = await db.from("events").select("curator_id,attribution_kind")
    .eq("id", eventId).eq("status", "published").maybeSingle();
  if (!data || data.attribution_kind === "native" ||
      (kind === "claim" && data.curator_id !== CURATOR.id)) return false;
  const { error } = await adminDb().from("event_listing_requests").insert({
    event_id: eventId, requester_id: user.id, kind, details,
  });
  return !error || error.code === "23505";
}

export async function reviewListingRequest(id: string, approve: boolean) {
  if (!z.string().uuid().safeParse(id).success || typeof approve !== "boolean") return false;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return false;
  // The RPC locks the listing and verifies role, independence and eligibility again.
  const { data, error } = await adminDb().rpc("review_event_listing", {
    p_request: id, p_reviewer: user.id, p_approve: approve,
  });
  if (error || data !== true) return false;
  revalidatePath("/[locale]/admin/venue-claims", "page");
  revalidatePath("/[locale]/events/[slug]", "page");
  revalidatePath("/sitemap.xml");
  return true;
}
