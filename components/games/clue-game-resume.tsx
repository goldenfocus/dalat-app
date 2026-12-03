"use client";

import { useEffect, useState } from "react";
import { clueJoinPath, isClueRole, isClueRoom } from "@/lib/games/clue-room";

export function ClueGameResume({ locale, label, auto = false }: { locale: string; label: string; auto?: boolean }) {
  const [active, setActive] = useState<{ room: string; role: string }>();

  useEffect(() => {
    const controller = new AbortController();
    async function findRoom() {
      try {
        const response = await fetch("/api/games/clue-duel/sessions", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const { active } = await response.json();
        if (!isClueRoom(active?.room) || !isClueRole(active?.role)) return;
        let paused = true;
        try { paused = Boolean(sessionStorage.getItem(`clue-duel:paused:${active.room}`)); } catch {}
        if (auto && !paused) {
          location.replace(clueJoinPath(active.room, active.role, locale));
          return;
        }
        setActive(active);
      } catch {}
    }
    if ("prerendering" in document && document.prerendering === true) document.addEventListener("prerenderingchange", findRoom, { once: true });
    else void findRoom();
    return () => {
      document.removeEventListener("prerenderingchange", findRoom);
      controller.abort();
    };
  }, [locale, auto]);

  if (!active) return null;
  return <a className="my-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
    href={clueJoinPath(active.room, active.role, locale)}
    onClick={() => { try { sessionStorage.removeItem(`clue-duel:paused:${active.room}`); } catch {} }}>
    {label}
  </a>;
}
