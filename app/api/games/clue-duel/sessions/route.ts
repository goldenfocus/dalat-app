import { NextResponse } from "next/server";
import { checkClueRoomAccess, readClueRoomReference } from "@/lib/games/clue-account";
import { createClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.is_anonymous) return NextResponse.json({ active: [] }, { headers });

  const { data } = await supabase.from("clue_duel_sessions")
    .select("room_code,role,invite_key,updated_at").eq("user_id", user.id)
    .gt("expires_at", new Date().toISOString()).order("updated_at", { ascending: false }).limit(6);
  const sessions = await Promise.all((data ?? []).map(async (row) => {
    const session = readClueRoomReference({ room: row.room_code, role: row.role, key: row.invite_key });
    if (!session) return null;
    const access = await checkClueRoomAccess(session);
    return access && access.phase !== "finished" ? { room: session.room, role: session.role, teamName: access.teamName, updatedAt: row.updated_at } : null;
  }));
  return NextResponse.json({ active: sessions.filter(Boolean) }, { headers });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers });
  }
  const session = readClueRoomReference(await request.json().catch(() => null));
  if (!session) return NextResponse.json({ error: "invalid_room" }, { status: 400, headers });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.is_anonymous) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers });

  const access = await checkClueRoomAccess(session);
  if (!access) return NextResponse.json({ error: "unavailable" }, { status: 404, headers });
  const { error } = await supabase.from("clue_duel_sessions").upsert({
    user_id: user.id, room_code: session.room, role: session.role, invite_key: session.key,
    expires_at: access.expires, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,room_code,role" });
  return NextResponse.json(error ? { error: "save_failed" } : { ok: true }, {
    status: error ? 503 : 200, headers,
  });
}
