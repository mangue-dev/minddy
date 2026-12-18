import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_HEARTBEAT_MAX_CHARS, codeHeartbeatSchema } from "@/lib/code-agent/remote-schemas";
import { getAuthedUser } from "@/lib/server/api-auth";
import { forgetCodeDevice, heartbeatCodeDevice } from "@/lib/server/code-sessions/remote";

/**
 * One desktop installation of the caller (MIN-1200), by its device id. PUT is
 * its heartbeat while the app is open: the CLIs it has ready and, when they
 * changed, what they declare. DELETE says the app closed.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const deviceId = z.uuid();

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = deviceId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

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

  await heartbeatCodeDevice(auth.user.id, id.data.toLowerCase(), parsed.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = deviceId.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  await forgetCodeDevice(auth.user.id, id.data.toLowerCase());
  return NextResponse.json({ ok: true });
}
