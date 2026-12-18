"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/routing";
import { useAudioPlayerStore } from "@/lib/stores/audio-player-store";
import { canCaptureVoice, captureVoice, transcribeVoice, TranscriptionBusy } from "./capture";

const languageTags: Record<Locale, string> = {
  en: "en-US", vi: "vi-VN", ko: "ko-KR", zh: "zh-CN", ru: "ru-RU", fr: "fr-FR",
  ja: "ja-JP", ms: "ms-MY", th: "th-TH", de: "de-DE", es: "es-ES", id: "id-ID",
};

type SessionState = {
  phase: "idle" | "listening" | "thinking" | "speaking";
  interim: string;
  error: "busy" | "unsupported" | "denied" | "noSpeech" | "failed" | "playback" | null;
};
type Ask = (text: string, signal: AbortSignal) => Promise<string>;
const idle: SessionState = { phase: "idle", interim: "", error: null };

export function useVoiceSession(locale: string, ask: Ask) {
  const [state, setState] = useState(idle);
  const active = useRef<AbortController | null>(null);
  const latestAsk = useRef(ask);
  useEffect(() => { latestAsk.current = ask; }, [ask]);

  const finish = useCallback((error: SessionState["error"]) => {
    active.current?.abort();
    active.current = null;
    setState({ ...idle, error });
  }, []);
  const stop = useCallback(() => finish(null), [finish]);

  useEffect(() => {
    const checkVisibility = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", checkVisibility);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", checkVisibility);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [locale, stop]);

  const run = useCallback((mode: "voice" | "typed" | "replay", text = "") => {
    if (document.hidden || (mode !== "voice" && !text.trim())) return;
    const lang = languageTags[locale as Locale] ?? locale;

    // At most one recognizer, in-flight question or utterance owns the session.
    // Check its signal even in callbacks the browser already queued before abort.
    function enter(phase: SessionState["phase"], ms: number, error: SessionState["error"]) {
      active.current?.abort();
      active.current = new AbortController();
      const { signal } = active.current;
      setState({ ...idle, phase });
      const timer = window.setTimeout(() => finish(error), ms);
      signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
      return signal;
    }

    function listen(initial = false) {
      if (document.hidden) return stop();
      const signal = enter("listening", 20_000, "noSpeech");
      try {
        useAudioPlayerStore.getState().pause();
        // iOS can require the first playback attempt inside the original tap.
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        if (initial && ios && window.speechSynthesis && window.SpeechSynthesisUtterance) {
          const silent = new SpeechSynthesisUtterance(" ");
          silent.volume = 0;
          try { window.speechSynthesis.speak(silent); } catch { /* Replay remains available. */ }
        }
        if (canCaptureVoice()) return void record(signal);
        const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
        if (!Recognition) return finish("unsupported");
        const mic = new Recognition();
        mic.lang = lang;
        mic.continuous = false;
        mic.interimResults = true;
        mic.onresult = ({ results }) => {
          if (signal.aborted) return;
          const parts = Array.from(results);
          const transcript = parts.map(part => part[0]?.transcript).join(" ").trim();
          if (transcript && parts.every(part => part.isFinal)) {
            void question(transcript);
          } else {
            setState({ ...idle, phase: "listening", interim: transcript });
          }
        };
        mic.onerror = ({ error }) => {
          if (signal.aborted) return;
          if (error === "not-allowed" || error === "service-not-allowed") return finish("denied");
          if (error === "language-not-supported") return finish("unsupported");
          finish(error === "no-speech" ? "noSpeech" : "failed");
        };
        mic.onend = () => { if (!signal.aborted) finish("noSpeech"); };
        signal.addEventListener("abort", () => {
          mic.onresult = mic.onerror = mic.onend = null;
          try { mic.abort(); } catch { /* Already closed by the browser. */ }
        }, { once: true });
        mic.start();
      } catch (error) {
        finish(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "failed");
      }
    }

    async function record(signal: AbortSignal) {
      try {
        const pcm = await captureVoice(signal);
        if (signal.aborted) return;
        if (document.hidden) return stop();
        if (!pcm.byteLength) return finish("noSpeech");
        signal = enter("thinking", 30_000, "failed");
        const transcript = await transcribeVoice(pcm, locale, signal);
        if (signal.aborted) return;
        if (document.hidden) return stop();
        if (!transcript) return finish("noSpeech");
        void question(transcript);
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof TranscriptionBusy) return finish("busy");
        finish(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "failed");
      }
    }

    async function question(transcript: string) {
      const signal = enter("thinking", 60_000, "failed");
      try {
        const answer = await latestAsk.current(transcript, signal);
        if (signal.aborted) return;
        if (mode === "typed" || !answer.trim() || document.hidden) return stop();
        speak(answer);
      } catch {
        if (!signal.aborted) finish("failed");
      }
    }

    function speak(answer: string) {
      const signal = enter("speaking", 60_000, "playback");
      try {
        const synth = window.speechSynthesis;
        if (!synth || !window.SpeechSynthesisUtterance) return finish("unsupported");
        const utterance = new SpeechSynthesisUtterance(answer);
        utterance.lang = lang;
        useAudioPlayerStore.getState().pause();
        let followUp: number | undefined;
        utterance.onerror = () => { if (!signal.aborted) finish("playback"); };
        utterance.onend = () => {
          if (signal.aborted || followUp !== undefined) return;
          if (mode === "replay") return stop();
          // Leave a short gap after the speaker falls silent to avoid recording the reply.
          followUp = window.setTimeout(() => { if (!signal.aborted) listen(); }, 350);
        };
        signal.addEventListener("abort", () => {
          window.clearTimeout(followUp);
          utterance.onend = utterance.onerror = null;
          if (followUp === undefined) synth.cancel();
        }, { once: true });
        synth.speak(utterance);
      } catch {
        finish("playback");
      }
    }

    if (mode === "typed") return void question(text.trim());
    if (mode === "replay") return speak(text);
    listen(true);
  }, [finish, locale, stop]);

  const start = useCallback(() => run("voice"), [run]);
  const submit = useCallback((text: string) => run("typed", text), [run]);
  const replay = useCallback((text: string) => run("replay", text), [run]);
  return { ...state, start, stop, submit, replay };
}
