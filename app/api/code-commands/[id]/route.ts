import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { codeCommandResultSchema } from "@/lib/code-agent/remote-schemas";
import { getAuthedUser } from "@/lib/server/api-auth";
import { finishCodeCommand, readCodeCommand } from "@/lib/server/code-sessions/remote";

/**
 * One command sent to a code agent session (MIN-1200). GET tells its sender
 * where it stands; PATCH is the report of the computer that took it. Both
 * only for the account that owns the session.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const commandId = z.uuid();

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = commandId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const command = await readCodeCommand(auth.user.id, id.data.toLowerCase());
  if (!command) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ command });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = commandId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const parsed = codeCommandResultSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  if (!(await finishCodeCommand(auth.user.id, id.data.toLowerCase(), parsed.data))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
