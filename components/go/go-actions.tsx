"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, X } from "lucide-react";
import { useLocale } from "next-intl";
import { DalatSearch } from "@/components/search/dalat-search";
import { Link, usePathname } from "@/lib/i18n/routing";
import { createClient } from "@/lib/supabase/client";
import { useViewer } from "@/lib/hooks/use-viewer";
import { CONTENT_LOCALES, LOCALE_FLAGS, type ContentLocale } from "@/lib/types";

const NotificationBell = dynamic(
  () => import("@/components/notifications/notification-bell").then((m) => m.NotificationBell),
  { ssr: false },
);

export const LOCALE_NAMES: Record<ContentLocale, string> = {
  en: "English", vi: "Tiếng Việt", ko: "한국어", zh: "中文", ru: "Русский", fr: "Français",
  ja: "日本語", ms: "Bahasa Melayu", th: "ไทย", de: "Deutsch", es: "Español", id: "Indonesia",
};

export interface GoActionLabels {
  search: string;
  close: string;
  language: string;
  rentals: string;
}

const iconBtn =
  "grid size-10 place-items-center rounded-full text-white active:bg-white/20";

export function GoSearchIcon({ labels }: { labels: GoActionLabels }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label={labels.search} className={iconBtn}>
          <Search className="size-5" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-background/90 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 top-0 z-[101] mx-auto max-h-[100dvh] w-full max-w-2xl overflow-y-auto overscroll-y-contain px-3 pb-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
        >
          <Dialog.Title className="sr-only">{labels.search}</Dialog.Title>
          <DalatSearch
            rentalsLabel={labels.rentals}
            onNavigate={() => setOpen(false)}
            endAction={
              <Dialog.Close asChild>
                <button type="button" aria-label={labels.close} className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent">
                  <X className="size-5" aria-hidden="true" />
                </button>
              </Dialog.Close>
            }
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Language picker as a bottom sheet: one tap on the flag, one tap on the language. */
export function GoLanguage({ labels, variant = "bar" }: { labels: GoActionLabels; variant?: "bar" | "row" }) {
  const locale = useLocale() as ContentLocale;
  const pathname = usePathname();
  const { profile } = useViewer();
  const [open, setOpen] = useState(false);

  const choose = (next: ContentLocale) => {
    setOpen(false);
    const secure = window.location.protocol === "https:" ? ";secure" : "";
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=31536000;samesite=lax${secure}`;
    if (profile?.id) {
      void createClient().from("profiles").update({ locale: next }).eq("id", profile.id);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        {variant === "bar" ? (
          <button type="button" aria-label={`${labels.language}: ${LOCALE_NAMES[locale]}`} className={`${iconBtn} text-xl leading-none`}>
            {LOCALE_FLAGS[locale]}
          </button>
        ) : (
          <button type="button" className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px] text-neutral-800 active:bg-neutral-50">
            <span className="text-xl">{LOCALE_FLAGS[locale]}</span>
            <span className="flex-1">{labels.language}</span>
            <span className="text-[13px] text-neutral-500">{LOCALE_NAMES[locale]} ›</span>
          </button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[101] mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-neutral-900 [color-scheme:light]"
        >
          <div className="mb-2 flex items-center justify-between">
            <Dialog.Title className="text-[17px] font-bold">{labels.language}</Dialog.Title>
            <Dialog.Close aria-label={labels.close} className="grid size-9 place-items-center rounded-full text-neutral-500 active:bg-neutral-100">
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {CONTENT_LOCALES.map((loc) => (
              <li key={loc}>
                <Link
                  href={pathname}
                  locale={loc}
                  replace
                  onClick={() => choose(loc)}
                  aria-current={loc === locale ? "true" : undefined}
                  className={`flex min-h-12 items-center gap-2.5 rounded-xl border px-3 text-[15px] active:scale-[0.98] ${
                    loc === locale ? "border-[#d71920] bg-[#fff1f1] font-semibold text-[#d71920]" : "border-neutral-200"
                  }`}
                >
                  <span className="text-xl">{LOCALE_FLAGS[loc]}</span>
                  {LOCALE_NAMES[loc]}
                </Link>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function GoBell() {
  const { profile } = useViewer();
  if (!profile) return null;
  return (
    <span className="grid size-10 place-items-center [&_button]:text-white [&_svg]:text-white">
      <NotificationBell key={profile.id} userId={profile.id} />
    </span>
  );
}

export function GoActions({ labels }: { labels: GoActionLabels }) {
  return (
    <div className="flex items-center">
      <GoSearchIcon labels={labels} />
      <GoLanguage labels={labels} />
      <GoBell />
    </div>
  );
}
