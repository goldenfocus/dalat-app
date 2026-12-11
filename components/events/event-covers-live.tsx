"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function EventCoversLive() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    const path = (pathname || "/").replace(/^\/[a-z]{2}(?=\/|$)/,"") || "/";
    if (!/^\/(?:$|events(?:\/|$)|this-weekend$|tonight$|calendar$)/.test(path)) return;
    const db = createClient();
    let timer: ReturnType<typeof setTimeout>;
    let last = 0;
    function refresh() {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      timer = setTimeout(() => { last = Date.now(); router.refresh(); }, Math.max(250, 3000 - (Date.now() - last)));
    }
    const channel = db.channel("public-event-covers").on("broadcast",{event:"changed"},refresh)
      .subscribe((status: string) => { if (status === "SUBSCRIBED") refresh(); });
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("online",refresh);
    return () => { clearTimeout(timer); void db.removeChannel(channel);
      document.removeEventListener("visibilitychange",refresh); window.removeEventListener("online",refresh); };
  },[pathname,router]);
  return null;
}
