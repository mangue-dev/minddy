import type { SupabaseClient } from "@supabase/supabase-js";
import { decodePullRequestContent } from "@/lib/server/agent/pull-request-content";
import { canReadAgentConversation } from "@/lib/server/code-sessions/agent-conversations";
import type {
  AssistantMention,
  AssistantPageContext,
  AssistantPinnedContext,
} from "@/lib/assistant-types";

/** Resolve resource provenance through the requesting user's RLS on every send. */
export async function validateMessageContext(
  supabase: SupabaseClient,
  userId: string,
  context: AssistantPageContext | null,
  mentions: AssistantMention[],
): Promise<{ context: AssistantPageContext | null; mentions: AssistantMention[] } | null> {
  const projects = new Map<string, Promise<boolean>>();
  const visibleProject = (id: string) => {
    if (!projects.has(id)) {
      projects.set(id, (async () => {
        const { data } = await supabase.from("projects").select("id")
          .eq("id", id).is("deleted_at", null).maybeSingle();
        return !!data;
      })());
    }
    return projects.get(id)!;
  };
  const bind = async <T extends AssistantMention | AssistantPinnedContext>(
    item: T,
  ): Promise<(T & { projectId?: string }) | null> => {
    const kind = "kind" in item ? item.kind : item.type;
    if (kind === "member") return item;
    if (kind === "project") {
      return await visibleProject(item.id) ? { ...item, projectId: item.id } : null;
    }
    const table = { issue: "issues", objective: "objectives", page: "pages" }[kind];
    const { data } = await supabase.from(table).select("id, project_id")
      .eq("id", item.id).is("deleted_at", null).maybeSingle();
    if (!data || !(await visibleProject(data.project_id))) return null;
    return { ...item, projectId: data.project_id };
  };
  const next = context ? { ...context } : null;
  if (next?.projectId && !(await visibleProject(next.projectId))) return null;
  // Each resource is looked up independently; the project checks apply in order.
  const resources = await Promise.all(([
    ["issueId", "issue"],
    ["objectiveId", "objective"],
    ["pageId", "page"],
  ] as const).map(([field, kind]) => {
    const id = next?.[field];
    return next && id ? bind({ kind, id, label: id }) : undefined;
  }));
  for (const item of resources) {
    if (!next || item === undefined) continue;
    if (!item || (next.projectId && next.projectId !== item.projectId)) return null;
    // Resource identity determines its project, even when the project chip was hidden.
    next.projectId = item.projectId;
  }
  // Whether the open page is a database is read here, never trusted from the
  // client: it decides which views "a view" means in the prompt.
  if (next) delete next.pageIsDatabase;
  if (next?.pageId) {
    const { data } = await supabase.from("pages").select("page_is_database")
      .eq("id", next.pageId).is("deleted_at", null).maybeSingle();
    if (data?.page_is_database === true) next.pageIsDatabase = true;
  }
  if (next?.issueIds) {
    const issues = await Promise.all(
      next.issueIds.map((id) => bind({ kind: "issue", id, label: id })),
    );
    if (issues.some((item) => !item || (next.projectId && next.projectId !== item.projectId))) {
      return null;
    }
    next.issueProjectIds = issues.map((item) => item!.projectId!);
  }
  if (next?.pullRequestId) {
    const { data: pullRequest } = await supabase
      .from("pull_requests")
      .select("id, provider, repo_full_name, number, state, head_branch, base_branch, issue_id")
      .eq("id", next.pullRequestId)
      .maybeSingle();
    if (!pullRequest) return null;
    if (next.issueId && pullRequest.issue_id && pullRequest.issue_id !== next.issueId) {
      return null;
    }
    let linkQuery = supabase
      .from("project_git_links")
      .select("project_id")
      .eq("provider", pullRequest.provider)
      .eq("repo_full_name", pullRequest.repo_full_name);
    if (next.projectId) linkQuery = linkQuery.eq("project_id", next.projectId);
    const { data: links } = await linkQuery.limit(1);
    const projectId = (links?.[0] as { project_id?: string } | undefined)?.project_id;
    if (!projectId || !(await visibleProject(projectId))) return null;
    next.projectId = projectId;
    next.prNumber = Number(pullRequest.number);
    next.prState = String(pullRequest.state ?? "");
    next.prHeadRef = await decodePullRequestContent(pullRequest.id,
      "head_branch", pullRequest.head_branch) ?? undefined;
    next.prBaseRef = await decodePullRequestContent(pullRequest.id,
      "base_branch", pullRequest.base_branch) ?? undefined;
  }
  for (const [field, table, removedAt] of [
    ["feedbackId", "feedback_posts", "deleted_at"],
    ["routineId", "agent_routines", "deleted_at"],
    ["codeSessionId", "code_sessions", "archived_at"],
    ["viewId", "views", null],
  ] as const) {
    const id = next?.[field];
    if (!next || !id) continue;
    let query = supabase.from(table).select("id, project_id").eq("id", id);
    if (removedAt) query = query.is(removedAt, null);
    const { data } = await query.maybeSingle();
    if (!data || (next.projectId && next.projectId !== data.project_id)) return null;
    if (data.project_id) {
      if (!(await visibleProject(data.project_id))) return null;
      next.projectId = data.project_id;
    }
  }
  // A person can open another member's personal agent conversation from its
  // link; Numo is told nothing about it, not even its title.
  if (next?.codeSessionId && !(await canReadAgentConversation(userId, next.codeSessionId))) {
    delete next.codeSessionId;
    delete next.codeSessionTitle;
  }
  if (next?.cycleId) {
    const { data } = await supabase.from("cycles").select("id").eq("id", next.cycleId).maybeSingle();
    if (!data) return null;
  }
  if (next?.pinned) {
    const pinned = await Promise.all(next.pinned.map(bind));
    if (pinned.some((item) => !item)) return null;
    next.pinned = pinned as AssistantPinnedContext[];
  }
  const boundMentions = await Promise.all(mentions.map(bind));
  if (boundMentions.some((item) => !item)) return null;
  return { context: next, mentions: boundMentions as AssistantMention[] };
}
