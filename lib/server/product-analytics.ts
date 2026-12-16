import "server-only";

import { resolveWriteSource } from "./analytics-source";
import { captureServerEvent } from "./posthog";

/**
 * Server analytics of the writes that have no browser event to rely on
 * (MIN-1189): comments and pages, from the app, MCP and Numo alike. Like
 * `issue_created_server`, they carry metadata only (never a title, a body or
 * a file name), and a `web` write is dropped when the device declined
 * analytics.
 */

interface Provenance {
  actorId: string;
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}

export function captureCommentCreated({
  actorId, viaAssistant, mcpKeyId, target, projectId, isReply, mentionCount, attachmentCount,
}: Provenance & {
  target: "issue" | "objective" | "page";
  projectId: string;
  isReply: boolean;
  mentionCount: number;
  attachmentCount: number;
}): void {
  captureServerEvent({
    distinctId: actorId,
    event: "comment_created_server",
    properties: {
      source: resolveWriteSource({ actorId, viaAssistant, mcpKeyId }),
      target,
      is_reply: isReply,
      mention_count: mentionCount,
      attachment_count: attachmentCount,
      project_id: projectId,
    },
    groups: { project: projectId },
  });
}

export function capturePageCreated({
  actorId, viaAssistant, mcpKeyId, projectId, isDatabase, isSubpage,
}: Provenance & {
  projectId: string;
  isDatabase: boolean;
  isSubpage: boolean;
}): void {
  captureServerEvent({
    distinctId: actorId,
    event: "page_created_server",
    properties: {
      source: resolveWriteSource({ actorId, viaAssistant, mcpKeyId }),
      is_database: isDatabase,
      is_subpage: isSubpage,
      project_id: projectId,
    },
    groups: { project: projectId },
  });
}
