import { z } from "zod";
import { locales } from "@/lib/i18n/locales";
import { readTurn, reply } from "@/lib/voice/request";
import { bridge, CapacityError } from "@/lib/voice/turn";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  const locale = z.enum(locales).safeParse(new URL(request.url).searchParams.get("locale"));
  if (!locale.success) return reply({}, 400);
  const bytes = await readTurn(request, "application/octet-stream", 15 * 16000 * 2);
  if (bytes instanceof Response) return bytes;
  if (bytes.length < 3200 || bytes.length % 2) return reply({}, 400);
  const call = bridge(request);
  if (!call) return reply({}, 503);
  try {
    const result = await call({
      task: "transcribe", locale: locale.data, pcm: bytes.toString("base64"),
    }, 27000, request.signal);
    return reply(z.object({ text: z.string().max(280) }).parse(result));
  } catch (error) {
    return reply({}, error instanceof CapacityError ? 429 : 503);
  }
}
