import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { venueEditor } from "@/lib/venues/access";
import { experienceAdmin } from "@/lib/experiences/server";
import { normalizeVenueStreet } from "@/lib/venues/search";
import { getTikTokLink } from "@/lib/venues/social-links";
import { CACHE_TAGS } from "@/lib/cache/server-cache";
import { generateGoogleMapsUrl, parseGoogleMapsUrl } from "@/lib/geo/parse-location";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const day = z.union([z.literal("closed"), z.object({ open: time, close: time })]);
const url = z.string().trim().url().max(500).refine((u) => /^https?:\/\//.test(u)).nullable();
const body = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).nullable(),
  address: z.string().trim().min(5).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: z.string().trim().max(40).nullable(),
  email: z.string().trim().email().max(200).nullable(),
  website_url: url,
  menu_url: url,
  facebook_url: url,
  instagram_url: url,
  tiktok_url: url.refine((value) => value === null || getTikTokLink(value) !== null),
  logo_url: url,
  cover_photo_url: url,
  operating_hours: z
    .object({ monday: day, tuesday: day, wednesday: day, thursday: day, friday: day, saturday: day, sunday: day })
    .partial()
    .nullable(),
  preorder_enabled: z.boolean(),
}).partial().refine((v) => (v.latitude === undefined) === (v.longitude === undefined));

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const editor = await venueEditor(id);
  if (!editor) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const parsed = body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "invalid", issues: parsed.error.issues.slice(0, 3) }, { status: 400 });
  const { latitude, longitude, ...fields } = parsed.data;
  const clean: Record<string, unknown> = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, typeof v === "string" && !v ? null : v]),
  );
  const admin = experienceAdmin();
  const pinned = latitude !== undefined && longitude !== undefined;
  if (fields.address !== undefined || pinned) {
    const { data: current } = await admin.from("venues").select("address,google_maps_url").eq("id", id).maybeSingle();
    if (!current) return NextResponse.json({ error: "not_found" }, { status: 404 });
    // A different street line is a different place: never pair it with the old coordinates.
    if (fields.address !== undefined && !pinned &&
        normalizeVenueStreet(fields.address) !== normalizeVenueStreet(current.address))
      return NextResponse.json({ error: "pin_required" }, { status: 422 });
    if (pinned) {
      Object.assign(clean, { latitude, longitude, geocode_source: "owner_pin" });
      // Keep a Google listing link; replace one that is missing or still carries the old pin.
      if (!current.google_maps_url || parseGoogleMapsUrl(current.google_maps_url))
        clean.google_maps_url = generateGoogleMapsUrl(latitude, longitude);
    }
  }
  // Managers are not covered by the owner RLS policy; access was checked above.
  const { error } = await admin
    .from("venues")
    .update({ ...clean, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (!error) {
    revalidatePath("/[locale]/[slug]", "page"); revalidatePath("/[locale]/venues/manage", "page"); revalidatePath("/[locale]/venues", "page");
    // Events resolve their location from the venue at read time.
    if (fields.address !== undefined || pinned) revalidateTag(CACHE_TAGS.events, "max");
  }
  return error
    ? NextResponse.json({ error: "save_failed" }, { status: 503 })
    : NextResponse.json({ ok: true });
}
