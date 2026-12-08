"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Mic, PencilLine } from "lucide-react";
import { Link } from "@/lib/i18n/routing";
import { Button } from "@/components/ui/button";
import { EventForm } from "./event-form";
import {
  emptyIntakeDraft, MAX_INTAKE_AUDIO_BYTES, MAX_INTAKE_TEXT, type IntakeDraft,
} from "@/lib/events/intake-draft";
import { FLYER_MIME_TYPES, validateFlyerMetadata } from "@/lib/events/flyer-suggestion";
import { recordingMime } from "@/lib/experiences/recording";
import type { UserRole } from "@/lib/types";

type InputMode = "talk" | "paste" | "form";
const errorLabels = {
  link_unavailable: "linkUnavailable",
  voice_unavailable: "voiceUnavailable",
  rate_limited: "rateLimited",
} as const;

function base64Audio(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const value = String(reader.result).split(",")[1];
      if (value) resolve(value); else reject(Error());
    };
    reader.readAsDataURL(blob);
  });
}

export function EventIntake({ userId, userRole, initialTribeSlug }: {
  userId: string; userRole: UserRole; initialTribeSlug?: string;
}) {
  const t = useTranslations("eventForm.intake");
  const locale = useLocale();
  const [mode, setMode] = useState<InputMode>("paste");
  const [draft, setDraft] = useState<IntakeDraft | null>(null);
  const [source, setSource] = useState("");
  const [spoken, setSpoken] = useState("");
  const [poster, setPoster] = useState<File | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [issue, setIssue] = useState("");
  const [posterIssue, setPosterIssue] = useState(false);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const media = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);
  const nextHeading = useRef<HTMLHeadingElement>(null);
  const posterPreview = useRef<string | null>(null);
  const fetchController = useRef<AbortController | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      fetchController.current?.abort();
      clearTimeout(timer.current);
      if (posterPreview.current) URL.revokeObjectURL(posterPreview.current);
      const active = media.current;
      if (active) {
        active.onstop = null;
        active.onerror = null;
        if (active.state !== "inactive") active.stop();
        active.stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (mode !== "paste" || draft) nextHeading.current?.focus();
  }, [mode, draft]);

  function choose(next: InputMode) {
    setIssue("");
    setMode(next);
  }

  async function startRecording() {
    if (starting || recording) return;
    setIssue("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setIssue(t("microphoneUnavailable"));
      return;
    }
    const mime = recordingMime();
    if (!mime) {
      setIssue(t("microphoneUnavailable"));
      return;
    }
    setStarting(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 64_000 });
      media.current = recorder;
      const pieces: Blob[] = [];
      recorder.ondataavailable = ({ data }) => { if (data.size) pieces.push(data); };
      recorder.onstop = () => {
        clearTimeout(timer.current);
        recorder.stream.getTracks().forEach((track) => track.stop());
        media.current = null;
        if (!mounted.current) return;
        setRecording(false);
        const blob = new Blob(pieces, { type: recorder.mimeType || mime });
        if (blob.size > 0 && blob.size <= MAX_INTAKE_AUDIO_BYTES) setVoiceBlob(blob);
        else setIssue(t("voiceUnavailable"));
      };
      recorder.onerror = () => {
        clearTimeout(timer.current);
        recorder.onstop = null;
        recorder.stream.getTracks().forEach((track) => track.stop());
        media.current = null;
        setRecording(false);
        setIssue(t("voiceUnavailable"));
      };
      recorder.start();
      setVoiceBlob(null);
      setRecording(true);
      timer.current = setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 60_000);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setIssue(t("microphoneUnavailable"));
    } finally {
      if (mounted.current) setStarting(false);
    }
  }

  async function prepare() {
    if (busy || recording || starting) return;
    if (mode === "paste" && !source.trim()) {
      if (poster) setDraft(emptyIntakeDraft);
      return;
    }
    if (mode === "talk" && !voiceBlob) return;

    setIssue("");
    setBusy(true);
    const controller = new AbortController();
    fetchController.current = controller;
    try {
      const input = mode === "talk" && voiceBlob
        ? { kind: "voice", audio: await base64Audio(voiceBlob), format: voiceBlob.type.startsWith("audio/mp4") ? "m4a" : "webm" }
        : { kind: "paste", text: source };
      const response = await fetch("/api/events/intake", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input), signal: controller.signal,
      });
      const result = await response.json();
      if (!response.ok) {
        const label = errorLabels[result.code as keyof typeof errorLabels] ?? "intakeUnavailable";
        setIssue(t(label));
        return;
      }
      setSpoken(result.transcript ?? "");
      setDraft(result.draft);
    } catch {
      if (!controller.signal.aborted) setIssue(t("intakeUnavailable"));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  if (draft || mode === "form") {
    const missing = draft ? [
      !draft.title && t("fieldName"),
      !draft.date && t("fieldDate"),
      !draft.time && t("fieldTime"),
      (!draft.venue && (!draft.locationName || !draft.address)) && t("fieldPlace"),
    ].filter(Boolean) : [];
    return <div className="space-y-4">
      <h2 ref={nextHeading} tabIndex={-1} className="text-xl font-semibold">{t(draft ? "reviewTitle" : "form")}</h2>
      {draft && (missing.length > 0 || draft.existingEvent || draft.sourceUrl || spoken) && <div className="space-y-2 text-sm">
        {missing.length > 0 && <p className="font-medium">
          {t("missingDetails", { details: new Intl.ListFormat(locale).format(missing as string[]) })}
        </p>}
        {draft.existingEvent && <Link className="block font-medium text-primary underline" href={`/events/${draft.existingEvent.slug}`}>
          {t(draft.existingEvent.sameDate ? "openExisting" : "openPrevious", { title: draft.existingEvent.title })}
        </Link>}
        {draft.sourceUrl && <p className="break-all"><span className="font-medium">{t("sourceReference")}: </span>{draft.sourceUrl}</p>}
        {spoken && <details><summary className="cursor-pointer">{t("yourRecording")}</summary><p className="whitespace-pre-wrap pt-2">{spoken}</p></details>}
      </div>}
      <EventForm userId={userId} userRole={userRole} initialTribeSlug={initialTribeSlug}
        initialIntake={draft ?? undefined}
        initialPoster={poster && posterUrl ? { file: poster, url: posterUrl } : undefined} />
    </div>;
  }

  return <section className="space-y-4" aria-busy={busy}>
    {mode === "talk" && <h2 ref={nextHeading} tabIndex={-1} className="text-xl font-semibold">{t("talk")}</h2>}
    {mode === "talk" ? <>
      <p className="text-sm text-muted-foreground">{t("recordHelp")}</p>
      <Button type="button" variant="outline" disabled={busy || starting}
        onClick={() => recording ? media.current?.stop() : void startRecording()}>
        {t(recording ? "stopRecording" : voiceBlob ? "recordAgain" : "startRecording")}
      </Button>
      {recording && <p role="status" className="text-sm">{t("recording")}</p>}
      {voiceBlob && <p role="status" className="text-sm">{t("recordingReady")}</p>}
      <Button type="button" variant="link" className="block p-0" disabled={busy || recording || starting}
        onClick={() => choose("paste")}>{t("useText")}</Button>
    </> : <>
      <label htmlFor="event-intake-text" className="block text-sm font-medium">{t("textLabel")}</label>
      <textarea id="event-intake-text" value={source} maxLength={MAX_INTAKE_TEXT} rows={5} disabled={busy}
        onChange={(event) => setSource(event.target.value)}
        placeholder={t("textPlaceholder")}
        className="w-full rounded-lg border bg-background p-3 text-base" />
    </>}
    {issue && <p role="alert" className="text-sm text-destructive">{issue}</p>}
    <div className="space-y-2">
      <Button type="button" disabled={busy || recording || starting || (mode === "talk" ? !voiceBlob : !(source.trim() || poster))}
        className="w-full min-h-11" onClick={() => void prepare()}>{t(busy ? "preparing" : "reviewDraft")}</Button>
      <div className="flex flex-wrap gap-2">
        {mode === "paste" && <Button type="button" variant="ghost" disabled={busy} onClick={() => choose("talk")}>
          <Mic aria-hidden="true" />{t("talk")}
        </Button>}
        <Button type="button" variant="ghost" disabled={busy || recording || starting} onClick={() => {
          if (!source.trim() && !poster) {
            choose("form");
            return;
          }
          const linkOnly = /^https?:\/\/\S+$/i.test(source.trim());
          setDraft({
            ...emptyIntakeDraft,
            description: linkOnly ? "" : source,
            ...(linkOnly ? { sourceUrl: source.trim() } : {}),
          });
        }}><PencilLine aria-hidden="true" />{t("form")}</Button>
      </div>
    </div>
    {mode === "paste" && <details className="space-y-2">
      <summary className="min-h-11 w-fit cursor-pointer py-3 text-sm text-muted-foreground">
        {poster?.name ?? t("posterLabel")}
      </summary>
      <label htmlFor="event-intake-poster" className="sr-only">{t("posterLabel")}</label>
      <input id="event-intake-poster" type="file" accept={FLYER_MIME_TYPES.join(",")} disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          const invalid = !!file && !!validateFlyerMetadata(file);
          setPosterIssue(invalid);
          if (invalid) event.currentTarget.value = "";
          if (posterPreview.current) URL.revokeObjectURL(posterPreview.current);
          posterPreview.current = !invalid && file ? URL.createObjectURL(file) : null;
          setPoster(invalid ? null : file);
          setPosterUrl(posterPreview.current);
        }} className="max-w-full text-sm" />
      <p className="text-sm text-muted-foreground">{t("posterHelp")}</p>
      {posterIssue && <p role="alert" className="text-sm text-muted-foreground">{t("posterInvalid")}</p>}
    </details>}
  </section>;
}
