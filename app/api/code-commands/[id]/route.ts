import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { codeCommandProgressSchema, codeCommandResultSchema } from "@/lib/code-agent/remote-schemas";
import { afterOrNow } from "@/lib/server/after-safe";
import { getAuthedUser } from "@/lib/server/api-auth";
import { finishCodeCommand, readCodeCommand, reportCodeCommandClone } from "@/lib/server/code-sessions/remote";
import { getCodeActor } from "@/lib/server/code-sessions/runner-auth";

/**
 * One command sent to a machine (MIN-1200). GET tells its sender where it
 * stands; PATCH is the report of the machine that took it, a desktop app or a
 * runner (MIN-1212), which only reports its own commands. A runner also says
 * there that it clones the repository first (MIN-1344). Both only for the
 * account that owns the machine.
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
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = commandId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const { actor } = result;
  const body: unknown = await request.json().catch(() => null);
  const progress = codeCommandProgressSchema.safeParse(body);
  if (progress.success && actor.kind === "runner") {
    if (!(await reportCodeCommandClone(actor.userId, id.data.toLowerCase(), actor.deviceId, progress.data.cloning))) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  const parsed = codeCommandResultSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  if (!(await finishCodeCommand(actor.userId, id.data.toLowerCase(), parsed.data,
    actor.kind === "runner" ? actor.deviceId : null))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  // It may have carried a routine's run (MIN-1362), which its history shows.
  afterOrNow(async () => {
    const { followCodeRoutineCommand } = await import("@/lib/server/code-sessions/routine-runs");
    await followCodeRoutineCommand(id.data.toLowerCase());
  });
  return NextResponse.json({ ok: true });
}
