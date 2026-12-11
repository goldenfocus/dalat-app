import { createClient } from "@/lib/supabase/server";
import { notifyEventFeed } from "@/lib/events/notify-feed.server";

/** Called only after the organizer's publish transaction has committed. */
export async function POST(request: Request) {
  const db = await createClient();
  const {data:{user}} = await db.auth.getUser();
  if (!user) return new Response(null,{status:401});
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string") return new Response(null,{status:400});
  const {data:e} = await db.from("events").select("id").eq("id",body.id)
    .eq("created_by",user.id).eq("status","published")
    .or("tribe_id.is.null,tribe_visibility.eq.public")
    .gte("created_at",new Date(Date.now()-300000).toISOString()).maybeSingle();
  if (e) await notifyEventFeed();
  return new Response(null,{status:204});
}
