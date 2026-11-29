"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CalendarPlus, ChevronLeft, Compass, HousePlus, Home, LayoutGrid, Plus, User, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Link, usePathname } from "@/lib/i18n/routing";
import { triggerHaptic } from "@/lib/haptics";
import { isExperienceEditorPath } from "@/lib/experiences/navigation";
import { GoActions, type GoActionLabels } from "./go-actions";

export interface GoChromeLabels extends GoActionLabels {
  tabs: { home: string; events: string; create: string; explore: string; account: string };
  addEvent: string;
  addRental: string;
  back: string;
  brand: string;
}

const RED = "#d71920";

/** Pages that draw their own red header (big hero). Everything else gets the slim bar. */
const OWN_HEADER = new Set(["/", "/go"]);

export function GoTopBar({ labels }: { labels: GoChromeLabels }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  if (OWN_HEADER.has(pathname) || isExperienceEditorPath(pathname)) return null;
  const root = ["/go/categories", "/go/explore", "/go/account"].includes(pathname);
  return (
    <header className="sticky top-0 z-40 bg-[#d71920] pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-1 px-2">
        <div className="flex min-w-0 items-center">
          {root ? null : (
            <button
              type="button"
              aria-label={labels.back}
              onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
              className="grid size-10 place-items-center rounded-full active:bg-white/20"
            >
              <ChevronLeft className="size-6" aria-hidden="true" />
            </button>
          )}
          <Link href="/" prefetch={false} className="truncate px-2 text-[17px] font-extrabold tracking-tight">
            {labels.brand}
          </Link>
        </div>
        <GoActions labels={labels} />
      </div>
    </header>
  );
}

export function GoTabs({ labels }: { labels: GoChromeLabels }) {
  const pathname = usePathname() || "/";
  const [createOpen, setCreateOpen] = useState(false);
  if (isExperienceEditorPath(pathname)) return null;

  const tab = (href: string, label: string, Icon: typeof Home, active: boolean) => (
    <li className="flex-1">
      <Link
        href={href}
        prefetch={false}
        aria-current={active ? "page" : undefined}
        onClick={() => triggerHaptic("selection")}
        className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium active:scale-95 ${
          active ? "text-[#d71920]" : "text-neutral-500"
        }`}
      >
        <Icon className={`size-6 ${active ? "stroke-[2.4]" : ""}`} aria-hidden="true" />
        {label}
      </Link>
    </li>
  );

  const eventsActive = pathname === "/go/categories" || pathname.startsWith("/events");
  const accountActive = pathname === "/go/account" || pathname.startsWith("/settings");
  const exploreActive = pathname === "/go/explore";
  const homeActive = pathname === "/" || pathname === "/go";

  return (
    <nav
      aria-label={labels.brand}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] [color-scheme:light]"
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch">
        {tab("/", labels.tabs.home, Home, homeActive)}
        {tab("/go/categories", labels.tabs.events, LayoutGrid, eventsActive && !accountActive)}
        <li className="relative flex-1">
          <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label={labels.tabs.create}
                className="absolute left-1/2 top-[-18px] grid size-14 -translate-x-1/2 place-items-center rounded-full bg-[#d71920] text-white shadow-lg ring-4 ring-white active:scale-95"
              >
                <Plus className="size-7" aria-hidden="true" />
              </button>
            </Dialog.Trigger>
            <span className="absolute inset-x-0 bottom-1.5 text-center text-[11px] font-medium text-neutral-500">
              {labels.tabs.create}
            </span>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed inset-x-0 bottom-0 z-[101] mx-auto w-full max-w-md rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-neutral-900 [color-scheme:light]"
              >
                <div className="mb-3 flex items-center justify-between">
                  <Dialog.Title className="text-[17px] font-bold">{labels.tabs.create}</Dialog.Title>
                  <Dialog.Close aria-label={labels.close} className="grid size-9 place-items-center rounded-full text-neutral-500 active:bg-neutral-100">
                    <X className="size-5" aria-hidden="true" />
                  </Dialog.Close>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { href: "/events/new", label: labels.addEvent, icon: CalendarPlus },
                    { href: "/rentals/new", label: labels.addRental, icon: HousePlus },
                  ].map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      prefetch={false}
                      onClick={() => setCreateOpen(false)}
                      className="flex flex-col items-center gap-2 rounded-xl border border-neutral-200 p-4 text-center text-[14px] font-medium active:scale-[0.98]"
                    >
                      <span className="grid size-12 place-items-center rounded-full text-white" style={{ background: RED }}>
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      {label}
                    </Link>
                  ))}
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </li>
        {tab("/go/explore", labels.tabs.explore, Compass, exploreActive)}
        {tab("/go/account", labels.tabs.account, User, accountActive)}
      </ul>
    </nav>
  );
}
