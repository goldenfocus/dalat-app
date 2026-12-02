"use client";

import { Gamepad2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { GameMode } from "@/lib/games/catalog";

interface EventGamePlannerProps {
  slug: string;
  initialModes: GameMode[];
  choices: { id: GameMode; label: string }[];
  labels: { title: string; game: string; save: string; saved: string; error: string };
}

export function EventGamePlanner({ slug, initialModes, choices, labels }: EventGamePlannerProps) {
  const [savedModes, setSavedModes] = useState(initialModes);
  const [modes, setModes] = useState(initialModes);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const changed = choices.some(({ id }) => modes.includes(id) !== savedModes.includes(id));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || status === "saving") return;
    setStatus("saving");

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(slug)}/games`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modes }),
      });
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setSavedModes(modes);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <details className="mb-6 rounded-xl border bg-card">
      <summary className="min-h-11 cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold">
        <Gamepad2 aria-hidden="true" className="mx-2 inline size-4" />
        {labels.title}
      </summary>
      <form className="space-y-3 px-4 pb-4" onSubmit={save}>
        <fieldset disabled={status === "saving"} className="grid gap-2 sm:grid-cols-3">
          <legend className="mb-1 text-sm font-medium">{labels.game}</legend>
          {choices.map(({ id, label }) => (
            <label key={id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-[:checked]:border-primary">
              <input
                type="checkbox"
                checked={modes.includes(id)}
                className="size-4 accent-primary"
                onChange={(event) => {
                  const selected = event.currentTarget.checked;
                  setModes((current) => selected ? [...current, id] : current.filter((mode) => mode !== id));
                  setStatus("idle");
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" className="min-h-11" disabled={!changed || status === "saving"}>
            {labels.save}
          </Button>
          <p role="status" className={status === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
            {status === "saved" && labels.saved}
            {status === "error" && labels.error}
          </p>
        </div>
      </form>
    </details>
  );
}
