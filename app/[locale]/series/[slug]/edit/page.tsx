import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canEditSeries } from "@/lib/events/editor-access";
import { SeriesForm } from "@/components/series/series-form";
import { hasRoleLevel, type EventSeries, type UserRole } from "@/lib/types";

interface PageProps {
  params: Promise<{ slug: string; locale: string }>;
}

export default async function EditSeriesPage({ params }: PageProps) {
  const { slug, locale } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch the series with related data
  const { data: series, error } = await supabase
    .from("event_series")
    .select("*, organizers:organizer_id(id, name, slug, logo_url)")
    .eq("slug", slug)
    .single();

  if (error || !series) {
    notFound();
  }

  // Check if user is the creator or an admin
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isCreator = series.created_by === user.id;
  const isAdmin = profile?.role ? hasRoleLevel(profile.role as UserRole, "admin") : false;

  if (!isCreator && !isAdmin && !(await canEditSeries(supabase, series.id))) {
    redirect(`/${locale}/series/${slug}`);
  }

  // Older, paused, or cancelled series may have no upcoming occurrence.
  const occurrences = () => supabase.from("events").select("slug").eq("series_id", series.id);
  const upcoming = await occurrences().gte("starts_at", new Date().toISOString())
    .order("starts_at").limit(1).maybeSingle();
  if (upcoming.error) throw upcoming.error;
  const anchor = upcoming.data ? upcoming : await occurrences()
    .order("starts_at", { ascending: false }).limit(1).maybeSingle();
  if (anchor.error) throw anchor.error;
  if (anchor.data) {
    redirect(`/${locale}/events/${anchor.data.slug}/edit?scope=series`);
  }
  return (
    <main className="min-h-screen">
      <div className="container max-w-2xl mx-auto px-4 py-8">
        <SeriesForm
          series={series as EventSeries}
          userId={user.id}
        />
      </div>
    </main>
  );
}
