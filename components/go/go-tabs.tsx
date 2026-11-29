"use client";

import { usePathname } from "next/navigation";
import { CalendarDays, Home, LayoutGrid, MapPin, User } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { triggerHaptic } from "@/lib/haptics";

export interface GoTabLabels {
  home: string;
  categories: string;
  calendar: string;
  map: string;
  account: string;
}

export function GoTabs({ labels }: { labels: GoTabLabels }) {
  const pathname = (usePathname() ?? "").replace(/^\/[a-z]{2}(?=\/)/, "");
  const tabs = [
    { href: "/go", label: labels.home, icon: Home, active: pathname === "/go" },
    {
      href: "/go/categories",
      label: labels.categories,
      icon: LayoutGrid,
      active: pathname.startsWith("/go/categories"),
    },
    { href: "/calendar", label: labels.calendar, icon: CalendarDays, active: false },
    { href: "/map", label: labels.map, icon: MapPin, active: false },
    { href: "/settings", label: labels.account, icon: User, active: false },
  ] as const;

  return (
    <nav
      aria-label="GO"
      className="fixed inset-x-0 bottom-0 z-[95] border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-16 max-w-md">
        {tabs.map(({ href, label, icon: Icon, active }) => (
          <li key={href} className="flex-1">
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
        ))}
      </ul>
    </nav>
  );
}
