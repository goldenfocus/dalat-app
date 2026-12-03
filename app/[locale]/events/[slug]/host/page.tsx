import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { HostWorkspace } from "@/components/arrival/host-workspace";
import { createClient } from "@/lib/supabase/server";
import { generateLocalizedMetadata } from "@/lib/metadata";
import type { Locale } from "@/lib/types";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ tab?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "arrival" });
  return {
    ...generateLocalizedMetadata({ locale: locale as Locale, path: `/events/${slug}/host`, title: t("staffDesk"), description: t("metaDescription") }),
    robots: { index: false, follow: false },
  };
}

export default async function HostPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const openTeam = (await searchParams).tab === "team";
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) {
    const returnTo = `${locale === "en" ? "" : `/${locale}`}/events/${encodeURIComponent(slug)}/host${openTeam ? "?tab=team" : ""}`;
    redirect(`/auth/login?next=${encodeURIComponent(returnTo)}`);
  }
  const messages = await getMessages({ locale });
  return (
    <NextIntlClientProvider messages={{ invite: messages.invite, common: messages.common, menuOptions: messages.menuOptions, arrival: messages.arrival, translations: messages.translations, eventPractice: messages.eventPractice }}>
      <HostWorkspace slug={slug} initialTab={openTeam ? "team" : "arrivals"} />
    </NextIntlClientProvider>
  );
}
