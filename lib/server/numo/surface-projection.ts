import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { commentFallbackDone } from "@/lib/server/runtime-locale-copy";
import { getProjectAccess } from "@/lib/server/project-access";
import {
  insertNotifications,
  projectMemberIds,
  type NotificationRow,
} from "@/lib/server/notifications";
import { commentDisplay, type CommentDisplay } from "@/lib/server/assistant/comment-live";
import type { SafeEmitter } from "@/lib/server/assistant/sse";
import type { PullRequestRow } from "@/lib/server/agent/pull-requests";
import {
  discordTypingEmitter,
  postDiscordNumoFailure,
  postDiscordNumoReply,
} from "@/lib/server/discord/numo-reply";
import { resolvePrScope } from "@/lib/server/agent/pr-scope";
import type { NumoTurn } from "./turns";
import type {
  NumoSurfaceDestination,
  NumoSurfaceEvent,
  NumoSurfaceThread,
} from "./surface-conversations";
import { decodeNumoSurfaceEvent } from "./surface-conversations";
import type { StoredSurfaceDestination } from "./surface-destination-content";

interface SurfaceProjectionRow extends NumoSurfaceEvent {
  thread: NumoSurfaceThread;
}

type StoredSurfaceProjectionRow = Omit<SurfaceProjectionRow, "destination"> & {
  destination: StoredSurfaceDestination;
};

function commentTableForSurface(surface: NumoSurfaceThread["surface"]):
  "comments" | "page_comments" | null {
  if (surface === "page_comment") return "page_comments";
  if (surface === "pull_request_comment" || surface === "discord_message") return null;
  return "comments";
}

export function numoSurfaceProjectionDisposition(
  status: NumoTurn["status"],
): "wait" | "reply" | "fail" {
  if (
    status === "queued" || status === "running" || status === "retryable"
  ) {
    return "wait";
  }
  if (status === "completed" || status === "waiting_input") return "reply";
  return "fail";
}

export function surfaceAskUserQuestions(content: string | null): string[] {
  if (!content) return [];
  try {
    const parsed = JSON.parse(content) as { questions?: unknown };
    return Array.isArray(parsed.questions)
      ? parsed.questions.filter(
          (question): question is string => typeof question === "string" && !!question.trim(),
        )
      : [];
  } catch {
    return [];
  }
}

async function projectableOutcome(
  service: SupabaseClient,
  turn: NumoTurn,
): Promise<string> {
  const answer = turn.outcome?.trim() ?? "";
  if (turn.status !== "waiting_input") return answer;
  const { data, error } = await service
    .from("assistant_messages")
    .select("id,role,content,tool_calls,context,metadata,tool_call_id,tool_name,tool_payload_version")
    .eq("turn_id", turn.id)
    .eq("role", "tool")
    .eq("tool_name", "ask_user")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("numo_surface_outcome_lookup_failed");
  const { decodeNumoToolMessage } = await import("./tool-content");
  const visible = data ? await decodeNumoToolMessage(turn.user_id, data,
    turn.user_id) : null;
  const questions = surfaceAskUserQuestions(visible?.content as string | null);
  const questionText = questions.join("\n\n");
  return [answer, questionText].filter(Boolean).join("\n\n");
}

async function projectionForTurn(
  service: SupabaseClient,
  turnId: string,
): Promise<StoredSurfaceProjectionRow | null> {
  const { data, error } = await service
    .from("numo_surface_events")
    .select("*, thread:numo_surface_threads(*)")
    .eq("turn_id", turnId)
    .in("projection_status", ["pending", "projecting"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("numo_surface_projection_lookup_failed");
  return data as StoredSurfaceProjectionRow | null;
}

/** Mirror the common engine's live activity onto an internal comment placeholder. */
export async function createNumoSurfaceEmitter(
  service: SupabaseClient,
  turnId: string,
): Promise<SafeEmitter | undefined> {
  const stored = await projectionForTurn(service, turnId);
  if (!stored || !await getProjectAccess(stored.actor_id,
      stored.thread.project_id)) return undefined;
  const projection = await decodeNumoSurfaceEvent(stored) as SurfaceProjectionRow;
  const destination = projection?.destination;
  if (projection?.projection_status !== "pending") return undefined;
  if (destination?.kind === "discord") return discordTypingEmitter(destination);
  if (!projection.response_id || destination?.kind !== "comment") return undefined;
  const display = commentDisplay(
    service,
    projection.response_id,
    destination.table,
  );
  let text = "";
  return {
    emit(event, data) {
      if (event === "content_delta") {
        const delta = (data as { delta?: unknown } | null)?.delta;
        if (typeof delta === "string") {
          text += delta;
          display.stream(text);
        }
      } else if (event === "tool_call_start") {
        const name = (data as { name?: unknown } | null)?.name;
        if (typeof name === "string") display.tool(name);
      }
    },
    close() {},
    get isClosed() {
      return false;
    },
  };
}

function combineEmitters(
  first: SafeEmitter | undefined,
  second: SafeEmitter | undefined,
): SafeEmitter | undefined {
  if (!first) return second;
  if (!second) return first;
  let closed = false;
  return {
    emit(event, data) {
      first.emit(event, data);
      second.emit(event, data);
    },
    close() {
      if (closed) return;
      closed = true;
      first.close();
      second.close();
    },
    get isClosed() {
      return closed || (first.isClosed && second.isClosed);
    },
  };
}

export async function withNumoSurfaceEmitter(
  service: SupabaseClient,
  turnId: string,
  liveEmitter?: SafeEmitter,
): Promise<SafeEmitter | undefined> {
  return combineEmitters(
    liveEmitter,
    await createNumoSurfaceEmitter(service, turnId),
  );
}

async function claimProjection(
  service: SupabaseClient,
  eventId: string,
): Promise<boolean> {
  const { data, error } = await service
    .from("numo_surface_events")
    .update({ projection_status: "projecting", updated_at: new Date().toISOString() })
    .eq("id", eventId)
    .eq("projection_status", "pending")
    .select("id")
    .maybeSingle();
  if (error) throw new Error("numo_surface_access_lookup_failed");
  return !!data;
}

async function stampProjection(
  service: SupabaseClient,
  eventId: string,
  turnStatus: string,
  status: "projected" | "failed",
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await service
    .from("numo_surface_events")
    .update({
      projection_status: status,
      projected_turn_status: turnStatus,
      projected_at: now,
      updated_at: now,
    })
    .eq("id", eventId);
  if (error) throw new Error("numo_surface_projection_write_failed");
}

/**
 * Who hears about Numo's reply in a shared thread. The other participants get
 * the comment as usual; the requester wrote the reply's comment row, so they
 * are left out of that, but a reply that ends on a question (`waiting_input`)
 * waits for them: they get an `agent_question` line in their inbox (MIN-1028),
 * otherwise nothing tells them Numo is waiting.
 */
export function commentProjectionNotificationRows(input: {
  projectId: string;
  actorId: string;
  responseId: string;
  table: "comments" | "page_comments";
  notification: NonNullable<
    Extract<NumoSurfaceDestination, { kind: "comment" }>["notification"]
  >;
  memberIds: ReadonlySet<string>;
  turnStatus: NumoTurn["status"];
}): NotificationRow[] {
  const { notification } = input;
  const target = {
    project_id: input.projectId,
    issue_id: notification.issueId ?? null,
    objective_id: notification.objectiveId ?? null,
    feedback_post_id: notification.feedbackPostId ?? null,
    page_id: notification.pageId ?? null,
    block_id: notification.blockId ?? null,
    via_assistant: true,
  };
  // Inbox excerpts read the `comments` table only; a page comment has none.
  const commentId = input.table === "comments" ? input.responseId : undefined;
  const others = new Set(
    notification.candidateUserIds.filter(
      (id): id is string => !!id && id !== input.actorId && input.memberIds.has(id),
    ),
  );
  const rows: NotificationRow[] = [...others].map((userId) => ({
    ...target,
    user_id: userId,
    type: notification.type,
    comment_id: notification.type === "comment" ? input.responseId : undefined,
    actor_id: input.actorId,
  }));
  if (input.turnStatus === "waiting_input" && input.memberIds.has(input.actorId)) {
    rows.push({
      ...target,
      user_id: input.actorId,
      type: "agent_question",
      comment_id: commentId,
      // Numo asks, not the requester: no person is named as the actor.
      actor_id: null,
    });
  }
  return rows;
}

async function notifyCommentProjection(
  service: SupabaseClient,
  projection: SurfaceProjectionRow,
  destination: Extract<NumoSurfaceDestination, { kind: "comment" }>,
  turnStatus: NumoTurn["status"],
): Promise<void> {
  if (!destination.notification || !projection.response_id) return;
  const memberIds = await projectMemberIds(service, projection.thread.project_id);
  const rows = commentProjectionNotificationRows({
    projectId: projection.thread.project_id,
    actorId: projection.actor_id,
    responseId: projection.response_id,
    table: destination.table,
    notification: destination.notification,
    memberIds,
    turnStatus,
  });
  await insertNotifications(service, rows);
  await service
    .from("numo_surface_events")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", projection.id)
    .is("notified_at", null);
}

async function projectComment(
  service: SupabaseClient,
  projection: SurfaceProjectionRow,
  turn: NumoTurn,
): Promise<void> {
  const destination = projection.destination;
  if (destination.kind !== "comment" || !projection.response_id) return;
  const display: CommentDisplay = commentDisplay(
    service,
    projection.response_id,
    destination.table,
  );
  if (numoSurfaceProjectionDisposition(turn.status) === "reply") {
    await display.finish(
      await projectableOutcome(service, turn)
      || commentFallbackDone(destination.locale),
    );
    await notifyCommentProjection(service, projection, destination, turn.status);
  } else {
    await display.fail();
  }
}

async function projectPullRequest(
  service: SupabaseClient,
  projection: SurfaceProjectionRow,
  turn: NumoTurn,
): Promise<void> {
  const destination = projection.destination;
  if (destination.kind !== "pull_request") return;
  if (numoSurfaceProjectionDisposition(turn.status) !== "reply") return;
  const body = await projectableOutcome(service, turn);
  if (!body) return;

  const { data: pr, error } = await service
    .from("pull_requests")
    .select("*")
    .eq("id", destination.pullRequestId)
    .maybeSingle();
  if (error) throw new Error("numo_surface_pull_request_lookup_failed");
  if (!pr) return;
  const scope = await resolvePrScope(projection.actor_id, pr as PullRequestRow);
  if (!scope) return;
  await scope.forge.createPullRequestComment({ ...scope.call, body });
}

async function projectDiscord(
  service: SupabaseClient,
  projection: SurfaceProjectionRow,
  turn: NumoTurn,
): Promise<void> {
  const destination = projection.destination;
  if (destination.kind !== "discord") return;
  if (numoSurfaceProjectionDisposition(turn.status) !== "reply") {
    await postDiscordNumoFailure(destination);
    return;
  }
  await postDiscordNumoReply({
    actorId: projection.actor_id,
    destination,
    markdown: await projectableOutcome(service, turn)
      || commentFallbackDone(destination.locale),
  });
}

/**
 * A Discord request whose answer cannot be delivered still ends in the
 * channel: the generic failure line says nothing about the project.
 */
async function failDiscordProjection(
  stored: StoredSurfaceProjectionRow,
): Promise<void> {
  if (stored.thread.surface !== "discord_message") return;
  const projection = await decodeNumoSurfaceEvent(stored).catch(() => null);
  if (projection?.destination.kind === "discord") {
    await postDiscordNumoFailure(projection.destination);
  }
}

/** Publish only the final surface-safe outcome, never tool or connector results. */
export async function projectNumoSurfaceTurn(
  service: SupabaseClient,
  turn: NumoTurn,
): Promise<void> {
  if (numoSurfaceProjectionDisposition(turn.status) === "wait") return;
  const stored = await projectionForTurn(service, turn.id);
  if (!stored || stored.projection_status !== "pending") return;
  if (!(await claimProjection(service, stored.id))) return;

  try {
    // Re-check access at delivery time. A private answer is not projected after
    // the invoking member loses access while background work is running.
    if (!await getProjectAccess(stored.actor_id, stored.thread.project_id)) {
      const table = commentTableForSurface(stored.thread.surface);
      if (table && stored.response_id) {
        await commentDisplay(
          service,
          stored.response_id,
          table,
        ).fail();
      }
      await failDiscordProjection(stored);
      await stampProjection(service, stored.id, turn.status, "failed");
      return;
    }
    const projection = await decodeNumoSurfaceEvent(stored) as SurfaceProjectionRow;
    if (projection.destination.kind === "comment") {
      await projectComment(service, projection, turn);
    } else if (projection.destination.kind === "discord") {
      await projectDiscord(service, projection, turn);
    } else {
      await projectPullRequest(service, projection, turn);
    }
    await stampProjection(service, projection.id, turn.status, "projected");
  } catch {
    console.error("[numo-surface] projection_failed", stored.id);
    await stampProjection(service, stored.id, turn.status, "failed");
  }
}

export async function failNumoSurfaceProjection(
  service: SupabaseClient,
  turnId: string,
): Promise<void> {
  const stored = await projectionForTurn(service, turnId).catch(() => null);
  if (!stored) return;
  if (!await getProjectAccess(stored.actor_id, stored.thread.project_id)) {
    const table = commentTableForSurface(stored.thread.surface);
    if (table && stored.response_id) {
      await commentDisplay(service, stored.response_id, table).fail();
    }
    await failDiscordProjection(stored);
    return;
  }
  const projection = await decodeNumoSurfaceEvent(stored) as SurfaceProjectionRow;
  if (projection?.destination.kind === "discord") {
    await postDiscordNumoFailure(projection.destination);
    return;
  }
  if (
    !projection || projection.destination.kind !== "comment"
    || !projection.response_id
  ) return;
  await commentDisplay(
    service,
    projection.response_id,
    projection.destination.table,
  ).fail();
}
