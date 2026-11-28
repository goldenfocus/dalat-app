"use client";

import { useRouter } from "@/lib/i18n/routing";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EventPinPicker } from "@/components/events/event-pin-picker";
import { uploadFile } from "@/lib/storage/client";
import type { OperatingHours } from "@/lib/types";
import { normalizeVenueStreet } from "@/lib/venues/search";
import { splitVenueLinks } from "@/lib/venues/social-links";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
type Fields = {
  name: string; description: string; phone: string; email: string; website_url: string; menu_url?: string;
  facebook_url: string; instagram_url: string; tiktok_url?: string; logo_url: string;
};

export function VenueProfileForm({ venue }: {
  venue: Fields & {
    id: string; slug: string; operating_hours: OperatingHours | null;
    address: string | null; latitude: number | null; longitude: number | null;
  };
}) {
  const t = useTranslations("venueClaim");
  const tv = useTranslations("venues");
  const th = useTranslations("venueHighlights");
  const locale = useLocale();
  const router = useRouter();
  const dayLabel = (i: number) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i)));
  const [f, setF] = useState<Fields>(() => {
    const links = splitVenueLinks(venue.website_url, venue.tiktok_url);
    return {
      name: venue.name, description: venue.description || "", phone: venue.phone || "", email: venue.email || "",
      website_url: links.website || "", menu_url: venue.menu_url || "", facebook_url: venue.facebook_url || "",
      instagram_url: venue.instagram_url || "", tiktok_url: links.tiktok?.href || "", logo_url: venue.logo_url || "",
    };
  });
  const [hours, setHours] = useState<OperatingHours>(venue.operating_hours || {});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [address, setAddress] = useState(venue.address || "");
  const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [saved, setSaved] = useState(() => ({
    address: (venue.address || "").trim(),
    pin: venue.latitude !== null && venue.longitude !== null ? { latitude: venue.latitude, longitude: venue.longitude } : null,
  }));
  const addressChanged = address.trim() !== saved.address;
  // A different street line is a different place: the old pin must not follow it.
  const moved = normalizeVenueStreet(address) !== normalizeVenueStreet(saved.address);
  const needsPin = moved && !pin;
  const field = (key: keyof Fields, label: string, type = "text") => (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <Input type={type} required={key === "name"} maxLength={key === "name" ? 200 : undefined} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
    </label>
  );
  const uploadLogo = async (file?: File) => {
    if (!file) return;
    const { publicUrl } = await uploadFile("venue-media", file, { entityId: venue.id });
    setF((s) => ({ ...s, logo_url: publicUrl }));
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsPin) return setPinOpen(true);
    setStatus("saving");
    try {
      const fields = Object.fromEntries(Object.entries(f).map(([key, value]) => [key, value?.trim() || null]));
      const res = await fetch(`/api/venues/${venue.id}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields, operating_hours: Object.keys(hours).length ? hours : null,
          ...(addressChanged && { address: address.trim() }), ...pin,
        }),
      });
      setStatus(res.ok ? "saved" : "error");
      if (res.ok) {
        setSaved({ address: address.trim(), pin: pin ?? saved.pin });
        setPin(null);
        router.refresh();
      }
    } catch { setStatus("error"); }
  };
  return (
    <form onSubmit={save} className="space-y-5">
      {field("name", t("venueName"))}
      <div className="flex items-center gap-4">
        {f.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={f.logo_url} alt="" className="h-16 w-16 rounded-xl object-cover" />
        ) : (
          <span className="h-16 w-16 rounded-xl bg-muted" />
        )}
        <label className="text-sm font-medium underline cursor-pointer">
          {t("uploadLogo")}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadLogo(e.target.files?.[0])} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{tv("about")}</span>
        <Textarea rows={5} maxLength={4000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </label>
      <div className="space-y-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("address")}</span>
          <Input required={!!saved.address} minLength={5} maxLength={300} value={address}
            onChange={(e) => setAddress(e.target.value)} />
        </label>
        <Dialog open={pinOpen} onOpenChange={setPinOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" className="min-h-11 w-full gap-2">
              <MapPin aria-hidden="true" className="size-4 shrink-0" />{pin ? t("pinSet") : t("setPin")}
            </Button>
          </DialogTrigger>
          {pinOpen && <EventPinPicker initialPin={pin ?? (moved ? null : saved.pin)} onConfirm={(next) => { setPin(next); setPinOpen(false); }} />}
        </Dialog>
        {needsPin && <p className="text-sm text-muted-foreground" role="status">{t("pinRequired")}</p>}
      </div>
      {field("phone", t("businessPhone"), "tel")}
      {field("email", t("businessEmail"), "email")}
      {field("website_url", tv("visitWebsite"), "url")}
      {field("menu_url", th("officialMenu"), "url")}
      {field("facebook_url", "Facebook", "url")}
      {field("instagram_url", "Instagram", "url")}
      {field("tiktok_url", "TikTok", "url")}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{tv("hours")}</legend>
        {DAYS.map((d, i) => {
          const v = hours[d];
          const closed = v === "closed";
          const open = v && v !== "closed" ? v : { open: "", close: "" };
          return (
            <div key={d} className="grid grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-sm">
              <span className="min-w-0">{dayLabel(i)}</span>
              <Input type="time" className="min-w-0 w-full" disabled={closed} value={open.open}
                onChange={(e) => setHours({ ...hours, [d]: { open: e.target.value, close: open.close || "21:00" } })} />
              <Input type="time" className="min-w-0 w-full" disabled={closed} value={open.close}
                onChange={(e) => setHours({ ...hours, [d]: { open: open.open || "08:00", close: e.target.value } })} />
              <label className="col-span-2 col-start-2 flex min-h-11 items-center gap-1">
                <input type="checkbox" checked={closed}
                  onChange={(e) => setHours({ ...hours, [d]: e.target.checked ? "closed" : { open: "08:00", close: "21:00" } })} />
                {t("closed")}
              </label>
            </div>
          );
        })}
      </fieldset>
      <Button type="submit" className="w-full" disabled={status === "saving"}>
        {status === "saving" ? t("saving") : t("save")}
      </Button>
      {status === "saved" && <p className="text-sm text-green-600">{t("saved")}</p>}
      {status === "error" && <p className="text-sm text-destructive">{t("failed")}</p>}
    </form>
  );
}
