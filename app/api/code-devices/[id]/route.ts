import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { latestRunnerVersion } from "@/lib/code-agent/runner-version";
import { CODE_HEARTBEAT_MAX_CHARS, codeHeartbeatSchema, codeMachinePatchSchema } from "@/lib/code-agent/remote-schemas";
import { afterOrNow } from "@/lib/server/after-safe";
import { getAuthedUser } from "@/lib/server/api-auth";
import { catchUpCodeAutoFix } from "@/lib/server/code-sessions/auto-fix";
import { heartbeatCodeDevice, removeCodeDevice, updateCodeDevice } from "@/lib/server/code-sessions/remote";
import { actsOnDevice, forbiddenForRunner, getCodeActor, rateLimitKey } from "@/lib/server/code-sessions/runner-auth";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * One machine of the caller (MIN-1200, MIN-1212), by its device id.
 *
 * - PUT is its heartbeat while it runs: the CLIs it has ready and, when they
 *   changed, what they declare, its version, usage and ready repositories.
 *   A desktop app sends it with the window's session, a runner with its
 *   machine token, for its own machine only.
 * - PATCH renames it or changes its icon (its owner, from a page).
 * - DELETE removes it and revokes a runner's tokens: its owner from a page,
 *   or the runner itself when it signs out.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const deviceId = z.uuid();

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = deviceId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(result.actor, id.data)) return forbiddenForRunner();
  // One a minute, and one more each time a repository is linked or a window opens.
  const limited = rateLimitRefusal(rateLimitKey(result.actor), "code-device-heartbeat", { limit: 60 });
  if (limited) return limited;

  const text = await request.text().catch(() => "");
  if (text.length > CODE_HEARTBEAT_MAX_CHARS) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const parsed = codeHeartbeatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const { userId } = result.actor;
  const machine = id.data.toLowerCase();
  const back = await heartbeatCodeDevice(userId, machine, parsed.data,
    result.actor.kind === "runner" ? "runner" : "desktop");
  if (back === null) return NextResponse.json({ error: "too_many_devices" }, { status: 409 });
  // A CI that failed while it was away still waits for its fix (MIN-1252).
  if (back) afterOrNow(() => catchUpCodeAutoFix(userId, machine));
  // So does a routine's run (MIN-1362). Loaded then: few heartbeats are a return.
  if (back) afterOrNow(async () => {
    const { catchUpCodeRoutines } = await import("@/lib/server/code-sessions/routine-runs");
    await catchUpCodeRoutines(userId, machine);
  });
  // The runner learns from it whether a newer version is out.
  return NextResponse.json({ ok: true, latest: latestRunnerVersion() });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = deviceId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const parsed = codeMachinePatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const device = await updateCodeDevice(auth.user.id, id.data.toLowerCase(), parsed.data);
  if (!device) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ device });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = deviceId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(result.actor, id.data)) return forbiddenForRunner();

  if (!(await removeCodeDevice(result.actor.userId, id.data.toLowerCase()))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
