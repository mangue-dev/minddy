import { NextResponse, type NextRequest } from "next/server";

import { CODE_RECORDED_FIELDS, updateCodeSessionSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import { actsOnDevice, getCodeActor, recordingAccess, recordsOnMachine } from "@/lib/server/code-sessions/runner-auth";
import {
  archiveCodeSession, authorizeCodeSession, codeSessionView, mayChangeCodeAccount, readCodeEvents, updateCodeSession,
} from "@/lib/server/code-sessions/repository";
import { notifyCodeSessionHandedBack } from "@/lib/server/code-sessions/notices";
import { mayCodeSessionRun } from "@/lib/server/code-sessions/sharing";

/**
 * One code agent session (MIN-1132), by id or short code. Every project member
 * reads it with a page of its events (`?afterSeq=` returns only newer ones,
 * `nextAfterSeq` names the next page); only its owner updates or deletes it.
 * A runner (MIN-1212) reads and updates the sessions its own machine runs,
 * those of the teammates it is shared with included (MIN-1215), and never
 * deletes one. `mayRun` tells it whether another turn may start: a teammate's
 * session stops once the share or their access ended (MIN-1275), and what it
 * already did can still be recorded. It is answered with each save of a
 * working session too: a turn whose start was not saved yet when the access
 * ended was not among those told to stop.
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
  const [session, page, mayRun] = await Promise.all([
    codeSessionView(access.row, actor.userId),
    readCodeEvents(access.row, actor.userId, afterSeq),
    actor.kind === "runner" ? mayCodeSessionRun(access.row) : null,
  ]);
  return NextResponse.json({ session, ...page, ...(mayRun === null ? {} : { mayRun }) });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const { id } = await params;

  const parsed = updateCodeSessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  // A pin and the account that pays are the person's own choices, never something their machine records.
  if (actor.kind === "runner" && (parsed.data.pinned !== undefined || parsed.data.accountId !== undefined)) return denied(403);

  const access = await authorizeCodeSession(actor.userId, id, recordingAccess(actor));
  if (!access.ok) return denied(access.status);
  if (!actsOnDevice(actor, access.row.device_id)) return denied(404);
  // What the CLI did is recorded by the machine that runs it, never by a guest of that machine.
  if (!recordsOnMachine(actor, access.row) && CODE_RECORDED_FIELDS.some((field) => parsed.data[field] !== undefined)) {
    return denied(403);
  }
  if (parsed.data.accountId !== undefined && !mayChangeCodeAccount(access.row, actor.userId, parsed.data.accountId)) return denied(403);
  const row = await updateCodeSession(access.row, parsed.data);
  notifyCodeSessionHandedBack(access.row, row);
  if (row.routine_id && row.status === "error") {
    const { noteCodeRoutineOutcome } = await import("@/lib/server/code-sessions/routine-runs");
    noteCodeRoutineOutcome(access.row, row);
  }
  // Read after the save: an access ended since is seen here, one ended before found the session working.
  const working = parsed.data.heartbeat || parsed.data.status === "running" || parsed.data.status === "waiting_input";
  const mayRun = actor.kind === "runner" && working ? await mayCodeSessionRun(row) : null;
  return NextResponse.json({
    session: await codeSessionView(row, actor.userId), ...(mayRun === null ? {} : { mayRun }),
  });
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
