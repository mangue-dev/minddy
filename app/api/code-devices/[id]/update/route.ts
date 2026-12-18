import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getAuthedUser } from "@/lib/server/api-auth";
import { createCodeUpdateCommand } from "@/lib/server/code-sessions/remote";

/**
 * Asks one of the caller's runners to install its latest version (MIN-1212).
 * The runner takes it like any command, waits for its conversations to end,
 * updates and restarts through its service. 409 when it is offline.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const created = await createCodeUpdateCommand(auth.user.id, id.data.toLowerCase());
  if (!created.ok) return NextResponse.json({ error: created.reason }, { status: created.status });
  return NextResponse.json({ command: created.command }, { status: 201 });
}
