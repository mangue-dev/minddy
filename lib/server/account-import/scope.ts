import "server-only";

import type { AccountTransferDocument, TransferRow } from "@/lib/account-transfer";
import { ensureIssueLimit, ensureProjectLimit } from "@/lib/server/entitlements";
import { getProjectAccess, type ProjectAccess } from "@/lib/server/project-access";
import { projectStorageAllowed } from "@/lib/server/storage-quota";
import {
  AccountImportQuotaError,
  existingById,
  optionalUuid,
  requireReference,
  requiredUuid,
  scopeError,
  stringValue,
  uniqueIds,
  uuidValue,
  validateExistingIds,
  type AccountImportScope,
  type Service,
} from "./shared";

/**
 * Older exports may hold notifications about a retired code-agent conversation
 * (MIN-721). Their target no longer exists, so they are neither validated nor
 * imported.
 */
export function importableNotifications(document: AccountTransferDocument): TransferRow[] {
  return document.notifications.filter((row) => row.agent_conversation_id == null);
}

/**
 * Validate the complete transfer graph before the service-role client mutates anything.
 * Imported IDs may target only rows already owned by this account, while project
 * references outside the archive must already be accessible to the account.
 */
export async function validateAccountImportScope(
  service: Service,
  document: AccountTransferDocument,
  userId: string,
): Promise<AccountImportScope> {
  const sourceUserId = requiredUuid(document.account, "id");
  const ownedProjectIds = uniqueIds(document.owned_projects);
  const issueIds = uniqueIds(document.issues);
  const commentIds = uniqueIds(document.comments);
  uniqueIds(document.attachments);
  uniqueIds(document.page_files);
  const pageIds = uniqueIds(document.pages);
  const objectiveIds = uniqueIds(document.objectives);
  const categoryIds = uniqueIds(document.categories ?? []);
  uniqueIds(document.views);
  uniqueIds(document.agent_routines ?? []);
  const cycleIds = uniqueIds(document.cycles);
  uniqueIds(document.assistant_conversations);
  const notificationRows = importableNotifications(document);
  uniqueIds(notificationRows);

  const byId = (rows: TransferRow[]) =>
    new Map(rows.map((row) => [requiredUuid(row, "id"), row]));
  const issuesById = byId(document.issues);
  const commentsById = byId(document.comments);
  const pagesById = byId(document.pages);
  const objectivesById = byId(document.objectives);
  const categoriesById = byId(document.categories ?? []);
  const projectOf = (row: TransferRow) => requiredUuid(row, "project_id");
  const referencedRow = (
    row: TransferRow,
    key: string,
    rows: Map<string, TransferRow>,
  ): TransferRow | null => {
    const id = optionalUuid(row, key);
    if (!id) return null;
    return rows.get(id) ?? scopeError();
  };
  const requireSameProject = (row: TransferRow, reference: TransferRow | null) => {
    if (reference && projectOf(row) !== projectOf(reference)) scopeError();
  };

  const projectRows = [
    ...document.memberships,
    ...document.issues,
    ...document.attachments,
    ...document.page_files,
    ...document.pages,
    ...document.objectives,
    ...(document.categories ?? []),
    ...document.views,
    ...(document.agent_routines ?? []),
    ...document.assistant_conversations,
    ...notificationRows,
    ...document.statistics,
  ];
  const projectIds = new Set(ownedProjectIds);
  for (const row of projectRows) {
    const projectId = optionalUuid(row, "project_id");
    if (projectId) projectIds.add(projectId);
  }

  for (const row of document.memberships) requiredUuid(row, "project_id");
  for (const row of document.issues) {
    requiredUuid(row, "project_id");
    requireReference(row, "objective_id", objectiveIds);
    requireReference(row, "parent_id", issueIds);
    requireReference(row, "cycle_id", cycleIds);
    requireSameProject(row, referencedRow(row, "objective_id", objectivesById));
    requireSameProject(row, referencedRow(row, "parent_id", issuesById));
  }
  for (const row of document.comments) {
    requireReference(row, "issue_id", issueIds);
    requireReference(row, "parent_id", commentIds);
    if (!optionalUuid(row, "issue_id")) scopeError();
    const parent = referencedRow(row, "parent_id", commentsById);
    if (parent && optionalUuid(parent, "issue_id") !== optionalUuid(row, "issue_id")) scopeError();
  }
  for (const row of document.attachments) {
    requiredUuid(row, "project_id");
    requireReference(row, "issue_id", issueIds);
    requireReference(row, "comment_id", commentIds);
    requireReference(row, "objective_id", objectiveIds);
    requireReference(row, "page_id", pageIds);
    if (!optionalUuid(row, "issue_id") && !optionalUuid(row, "objective_id")) scopeError();
    requireSameProject(row, referencedRow(row, "issue_id", issuesById));
    requireSameProject(row, referencedRow(row, "objective_id", objectivesById));
    requireSameProject(row, referencedRow(row, "page_id", pagesById));
    const comment = referencedRow(row, "comment_id", commentsById);
    if (comment && optionalUuid(comment, "issue_id") !== optionalUuid(row, "issue_id")) scopeError();
  }
  for (const row of document.page_files) {
    requiredUuid(row, "project_id");
    requireReference(row, "page_id", pageIds);
    if (!optionalUuid(row, "page_id")) scopeError();
    requireSameProject(row, referencedRow(row, "page_id", pagesById));
  }
  for (const row of document.pages) {
    requiredUuid(row, "project_id");
    requireReference(row, "parent_id", pageIds);
    requireSameProject(row, referencedRow(row, "parent_id", pagesById));
  }
  for (const row of document.objectives) requiredUuid(row, "project_id");
  for (const row of document.categories ?? []) requiredUuid(row, "project_id");
  for (const row of document.issue_categories ?? []) {
    requireReference(row, "issue_id", issueIds);
    requireReference(row, "category_id", categoryIds);
    if (!optionalUuid(row, "issue_id") || !optionalUuid(row, "category_id")) scopeError();
    const issue = referencedRow(row, "issue_id", issuesById);
    const category = referencedRow(row, "category_id", categoriesById);
    if (!issue || !category || projectOf(issue) !== projectOf(category)) scopeError();
  }
  for (const row of notificationRows) {
    requireReference(row, "issue_id", issueIds);
    requireReference(row, "comment_id", commentIds);
  }
  for (const row of document.statistics) requireReference(row, "issue_id", issueIds);

  const existingProjects = await existingById(
    service,
    "projects",
    [...projectIds],
    "id, owner_id",
  );
  // A membership alone is not a write right (MIN-1106): a reader may not add
  // issues, files or comments, and only the owner manages routines. The role
  // is read the same way the REST routes read it.
  const accessByProject = new Map<string, ProjectAccess | null>();
  for (const projectId of projectIds) {
    const project = existingProjects.get(projectId);
    if (!project || stringValue(project, "owner_id") === userId) continue;
    accessByProject.set(projectId, await getProjectAccess(userId, projectId));
  }
  const memberProjectIds = new Set(
    [...accessByProject].flatMap(([projectId, access]) => access ? [projectId] : []),
  );

  for (const projectId of projectIds) {
    const project = existingProjects.get(projectId);
    if (ownedProjectIds.has(projectId)) {
      if (project && stringValue(project, "owner_id") !== userId) scopeError();
      continue;
    }
    if (!project) scopeError();
    if (stringValue(project, "owner_id") !== userId && !memberProjectIds.has(projectId)) {
      scopeError();
    }
  }

  const ownsProject = (projectId: string) =>
    ownedProjectIds.has(projectId) ||
    stringValue(existingProjects.get(projectId) ?? {}, "owner_id") === userId;
  const sameProject = (existing: TransferRow, source: TransferRow) =>
    stringValue(existing, "project_id") === stringValue(source, "project_id");

  const access = (projectId: string) => accessByProject.get(projectId) ?? null;
  const canWrite = (projectId: string) => ownsProject(projectId) || !!access(projectId)?.canWrite;
  const canComment = (projectId: string) =>
    ownsProject(projectId) || !!access(projectId)?.canComment;

  for (const row of [
    ...document.objectives,
    ...(document.categories ?? []),
    ...document.pages,
    ...(document.agent_routines ?? []),
  ]) {
    if (!ownsProject(requiredUuid(row, "project_id"))) scopeError();
  }
  for (const row of document.issues) {
    const projectId = requiredUuid(row, "project_id");
    if (!canWrite(projectId)) scopeError();
    if (!ownsProject(projectId) && sourceUserId !== stringValue(row, "created_by")) scopeError();
  }
  for (const row of [...document.attachments, ...document.page_files]) {
    if (!canWrite(requiredUuid(row, "project_id"))) scopeError();
  }
  for (const row of document.comments) {
    const issue = referencedRow(row, "issue_id", issuesById);
    if (!issue || !canComment(projectOf(issue))) scopeError();
  }

  await Promise.all([
    validateExistingIds(service, "objectives", document.objectives, "id, project_id", sameProject),
    validateExistingIds(service, "categories", document.categories ?? [], "id, project_id", sameProject),
    validateExistingIds(service, "pages", document.pages, "id, project_id", sameProject),
    validateExistingIds(service, "issues", document.issues, "id, project_id, created_by", (row, source) => {
      const projectId = requiredUuid(source, "project_id");
      return sameProject(row, source) &&
        (ownsProject(projectId) || stringValue(row, "created_by") === userId);
    }),
    validateExistingIds(service, "comments", document.comments, "id, issue_id, author_id", (row, source) =>
      stringValue(row, "issue_id") === stringValue(source, "issue_id") &&
      stringValue(row, "author_id") === userId,
    ),
    validateExistingIds(service, "attachments", document.attachments, "id, project_id, created_by", (row, source) =>
      sameProject(row, source) && stringValue(row, "created_by") === userId,
    ),
    validateExistingIds(service, "page_files", document.page_files, "id, project_id, created_by", (row, source) =>
      sameProject(row, source) && stringValue(row, "created_by") === userId,
    ),
    validateExistingIds(service, "cycles", document.cycles, "id, user_id", (row) =>
      stringValue(row, "user_id") === userId,
    ),
    validateExistingIds(service, "views", document.views, "id, user_id", (row) =>
      stringValue(row, "user_id") === userId,
    ),
    validateExistingIds(service, "agent_routines", document.agent_routines ?? [],
      "id, project_id, owner_id", (row, source) =>
        sameProject(row, source) && stringValue(row, "owner_id") === userId,
    ),
    validateExistingIds(service, "conversations", document.assistant_conversations, "id, user_id", (row) =>
      stringValue(row, "user_id") === userId,
    ),
    validateExistingIds(service, "notifications", notificationRows, "id, user_id", (row) =>
      stringValue(row, "user_id") === userId,
    ),
  ]);

  const projectOwners = new Map<string, string>();
  for (const [projectId, project] of existingProjects) {
    const owner = stringValue(project, "owner_id");
    if (owner) projectOwners.set(projectId, owner);
  }
  return {
    existingProjectIds: new Set(existingProjects.keys()),
    memberProjectIds,
    ownedProjectIds: new Set([...projectIds].filter(ownsProject)),
    projectOwners,
  };
}

/** Decoded size of a base64 payload, without decoding it. */

function base64Bytes(value: unknown): number {
  if (typeof value !== "string") return 0;
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor(value.length * 3 / 4) - padding);
}

/**
 * The plan limits every other creation path checks (MIN-1106): new projects,
 * issues per project and stored bytes. Runs before any write, so a transfer
 * that does not fit changes nothing.
 */
export async function enforceAccountImportLimits(
  service: Service,
  document: AccountTransferDocument,
  userId: string,
  scope: AccountImportScope,
): Promise<void> {
  const newProjects = document.owned_projects.filter((row) => {
    const id = uuidValue(row, "id");
    return !id || scope.projectOwners.get(id) !== userId;
  }).length;
  await ensureProjectLimit(userId, newProjects);

  const existingIssues = await existingById(service, "issues",
    document.issues.map((row) => uuidValue(row, "id")).filter((id): id is string => id !== null),
    "id, project_id");
  const newIssues = new Map<string, number>();
  for (const row of document.issues) {
    const projectId = requiredUuid(row, "project_id");
    const existing = existingIssues.get(requiredUuid(row, "id"));
    if (existing && existing.project_id === projectId) continue;
    newIssues.set(projectId, (newIssues.get(projectId) ?? 0) + 1);
  }
  for (const [projectId, count] of newIssues) {
    await ensureIssueLimit(projectId, count, scope.projectOwners.get(projectId) ?? userId);
  }

  const bytesByProject = new Map<string, number>();
  for (const row of [...document.attachments, ...document.page_files]) {
    const bytes = base64Bytes(row.storage_base64);
    if (bytes === 0) continue;
    const projectId = requiredUuid(row, "project_id");
    bytesByProject.set(projectId, (bytesByProject.get(projectId) ?? 0) + bytes);
  }
  // The same margin as the upload route: an encrypted object is a little
  // larger than its content.
  const stored = (bytes: number) => Math.ceil(bytes * 1.4) + 4096;
  let newProjectBytes = 0;
  for (const [projectId, bytes] of bytesByProject) {
    if (!scope.projectOwners.has(projectId)) {
      newProjectBytes += bytes;
      continue;
    }
    if (!(await projectStorageAllowed(service, projectId, stored(bytes)))) {
      throw new AccountImportQuotaError();
    }
  }
  if (newProjectBytes > 0) {
    const quota = await service.rpc("account_storage_quota_allows", {
      p_user: userId, p_additional_bytes: stored(newProjectBytes),
    });
    if (quota.error || quota.data !== true) throw new AccountImportQuotaError();
  }
}
