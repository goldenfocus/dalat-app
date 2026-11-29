"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, ChevronRight, ClipboardCheck, Info, Leaf, LogIn, Newspaper, Settings, Shield,
  Trophy, User as UserIcon, LogOut,
} from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { UserAvatar } from "@/components/ui/user-avatar";
import { SignOutButton } from "@/components/settings/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { exitGodMode, useViewer } from "@/lib/hooks/use-viewer";
import { GoLanguage } from "./go-actions";
import type { UserRole } from "@/lib/types";

const ADMIN_ROLES: UserRole[] = ["superadmin", "admin", "moderator", "contributor"];

interface Labels {
  signIn: string; signInHint: string; editProfile: string; settings: string; myVenues: string;
  staffDesk: string; experiences: string; loyalty: string; admin: string; organizer: string;
  exitGod: string; theme: string; about: string; news: string; user: string; language: string;
  search: string; close: string; rentals: string;
}

function Row({ href, icon, children, trailing }: { href: string; icon: ReactNode; children: ReactNode; trailing?: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="flex min-h-12 items-center gap-3 px-4 text-[15px] text-neutral-800 active:bg-neutral-50">
      <span className="text-[#d71920]">{icon}</span>
      <span className="flex-1">{children}</span>
      {trailing}
      <ChevronRight className="size-4 text-neutral-400" aria-hidden="true" />
    </Link>
  );
}

const card = "divide-y divide-neutral-100 overflow-hidden rounded-xl bg-white shadow-sm";

export function GoAccount({ labels }: { labels: Labels }) {
  const router = useRouter();
  const { profile, isGodMode, isLoading } = useViewer();
  const [staff, setStaff] = useState<{ href: string | null; hasVenues: boolean } | null>(null);
  const [points, setPoints] = useState<number | null>(null);

  useEffect(() => {
    if (!profile) return;
    const controller = new AbortController();
    fetch("/api/arrival/staff", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { events?: { slug: string }[]; venues?: { id: string }[] } | null) => {
        if (!j) return;
        setStaff({
          hasVenues: !!j.venues?.length,
          href: !j.events?.length ? null : j.events.length === 1 ? `/events/${encodeURIComponent(j.events[0].slug)}/host` : "/staff",
        });
      })
      .catch(() => {});
    fetch("/api/loyalty/status", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.data && j.data.enrolled !== false) setPoints(j.data.current_points ?? 0); })
      .catch(() => {});
    return () => controller.abort();
  }, [profile]);

  const gl = { search: labels.search, close: labels.close, language: labels.language, rentals: labels.rentals };
  const name = profile?.display_name || profile?.username || labels.user;
  const hasAdmin = !!profile && !isGodMode && ADMIN_ROLES.includes(profile.role);
  const isOrganizer = !!profile && !isGodMode && profile.role === "organizer_verified";

  return (
    <div className="min-h-[calc(100dvh-7rem)] space-y-3 bg-[#f4f4f4] p-3 pb-6 text-neutral-900 [color-scheme:light]">
      {isLoading ? (
        <div className="h-24 animate-pulse rounded-xl bg-white" role="status" />
      ) : profile ? (
        <Link
          href={profile.username ? `/@${profile.username}` : "/settings/profile"}
          className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#d71920] to-[#e8434a] p-4 text-white shadow-sm active:scale-[0.99]"
        >
          <UserAvatar src={profile.avatar_url} alt={name} className="size-14 ring-2 ring-white/60" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold">{name}</p>
            {profile.username && <p className="truncate text-[13px] opacity-90">@{profile.username}</p>}
          </div>
          <ChevronRight className="size-5 opacity-80" aria-hidden="true" />
        </Link>
      ) : (
        <div className="rounded-xl bg-gradient-to-r from-[#d71920] to-[#e8434a] p-4 text-white shadow-sm">
          <p className="text-[15px] font-medium">{labels.signInHint}</p>
          <Link href="/auth/login" prefetch={false} className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-[#ffd23f] px-6 text-[15px] font-bold text-[#7a1013] active:scale-95">
            <LogIn className="size-5" aria-hidden="true" />
            {labels.signIn}
          </Link>
        </div>
      )}

      {profile && (
        <div className={card}>
          {staff?.hasVenues && <Row href="/venues/manage" icon={<Building2 className="size-5" />}>{labels.myVenues}</Row>}
          {staff?.href && <Row href={staff.href} icon={<ClipboardCheck className="size-5" />}>{labels.staffDesk}</Row>}
          <Row href="/loyalty" icon={<Trophy className="size-5" />} trailing={points !== null ? <span className="text-[13px] tabular-nums text-neutral-500">{points.toLocaleString()}</span> : null}>{labels.loyalty}</Row>
          <Row href="/experiences" icon={<Leaf className="size-5" />}>{labels.experiences}</Row>
          <Row href="/settings/profile" icon={<UserIcon className="size-5" />}>{labels.editProfile}</Row>
          <Row href="/settings" icon={<Settings className="size-5" />}>{labels.settings}</Row>
          {hasAdmin && <Row href="/admin" icon={<Shield className="size-5" />}>{labels.admin}</Row>}
          {isOrganizer && <Row href="/organizer" icon={<Building2 className="size-5" />}>{labels.organizer}</Row>}
          {isGodMode && (
            <button
              type="button"
              onClick={async () => { await exitGodMode(); router.push("/admin/users"); router.refresh(); }}
              className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px] text-amber-700 active:bg-amber-50"
            >
              <LogOut className="size-5" aria-hidden="true" />
              {labels.exitGod}
            </button>
          )}
        </div>
      )}

      <div className={card}>
        <GoLanguage labels={gl} variant="row" />
        <div className="flex min-h-12 items-center justify-between px-4 text-[15px] text-neutral-800">
          <span>{labels.theme}</span>
          <span className="[&_button]:text-neutral-700 [&_svg]:text-neutral-700"><ThemeToggle /></span>
        </div>
        <Row href="/news" icon={<Newspaper className="size-5" />}>{labels.news}</Row>
        <Row href="/about" icon={<Info className="size-5" />}>{labels.about}</Row>
      </div>

      {profile && <div className="flex justify-center pt-1"><SignOutButton /></div>}
    </div>
  );
}
