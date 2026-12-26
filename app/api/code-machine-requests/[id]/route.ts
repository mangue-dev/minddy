import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { codeMachineRequestAnswerSchema } from "@/lib/code-agent/remote-schemas";
import { getAuthedUser } from "@/lib/server/api-auth";
import { finishCodeMachineRequest, readCodeMachineRequest } from "@/lib/server/code-sessions/machine-requests";
import { getCodeActor } from "@/lib/server/code-sessions/runner-auth";

/**
 * One request to a machine (MIN-1212). GET tells its sender where it stands,
 * and returns the answer once, deleting the request; PATCH is the answer of
 * the machine that took it, which only answers its own requests: a runner by
 * its token, the desktop app by the `device` it names (MIN-1292).
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const requestId = z.uuid();

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = requestId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const state = await readCodeMachineRequest(auth.user.id, id.data.toLowerCase());
  if (!state) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ request: state });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = requestId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const answer = codeMachineRequestAnswerSchema.safeParse(await request.json().catch(() => null));
  if (!answer.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const { actor } = result;
  const device = requestId.safeParse(actor.kind === "runner" ? actor.deviceId : request.nextUrl.searchParams.get("device"));
  if (!device.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!(await finishCodeMachineRequest(actor.userId, device.data.toLowerCase(), id.data.toLowerCase(), answer.data))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
