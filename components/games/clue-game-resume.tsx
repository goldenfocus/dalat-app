"use client";

import { useEffect, useState } from "react";
import { clueJoinPath, isClueRole, isClueRoom } from "@/lib/games/clue-room";

type ActiveRoom = { room: string; role: string; teamName?: string };

export function ClueGameResume({ locale, label, hostLabel, teamLabel, auto = false, requested = false }: {
  locale: string; label: string; hostLabel: string; teamLabel: string; auto?: boolean; requested?: boolean;
}) {
  const [rooms, setRooms] = useState<ActiveRoom[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    async function findRoom() {
      try {
        const response = await fetch("/api/games/clue-duel/sessions", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const { active } = await response.json();
        if (!Array.isArray(active)) return;
        const valid = active.filter((item): item is ActiveRoom => isClueRoom(item?.room) && isClueRole(item?.role));
        if ((auto || requested) && valid.length === 1) {
          const [room] = valid;
          let paused = true;
          try { paused = Boolean(sessionStorage.getItem(`clue-duel:paused:${room.room}`)); } catch {}
          if (requested || !paused) {
            if (requested) {
              try { sessionStorage.removeItem(`clue-duel:paused:${room.room}`); } catch {}
            }
            location.replace(clueJoinPath(room.room, room.role, locale));
            return;
          }
        }
        setRooms(valid);
      } catch {}
    }
    if ("prerendering" in document && document.prerendering === true) document.addEventListener("prerenderingchange", findRoom, { once: true });
    else void findRoom();
    return () => {
      document.removeEventListener("prerenderingchange", findRoom);
      controller.abort();
    };
  }, [locale, auto, requested]);

  if (!rooms.length) return null;
  return (
    <div className="my-3 flex flex-wrap gap-2">
      {rooms.map((room) => {
        const role = room.role === "host" ? hostLabel : room.teamName || `${teamLabel} ${room.role.charCodeAt(0) - 96}`;
        return (
          <a key={`${room.room}:${room.role}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
            href={clueJoinPath(room.room, room.role, locale)}
            onClick={() => { try { sessionStorage.removeItem(`clue-duel:paused:${room.room}`); } catch {} }}>
            {rooms.length === 1 ? label : `${label} · ${role} · ${room.room}`}
          </a>
        );
      })}
    </div>
  );
}
