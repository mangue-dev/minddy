import "server-only";

import {
  encodeAttachmentValue,
  shouldEncryptAttachmentMetadata,
} from "@/lib/server/attachment-content";
import { opaqueAttachmentPath, uploadPrivateAttachmentObject } from "@/lib/server/attachments";
import type { TransferRow } from "@/lib/account-transfer";
import { mapId, pick, upsertRows, uuidValue, type ImportContext } from "./shared";

/**
 * Whether file names and links are sealed. Read once, after the first upload,
 * and shared by `page_files` and `attachments`.
 */
export async function attachmentMetadataProtected(context: ImportContext): Promise<boolean> {
  context.protectAttachmentMetadata ??= await shouldEncryptAttachmentMetadata(context.service);
  return context.protectAttachmentMetadata;
}

export async function importAttachments(context: ImportContext): Promise<void> {
  const { service, document, userId, warnings, result } = context;
  const projectIds = context.ids.projects;
  const { issues: issueIds, objectives: objectiveIds, pages: pageIds, comments: commentIds } = context.ids;
  const attachments: TransferRow[] = document.attachments.flatMap((source) => {
    const projectId = mapId(source.project_id, projectIds);
    const issueId = mapId(source.issue_id, issueIds);
    const objectiveId = mapId(source.objective_id, objectiveIds);
    const pageId = mapId(source.page_id, pageIds);
    const id = uuidValue(source, "id");
    if (!id || !projectId || (!issueId && !objectiveId && !pageId)) return [];
    if (source.kind === "file" && typeof source.storage_base64 !== "string") {
      warnings.push(`Attachment ${id} was skipped because its file bytes are missing.`);
      return [];
    }
    return [{
      ...pick(source, ["id", "comment_id", "kind", "url", "icon_data_url", "preview_data_url", "file_name", "mime_type", "size_bytes"]),
      id,
      project_id: projectId,
      issue_id: issueId,
      objective_id: objectiveId,
      comment_id: mapId(source.comment_id, commentIds),
      page_id: pageId,
      created_by: userId,
    }];
  });
  const protectAttachmentMetadata = await attachmentMetadataProtected(context);
  for (const row of attachments) {
    const source = document.attachments.find((item) => item.id === row.id);
    if (source?.kind === "file" && typeof source.storage_base64 === "string") {
      const path = opaqueAttachmentPath(`projects/${row.project_id}`);
      await uploadPrivateAttachmentObject(service, path,
        Buffer.from(source.storage_base64, "base64"),
        String(row.mime_type ?? "application/octet-stream"), false, userId);
      row.storage_path = path;
    }
    if (protectAttachmentMetadata) {
      for (const column of ["file_name", "url", "icon_data_url", "preview_data_url"] as const) {
        if (typeof row[column] === "string") {
          row[column] = await encodeAttachmentValue("attachments",
            String(row.project_id), String(row.id), column, row[column]);
        }
      }
    }
  }
  await upsertRows(service, "attachments", attachments);
  result.attachments += attachments.length;
}
