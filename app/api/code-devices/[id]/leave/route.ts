import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { leaveCodeDevice } from "@/lib/server/code-sessions/remote";
import { actsOnDevice, forbiddenForRunner, getCodeActor } from "@/lib/server/code-sessions/runner-auth";

/**
 * The machine stops (MIN-1212): the desktop app's page goes away, or a
 * runner's service stops. It shows offline at once rather than after its
 * silence, and stays listed.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(result.actor, id.data)) return forbiddenForRunner();

  await leaveCodeDevice(result.actor.userId, id.data.toLowerCase());
  return NextResponse.json({ ok: true });
}
