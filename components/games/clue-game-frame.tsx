"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/i18n/routing";
import { clueDuelOrigin, isClueInvite, isClueRoom } from "@/lib/games/clue-room";

type Room = { room: string; role: string; key: string };

export async function saveClueRoom(room: Room) {
  const response = await fetch("/api/games/clue-duel/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(room),
  });
  return response.ok;
}

export function ClueGameFrame({ src, title, exit, saveError, retry, roomCode }: {
  src: string; title: string; exit: string; saveError: string; retry: string; roomCode?: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef<Room>(null);
  const saved = useRef("");
  const saving = useRef(false);
  const [room, setRoom] = useState(roomCode);
  const [failed, setFailed] = useState(false);

  async function save(session: Room) {
    function acknowledge() {
      frame.current?.contentWindow?.postMessage({ type: "dalat-clue-duel-saved", room: session.room, ok: true }, clueDuelOrigin);
    }
    if (saved.current === session.room) {
      acknowledge();
      return;
    }
    if (saving.current) return;
    saving.current = true;
    try {
      const ok = await saveClueRoom(session);
      if (ok) {
        saved.current = session.room;
        acknowledge();
      }
      setFailed(!ok);
    } catch {
      setFailed(true);
    } finally {
      saving.current = false;
    }
  }

  useEffect(() => {
    function onWorkerMessage(event: MessageEvent) {
      if (event.origin !== clueDuelOrigin || event.source !== frame.current?.contentWindow) return;
      const data = event.data;
      if (data?.type !== "dalat-clue-duel-room" || data.role !== "host" ||
          !isClueRoom(data.room) || !isClueInvite(data.key)) return;
      const session = { room: data.room, role: "host", key: data.key };
      latest.current = session;
      setRoom(data.room);
      void save(session);
    }
    window.addEventListener("message", onWorkerMessage);
    return () => window.removeEventListener("message", onWorkerMessage);
  }, []);

  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
          onClick={() => {
            if (!room) return;
            try { sessionStorage.setItem(`clue-duel:paused:${room}`, "1"); } catch {}
          }}>
          {exit}
        </Link>
        {failed && (
          <div role="alert" className="text-sm text-destructive">
            {saveError}{" "}
            <button type="button" className="min-h-11 underline" onClick={() => latest.current && void save(latest.current)}>
              {retry}
            </button>
          </div>
        )}
      </div>
      <iframe
        ref={frame}
        src={src}
        title={title}
        allow="clipboard-write; fullscreen; web-share; screen-wake-lock"
        allowFullScreen
        referrerPolicy="no-referrer"
        className="block h-[calc(100dvh-10rem)] min-h-[24rem] w-full rounded-xl border-0 bg-[#142921] sm:h-[calc(100dvh-8.5rem)]"
      />
    </>
  );
}
