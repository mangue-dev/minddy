import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getAuthedUser } from "@/lib/server/api-auth";
import { readRunnerPairing } from "@/lib/server/code-sessions/runners";

/**
 * Whether the machine a pairing code creates has paired yet (MIN-1212), for
 * the page that adds it: `pending`, `paired` or `expired`.
 */

type RouteContext = { params: Promise<{ deviceId: string }> };

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = z.uuid().safeParse((await params).deviceId);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const pairing = await readRunnerPairing(auth.user.id, id.data.toLowerCase());
  if (!pairing) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(pairing);
}
