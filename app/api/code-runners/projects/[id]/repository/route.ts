import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { listProjectRepositories } from "@/lib/server/agent/repo-access";
import { getRunnerActor } from "@/lib/server/code-sessions/runner-auth";
import { getProjectAccess } from "@/lib/server/project-access";

/**
 * Where a runner clones a project's repository from (MIN-1212): the linked
 * repository's public addresses, HTTPS and SSH. A project has one folder per
 * machine, so one that links several repositories (MIN-1337) always gives the
 * first linked, even while its forge does not answer: the runner keeps the
 * clone as the project's folder. The runner clones with the machine's own git
 * credentials (an SSH key, `gh`, a credential helper); minddy gives it no
 * forge token. Only for a project its owner is a member of, and only to a
 * runner.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const HOSTS = { github: "github.com", gitlab: "gitlab.com" } as const;

export async function GET(request: NextRequest, { params }: RouteContext) {
  const result = await getRunnerActor(request);
  if (!result) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!result.ok) return result.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const projectId = id.data.toLowerCase();
  if (!(await getProjectAccess(result.actor.userId, projectId))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const [target] = await listProjectRepositories(projectId).catch(() => []);
  const host = target && HOSTS[target.provider];
  if (!host || !target.repoFullName || target.connectionSource === "demo") {
    return NextResponse.json({ error: "no_repository" }, { status: 404 });
  }
  return NextResponse.json({
    provider: target.provider,
    fullName: target.repoFullName,
    defaultBranch: target.defaultBranch,
    https: `https://${host}/${target.repoFullName}.git`,
    ssh: `git@${host}:${target.repoFullName}.git`,
  });
}
