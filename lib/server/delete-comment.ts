import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { commentStore } from "@/lib/server/comment-store";
import { issueStore } from "@/lib/server/issue-store";
import { getProjectAccess } from "@/lib/server/project-access";
import { removeStorageObjects } from "@/lib/server/attachments";
import { deleteCommentThreadAtomic } from "@/lib/server/comment-lifecycle";

/**
 * Delete one issue comment on behalf of an agent: the MCP tool
 * `minddy_delete_comment` and Numo's `delete_comment` (MIN-1049).
 *
 * The rules match the app's own delete (DELETE /api/comments/[id]): only the
 * comment's author deletes it, the delete is permanent, and a thread's first
 * comment takes its replies with it. The service client bypasses RLS, so the
 * checks live here: the comment must belong to a live issue of `projectId`,
 * and the actor must still be able to comment in that project. Objective and
 * feedback comments are out of scope: a public feedback reply is moderated
 * from the feedback board, not by an agent.
 *
 * Comments the author posted through an agent (MCP or Numo) carry the
 * author's id, so the author can remove those too, which is the point of the
 * tool: an agent that posted by mistake can take its comment back.
 */
export type DeleteCommentResult =
  | { ok: true; commentId: string; issueId: string; isThreadRoot: boolean }
  | {
      ok: false;
      /** `notFound` also covers a comment already deleted: the row is gone. */
      error: "notFound" | "notAuthor" | "notAllowed" | "notIssueComment" | "databaseError";
    };

export async function deleteIssueComment({
  commentId,
  actorId,
  projectId,
  issueId,
}: {
  commentId: string;
  actorId: string;
  projectId: string;
  /** When given, the comment must belong to this issue. */
  issueId?: string | null;
}): Promise<DeleteCommentResult> {
  const service = getServiceClient();

  const { data: comment, error: readError } = await commentStore(service, "comments", actorId)
    .select("id, issue_id, parent_id, author_id")
    .eq("id", commentId)
    .maybeSingle();
  if (readError) return { ok: false, error: "databaseError" };
  if (!comment) return { ok: false, error: "notFound" };

  const commentIssueId = comment.issue_id as string | null;
  if (!commentIssueId) return { ok: false, error: "notIssueComment" };
  if (issueId && commentIssueId !== issueId) return { ok: false, error: "notFound" };

  // The issue places the comment in a project; a comment of another project,
  // or of an issue in the trash, is reported as not found.
  const { data: issue } = await issueStore(service)
    .select("project_id")
    .is("deleted_at", null)
    .eq("id", commentIssueId)
    .maybeSingle();
  if (!issue || issue.project_id !== projectId) return { ok: false, error: "notFound" };

  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, error: "notFound" };
  if (!access.canComment) return { ok: false, error: "notAllowed" };
  if (comment.author_id !== actorId) return { ok: false, error: "notAuthor" };

  let deleted;
  try {
    // The service role skips the RPC's own author check, made above.
    deleted = await deleteCommentThreadAtomic(service, commentId);
  } catch (error) {
    console.error("[delete-comment] delete failed:", (error as Error).message);
    return { ok: false, error: "databaseError" };
  }
  // Another call deleted it between the read and the lock.
  if (deleted.status === "not_found") return { ok: false, error: "notFound" };

  await removeStorageObjects(service, deleted.storagePaths);
  return {
    ok: true,
    commentId,
    issueId: commentIssueId,
    isThreadRoot: comment.parent_id == null,
  };
}
