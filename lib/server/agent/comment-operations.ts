import "server-only";

import { DELETE_COMMENT_ERROR_TEXTS } from "@/lib/server/agent/error-texts";
import { deleteIssueComment, type DeleteCommentResult } from "@/lib/server/delete-comment";

/**
 * Comment operations that Numo and the MCP run the same way (MIN-1116). Each
 * surface scopes the issue and wraps the outcome in its own envelope.
 */

export type AgentCommentDeleteFailure = Extract<DeleteCommentResult, { ok: false }>["error"];

export type AgentCommentDeleteOutcome =
  | { ok: true; deleted: { deleted: true; comment_id: string; was_thread_root: boolean } }
  | { ok: false; error: AgentCommentDeleteFailure; message: string };

/** Permanently deletes one of the actor's own comments on an issue of the project. */
export async function deleteIssueCommentForAgent(opts: {
  commentId: string;
  actorId: string;
  projectId: string;
  issueId: string;
}): Promise<AgentCommentDeleteOutcome> {
  const result = await deleteIssueComment(opts);
  if (!result.ok) {
    return { ok: false, error: result.error, message: DELETE_COMMENT_ERROR_TEXTS[result.error] };
  }
  return {
    ok: true,
    deleted: { deleted: true, comment_id: result.commentId, was_thread_root: result.isThreadRoot },
  };
}
