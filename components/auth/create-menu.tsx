"use client";

import { CalendarPlus, HousePlus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Link } from "@/lib/i18n/routing";

/** Creation actions for a signed-in member. Loaded by CreateEventLink. */
export function CreateMenu() {
  const t = useTranslations("common");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
          aria-label={t("create")}>
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem asChild>
          <Link href="/events/new" prefetch={false} className="min-h-11 cursor-pointer gap-2">
            <CalendarPlus aria-hidden="true" /> {t("addEvent")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/rentals/new" prefetch={false} className="min-h-11 cursor-pointer gap-2">
            <HousePlus aria-hidden="true" /> {t("addRental")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
