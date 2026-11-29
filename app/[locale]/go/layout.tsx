import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GoTabs } from "@/components/go/go-tabs";
import type { Locale } from "@/lib/i18n/routing";

// Preview-only prototype: never indexed, never linked from production nav.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function GoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("go.tabs");
  return (
    // Full-screen shell above the regular site chrome (z-50 nav, z-100 dialogs
    // stay above it), so /go reads as its own app.
    <div
      data-go-shell
      className="fixed inset-0 z-[90] overflow-y-auto overscroll-y-contain bg-[#f4f4f4] text-neutral-900 [color-scheme:light]"
    >
      <div className="mx-auto min-h-full max-w-md bg-[#f4f4f4] pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
      <GoTabs
        labels={{
          home: t("home"),
          categories: t("categories"),
          calendar: t("calendar"),
          map: t("map"),
          account: t("account"),
        }}
      />
    </div>
  );
}
