import { issueStore } from "@/lib/server/issue-store";
import { objectiveStore } from "@/lib/server/objective-store";
import { commentStore } from "@/lib/server/comment-store";
import { mentionPlainText } from "@/lib/mention-link";
import { readResultForReader } from "@/lib/server/mention-access";
import "server-only";
import { decodeRoutineTitle } from "@/lib/server/routine-content";
import { decodePageProjection } from "@/lib/server/page-content";
import { readNumoNotes } from "@/lib/server/numo-note-content";

import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { accessibleProjectIds } from "@/lib/server/project-access";
import { readProjectNames } from "@/lib/server/project-content";
import { feedbackPostStore } from "@/lib/server/feedback-post-store";
import { displayName } from "@/lib/display-name";
import { shareGuestNamesOfRows } from "@/lib/server/share-guests";
import type { MyNotification } from "@/lib/types";
import { isProjectWideNotification } from "@/lib/notification-target";
import type { IssueStatus } from "@/lib/issue-constants";

/** Maximum comment excerpt shown in the inbox and exposed to Numo. */
const EXCERPT_MAX = 140;

const excerptOf = (body: string): string => {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > EXCERPT_MAX
    ? `${flat.slice(0, EXCERPT_MAX - 1)}…`
    : flat;
};

export type InboxReadResult =
  | { notifications: MyNotification[]; error: null }
  | { notifications: []; error: string };

/**
 * Read and hydrate one user's inbox through an explicitly user-filtered query.
 *
 * The API route uses the caller's RLS client while Numo and the MCP surface use
 * a service client. Keeping the user filter here makes both paths share the same
 * access recheck, target-alive rules, actor attribution, and human-readable data.
 */
export async function readInboxNotifications({
  client,
  service,
  userId,
  limit = 100,
  clientIsUserScoped = false,
}: {
  client: SupabaseClient;
  service: SupabaseClient;
  userId: string;
  limit?: number;
  /** True only for an authenticated RLS client already pinned to this user. */
  clientIsUserScoped?: boolean;
}): Promise<InboxReadResult> {
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  let query = client.from("notifications").select("*");
  if (!clientIsUserScoped) query = query.eq("user_id", userId);
  const { data: notifs, error } = await query
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error) return { notifications: [], error: error.message };
  if (!notifs || notifs.length === 0) {
    return { notifications: [], error: null };
  }

  // A notification remains a historical fact after project access is removed,
  // but its current title or comment must not become a reading window into a
  // project the user can no longer access.
  const visibleProjects = await accessibleProjectIds(userId, [
    ...new Set(notifs.map((n) => n.project_id).filter(Boolean)),
  ] as string[]);
  const readable = notifs.filter(
    (n) => !n.project_id || visibleProjects.has(n.project_id as string),
  );
  if (readable.length === 0) return { notifications: [], error: null };

  const projectIds = [
    ...new Set(readable.map((n) => n.project_id).filter(Boolean)),
  ] as string[];
  const commentIds = [
    ...new Set(readable.map((n) => n.comment_id).filter(Boolean)),
  ] as string[];
  const { data: comments, error: commentsError } = commentIds.length
    ? await commentStore(service, "comments", userId)
        .select(
          "id, issue_id, objective_id, feedback_post_id, body, via_assistant, via_mcp, api_key_id",
        )
        .in("id", commentIds)
    : {
        data: [] as {
          id: string;
          issue_id: string | null;
          objective_id: string | null;
          feedback_post_id: string | null;
          body: string;
          via_assistant: boolean;
          via_mcp: boolean;
          api_key_id: string | null;
        }[],
        error: null,
      };
  if (commentsError) return { notifications: [], error: "Unable to read notification comments" };

  // Resolve the immutable parent in the same bounded batch as direct notification
  // targets, then require that parent
  // to match the notification project before exposing the excerpt.
  const issueIds = [
    ...new Set(
      [
        ...readable.map((n) => n.issue_id),
        ...(comments ?? []).map((comment) => comment.issue_id),
      ].filter(Boolean),
    ),
  ] as string[];
  const objectiveIds = [
    ...new Set(
      [
        ...readable.map((n) => n.objective_id),
        ...(comments ?? []).map((comment) => comment.objective_id),
      ].filter(Boolean),
    ),
  ] as string[];
  const feedbackPostIds = [
    ...new Set(
      [
        ...readable.map((n) => n.feedback_post_id),
        ...(comments ?? []).map((comment) => comment.feedback_post_id),
      ].filter(Boolean),
    ),
  ] as string[];
  const routineIds = [
    ...new Set(readable.map((n) => n.routine_id).filter(Boolean)),
  ] as string[];
  const pullRequestIds = [
    ...new Set(readable.map((n) => n.pull_request_id).filter(Boolean)),
  ] as string[];
  const pageIds = [
    ...new Set(readable.map((n) => n.page_id).filter(Boolean)),
  ] as string[];

  // Attribution reads only map IDs to users. They start with the hydration
  // batch for every readable notification; the in-memory project checks below
  // still decide which actor or key is shown for a live target.
  const readProjectMembers = (users: string[]) =>
    projectIds.length && users.length
      ? service
          .from("project_members")
          .select("project_id, user_id")
          .in("project_id", projectIds)
          .in("user_id", users)
      : Promise.resolve({ data: [] as { project_id: string; user_id: string }[] });
  const candidateActorIds = [
    ...new Set(readable.map((n) => n.actor_id).filter(Boolean)),
  ] as string[];
  const candidateKeyIds = [
    ...new Set(
      [
        ...readable.map((n) => n.api_key_id),
        ...(comments ?? []).map((comment) => comment.api_key_id),
      ].filter(Boolean),
    ),
  ] as string[];
  const readKeyAttribution = async () => {
    const { data: keyOwners } = candidateKeyIds.length
      ? await service
          .from("api_keys")
          .select("id, user_id")
          .in("id", candidateKeyIds)
      : { data: [] as { id: string; user_id: string }[] };
    const { data: keyOwnerMembers } = await readProjectMembers([
      ...new Set((keyOwners ?? []).map((key) => key.user_id as string)),
    ]);
    return { keyOwners, keyOwnerMembers };
  };

  const [
    { data: issues },
    { data: objectives, error: objectivesError },
    { data: feedbackPosts },
    { data: routines },
    { data: pullRequests },
    { data: pages },
    { data: projects },
    { data: projectLinks },
    { data: actorMembers },
    { keyOwners, keyOwnerMembers },
  ] = await Promise.all([
    issueIds.length && projectIds.length
      ? issueStore(service).select("id, project_id, number, title, status")
          .in("id", issueIds)
          .in("project_id", projectIds)
          .is("deleted_at", null)
      : Promise.resolve({
          data: [] as {
            id: string;
            project_id: string;
            number: number;
            title: string;
            status: IssueStatus;
          }[],
        }),
    objectiveIds.length && projectIds.length
      ? objectiveStore(service)
          .select("id, project_id, name")
          .in("id", objectiveIds)
          .in("project_id", projectIds)
          .is("deleted_at", null)
      : Promise.resolve({
          data: [] as { id: string; project_id: string; name: string }[],
          error: null,
        }),
    feedbackPostIds.length && projectIds.length
      ? feedbackPostStore(service, userId)
          .select("id, project_id, title")
          .in("id", feedbackPostIds)
          .in("project_id", projectIds)
          .is("deleted_at", null)
      : Promise.resolve({
          data: [] as { id: string; project_id: string; title: string }[],
        }),
    routineIds.length && projectIds.length
      ? service
          .from("agent_routines")
          .select("id, project_id, title, encrypted_content, encryption_version")
          .in("id", routineIds)
          .in("project_id", projectIds)
      : Promise.resolve({
          data: [] as { id: string; project_id: string; title: string }[],
        }),
    pullRequestIds.length
      ? service
          .from("pull_requests")
          .select("id, provider, repo_full_name, number, title")
          .in("id", pullRequestIds)
      : Promise.resolve({
          data: [] as {
            id: string;
            provider: string;
            repo_full_name: string;
            number: number;
            title: string;
          }[],
        }),
    pageIds.length && projectIds.length
      ? service
          .from("pages")
          .select("id, project_id, title, encrypted_content, encryption_version")
          .in("id", pageIds)
          .in("project_id", projectIds)
          .is("deleted_at", null)
      : Promise.resolve({
          data: [] as { id: string; project_id: string; title: string }[],
        }),
    projectIds.length
      ? service
          .from("projects")
          .select("id, key, owner_id")
          .in("id", projectIds)
      : Promise.resolve({
          data: [] as { id: string; key: string; owner_id: string }[],
        }),
    projectIds.length
      ? service
          .from("project_git_links")
          .select("project_id, provider, repo_full_name")
          .in("project_id", projectIds)
      : Promise.resolve({
          data: [] as {
            project_id: string;
            provider: string;
            repo_full_name: string;
          }[],
        }),
    readProjectMembers(candidateActorIds),
    readKeyAttribution(),
  ]);
  // A Numo note (MIN-914) is read for its recipient only; a failed read keeps
  // the row with the generic sentence.
  const numoNotes = await readNumoNotes(service,
    readable.map((n) => n.numo_note_id as string | null).filter(
      (id): id is string => !!id), userId) ?? new Map();
  if (objectivesError) return { notifications: [], error: "Unable to read notification objectives" };
  // A backfill line (MIN-903) and a feedback line point at their project's
  // pill: the name is read for those rows only, in projects the reader can
  // still open.
  const batchProjectNames = await readProjectNames(
    service,
    readable.filter((n) => isProjectWideNotification(n.type) || n.feedback_post_id)
      .map((n) => n.project_id as string | null),
    userId,
  );

  const issueMap = new Map((issues ?? []).map((item) => [item.id, item]));
  const objectiveMap = new Map(
    (objectives ?? []).map((item) => [item.id, item]),
  );
  const feedbackMap = new Map(
    (feedbackPosts ?? []).map((item) => [item.id, item]),
  );
  const routineMap = new Map(await Promise.all((routines ?? [])
    .map(async (item) => [item.id, { ...item,
      title: await decodeRoutineTitle(item, userId) }] as const)));
  const pullRequestMap = new Map(
    (pullRequests ?? []).map((item) => [item.id, item]),
  );
  const pageMap = new Map((await Promise.all((pages ?? []).map((item) =>
    decodePageProjection(item, userId)))).map((item) => [item.id, item]));
  const projectMap = new Map((projects ?? []).map((item) => [item.id, item]));
  const commentMap = new Map((comments ?? []).map((item) => [item.id, item]));
  // Excerpts show typed mentions as the reader may see them (MIN-734): the
  // target's current label, or the neutral one — never the stored label.
  const readableBodies = await readResultForReader(userId, Object.fromEntries(
    (comments ?? []).map((item) => [String(item.id), String(item.body ?? "")])));
  // A Numo note may mention records in its title and body (MIN-975): the
  // labels it carries are the reader's, like a comment excerpt's.
  const readableNotes = await readResultForReader(userId, Object.fromEntries(
    [...numoNotes].map(([id, note]) => [id, { title: note.title, body: note.body }])));
  const inProject = <T extends { project_id: string }>(
    item: T | undefined,
    projectId: unknown,
  ): item is T => !!item && item.project_id === projectId;
  const issueFor = (n: (typeof readable)[number]) => {
    const item = n.issue_id ? issueMap.get(n.issue_id) : undefined;
    return inProject(item, n.project_id) ? item : undefined;
  };
  const objectiveFor = (n: (typeof readable)[number]) => {
    const item = n.objective_id ? objectiveMap.get(n.objective_id) : undefined;
    return inProject(item, n.project_id) ? item : undefined;
  };
  const feedbackFor = (n: (typeof readable)[number]) => {
    const item = n.feedback_post_id
      ? feedbackMap.get(n.feedback_post_id)
      : undefined;
    return inProject(item, n.project_id) ? item : undefined;
  };
  const routineFor = (n: (typeof readable)[number]) => {
    const item = n.routine_id ? routineMap.get(n.routine_id) : undefined;
    return inProject(item, n.project_id) ? item : undefined;
  };
  const pageFor = (n: (typeof readable)[number]) => {
    const item = n.page_id ? pageMap.get(n.page_id) : undefined;
    return inProject(item, n.project_id) ? item : undefined;
  };
  const commentFor = (n: (typeof readable)[number]) => {
    const item = n.comment_id ? commentMap.get(n.comment_id) : undefined;
    if (!item) return undefined;
    const parent = item.issue_id
      ? issueMap.get(item.issue_id)
      : item.objective_id
        ? objectiveMap.get(item.objective_id)
        : item.feedback_post_id
          ? feedbackMap.get(item.feedback_post_id)
          : undefined;
    return inProject(parent, n.project_id) ? item : undefined;
  };
  const repoProjects = new Set(
    (projectLinks ?? []).map(
      (link) => `${link.project_id}\u0000${link.provider}\u0000${link.repo_full_name}`,
    ),
  );
  const pullRequestFor = (n: (typeof readable)[number]) => {
    const item = n.pull_request_id
      ? pullRequestMap.get(n.pull_request_id)
      : undefined;
    if (!item || typeof n.project_id !== "string") return undefined;
    return repoProjects.has(
      `${n.project_id}\u0000${item.provider}\u0000${item.repo_full_name}`,
    )
      ? item
      : undefined;
  };
  for (const notification of readable) {
    const pr = pullRequestFor(notification);
    if (!pr || !pr.title || !pr.title.startsWith("mdym3:")) continue;
    const { decodePullRequestContent } = await import(
      "@/lib/server/agent/pull-request-content");
    pullRequestMap.set(pr.id, { ...pr,
      title: await decodePullRequestContent(pr.id, "title", pr.title, userId) });
  }

  // Null data denotes a failed hydration and preserves the historical row. An
  // empty or cross-project result is authoritative and removes the confused
  // target from the response.
  const targetAlive = (n: (typeof readable)[number]): boolean =>
    (!n.issue_id || issues === null || !!issueFor(n)) &&
    (!n.objective_id || !!objectiveFor(n)) &&
    (!n.feedback_post_id || feedbackPosts === null || !!feedbackFor(n)) &&
    (!n.routine_id || routines === null || !!routineFor(n)) &&
    (!n.pull_request_id ||
      pullRequests === null ||
      projectLinks === null ||
      !!pullRequestFor(n)) &&
    (!n.page_id || pages === null || !!pageFor(n)) &&
    (!n.comment_id || comments === null || !!commentFor(n));

  const scopedNotifications = readable.filter(targetAlive);
  const keyOwnerMap = new Map(
    (keyOwners ?? []).map((key) => [key.id as string, key.user_id as string]),
  );
  const projectMemberSet = new Set(
    [...(actorMembers ?? []), ...(keyOwnerMembers ?? [])].map(
      (member) => `${member.project_id}\u0000${member.user_id}`,
    ),
  );
  const userBelongsToProject = (
    userId: string | null | undefined,
    projectId: unknown,
  ): userId is string => {
    if (!userId || typeof projectId !== "string") return false;
    const project = projectMap.get(projectId);
    return (
      project?.owner_id === userId ||
      projectMemberSet.has(`${projectId}\u0000${userId}`)
    );
  };
  // An instance-wide notification (MIN-847) has no project: its actor is an
  // instance administrator, and only administrators receive it.
  // Whoever declined an invitation (MIN-1105) never joined, and the
  // recipient invited them: their name is the line.
  const actorAllowedFor = (n: (typeof scopedNotifications)[number]) =>
    (n.type === "instance_config_changed" && !n.project_id) || n.type === "invitation_declined"
      ? Boolean(n.actor_id)
      : userBelongsToProject(n.actor_id as string | null, n.project_id);
  const keyIdFor = (n: (typeof scopedNotifications)[number]) =>
    (commentFor(n)?.api_key_id ?? n.api_key_id) as string | null;
  const keyAllowedFor = (n: (typeof scopedNotifications)[number]) => {
    const keyId = keyIdFor(n);
    return keyId
      ? userBelongsToProject(keyOwnerMap.get(keyId), n.project_id)
      : false;
  };
  const actorIds = [
    ...new Set(
      scopedNotifications
        .filter(actorAllowedFor)
        .map((n) => n.actor_id as string),
    ),
  ];
  const [actorsById, actorSeeds, keyActors, guestNames] = await Promise.all([
    fetchAuthUsersById(service, actorIds),
    fetchAvatarSeeds(service, actorIds),
    resolveApiKeyActors(scopedNotifications.filter(keyAllowedFor).map(keyIdFor)),
    // A share guest acted (MIN-1065): their name, read in the row's project.
    shareGuestNamesOfRows(scopedNotifications as { project_id?: string | null; guest_id?: string | null }[], userId)
      .catch(() => new Map<string, string>()),
  ]);

  const notifications: MyNotification[] = scopedNotifications
    .map((n) => {
      const issue = issueFor(n);
      const objective = objectiveFor(n);
      const feedback = feedbackFor(n);
      const routine = routineFor(n);
      const pullRequest = pullRequestFor(n);
      const page = pageFor(n);
      const project = n.project_id ? projectMap.get(n.project_id) : undefined;
      const actor =
        n.actor_id && actorAllowedFor(n)
          ? actorsById.get(n.actor_id)
          : undefined;
      const guestName = !n.actor_id && typeof n.guest_id === "string"
        ? guestNames.get(n.guest_id) : undefined;
      const comment = commentFor(n);
      const fromNumo = Boolean(n.via_assistant || comment?.via_assistant);
      const viaMcp = !fromNumo && Boolean(n.via_mcp || comment?.via_mcp);
      const keyActor = viaMcp && keyAllowedFor(n)
        ? keyActors.get(keyIdFor(n) as string)
        : undefined;

      return {
        id: n.id,
        type: n.type,
        read_at: n.read_at,
        created_at: n.created_at,
        issue_id: n.issue_id,
        issue_number: issue?.number ?? null,
        issue_title: issue?.title ?? null,
        issue_status: issue?.status ?? null,
        objective_id: n.objective_id ?? null,
        objective_name: objective?.name ?? null,
        feedback_post_id: n.feedback_post_id ?? null,
        feedback_title: feedback?.title ?? null,
        routine_id: n.routine_id ?? null,
        routine_title: routine?.title ?? null,
        pull_request_id: n.pull_request_id ?? null,
        pull_request_number: pullRequest?.number ?? null,
        pull_request_title: pullRequest?.title ?? null,
        pull_request_provider: pullRequest?.provider ?? null,
        page_id: n.page_id ?? null,
        page_title: page?.title ?? null,
        block_id: n.block_id ?? null,
        project_id: n.project_id,
        project_key: project?.key ?? null,
        actor_name: fromNumo
          ? "Numo"
          : actor
            ? displayName(toNamed(actor))
            : (guestName ?? null),
        actor_guest: !fromNumo && !actor && !!guestName,
        actor_avatar_seed:
          !fromNumo && !viaMcp && actor
            ? (actorSeeds.get(n.actor_id as string) ?? null)
            : null,
        from_numo: fromNumo,
        via_mcp: viaMcp,
        api_key_agent: keyActor?.agent ?? null,
        api_key_name: keyActor?.name ?? null,
        via_smart_assign: Boolean(n.via_smart_assign),
        via_automation: Boolean(n.via_automation),
        comment_excerpt: comment
          ? excerptOf(mentionPlainText(readableBodies[String(comment.id)] ?? ""))
          : null,
        numo_note_title: n.numo_note_id
          ? readableNotes[n.numo_note_id]?.title ?? null
          : null,
        numo_note_body: n.numo_note_id
          ? readableNotes[n.numo_note_id]?.body ?? null
          : null,
        issue_count: typeof n.issue_count === "number" ? n.issue_count : null,
        instance_alert: typeof n.instance_alert === "string" ? n.instance_alert : null,
        banner_device_id: typeof n.banner_device_id === "string" ? n.banner_device_id : null,
        project_name:
          (isProjectWideNotification(n.type) || n.feedback_post_id) && n.project_id
            ? batchProjectNames.get(n.project_id) ?? null
            : null,
      };
    });

  return { notifications, error: null };
}
