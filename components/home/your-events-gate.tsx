"use client";

import dynamic from "next/dynamic";
import { useHasSession } from "@/lib/hooks/use-has-session";

// The section reads a member's RSVPs and renders nothing for a guest, so a
// guest never downloads it (or the audio player and Supabase client it uses).
const YourEventsSection = dynamic(
  () => import("./your-events-section").then((mod) => mod.YourEventsSection),
  { ssr: false },
);

export function YourEventsGate({ locale }: { locale: string }) {
  return useHasSession() ? <YourEventsSection locale={locale} /> : null;
}
