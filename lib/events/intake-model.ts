import { z } from "zod";
import type { DraftEvidence } from "./intake-draft";

const excerpt = z.string().max(500).nullish();
const responseShape = z.object({
  title: excerpt, description: z.string().max(8_000).nullish(),
  date: excerpt, time: excerpt, locationName: excerpt, address: excerpt,
});

export async function extractEventIntake(evidence: string, clientSignal: AbortSignal): Promise<DraftEvidence> {
  const token = process.env.DALAT_EVENT_INTAKE_TOKEN;
  if (!token) return {};
  const response = await fetch("https://dalat-ai.goldenfoc.us/event-intake", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ evidence }),
    signal: AbortSignal.any([clientSignal, AbortSignal.timeout(39_000)]),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) return {};
  const fields = responseShape.parse(await response.json());
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => typeof value === "string"));
}
