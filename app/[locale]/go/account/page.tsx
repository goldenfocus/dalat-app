import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GoAccount } from "@/components/go/go-account";
import { GO_SHELL } from "@/lib/go/flag";
import type { Locale } from "@/lib/i18n/routing";

export default async function GoAccountPage({ params }: { params: Promise<{ locale: Locale }> }) {
  if (!GO_SHELL) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("go");
  const u = await getTranslations("userMenu");
  const n = await getTranslations("nav");
  const c = await getTranslations("common");
  const r = await getTranslations("rentalsPilot");
  return (
    <GoAccount
      labels={{
        signIn: n("signIn"),
        signInHint: t("account.signInHint"),
        editProfile: u("editProfile"),
        settings: u("settings"),
        myVenues: u("myVenues"),
        staffDesk: u("staffDesk"),
        experiences: u("experiences"),
        loyalty: u("loyalty"),
        admin: u("admin"),
        organizer: u("organizerPortal"),
        exitGod: u("exitGodMode"),
        theme: c("changeTheme"),
        about: n("about"),
        news: n("news"),
        user: c("user"),
        language: t("language"),
        search: t("search"),
        close: n("closeMenu"),
        rentals: r("title"),
      }}
    />
  );
}
