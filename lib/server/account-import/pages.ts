import "server-only";

import { pageIconValue } from "@/lib/page-icon";
import { pageFileIdFromSrc, pageFileProjectFromSrc, pageFileUrl } from "@/lib/page-files";

import { randomUUID } from "node:crypto";
import { encodePage } from "@/lib/server/page-content";
import { encodeAttachmentValue } from "@/lib/server/attachment-content";
import { opaqueAttachmentPath, uploadPrivateAttachmentObject } from "@/lib/server/attachments";
import { isDatabaseSchema, type DatabaseValues } from "@/lib/page-databases";
import type { TransferRow } from "@/lib/account-transfer";
import { attachmentMetadataProtected } from "./attachments";
import {
  existingById,
  mapId,
  pick,
  remapUser,
  scopeError,
  upsertRows,
  uuidValue,
  type ImportContext,
} from "./shared";

export async function importPages(context: ImportContext): Promise<void> {
  const { service, document, userId, sourceUserId, result } = context;
  const projectIds = context.ids.projects;
  const pageIds = context.ids.pages;
  const pageSourceIds = document.pages.map((row) => uuidValue(row, "id")).filter((id): id is string => id !== null);
  const existingPages = await existingById(service, "pages", pageSourceIds, "id, project_id");
  for (const source of document.pages) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
    if (!sourceId || !projectId) continue;
    const existing = existingPages.get(sourceId);
    const targetId = existing && existing.project_id === projectId ? sourceId : randomUUID();
    if (targetId !== sourceId) result.remappedIds += 1;
    pageIds.set(sourceId, targetId);
  }
  const pageRows = document.pages.flatMap((source) => {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
    const targetId = sourceId ? pageIds.get(sourceId) : null;
    if (!sourceId || !projectId || !targetId) return [];
    return [{
      ...pick(source, ["title", "icon", "content", "position", "favorite", "favorite_position", "version", "database_revision", "created_at", "updated_at", "deleted_at", "deleted_by"]),
      icon: transferredIcon(source.icon, projectIds), database_schema: source.database_schema == null ? null : isDatabaseSchema(source.database_schema) ? source.database_schema : scopeError(),
      database_title_name: source.database_title_name ?? null,
      property_values: (source.property_values && typeof source.property_values === "object" && !Array.isArray(source.property_values) ? { ...source.property_values as DatabaseValues } : {}),
      id: targetId,
      project_id: projectId,
      parent_id: mapId(source.parent_id, pageIds),
      created_by: remapUser(source.created_by, sourceUserId, userId),
      updated_by: remapUser(source.updated_by, sourceUserId, userId),
    }];
  });
  // Remap person values using the imported parent schema before sealing page content.
  for (const page of pageRows) {
    const parent = pageRows.find(p => p.id === page.parent_id);
    for (const property of parent?.database_schema ?? []) {
      if (property.type === "people" && Array.isArray(page.property_values[property.id])) {
        page.property_values[property.id] = (page.property_values[property.id] as string[]).map(id => id === sourceUserId ? userId : id);
      }
      // Linked pages follow their pages to their new ids; a link to a page the
      // transfer does not bring is dropped (MIN-1186).
      if (property.type === "pages" && Array.isArray(page.property_values[property.id])) {
        const linked = (page.property_values[property.id] as string[]).flatMap(id => pageIds.get(id) ?? []);
        page.property_values[property.id] = linked.length ? linked : null;
      }
    }
  }
  await upsertRows(service, "pages", await Promise.all(pageRows.map(row => encodePage(row, { service }))));
  result.pages = pageRows.length;
  for (const page of pageRows) context.pageSchemas.set(page.id, page.database_schema);
}

export async function importPageFiles(context: ImportContext): Promise<void> {
  const { service, document, userId, warnings, result } = context;
  const projectIds = context.ids.projects;
  const pageIds = context.ids.pages;
  const pageFiles: TransferRow[] = document.page_files.flatMap((source) => {
    const projectId = mapId(source.project_id, projectIds);
    const pageId = mapId(source.page_id, pageIds);
    const id = uuidValue(source, "id");
    if (!id || !projectId || !pageId || typeof source.storage_base64 !== "string") {
      if (id && pageId && source.storage_base64 === undefined) {
        warnings.push(`Page file ${id} was skipped because its file bytes are missing.`);
      }
      return [];
    }
    return [{
      ...pick(source, ["id", "file_name", "mime_type", "size_bytes", "created_at"]),
      id,
      page_id: pageId,
      project_id: projectId,
      created_by: userId,
    }];
  });
  for (const row of pageFiles) {
    const source = document.page_files.find((item) => item.id === row.id);
    if (!source || typeof source.storage_base64 !== "string") continue;
    // A fresh opaque path: an imported id must never name an object that
    // already exists, which an overwriting upload would replace.
    const path = opaqueAttachmentPath(`projects/${row.project_id}/pages/${row.page_id}`);
    await uploadPrivateAttachmentObject(service, path,
      Buffer.from(source.storage_base64, "base64"),
      String(row.mime_type ?? "application/octet-stream"), false, userId);
    row.storage_path = path;
  }
  const protectAttachmentMetadata = await attachmentMetadataProtected(context);
  if (protectAttachmentMetadata) {
    for (const row of pageFiles) {
      row.file_name = await encodeAttachmentValue("page_files",
        String(row.project_id), String(row.id), "file_name", String(row.file_name));
    }
  }
  await upsertRows(service, "page_files", pageFiles);
  result.attachments += pageFiles.length;
}

/**
 * A page's icon in the destination (MIN-1153): an image icon names a page file
 * by its project, whose id the transfer may change; the file keeps its id.
 */
function transferredIcon(icon: unknown, projectIds: Map<string, string>): string | null {
  if (typeof icon !== "string") return null;
  const value = pageIconValue(icon);
  if (value?.kind !== "image") return value ? icon : null;
  const projectId = mapId(pageFileProjectFromSrc(value.src), projectIds);
  const fileId = pageFileIdFromSrc(value.src);
  return projectId && fileId ? pageFileUrl(projectId, fileId) : null;
}
