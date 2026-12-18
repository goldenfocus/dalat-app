import "server-only";

export function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

/** Enforce limits on the actual stream, even when Content-Length is absent. */
export async function readTurn(request: Request, type: string, limit: number) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({}, 403);
  if (request.headers.get("content-type")?.split(";")[0] !== type) return reply({}, 415);
  if (Number(request.headers.get("content-length")) > limit) return reply({}, 413);
  const reader = request.body?.getReader();
  if (!reader) return reply({}, 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return reply({}, 413);
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } catch {
    return reply({}, 400);
  }
}
