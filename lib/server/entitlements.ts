import { issueStore } from "@/lib/server/issue-store";
import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { getResolvedBilling } from "@/lib/server/billing-accounts";
import { PlanLimitError } from "@/lib/server/plan-limit-error";
import { hasUsageBudget } from "@/lib/server/usage";
import { isManagedBillingEnabled } from "@/lib/managed-services";

/**
 * Entitlements (MIN-72) — plane guards called by
 * mutation routes. STRUCTURAL limits (number of projects, issues, guests,
 * agents) live here; the IA usage budget lives in lib/server/usage.ts.
 *
 * Assignment rule: a structural limit is always verified on the
 * plan of the OWNER of the project (a Pro member does not extend a project of an owner
 * Free); an AI action is paid for on the level of its ACTOR.
 */

/**
 * Number of projects (not deleted) TO WHICH the user has access: those of which
 * he is owner ∪ those where he is a member — the same scope as his list of
 * projects (RLS `projects_select`). Counting only the projects created would leave
 * a Free account working on as many projects as it wants as long as another
 * created them; the limit is on what you see, not who clicked.
 */
export async function countAccessibleProjects(userId: string): Promise<number> {
  const service = getServiceClient();

  // Two independent head counts, so the lookup is one round trip. Owned
  // projects are counted first; the membership count then skips the projects
  // the user also owns, so an owner with a `project_members` line is not
  // counted twice. Trashed projects are filtered on both sides.
  const [owned, joined] = await Promise.all([
    service
      .from("projects")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .eq("owner_id", userId),
    service
      .from("project_members")
      .select("project_id, projects!inner(id)", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("projects.deleted_at", null)
      .neq("projects.owner_id", userId),
  ]);
  if (owned.error) throw new Error(owned.error.message);
  if (joined.error) throw new Error(joined.error.message);
  return (owned.count ?? 0) + (joined.count ?? 0);
}

/**
 * The number of projects the owner's plan allows, or null when unlimited
 * (or billing is off). `create_project_guarded` re-counts against it under
 * a lock, so two concurrent creations cannot both take the last slot.
 */
export async function getProjectLimit(ownerId: string): Promise<number | null> {
  if (!isManagedBillingEnabled()) return null;
  const { plan } = await getResolvedBilling(ownerId);
  return plan.maxProjects ?? null;
}

/**
 * Project creation guard: throw 403 `project_limit_reached` when `additional`
 * new projects would not fit (one by default; an account import adds several).
 */
export async function ensureProjectLimit(ownerId: string, additional = 1): Promise<void> {
  if (!isManagedBillingEnabled() || additional <= 0) return;
  const { plan } = await getResolvedBilling(ownerId);
  if (plan.maxProjects == null) return;
  const accessible = await countAccessibleProjects(ownerId);
  if (accessible + additional > plan.maxProjects) {
    throw new PlanLimitError("project_limit_reached", {
      limit: plan.maxProjects,
    });
  }
}

/**
 * Issue creation guard: the issues/project limit of the OWNER plan of the
 * project. Called in `createIssueForProject` → covers every single-issue path
 * (UI, API v1, MCP, Numo, dictation); the CSV import and the brief call it
 * once with the size of their batch.
 *
 * `additional` issues must fit (one by default). `ownerId` names the owner of
 * a project that does not exist yet, such as one an account import is about
 * to create; otherwise the owner is read from the project.
 */
export async function ensureIssueLimit(
  projectId: string,
  additional = 1,
  ownerId?: string,
): Promise<void> {
  if (!isManagedBillingEnabled() || additional <= 0) return;
  const service = getServiceClient();
  let owner = ownerId;
  if (!owner) {
    const { data: project, error } = await service
      .from("projects")
      .select("owner_id")
      .eq("id", projectId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    owner = project?.owner_id ?? undefined;
  }
  if (!owner) return;

  const { plan } = await getResolvedBilling(owner);
  if (plan.maxIssuesPerProject == null) return;

  const { count, error: countError } = await issueStore(service).select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .eq("project_id", projectId);
  if (countError) throw new Error(countError.message);
  if ((count ?? 0) + additional > plan.maxIssuesPerProject) {
    throw new PlanLimitError("issue_limit_reached", {
      limit: plan.maxIssuesPerProject,
    });
  }
}

/**
 * Resolve the guest cap from the project owner's plan (MIN-199). The database
 * invitation RPC counts members and live pending invitations while holding the
 * project lock, then inserts in the same transaction. Keeping the count here
 * would allow concurrent requests to observe the same free slot.
 */
export async function getMemberLimit(ownerId: string): Promise<number | null> {
  if (!isManagedBillingEnabled()) return null;
  const { plan } = await getResolvedBilling(ownerId);
  return plan.maxMembersPerProject;
}

/** Agent launch guard: the plan must include agents. */
export async function ensureAgentsAllowed(userId: string): Promise<void> {
  if (!isManagedBillingEnabled()) return;
  const { plan } = await getResolvedBilling(userId);
  if (!plan.allowAgents) {
    throw new PlanLimitError("agents_not_in_plan");
  }
}

/**
 * Smart Assign billing gate — connected to the plan from MIN-72: entitled
 * as long as the owner's usage budget is not exhausted (the action is paid by
 * the owner). Called on activation of the AND toggle before each run — a budget at
 * sec suspends execution without data migration.
 */
export async function canUseSmartAssign(ownerId: string): Promise<boolean> {
  return hasUsageBudget(ownerId);
}
