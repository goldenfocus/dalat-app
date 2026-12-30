import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { authorizeBearerSecret } from "@/lib/import/bearer-authorization";
import { ingestScoutEvent } from "@/lib/import/scout-ingest";
import { scoutIngestSchema } from "@/lib/import/scout-schema";

export const maxDuration = 300;

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase service credentials are not configured");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function POST(request: Request) {
  const authorization = authorizeBearerSecret(request, "SCOUT_INGEST_KEY");
  if (!authorization.ok) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = scoutIngestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const db = serviceClient();
    const url = new URL(parsed.data.source_url);
    const allowed = (process.env.SCOUT_AUTHORIZED_ORIGINS ?? "").split(",").map(s => s.trim()).filter(Boolean);
    const { data: sources, error } = await db.from("activity_sources")
      .select("canonical_url,page_path_prefix,status,policy_status");
    if (error) throw new Error("Cannot check source permissions");
    const matching = (sources ?? []).filter(source => {
      try { return new URL(source.canonical_url).origin === url.origin; }
      catch { return false; }
    });
    const approved = matching.length ? matching.some(source =>
      source.status === "active" && source.policy_status === "approved" &&
      (!source.page_path_prefix || url.pathname.startsWith(source.page_path_prefix))
    ) : allowed.includes(url.origin);
    if (url.protocol !== "https:" || !approved) {
      return NextResponse.json({ error: "Unapproved discovery source" }, { status: 403 });
    }
    const result = await ingestScoutEvent(db, parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          code: result.code,
          starts_at: result.starts_at,
        },
        { status: result.status },
      );
    }
    return NextResponse.json({
      id: result.id,
      slug: result.slug,
      status: result.status,
      created: result.created,
      updated: result.updated,
      duplicate: result.duplicate,
      ...(result.duplicate_flag
        ? {
            code: result.duplicate_flag.code,
            existing_event_id: result.duplicate_flag.existing_event_id,
            duplicate_flag: result.duplicate_flag,
          }
        : {}),
    });
  } catch (error) {
    console.error("[import/scout]", error);
    return NextResponse.json(
      { error: "Failed to ingest scout draft" },
      { status: 500 },
    );
  }
}
