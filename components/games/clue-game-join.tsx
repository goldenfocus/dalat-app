"use client";

import { useEffect, useState } from "react";
import { Link } from "@/lib/i18n/routing";
import { cluePlayUrl, isClueInvite } from "@/lib/games/clue-room";
import { ClueGameFrame, saveClueRoom } from "./clue-game-frame";

type Copy = {
  title: string; exit: string; signIn: string; guest: string; signInDescription: string;
  invalid: string; saving: string; saveError: string; retry: string;
};

export function ClueGameJoin({ room, role, locale, next, copy, proof, recoveryKey }: {
  room: string; role: string; locale: string; next: string; copy: Copy; proof?: string; recoveryKey?: string;
}) {
  const [key, setKey] = useState(recoveryKey);
  const [loaded, setLoaded] = useState(Boolean(recoveryKey));
  const [guest, setGuest] = useState(false);
  const [saved, setSaved] = useState(Boolean(recoveryKey));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const storageKey = `clue-duel:invite:${room}:${role}`;

  useEffect(() => {
    if (recoveryKey) return;
    const incoming = location.hash.slice(1);
    let available = isClueInvite(incoming) ? incoming : undefined;
    try {
      if (available) sessionStorage.setItem(storageKey, available);
      else {
        const pending = sessionStorage.getItem(storageKey);
        if (isClueInvite(pending)) available = pending;
      }
    } catch {}
    setKey(available);
    setLoaded(true);
  }, [storageKey, recoveryKey]);

  useEffect(() => {
    if (!proof || !key || saved || guest) return;
    let canceled = false;
    void saveClueRoom({ room, role, key }).then((ok) => {
      if (!canceled) {
        setSaved(ok);
        setFailed(!ok);
      }
    }).catch(() => {
      if (!canceled) setFailed(true);
    });
    return () => { canceled = true; };
  }, [attempt, proof, key, saved, guest, room, role]);

  if (key && (saved || guest)) {
    return <ClueGameFrame
      src={cluePlayUrl(room, role, key, locale, guest ? undefined : proof)}
      title={copy.title} exit={copy.exit} saveError={copy.saveError} retry={copy.retry} roomCode={room}
    />;
  }

  return (
    <section className="mx-auto max-w-md space-y-4 rounded-xl border bg-card p-6">
      <h1 className="text-2xl font-semibold">{copy.title}</h1>
      {!loaded || (key && proof && !failed) ? <p role="status">{copy.saving}</p> :
       !key ? <p>{copy.invalid}</p> :
       proof ? (
         <div role="alert" className="space-y-2">
           <p>{copy.saveError}</p>
           <button type="button" className="min-h-11 font-semibold underline" onClick={() => {
             setFailed(false);
             setAttempt((value) => value + 1);
           }}>{copy.retry}</button>
         </div>
       ) : (
         <>
           <p>{copy.signInDescription}</p>
           <div className="flex flex-wrap gap-3">
             <Link href={{ pathname: "/auth/login", query: { next } }}
               className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground">{copy.signIn}</Link>
             {role !== "host" && (
               <button type="button" className="min-h-11 rounded-lg border px-4 font-semibold" onClick={() => setGuest(true)}>{copy.guest}</button>
             )}
           </div>
         </>
       )}
    </section>
  );
}
