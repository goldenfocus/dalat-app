"use client";

import dynamic from "next/dynamic";
import { Link } from "@/lib/i18n/routing";
import { useTranslations } from "next-intl";
import { Button } from "./ui/button";
import { useViewer } from "@/lib/hooks/use-viewer";

// Members only: a guest never downloads the menu, its dropdown or the bell.
const UserMenu = dynamic(
  () => import("./user-menu").then((mod) => mod.UserMenu),
  { ssr: false, loading: () => <div className="w-8 h-8" aria-hidden="true" /> },
);

const NotificationBell = dynamic(
  () => import("./notifications/notification-bell").then((mod) => mod.NotificationBell),
  { ssr: false },
);

export function AuthButtonClient({ showNotifications = true }: { showNotifications?: boolean }) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const { profile, isGodMode, isLoading } = useViewer();

  const signIn = (
    <Button asChild size="sm" variant="outline">
      <Link href="/auth/login">{t("signIn")}</Link>
    </Button>
  );

  // Server HTML and the moment before hydration. The <head> bootstrap has
  // already marked guests on <html>, so CSS (globals.css) shows them the
  // sign-in button with the first paint; a possible member keeps the reserved
  // space until their identity loads.
  if (isLoading) {
    return (
      <>
        <span data-guest-only className="contents">{signIn}</span>
        <div data-member-pending className="w-8 h-8" role="status" aria-label={tCommon("loading")} />
      </>
    );
  }
  if (!profile) return signIn;

  return (
    <div className="flex items-center gap-2 shrink-0">
      {showNotifications && <NotificationBell key={`notifications-${profile.id}`} userId={profile.id} />}
      <UserMenu
        key={`menu-${profile.id}`}
        avatarUrl={profile.avatar_url}
        displayName={profile.display_name}
        username={profile.username}
        role={profile.role}
        isGodMode={isGodMode}
      />
    </div>
  );
}
