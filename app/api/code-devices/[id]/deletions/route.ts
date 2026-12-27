import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { confirmCodeSessionDeletions } from "@/lib/server/code-sessions/cli-deletions";
import { actsOnDevice, forbiddenForRunner, getCodeActor } from "@/lib/server/code-sessions/runner-auth";

/**
 * A machine confirms the CLI sessions it deleted (MIN-1361), among those it
 * took with its commands. An id that is not one of its deleted conversations
 * changes nothing.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const bodySchema = z.object({ sessionIds: z.array(z.uuid()).min(1).max(1_000) }).strict();

export async function POST(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = z.uuid().safeParse((await params).id);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(result.actor, id.data)) return forbiddenForRunner();
  await confirmCodeSessionDeletions(result.actor.userId, id.data.toLowerCase(), parsed.data.sessionIds);
  return NextResponse.json({ ok: true });
}
