import "server-only";
import { createHash } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { canEditEvent } from "@/lib/events/editor-access";
import { eventSchedule } from "./config";
import { dispatch, initialState, type SpeedDatingActor, type SpeedDatingState } from "./engine.mjs";

const hostActions = new Set(["startRound", "endRound", "finishRounds", "hostCheckIn"]);
const roomTable = "event_speed_dating_rooms";
const maxAttempts = 4;

export class SpeedDatingRequestError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

type Command = {
  action: string;
  payload?: Record<string, unknown>;
  view?: "guest" | "host";
};

function roomAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new SpeedDatingRequestError(502, "unavailable", "The event is temporarily unavailable.");
  }
  return createServiceClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function runSpeedDatingCommand(slug: string, command: Command) {
  const db = await createClient();
  const { data: { user: sessionUser } } = await db.auth.getUser();
  const user = sessionUser?.is_anonymous ? null : sessionUser;
  if (!user && command.action !== "state") {
    throw new SpeedDatingRequestError(401, "sign-in-required", "Sign in to reserve your spot.");
  }

  // Keep this room within the event's existing RLS scope.
  const { data: event, error: eventError } = await db.from("events")
    .select("id,starts_at,status,organizer_id,created_by")
    .eq("slug", slug)
    .maybeSingle();
  if (eventError) throw eventError;
  if (!event || event.status === "cancelled") {
    throw new SpeedDatingRequestError(404, "event-unavailable", "This event is unavailable.");
  }

  const admin = roomAdmin();
  let hostAccess = false;
  if (user) {
    const [editor, manager, organizer] = await Promise.all([
      canEditEvent(db, event.id),
      admin.from("event_staff").select("user_id").eq("event_id", event.id)
        .eq("user_id", user.id).eq("role", "manager").maybeSingle(),
      event.organizer_id
        ? admin.from("organizers").select("id").eq("id", event.organizer_id)
          .eq("owner_id", user.id).maybeSingle()
        : null,
    ]);
    if (manager.error || organizer?.error) throw manager.error ?? organizer?.error;
    hostAccess = editor || Boolean(manager.data || organizer?.data);
  }
  if (event.status !== "published" && !hostAccess) {
    throw new SpeedDatingRequestError(404, "event-unavailable", "This event is unavailable.");
  }

  const wantsHost = command.view === "host" || hostActions.has(command.action);
  if (wantsHost && !hostAccess && command.action !== "state") {
    throw new SpeedDatingRequestError(403, "host-required", "Only the host controls the rounds.");
  }
  const hostView = wantsHost && hostAccess;
  const actor: SpeedDatingActor | null = user ? {
    // Host rosters use a room-specific identifier instead of the person's account ID.
    id: createHash("sha256").update(`speed-dating:${event.id}:${user.id}`).digest("hex"),
    host: hostView,
    moderator: hostView && event.created_by === user.id,
    preview: false,
  } : null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const { data: room, error: readError } = await admin.from(roomTable)
      .select("state,revision").eq("event_id", event.id).maybeSingle();
    if (readError) throw readError;
    const state = room ? room.state as SpeedDatingState : initialState(eventSchedule(event.starts_at));
    const { data, changed } = dispatch(state, { ...command, actor, now: Date.now() });
    const snapshot = { ...data, signedIn: Boolean(user), hostAccess };
    if (!changed) return snapshot;

    if (!room) {
      const { error } = await admin.from(roomTable).insert({ event_id: event.id, state });
      if (!error) return snapshot;
      if (error.code !== "23505") throw error;
    } else {
      const { data: saved, error } = await admin.from(roomTable)
        .update({ state, revision: room.revision + 1, updated_at: new Date().toISOString() })
        .eq("event_id", event.id).eq("revision", room.revision).select("revision").maybeSingle();
      if (error) throw error;
      if (saved) return snapshot;
    }
    // Reapply independent guest actions, but a competing host action may change
    // which round the operator meant to control.
    if (hostView) break;
  }
  throw new SpeedDatingRequestError(409, "room-changed", "The room changed. Refresh and try again.");
}
