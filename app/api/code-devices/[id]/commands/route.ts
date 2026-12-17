import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getAuthedUser } from "@/lib/server/api-auth";
import { claimCodeCommands } from "@/lib/server/code-sessions/remote";

/**
 * Claims the commands another device of the caller sent to the sessions this
 * desktop installation runs (MIN-1200). Each command is returned once; the
 * installation runs it and reports through `/api/code-commands/[id]`.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  return NextResponse.json({ commands: await claimCodeCommands(auth.user.id, id.data.toLowerCase()) });
}
