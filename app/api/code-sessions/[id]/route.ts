import { NextResponse, type NextRequest } from "next/server";

import { updateCodeSessionSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import { actsOnDevice, getCodeActor, recordingAccess } from "@/lib/server/code-sessions/runner-auth";
import {
  archiveCodeSession, authorizeCodeSession, codeSessionView, readCodeEvents, updateCodeSession,
} from "@/lib/server/code-sessions/repository";

/**
 * One code agent session (MIN-1132), by id or short code. Every project member
 * reads it with a page of its events (`?afterSeq=` returns only newer ones,
 * `nextAfterSeq` names the next page); only its owner updates or deletes it.
 * A runner (MIN-1212) reads and updates the sessions its own machine runs,
 * those of the teammates it is shared with included (MIN-1215), and never
 * deletes one.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

function denied(status: 403 | 404) {
  return NextResponse.json({ error: status === 404 ? "not_found" : "forbidden" }, { status });
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const { id } = await params;

  const raw = request.nextUrl.searchParams.get("afterSeq");
  const afterSeq = raw === null ? -1 : Number(raw);
  if (!Number.isSafeInteger(afterSeq) || afterSeq < -1) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  // A runner reads the sessions its machine runs, a teammate's on a shared runner included (MIN-1215).
  const access = await authorizeCodeSession(actor.userId, id, actor.kind === "runner" ? "machine" : "read");
  if (!access.ok) return denied(access.status);
  if (!actsOnDevice(actor, access.row.device_id)) return denied(404);
  const [session, page] = await Promise.all([
    codeSessionView(access.row, actor.userId),
    readCodeEvents(access.row, actor.userId, afterSeq),
  ]);
  return NextResponse.json({ session, ...page });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const { id } = await params;

  const parsed = updateCodeSessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  // A pin is the person's own arrangement, never something their machine records.
  if (actor.kind === "runner" && parsed.data.pinned !== undefined) return denied(403);

  const access = await authorizeCodeSession(actor.userId, id, recordingAccess(actor));
  if (!access.ok) return denied(access.status);
  if (!actsOnDevice(actor, access.row.device_id)) return denied(404);
  const row = await updateCodeSession(access.row, parsed.data);
  return NextResponse.json({ session: await codeSessionView(row, actor.userId) });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const access = await authorizeCodeSession(auth.user.id, id, "write");
  if (!access.ok) return denied(access.status);
  await archiveCodeSession(access.row);
  return NextResponse.json({ ok: true });
}
