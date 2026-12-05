import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { canEditEvent } from "@/lib/events/editor-access";
import { parsePlannedGameModes } from "@/lib/events/planned-games";
import { locales } from "@/lib/i18n/locales";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { slug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const modes = parsePlannedGameModes(body && typeof body === "object" && "modes" in body ? body.modes : null);
  if (!modes) return NextResponse.json({ error: "invalid_modes" }, { status: 400 });

  const { data: event, error: readError } = await supabase
    .from("events")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (readError) return NextResponse.json({ error: "read_failed" }, { status: 500 });
  if (!event) return NextResponse.json({ error: "event_not_found" }, { status: 404 });

  const allowed = await canEditEvent(supabase, event.id).catch(() => null);
  if (allowed === null) return NextResponse.json({ error: "permission_check_failed" }, { status: 500 });
  if (!allowed) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { data: updated, error: writeError } = await supabase
    .from("events")
    .update({ planned_game_modes: modes })
    .eq("id", event.id)
    .select("planned_game_modes")
    .maybeSingle();
  if (writeError?.code === "42501" || (!writeError && !updated)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (writeError) return NextResponse.json({ error: "save_failed" }, { status: 500 });

  const path = `/events/${encodeURIComponent(slug)}`;
  revalidatePath(path);
  for (const locale of locales) revalidatePath(`/${locale}${path}`);

  return NextResponse.json({ modes: updated?.planned_game_modes });
}
