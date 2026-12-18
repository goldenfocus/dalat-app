"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUp, ArrowUpRight, LoaderCircle, Mic, Square, Volume2 } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { OriginalText } from "@/components/ui/original-text";
import type { VoiceEvent } from "@/lib/voice/catalog";
import { useVoiceSession } from "./use-voice-session";

type Reply = { detail?: "place" | "time" | "list"; events: VoiceEvent[]; clarify: boolean; local: boolean };
type History = { question: string; ids: string[] };

export function VoiceConversation() {
  const locale = useLocale();
  const t = useTranslations("home.voice");
  const history = useRef<History[]>([]);
  const [input, setInput] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<(Reply & { speech: string }) | null>(null);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const time = new Intl.DateTimeFormat(locale, {
    timeZone: "Asia/Ho_Chi_Minh", weekday: "short", hour: "numeric", minute: "2-digit",
  });

  function describe(event: VoiceEvent) {
    const title = event.title;
    const venue = event.venue && !title.toLowerCase().includes(event.venue.toLowerCase()) ? event.venue : null;
    const start = new Date(event.startsAt);
    if (start.getTime() <= Date.now()) return venue ? t("ongoingAt", { title, venue }) : t("ongoing", { title });
    const when = time.format(start);
    return venue ? t("atVenue", { title, venue, time: when }) : t("listing", { title, time: when });
  }

  async function ask(text: string, signal: AbortSignal) {
    const question = text.slice(0, 280);
    setBusy(false);
    setQuestion(question);
    setAnswer(null);
    const response = await fetch("/api/search/voice", {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal,
      body: JSON.stringify({ locale, question, history: history.current }),
    });
    if (response.status === 429 && !signal.aborted) {
      setBusy(true);
      return "";
    }
    if (!response.ok) throw new Error("unavailable");
    const reply: Reply = await response.json();
    if (signal.aborted) return "";
    const first = reply.events[0];
    const speech = first && reply.detail === "place" && first.venue
      ? t("place", { venue: first.venue })
      : first && reply.detail === "time" && Date.parse(first.startsAt) > Date.now()
        ? t("time", { time: new Date(first.startsAt).toLocaleTimeString(locale, {
          hour: "numeric", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
        }) })
        : reply.events.map(describe).join(" ") || t(reply.clarify ? "clarify" : "empty");
    history.current = [...history.current, { question, ids: reply.events.map(e => e.id) }].slice(-2);
    setAnswer({ ...reply, speech });
    return speech;
  }

  const { phase, error, interim, start, stop, replay, submit } = useVoiceSession(locale, ask);
  const active = phase !== "idle";
  const status = active ? t(phase) : error ? t(error) : busy ? t("busy") : "";
  return (
    <section className="mx-auto w-full max-w-lg px-5 pb-8 pt-6 sm:pt-12">
      <h1 className="fog-cap text-center text-primary">{t("title")}</h1>
      <div className="my-5 flex min-h-20 items-center justify-center text-center">
        <h2 className="max-h-28 overflow-y-auto text-balance break-words text-3xl font-semibold leading-tight [overflow-wrap:anywhere]">
          {interim || question || t("example")}
        </h2>
      </div>
      <div className="sticky top-[9.25rem] z-10 lg:top-26 bg-background py-2 text-center">
        <button type="button" className="fog-cta fog-scoop max-w-full whitespace-normal focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => { if (active) { stop(); history.current = []; } else { setBusy(false); setStarted(true); start(); } }}>
          {active ? <Square className="size-4 fill-current" aria-hidden /> : <Mic className="size-5" aria-hidden />}
          {active ? t("stop") : t("start")}
        </button>
        <p role="status" className="mt-2 flex min-h-5 items-center justify-center gap-2 text-sm text-muted-foreground">
          {phase === "thinking" && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {phase === "listening" && <span aria-hidden className="size-2 rounded-full bg-primary motion-safe:animate-pulse" />}
          {status}
        </p>
      </div>
      {answer && (
        <div aria-live="polite">
          {answer.local && <p className="mb-2 text-sm text-muted-foreground">{t("local")}</p>}
          {answer.events.length === 0 ? <p className="mb-3 text-center">{answer.speech}</p> : (
            <ul className="divide-y border-y">
              {answer.events.map(event => (
                <li key={event.id} className="relative">
                  <Link href={"/events/" + event.slug} onClick={stop} prefetch={false}
                    className="flex min-h-14 items-center justify-between gap-3 py-3 hover:text-primary">
                    <div className="min-w-0">
                      <time dateTime={event.startsAt} className="text-sm font-semibold tabular-nums text-primary">
                        {time.format(new Date(event.startsAt))}
                      </time>
                      <p className="break-words text-lg font-semibold leading-snug">{event.title}</p>
                      {event.venue && !event.title.toLowerCase().includes(event.venue.toLowerCase()) && <p className="text-sm text-muted-foreground">{event.venue}</p>}
                    </div>
                    <ArrowUpRight aria-hidden className="size-5 shrink-0" />
                  </Link>
                  {event.originalTitle !== event.title && <OriginalText text={event.originalTitle} />}
                </li>
              ))}
            </ul>
          )}
          <button type="button" aria-label={t("replay")} title={t("replay")}
            className="ml-auto grid size-11 place-items-center text-muted-foreground hover:text-primary"
            onClick={() => replay(answer.speech)}>
            <Volume2 className="size-5" aria-hidden />
          </button>
        </div>
      )}
      <form className="fog-scoop flex items-center border bg-card pl-3 focus-within:border-primary"
        onSubmit={e => {
          e.preventDefault();
          if (!input.trim()) return;
          submit(input);
          setInput("");
        }}>
        <input type="text" autoComplete="off" maxLength={280} value={input}
          onChange={e => setInput(e.target.value)} onFocus={stop}
          aria-label={t("type")} placeholder={t("type")}
          className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none" />
        <button type="submit" disabled={!input.trim()} aria-label={t("send")}
          className="grid size-11 place-items-center text-primary disabled:opacity-40">
          <ArrowUp aria-hidden className="size-5" />
        </button>
      </form>
      {(!started || !question) && <p className="mx-auto mt-4 max-w-sm text-center text-xs leading-relaxed text-muted-foreground">
        {t("privacy")}
      </p>}
    </section>
  );
}
