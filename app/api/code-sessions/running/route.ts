import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_RUNNING_PROJECTS_MAX } from "@/lib/code-agent/running-agents";
import { getAuthedUser } from "@/lib/server/api-auth";
import { listRunningCodeAgents } from "@/lib/server/code-sessions/repository";

/**
 * The code agents at work in the caller's projects (MIN-1132), one
 * `?projectId=` per project on screen: what puts an agent's badge on the
 * cards of its issues.
 */

export const runtime = "nodejs";

const projectIdsSchema = z.array(z.uuid()).min(1).max(CODE_RUNNING_PROJECTS_MAX);

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const parsed = projectIdsSchema.safeParse(request.nextUrl.searchParams.getAll("projectId"));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  return NextResponse.json({ agents: await listRunningCodeAgents(auth.user.id, parsed.data) });
}
