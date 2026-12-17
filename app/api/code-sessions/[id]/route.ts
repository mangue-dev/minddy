import { NextResponse, type NextRequest } from "next/server";

import { updateCodeSessionSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  archiveCodeSession, authorizeCodeSession, codeSessionView, listCodeEvents, updateCodeSession,
} from "@/lib/server/code-sessions/repository";

/**
 * One code agent session (MIN-1132), by id or short code. Every project member
 * reads it with its events (`?afterSeq=` returns only newer ones); only its
 * owner updates or deletes it.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

function denied(status: 403 | 404) {
  return NextResponse.json({ error: status === 404 ? "not_found" : "forbidden" }, { status });
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const raw = request.nextUrl.searchParams.get("afterSeq");
  const afterSeq = raw === null ? -1 : Number(raw);
  if (!Number.isSafeInteger(afterSeq) || afterSeq < -1) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const access = await authorizeCodeSession(auth.user.id, id, "read");
  if (!access.ok) return denied(access.status);
  const [session, events] = await Promise.all([
    codeSessionView(access.row, auth.user.id),
    listCodeEvents(access.row, auth.user.id, afterSeq),
  ]);
  return NextResponse.json({ session, events });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const parsed = updateCodeSessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(auth.user.id, id, "write");
  if (!access.ok) return denied(access.status);
  const row = await updateCodeSession(access.row, parsed.data);
  return NextResponse.json({ session: await codeSessionView(row, auth.user.id) });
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
