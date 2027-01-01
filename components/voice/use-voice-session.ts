"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/routing";
import { useAudioPlayerStore } from "@/lib/stores/audio-player-store";
import { DEFAULT_VOICE, type VoiceName } from "@/lib/voice/voices";
import { PlaybackBusy, VoiceClips } from "./playback";
import { canCaptureVoice, captureVoice, transcribeVoice, TranscriptionBusy } from "./capture";

const languageTags: Record<Locale, string> = {
  en: "en-US", vi: "vi-VN", ko: "ko-KR", zh: "zh-CN", ru: "ru-RU", fr: "fr-FR",
  ja: "ja-JP", ms: "ms-MY", th: "th-TH", de: "de-DE", es: "es-ES", id: "id-ID",
};

type SessionState = {
  phase: "idle" | "listening" | "thinking" | "speaking";
  interim: string;
  previewing: VoiceName | null;
  error: "busy" | "unsupported" | "denied" | "noSpeech" | "failed" | "playback" | null;
};
type Ask = (text: string, signal: AbortSignal) => Promise<string>;
const idle: SessionState = { phase: "idle", interim: "", previewing: null, error: null };

export function useVoiceSession(locale: string, ask: Ask, voice: VoiceName = DEFAULT_VOICE) {
  const [state, setState] = useState(idle);
  const active = useRef<AbortController | null>(null);
  const output = useRef<AudioContext | null>(null);
  const clips = useRef<VoiceClips | null>(null);
  const latestAsk = useRef(ask);
  useEffect(() => { latestAsk.current = ask; }, [ask]);

  const finish = useCallback((error: SessionState["error"]) => {
    active.current?.abort();
    active.current = null;
    const context = output.current;
    output.current = null;
    if (context) void context.close().catch(() => {});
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
      clips.current = null;
    };
  }, [locale, stop]);

  const run = useCallback((mode: "voice" | "typed" | "replay" | "preview", text = "", selected = voice) => {
    if (document.hidden || ((mode === "typed" || mode === "replay") && !text.trim())) return;
    stop();
    if (mode !== "typed") {
      try {
        // Open the native-rate output during the tap, before a permission
        // prompt or network wait can consume iOS user activation.
        useAudioPlayerStore.getState().pause();
        const context = output.current = new AudioContext();
        void context.resume().catch(() => {}); // Retry if recording interrupted output.
        const unlock = context.createBufferSource();
        unlock.buffer = context.createBuffer(1, 1, context.sampleRate);
        unlock.connect(context.destination);
        unlock.onended = () => unlock.disconnect();
        unlock.start();
      } catch {
        return finish("playback");
      }
    }
    const lang = languageTags[locale as Locale] ?? locale;

    // At most one recognizer, in-flight question or utterance owns the session.
    // Check its signal even in callbacks the browser already queued before abort.
    function enter(phase: SessionState["phase"], ms: number, error: SessionState["error"]) {
      active.current?.abort();
      active.current = new AbortController();
      const { signal } = active.current;
      setState({ ...idle, phase, previewing: mode === "preview" ? selected : null });
      const timer = window.setTimeout(() => finish(error), ms);
      signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
      return signal;
    }

    function listen() {
      if (document.hidden) return stop();
      const signal = enter("listening", 20_000, "noSpeech");
      try {
        useAudioPlayerStore.getState().pause();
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
        void speak(answer);
      } catch {
        if (!signal.aborted) finish("failed");
      }
    }

    async function speak(ticket: string | null) {
      const preview = mode === "preview";
      let signal = enter(preview ? "idle" : "thinking", 45_000, "playback");
      try {
        const context = output.current;
        if (!context) return finish("playback");
        const audio = await (clips.current ??= new VoiceClips()).load(context, selected, locale, ticket, signal);
        if (signal.aborted) return;
        if (context.state !== "running") await context.resume();
        if (signal.aborted) return;
        if (document.hidden) return stop();

        useAudioPlayerStore.getState().pause();
        signal = enter(preview ? "idle" : "speaking", 60_000, "playback");
        const source = context.createBufferSource();
        source.buffer = audio;
        source.connect(context.destination);
        let followUp: number | undefined;
        source.onended = () => {
          if (signal.aborted || followUp !== undefined) return;
          if (mode !== "voice") return stop();
          // Leave a short gap after the speaker falls silent to avoid recording the reply.
          followUp = window.setTimeout(() => { if (!signal.aborted) listen(); }, 350);
        };
        signal.addEventListener("abort", () => {
          window.clearTimeout(followUp);
          source.onended = null;
          source.disconnect();
          try { source.stop(); } catch { /* The source never started. */ }
        }, { once: true });
        source.start();
      } catch (error) {
        if (!signal.aborted) finish(error instanceof PlaybackBusy ? "busy" : "playback");
      }
    }

    if (mode === "typed") return void question(text.trim());
    if (mode === "replay") return void speak(text);
    if (mode === "preview") return void speak(null);
    listen();
  }, [finish, locale, stop, voice]);

  const start = useCallback(() => run("voice"), [run]);
  const submit = useCallback((text: string) => run("typed", text), [run]);
  const replay = useCallback((ticket: string) => run("replay", ticket), [run]);
  const preview = useCallback((name: VoiceName) => {
    if (state.previewing === name) stop();
    else run("preview", "", name);
  }, [run, state.previewing, stop]);
  return { ...state, start, stop, submit, replay, preview };
}
