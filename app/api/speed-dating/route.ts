import { z } from "zod";
import { readPeopleBody } from "@/lib/people/http";
import { datingJson } from "@/lib/dating/http";
import { speedDatingEventSlug } from "@/lib/speed-dating/config";
import { runSpeedDatingCommand } from "@/lib/speed-dating/native";

const commandSchema = z.object({
  action: z.enum([
    "register", "checkIn", "vote", "leaveRound", "sendMessage", "blockMatch",
    "reportMatch", "startRound", "endRound", "finishRounds", "hostCheckIn",
  ]),
  payload: z.record(z.string(), z.unknown()).optional(),
}).strict();

async function respond(slug: string, command: Parameters<typeof runSpeedDatingCommand>[1]) {
  try {
    return datingJson(await runSpeedDatingCommand(slug, command));
  } catch (error) {
    if (error instanceof Error && "status" in error && "code" in error &&
      typeof error.status === "number" && error.status >= 400 && error.status <= 599 &&
      typeof error.code === "string") {
      return datingJson({ error: error.message, code: error.code }, error.status);
    }
    return datingJson({ error: "The event is temporarily unavailable.", code: "unavailable" }, 503);
  }
}

function unavailable() {
  return datingJson({ error: "This event is unavailable.", code: "event-unavailable" }, 404);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = speedDatingEventSlug(request.headers.get("host") ?? url.hostname);
  if (!slug) return unavailable();
  return respond(slug, {
    action: "state",
    view: url.searchParams.get("view") === "host" ? "host" : "guest",
  });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const slug = speedDatingEventSlug(request.headers.get("host") ?? url.hostname);
  if (!slug) return unavailable();
  if (request.headers.get("origin") !== url.origin) {
    return datingJson({ error: "This request is unavailable.", code: "forbidden" }, 403);
  }
  const command = commandSchema.safeParse(await readPeopleBody(request));
  if (!command.success) {
    return datingJson({ error: "This request is invalid.", code: "invalid-request" }, 400);
  }
  return respond(slug, {
    ...command.data,
    view: url.searchParams.get("view") === "host" ? "host" : "guest",
  });
}
