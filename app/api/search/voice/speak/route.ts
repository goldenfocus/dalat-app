import { createHash } from "node:crypto";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { locales } from "@/lib/i18n/locales";
import { readNarration } from "@/lib/voice/narration";
import { readTurn, reply } from "@/lib/voice/request";
import { renderSpeech } from "@/lib/voice/realtime-speech";
import { bridge, CapacityError } from "@/lib/voice/turn";
import { VOICES } from "@/lib/voice/voices";

export const runtime = "nodejs";
export const maxDuration = 30;

const voice = z.enum(VOICES);
const input = z.union([
  z.object({ voice, preview: z.literal(true), locale: z.enum(locales) }).strict(),
  z.object({ voice, ticket: z.string().min(1).max(2048) }).strict(),
]);

// Public catalog narration and fixed samples only. Keep up to 8 MiB in this
// worker, without storing speech, scripts or questions in the database.
const clips = new Map<string, { wav: Uint8Array<ArrayBuffer>; until: number }>();
let size = 0;
function remember(id: string, wav: Uint8Array<ArrayBuffer>, until: number) {
  const previous = clips.get(id);
  if (previous) size -= previous.wav.byteLength;
  clips.set(id, { wav, until });
  size += wav.byteLength;
  for (const [key, clip] of clips) {
    if (size <= 8 * 1024 * 1024) break;
    clips.delete(key);
    size -= clip.wav.byteLength;
  }
}

function audio(data: Uint8Array<ArrayBuffer>) {
  return new Response(data, { headers: {
    "Content-Type": "audio/wav", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}

export async function POST(request: Request) {
  const bytes = await readTurn(request, "application/json", 3072);
  if (bytes instanceof Response) return bytes;
  let parsed;
  try { parsed = input.safeParse(JSON.parse(bytes.toString("utf8"))); }
  catch { return reply({}, 400); }
  if (!parsed.success) return reply({}, 400);
  const body = parsed.data;
  const call = bridge(request);
  if (!call || !process.env.DALAT_SPEECH_GATEWAY_KEY?.trim()) return reply({}, 503);
  try {
    const preview = "preview" in body;
    const script = preview
      ? { locale: body.locale, text: (await getTranslations({ locale: body.locale, namespace: "home.voice" }))("sample") }
      : readNarration(body.ticket);
    if (!script) return reply({}, 403);
    const { text, locale } = script;
    const id = createHash("sha256").update(JSON.stringify([body.voice, locale, text])).digest("hex");
    const cached = clips.get(id);
    if (cached && cached.until > Date.now()) return audio(cached.wav);

    // GoldenFocus is the single budget authority for all production instances.
    const grant = await call({ task: "reserve-speech", preview }, 5000, request.signal);
    if (!z.object({ allowed: z.literal(true) }).strict().safeParse(grant).success) return reply({}, 503);
    const wav = await renderSpeech({ voice: body.voice, text, locale, preview }, request.signal);
    remember(id, wav, Date.now() + (preview ? 86_400_000 : 900_000));
    return audio(wav);
  } catch (error) {
    return reply({}, error instanceof CapacityError ? 429 : 503);
  }
}
