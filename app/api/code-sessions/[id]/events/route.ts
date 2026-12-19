import { NextResponse, type NextRequest } from "next/server";

import { CODE_EVENT_BATCH_MAX_CHARS, codeEventBatchSchema } from "@/lib/code-agent/events";
import { appendCodeEvents, authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { actsOnDevice, getCodeActor, recordingAccess } from "@/lib/server/code-sessions/runner-auth";

/**
 * Persists a batch of finished events of a code agent session (MIN-1132). The
 * machine that runs it (the owner's desktop app, or a runner for the sessions
 * of its own machine, MIN-1212) sends them at the end of a turn and every few
 * seconds during one. A `seq` already stored is ignored, so a retried batch is safe.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const { id } = await params;

  const text = await request.text().catch(() => "");
  if (text.length > CODE_EVENT_BATCH_MAX_CHARS) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: { events?: unknown } | null = null;
  try {
    body = JSON.parse(text) as { events?: unknown };
  } catch {
    body = null;
  }
  const parsed = codeEventBatchSchema.safeParse(body?.events);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(actor.userId, id, recordingAccess(actor));
  if (!access.ok) {
    return NextResponse.json({ error: access.status === 404 ? "not_found" : "forbidden" }, { status: access.status });
  }
  if (!actsOnDevice(actor, access.row.device_id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const added = await appendCodeEvents(access.row, parsed.data);
  return NextResponse.json({ added });
}
