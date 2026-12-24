import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { codeMachineRequestInputSchema } from "@/lib/code-agent/remote-schemas";
import { getAuthedUser } from "@/lib/server/api-auth";
import { createCodeMachineRequest } from "@/lib/server/code-sessions/machine-requests";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * Asks one of the caller's runners something only it can answer (MIN-1212):
 * the subfolders of one of its folders, or to link a folder to a project as
 * its repository. The runner takes it with its commands; the sender reads the
 * answer at `/api/code-machine-requests/[id]`. 409 when the runner is offline,
 * or when the machine is a desktop app, which links folders through its own
 * folder dialog only.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "code-machine-requests", { limit: 120 });
  if (limited) return limited;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const input = codeMachineRequestInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const created = await createCodeMachineRequest(auth.user.id, id.data.toLowerCase(), input.data);
  if (!created.ok) return NextResponse.json({ error: created.reason }, { status: created.status });
  return NextResponse.json({ request: { id: created.id } }, { status: 201 });
}
