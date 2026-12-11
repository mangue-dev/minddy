import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { insertAttachments } from "@/lib/server/attachments";
import { commentStore } from "@/lib/server/comment-store";
import { FaviconError } from "@/lib/server/favicon";
import { resolveLinkResource } from "@/lib/server/link-resource";
import { decodePageProjection } from "@/lib/server/page-content";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * Resource attachments that Numo and the MCP run the same way (MIN-1116): a
 * page of the project's wiki or a link, attached to an issue or an objective,
 * optionally to one of the actor's own comments. Each surface checks its parent
 * (issue or objective), parses its arguments and words its refusals.
 */

export type AgentResourceParent = { issueId: string | null; objectiveId: string | null };

/**
 * A comment's attachments show under its author: only they add one. The
 * comment must also hang from the parent the resource goes on.
 */
export async function checkResourceComment(opts: {
  /** The client the comment is read with: the user's (Numo) or the service's (MCP). */
  client: SupabaseClient;
  /** Whose decryption key opens the comment row, when it is the user's. */
  readerId?: string;
  commentId: string;
  parent: AgentResourceParent;
  actorId: string;
}): Promise<"ok" | "notFound" | "notAuthor"> {
  const { data: comment, error } = await commentStore(opts.client, "comments", opts.readerId)
    .select("id,issue_id,objective_id,author_id")
    .eq("id", opts.commentId)
    .maybeSingle();
  if (
    error ||
    !comment ||
    (comment.issue_id ?? null) !== opts.parent.issueId ||
    (comment.objective_id ?? null) !== opts.parent.objectiveId
  ) {
    return "notFound";
  }
  return comment.author_id === opts.actorId ? "ok" : "notAuthor";
}

type InsertedResource = Awaited<ReturnType<typeof insertAttachments>>[number];

export type AgentAttachOutcome =
  | { ok: true; kind: "page" | "link"; row: InsertedResource }
  | { ok: false; reason: "pageNotFound" }
  /** The url is not a public http(s) address that answers. */
  | { ok: false; reason: "unreachableUrl" }
  | { ok: false; reason: "linkFailed" | "insertFailed"; message: string };

/**
 * Attaches a page (its title is read again here, the only source that cannot
 * pick the wrong page) or a link (its title and favicon are resolved here).
 */
export async function attachPageOrLinkForAgent(opts: {
  /** Reads the page: the user's client for Numo, the service client for the MCP. */
  client: SupabaseClient;
  projectId: string;
  actorId: string;
  parent: AgentResourceParent;
  commentId: string | null;
  source: { pageId: string } | { url: string };
}): Promise<AgentAttachOutcome> {
  let resource;
  if ("pageId" in opts.source) {
    const { pageId } = opts.source;
    const { data: page } = await opts.client
      .from("pages")
      .select("id, project_id, title, encrypted_content, encryption_version")
      .eq("id", pageId)
      .eq("project_id", opts.projectId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!page) return { ok: false, reason: "pageNotFound" };
    const clearPage = await decodePageProjection(page, opts.actorId);
    resource = {
      kind: "page" as const,
      page_id: pageId,
      file_name: ((clearPage.title as string) ?? "").trim() || "Page",
    };
  } else {
    try {
      resource = await resolveLinkResource(opts.source.url);
    } catch (error) {
      if (error instanceof FaviconError) return { ok: false, reason: "unreachableUrl" };
      return { ok: false, reason: "linkFailed", message: (error as Error).message };
    }
  }
  try {
    const [row] = await insertAttachments(getServiceClient(), {
      projectId: opts.projectId,
      issueId: opts.parent.issueId,
      objectiveId: opts.parent.objectiveId,
      commentId: opts.commentId,
      createdBy: opts.actorId,
      resources: [resource],
    });
    return { ok: true, kind: "pageId" in opts.source ? "page" : "link", row };
  } catch (error) {
    return { ok: false, reason: "insertFailed", message: (error as Error).message };
  }
}
