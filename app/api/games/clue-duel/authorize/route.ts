import { NextResponse } from "next/server";
import { verifyClueAccountProof } from "@/lib/games/clue-account";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const member = verifyClueAccountProof(body?.proof, body?.scope);
  return NextResponse.json(member ? { member } : { error: "unauthorized" }, {
    status: member ? 200 : 401,
    headers: { "Cache-Control": "private, no-store" },
  });
}
