import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_WORKTREE_WORK_MAX } from "@/lib/code-agent/worktree-cleanup";
import { getCodeActor } from "@/lib/server/code-sessions/runner-auth";
import { codeWorktreeWork } from "@/lib/server/code-sessions/repository";

/**
 * Where the work of the worktrees on the caller's computer stands (MIN-1132):
 * what lets the desktop app, or a runner (MIN-1212), remove those whose pull
 * requests ended or whose issue is closed. The page sends ids it read from the app, never a path.
 */

export const runtime = "nodejs";

const bodySchema = z.object({
  worktrees: z.array(z.object({
    id: z.string().min(1).max(160),
    projectId: z.uuid(),
    issueId: z.uuid().nullable(),
    sessionIds: z.array(z.uuid()).max(50),
  })).max(CODE_WORKTREE_WORK_MAX),
});

export async function POST(request: NextRequest) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  return NextResponse.json({ work: await codeWorktreeWork(result.actor.userId, parsed.data.worktrees) });
}
