"use client";

import { useState } from "react";
import { Check, ChevronDown, Play, Square, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import {
  DEFAULT_VOICE, FEMININE_VOICES, isVoiceName, MASCULINE_VOICES, type VoiceName,
} from "@/lib/voice/voices";

const groups = [
  { label: "feminine", voices: FEMININE_VOICES },
  { label: "masculine", voices: MASCULINE_VOICES },
] as const;

function displayName(voice: VoiceName) {
  return voice.charAt(0).toUpperCase() + voice.slice(1);
}

export function useVoicePreference() {
  const [stored, save] = useLocalStorage<VoiceName>("dalat-voice", DEFAULT_VOICE);
  // A choice still applies for this visit when private browsing blocks storage.
  const [choice, setChoice] = useState<VoiceName>();
  const voice = choice ?? (isVoiceName(stored) ? stored : DEFAULT_VOICE);
  function choose(voice: VoiceName) {
    setChoice(voice);
    save(voice);
  }
  return { voice, choose };
}

type PickerProps = {
  voice: VoiceName;
  choose: (voice: VoiceName) => void;
  preview: (voice: VoiceName) => void;
  previewing: VoiceName | null;
  stop: () => void;
  error?: string;
};

export function VoicePicker({ voice, choose, preview, previewing, stop, error }: PickerProps) {
  const t = useTranslations("home.voice");
  const common = useTranslations("common");
  return (
    <Dialog onOpenChange={stop}>
      <DialogTrigger asChild>
        <button type="button" title={t("chooseVoice")} aria-label={t("aiVoice") + " " + displayName(voice)}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <Volume2 aria-hidden className="size-4 shrink-0 text-primary" />
          <span>{t("aiVoice")}</span>
          <span className="font-semibold text-foreground">{displayName(voice)}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0" />
        </button>
      </DialogTrigger>
      <DialogContent closeLabel={common("close")}
        className="z-[101] max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[calc(100%-2rem)] max-w-sm gap-4 overflow-y-auto overscroll-contain rounded-[3px] p-4 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center">
        <DialogTitle className="pr-10 text-xl leading-snug">{t("chooseVoice")}</DialogTitle>
        {groups.map(({ label, voices }) => (
          <fieldset key={label} className="min-w-0">
            <legend className="fog-cap mb-1.5 text-muted-foreground">{t(label)}</legend>
            <div className="divide-y rounded-[3px] border bg-card">
              {voices.map(option => {
                const name = displayName(option);
                const selected = option === voice;
                const playing = option === previewing;
                return (
                  <div key={option} className={selected ? "flex bg-accent text-accent-foreground" : "flex"}>
                    <DialogClose asChild>
                      <button type="button" aria-pressed={selected} aria-label={selected ? t("selected", { name }) : name}
                        onClick={() => choose(option)}
                        className="flex min-h-12 flex-1 items-center gap-2 px-3 text-left font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                        {name}
                        {selected && <Check aria-hidden className="size-4 text-primary" strokeWidth={3} />}
                      </button>
                    </DialogClose>
                    <button type="button" aria-label={t("preview", { name })} aria-pressed={playing}
                      onClick={() => preview(option)}
                      className="grid size-12 shrink-0 place-items-center text-primary hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                      {playing ? <Square aria-hidden className="size-4 fill-current" /> : <Play aria-hidden className="size-4 fill-current" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
        {error && <p role="status" className="text-sm text-muted-foreground">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
