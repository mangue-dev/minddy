import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { projectsLinkedToRepository } from "@/lib/server/agent/repo-access";
import { getRunnerActor } from "@/lib/server/code-sessions/runner-auth";

/**
 * The projects of a runner's owner that link a repository (MIN-1212), for
 * `minddy-runner repo add <folder>`: the runner reads the folder's remote
 * and links the folder to these projects. Only to a runner, only the
 * projects its owner can access.
 */

export const runtime = "nodejs";

const querySchema = z.object({
  provider: z.enum(["github", "gitlab"]),
  repository: z.string().regex(/^[\w.-]+(?:\/[\w.-]+)+$/).max(300),
});

export async function GET(request: NextRequest) {
  const result = await getRunnerActor(request);
  if (!result) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!result.ok) return result.response;
  const parsed = querySchema.safeParse({
    provider: request.nextUrl.searchParams.get("provider"),
    repository: request.nextUrl.searchParams.get("repository"),
  });
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const projectIds = await projectsLinkedToRepository({
    userId: result.actor.userId, provider: parsed.data.provider, repoFullName: parsed.data.repository,
  });
  return NextResponse.json({ projectIds }, { headers: { "Cache-Control": "no-store" } });
}
