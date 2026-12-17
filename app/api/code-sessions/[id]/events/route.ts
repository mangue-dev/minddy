import { NextResponse, type NextRequest } from "next/server";

import { CODE_EVENT_BATCH_MAX_CHARS, codeEventBatchSchema } from "@/lib/code-agent/events";
import { getAuthedUser } from "@/lib/server/api-auth";
import { appendCodeEvents, authorizeCodeSession } from "@/lib/server/code-sessions/repository";

/**
 * Persists a batch of finished events of a code agent session (MIN-1132). The
 * owner's desktop sends them at the end of a turn and every few seconds
 * during one. A `seq` already stored is ignored, so a retried batch is safe.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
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

  const access = await authorizeCodeSession(auth.user.id, id, "write");
  if (!access.ok) {
    return NextResponse.json({ error: access.status === 404 ? "not_found" : "forbidden" }, { status: access.status });
  }
  const added = await appendCodeEvents(access.row, parsed.data);
  return NextResponse.json({ added });
}
