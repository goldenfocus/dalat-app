"use client";

import { useEffect, useRef, useState } from "react";
import { matchesSprintAnswer, sprintWords, type SprintLanguage } from "@/lib/games/sprint";

type Copy = Record<"clue" | "answer" | "check" | "nextClue" | "reveal" | "nextWord" | "playAgain" | "correct" | "tryAgain" | "phrase" | "direction" | "english" | "vietnamese" | "result" | "score", string>;

const roundSize = 5;
const initialRound = { offset: 0, word: 0, clue: 0, score: 0 };

export function ClueSprint({ copy, initialLanguage, pointLabels }: { copy: Copy; initialLanguage: SprintLanguage; pointLabels: string[] }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [round, setRound] = useState(initialRound);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<"guess" | "wrong" | "correct" | "revealed">("guess");
  const [finished, setFinished] = useState(false);
  const activeClue = useRef<HTMLLIElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const refocusClue = useRef(false);
  const source = language === "en" ? "vi" : "en";
  const word = sprintWords[(round.offset + round.word) % sprintWords.length];
  const revealed = status === "correct" || status === "revealed";

  useEffect(() => {
    if (revealed) result.current?.focus();
    if (!revealed && refocusClue.current) {
      activeClue.current?.focus();
      refocusClue.current = false;
    }
  }, [language, revealed, round.offset, round.word]);

  function reset(nextLanguage = language, nextOffset = round.offset) {
    refocusClue.current = true;
    setLanguage(nextLanguage);
    setRound({ ...initialRound, offset: nextOffset });
    setAnswer("");
    setStatus("guess");
    setFinished(false);
  }

  function check() {
    if (revealed || !answer.trim()) return;
    if (matchesSprintAnswer(answer, word.answer[language])) {
      setStatus("correct");
      setRound((current) => ({ ...current, score: current.score + (3 - current.clue) }));
    } else {
      setStatus("wrong");
    }
  }

  function nextWord() {
    if (round.word + 1 === roundSize) {
      setFinished(true);
      return;
    }
    refocusClue.current = true;
    setRound((current) => ({ ...current, word: current.word + 1, clue: 0 }));
    setAnswer("");
    setStatus("guess");
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          {copy.direction}
          <select value={language} onChange={(event) => reset(event.target.value as SprintLanguage)} className="min-h-11 rounded-lg border bg-background px-2 text-base">
            <option value="en">{copy.english}</option>
            <option value="vi">{copy.vietnamese}</option>
          </select>
        </label>
        <p className="text-sm font-semibold">{copy.score} {round.score}/15</p>
      </div>
      <p role="status" className="sr-only">{status === "correct" ? copy.correct : status === "wrong" ? copy.tryAgain : ""}</p>
      {finished ? (
        <div className="rounded-2xl border bg-card p-5">
          <h2 className="text-2xl font-bold">{copy.result}</h2>
          <button type="button" className="mt-4 min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground" onClick={() => reset(language, (round.offset + roundSize) % sprintWords.length)}>
            {copy.playAgain}
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
          <div className="flex justify-between gap-2 text-sm font-medium text-muted-foreground">
            <span>{round.word + 1}/{roundSize}</span>
            <span>{pointLabels[round.clue]}</span>
          </div>
          <ol className="grid gap-2">
            {word.clues[source].slice(0, round.clue + 1).map((clue, index) => (
              <li key={clue} className="rounded-lg border px-3 py-2" ref={index === round.clue ? activeClue : undefined} tabIndex={index === round.clue ? -1 : undefined}>
                <span className="sr-only">{copy.clue} {index + 1} </span><span lang={source}>{clue}</span>
              </li>
            ))}
          </ol>
          {revealed ? (
            <div className="space-y-3">
              {status === "correct" && <p className="font-semibold text-emerald-700 dark:text-emerald-400">{copy.correct}</p>}
              <p ref={result} tabIndex={-1} className="text-2xl font-bold capitalize" lang={language}>{word.answer[language]}</p>
              <div className="rounded-lg bg-muted p-3">
                <p className="text-sm font-medium text-muted-foreground">{copy.phrase}</p>
                <p className="font-semibold" lang={language}>{word.phrase[language]}</p>
                <p className="text-sm text-muted-foreground" lang={source}>{word.phrase[source]}</p>
              </div>
              <button type="button" className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground" onClick={nextWord}>
                {round.word + 1 === roundSize ? copy.result : copy.nextWord}
              </button>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); check(); }}>
              <label className="grid gap-1 text-sm font-medium">
                {copy.answer}
                <input value={answer} onChange={(event) => { setAnswer(event.target.value); setStatus("guess"); }} autoComplete="off" enterKeyHint="done" className="min-h-11 rounded-lg border bg-background px-3 text-base" maxLength={64} lang={language} />
              </label>
              {status === "wrong" && <p className="text-sm font-medium">{copy.tryAgain}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-55" disabled={!answer.trim()}>{copy.check}</button>
                <button type="button" className="min-h-11 rounded-lg border px-3 font-medium" onClick={() => {
                  if (round.clue === 2) setStatus("revealed");
                  else { setRound((current) => ({ ...current, clue: current.clue + 1 })); setStatus("guess"); }
                }}>{round.clue === 2 ? copy.reveal : copy.nextClue}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
