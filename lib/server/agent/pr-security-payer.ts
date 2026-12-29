import "server-only";

import type { RepoProviderId } from "@/lib/repo-providers";
import { forgeAuthorMember } from "@/lib/server/agent/forge-mention-guard";
import { aiDeclinedInBackground } from "@/lib/server/ai-consent";
import { resolveDecisionRoute, type DecisionRoute } from "@/lib/server/decisions/engine";
import { hiddenProjectIdSet } from "@/lib/server/hidden-projects";
import { issueStore } from "@/lib/server/issue-store";
import { hasUsageBudget } from "@/lib/server/usage";
import { getServiceClient } from "@/lib/supabase-service";
import { projectsForRepo, rowProvider, type PullRequestRow } from "./pull-requests";

/**
 * Whose AI scans a pull request (MIN-1329): its author's when their forge
 * account belongs to a member who can write in the project, else the project
 * owner's. Hiding a project is personal, so it rules out the person who hid
 * it and nobody else.
 */

export interface SecurityProject {
  id: string;
  ownerId: string;
  /** The project's working language, a two-letter code, or null. */
  language: string | null;
}

export type SecurityPayer =
  | {
    ok: true;
    project: SecurityProject;
    userId: string;
    route: DecisionRoute;
    /** The author can write in one of the projects: their pull requests have the larger daily limit. */
    authorIsMember: boolean;
  }
  | { ok: false; reason: "hidden" | "no_ai" };

/** The projects that scan this pull request, the linked issue's first. */
export async function securityProjects(pr: Pick<PullRequestRow, "provider" | "repo_full_name" | "issue_id">): Promise<SecurityProject[]> {
  const linked = (await projectsForRepo(rowProvider(pr), pr.repo_full_name)).map((project) => project.id);
  if (linked.length === 0) return [];
  const service = getServiceClient();
  const [projects, issue] = await Promise.all([
    service.from("projects").select("id, owner_id, ai_language").in("id", linked)
      .eq("pr_security_scan_enabled", true).is("deleted_at", null),
    pr.issue_id ? issueStore(service).select("project_id").eq("id", pr.issue_id).maybeSingle() : null,
  ]);
  if (projects.error) throw new Error("Unable to read the projects of the pull request");
  const byId = new Map(((projects.data ?? []) as Array<{ id: string; owner_id: string; ai_language: string | null }>)
    .map((row) => [row.id, { id: row.id, ownerId: row.owner_id, language: row.ai_language }]));
  const issueProject = (issue?.data as { project_id: string } | null | undefined)?.project_id;
  return [...new Set([...(issueProject ? [issueProject] : []), ...linked])].flatMap((id) => byId.get(id) ?? []);
}

/**
 * The account's decision route when it can run the scan, else null. The scan
 * asks the decision model the person chose and has no other engine, so an
 * account whose decisions run on a language model does not qualify.
 */
async function usableRoute(userId: string): Promise<DecisionRoute | null> {
  if (await aiDeclinedInBackground(userId)) return null;
  const route = await resolveDecisionRoute(userId);
  if (route.engine !== "model" || route.provider === null) return null;
  // A personal key pays for itself; anything else counts in the plan's usage.
  if (route.provider !== "openrouter" && !(await hasUsageBudget(userId))) return null;
  return route;
}

/** The first project, in order, where the author or the owner can run the scan. */
export async function chooseSecurityPayer(input: {
  provider: RepoProviderId;
  /** The linked issue's project first; every one of them runs the scan. */
  projects: readonly SecurityProject[];
  authorAccountId: string | null;
}): Promise<SecurityPayer> {
  let onlyHidden = input.projects.length > 0;
  let authorIsMember = false;
  const service = getServiceClient();
  const hidden = new Map<string, Set<string>>();
  const routes = new Map<string, DecisionRoute | null>();
  for (const project of input.projects) {
    const author = await forgeAuthorMember({
      provider: input.provider, projectIds: [project.id], authorAccountId: input.authorAccountId,
    });
    authorIsMember ||= author !== null;
    for (const userId of new Set([...(author ? [author.actorId] : []), project.ownerId])) {
      if (!hidden.has(userId)) hidden.set(userId, await hiddenProjectIdSet(service, userId));
      if (hidden.get(userId)!.has(project.id)) continue;
      onlyHidden = false;
      if (!routes.has(userId)) routes.set(userId, await usableRoute(userId));
      const route = routes.get(userId);
      if (route) return { ok: true, project, userId, route, authorIsMember };
    }
  }
  return { ok: false, reason: onlyHidden ? "hidden" : "no_ai" };
}
