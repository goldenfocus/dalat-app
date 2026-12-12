"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect, type Locale } from "@/lib/i18n/routing";
import { rentalId } from "@/lib/rentals/data";
import { rentalListingPath } from "@/lib/rentals/urls";
import { notifyRentalSearch } from "@/lib/seo/indexnow-rentals";
import { createClient } from "@/lib/supabase/server";

export async function publishSavedRental(form: FormData) {
  const id = rentalId.safeParse(form.get("listing"));
  const status = form.get("status");
  if (!id.success || (status !== "draft" && status !== "published")) notFound();
  const locale = await getLocale() as Locale;
  const path = "/rentals/listing/" + id.data;
  if (status === "published" && form.get("property") !== "yes")
    return redirect({ href: path + "?error=1", locale });
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) notFound();
  const { data, error } = await db.from("rental_listings").update({ status })
    .eq("id", id.data).eq("host_id", user.id).select("id,slug,status").maybeSingle();
  revalidatePath("/[locale]/rentals", "page");
  revalidatePath("/[locale]/rentals/listing/[id]", "page");
  if (data?.slug && !error) {
    revalidatePath("/[locale]", "page");
    revalidatePath("/sitemap.xml");
    const { id: savedId, status, slug } = data;
    after(() => notifyRentalSearch(db, savedId, status === "draft" ? slug : undefined));
  }
  redirect({ href: data && !error ? rentalListingPath(data) : path + "?error=1", locale });
}

export async function deleteSavedRental(id: string): Promise<"active" | "failed"> {
  if (!rentalId.safeParse(id).success) return "failed";
  const locale = await getLocale() as Locale;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return "failed";
  const { data: listing } = await db.from("rental_listings").select("slug").eq("id", id).eq("host_id", user.id).maybeSingle();
  if (!listing) return "failed";
  const { data, error } = await db.rpc("rental_delete_listing", { listing: id });
  if (error || data !== "deleted") return data === "active" ? "active" : "failed";
  revalidatePath("/[locale]", "page");
  revalidatePath("/[locale]/rentals", "page");
  revalidatePath("/[locale]/rentals/listing/[id]", "page");
  revalidatePath("/[locale]/rentals/viewings/[id]", "page");
  revalidatePath("/sitemap.xml");
  if (listing.slug) after(() => notifyRentalSearch(db, id, listing.slug));
  return redirect({ href: "/rentals", locale });
}

export async function withdrawRental(id: string) {
  if (!rentalId.safeParse(id).success) notFound();
  const locale = await getLocale() as Locale;
  const db = await createClient();
  // The RPC checks the current user's role and only allows published → draft.
  const { data: slug, error } = await db.rpc("rental_admin_unpublish", { listing: id });
  if (error || !slug) return redirect({ href: "/rentals/listing/" + id + "?error=1", locale });
  revalidatePath("/[locale]", "page");
  revalidatePath("/[locale]/rentals", "page");
  revalidatePath("/[locale]/rentals/listing/[id]", "page");
  revalidatePath("/sitemap.xml");
  after(() => notifyRentalSearch(db, id, slug));
  return redirect({ href: "/rentals", locale });
}
