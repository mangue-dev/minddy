import { normalizeAiInstructions, normalizeAiLanguage } from "@/lib/ai-instructions";
import { writeAiInstructions } from "@/lib/server/ai-instructions";
import { withRoutineEventsSuppressed } from "@/lib/server/supabase-fetch";
import { NumoMemoryError, createNumoMemory, listNumoMemories } from "@/lib/server/numo/memory-content";
import { normalizeNumoMemoryContent } from "@/lib/numo-memory";
import { remapRoutineTrigger, parseRoutineTrigger } from "@/lib/routine-triggers";
import { validateRoutineTrigger } from "@/lib/server/routine-trigger-validation";
import { nextRunAt } from "@/lib/routine-schedule";
import { importComment } from "./comment-store";
import { encodeObjective } from "./objective-store";
import { encodeCategory } from "./category-store";
import "server-only";
import { mergeImportedAccountMetadata } from "./account-metadata-import";
import { encodeIssue } from "@/lib/server/issue-store";

import { isKnownAgentProvider } from "@/lib/agent-providers";
import { isReasoningLevel } from "@/lib/agent-reasoning";
import { MINDDY_CLOUD_PROVIDER } from "@/lib/ai-surfaces";
import { isDecisionEngine } from "@/lib/decision-engine";
import { randomUUID } from "node:crypto";
import type { AccountTransferDocument, TransferRow } from "@/lib/account-transfer";
import { getServiceClient } from "@/lib/supabase-service";
import { getScratchpad, setScratchpad } from "@/lib/server/scratchpad";
import { MAX_SCRATCHPAD_LENGTH } from "@/lib/scratchpad";
import { appendStatEvents, type StatEventRow } from "@/lib/server/stat-events";
import { opaqueAttachmentPath, uploadPrivateAttachmentObject } from "@/lib/server/attachments";
import { getProjectAccess, type ProjectAccess } from "@/lib/server/project-access";
import { ensureIssueLimit, ensureProjectLimit } from "@/lib/server/entitlements";
import { projectStorageAllowed } from "@/lib/server/storage-quota";
import { storeProjectIcon } from "@/lib/server/project-icon";
import { encodeView } from "@/lib/server/view-content";
import { encodePage } from "@/lib/server/page-content";
import { isDatabaseSchema, type DatabaseValues } from "@/lib/page-databases";
import { encodeRoutine } from "@/lib/server/routine-content";
import { decodeProject, encodeProject } from "@/lib/server/project-content";
import { parseSmartAssignFromStatus, smartAssignFromStatusOf } from "@/lib/smart-assign-config";
import { encodeAttachmentValue, shouldEncryptAttachmentMetadata } from
  "@/lib/server/attachment-content";

type Service = ReturnType<typeof getServiceClient>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface AccountImportResult {
  projects: number;
  issues: number;
  pages: number;
  objectives: number;
  comments: number;
  attachments: number;
  personalData: number;
  membershipsRestored: number;
  remappedIds: number;
  skippedMemberships: number;
  warnings: string[];
}

export class AccountImportScopeError extends Error {
  constructor() {
    super("Transfer data is not owned by the importing account");
    this.name = "AccountImportScopeError";
  }
}

/** The transfer would not fit the account's storage quota. */
export class AccountImportQuotaError extends Error {
  constructor() {
    super("The transfer does not fit the storage quota");
    this.name = "AccountImportQuotaError";
  }
}

interface AccountImportScope {
  existingProjectIds: Set<string>;
  memberProjectIds: Set<string>;
  /** Existing projects the importer owns, plus the ones the import creates. */
  ownedProjectIds: Set<string>;
  /** Existing project id → owner id. */
  projectOwners: Map<string, string>;
}

function stringValue(row: TransferRow, key: string): string | null {
  const value = row[key];
  return typeof value === "string" && value ? value : null;
}

function uuidValue(row: TransferRow, key: string): string | null {
  const value = stringValue(row, key);
  return value && UUID_RE.test(value) ? value : null;
}

function mapId(value: unknown, ids: Map<string, string>): string | null {
  return typeof value === "string" ? ids.get(value) ?? null : null;
}

function remapUser(value: unknown, sourceUserId: string, targetUserId: string): string | null {
  if (typeof value !== "string") return null;
  return value === sourceUserId ? targetUserId : null;
}

function scopeError(): never {
  throw new AccountImportScopeError();
}

function requiredUuid(row: TransferRow, key: string): string {
  return uuidValue(row, key) ?? scopeError();
}

function optionalUuid(row: TransferRow, key: string): string | null {
  if (row[key] === undefined || row[key] === null) return null;
  return uuidValue(row, key) ?? scopeError();
}

function uniqueIds(rows: TransferRow[], key = "id"): Set<string> {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = requiredUuid(row, key);
    if (ids.has(id)) scopeError();
    ids.add(id);
  }
  return ids;
}

function requireReference(row: TransferRow, key: string, ids: Set<string>): void {
  const id = optionalUuid(row, key);
  if (id && !ids.has(id)) scopeError();
}

async function existingById(
  service: Service,
  table: string,
  ids: string[],
  columns = "id",
): Promise<Map<string, TransferRow>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await service.from(table).select(columns).in("id", ids);
  if (error) throw new Error(`${table}: ${error.message}`);
  return new Map(
    ((data ?? []) as unknown as TransferRow[]).flatMap((row) => {
      const id = stringValue(row, "id");
      return id ? [[id, row] as const] : [];
    }),
  );
}

async function validateExistingIds(
  service: Service,
  table: string,
  rows: TransferRow[],
  columns: string,
  validate: (existing: TransferRow, source: TransferRow) => boolean,
): Promise<void> {
  const byId = new Map(rows.map((row) => [requiredUuid(row, "id"), row]));
  const existing = await existingById(service, table, [...byId.keys()], columns);
  for (const [id, existingRow] of existing) {
    const source = byId.get(id);
    if (!source || !validate(existingRow, source)) scopeError();
  }
}

/**
 * Older exports may hold notifications about a retired code-agent conversation
 * (MIN-721). Their target no longer exists, so they are neither validated nor
 * imported.
 */
function importableNotifications(document: AccountTransferDocument): TransferRow[] {
  return document.notifications.filter((row) => row.agent_conversation_id == null);
}

/**
 * Validate the complete transfer graph before the service-role client mutates anything.
 * Imported IDs may target only rows already owned by this account, while project
 * references outside the archive must already be accessible to the account.
 */
async function validateAccountImportScope(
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
async function enforceAccountImportLimits(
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

async function upsertRows(
  service: Service,
  table: string,
  rows: TransferRow[],
  onConflict = "id",
): Promise<void> {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await service
      .from(table)
      .upsert(rows.slice(i, i + 200), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

/** Move a project's issue counter past its highest number. */
async function advanceIssueSequence(service: Service, projectId: string): Promise<void> {
  const [{ data: top, error: topError }, { data: project, error: projectError }] = await Promise.all([
    service.from("issues").select("number").eq("project_id", projectId)
      .order("number", { ascending: false }).limit(1).maybeSingle(),
    service.from("projects").select("issue_seq").eq("id", projectId).maybeSingle(),
  ]);
  if (topError || projectError) throw new Error("Unable to read the issue counter");
  const gap = Number(top?.number ?? 0) - Number(project?.issue_seq ?? 0);
  if (gap <= 0) return;
  const { error } = await service.rpc("next_issue_numbers", { p_project_id: projectId, p_count: gap });
  if (error) throw new Error("Unable to advance the issue counter");
}

function pick(row: TransferRow, keys: string[]): TransferRow {
  return Object.fromEntries(
    keys.filter((key) => row[key] !== undefined).map((key) => [key, row[key]]),
  );
}

async function freeProjectKey(
  service: Service,
  sourceKey: string,
  ownerId: string,
  used: Set<string>,
): Promise<string> {
  const candidate = sourceKey.trim().toUpperCase();
  if (!used.has(candidate)) {
    const { data } = await service
      .from("projects")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("key", candidate)
      .maybeSingle();
    if (!data) {
      used.add(candidate);
      return candidate;
    }
  }

  for (let i = 1; i < 1000; i += 1) {
    const suffix = String(i);
    const fallback = `IMP${suffix}`.slice(0, 5);
    if (used.has(fallback)) continue;
    const { data } = await service
      .from("projects")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("key", fallback)
      .maybeSingle();
    if (!data) {
      used.add(fallback);
      return fallback;
    }
  }
  throw new Error("Could not allocate a project key for the imported project");
}

async function importProjects(
  service: Service,
  document: AccountTransferDocument,
  userId: string,
  warnings: string[],
): Promise<{ projectIds: Map<string, string>; remapped: number }> {
  const sourceIds = document.owned_projects
    .map((row) => uuidValue(row, "id"))
    .filter((id): id is string => id !== null);
  const existing = await existingById(service, "projects", sourceIds, "*");
  // A project the archive updates in place keeps its key: leaving its own key
  // in the used set would rename it (MIN-42 becoming IMP1-42).
  const usedKeys = new Set<string>();
  const { data: owned } = await service.from("projects").select("id, key").eq("owner_id", userId);
  for (const row of (owned ?? []) as TransferRow[]) {
    const key = stringValue(row, "key");
    const id = stringValue(row, "id");
    if (key && !(id && existing.has(id))) usedKeys.add(key.toUpperCase());
  }

  const projectIds = new Map<string, string>();
  let remapped = 0;
  const rows: TransferRow[] = [];
  for (const source of document.owned_projects) {
    const sourceId = uuidValue(source, "id");
    const sourceKey = stringValue(source, "key");
    const existingRow = sourceId ? existing.get(sourceId) : undefined;
    const targetId =
      sourceId && (!existingRow || stringValue(existingRow, "owner_id") === userId)
        ? sourceId
        : randomUUID();
    if (sourceId && targetId !== sourceId) {
      remapped += 1;
      warnings.push(`Project ${sourceKey ?? sourceId} received a new ID because the original is already in use.`);
    }
    if (sourceId) projectIds.set(sourceId, targetId);
    const old = existingRow && existingRow.owner_id === userId
      ? await decodeProject(existingRow) : null;
    const candidate = {
      ...old,
      ...pick(source, [
        "name",
        "color",
        "created_at",
        "updated_at",
        "deleted_at",
        "smart_assign_enabled",
        "smart_assign_rules",
        "auto_assign_enabled",
        "feedback_review_enabled",
        "feedback_review_skip_over_budget",
        "automations_enabled",
        "automations",
        "feedback_translate_enabled",
        "feedback_team_language",
        "feedback_no_translate_languages",
        "orb_seed",
      ]),
      icon_url: null,
      id: targetId,
      owner_id: userId,
      key: old?.key && typeof old.key === "string" && !usedKeys.has(old.key.toUpperCase())
        ? (usedKeys.add(old.key.toUpperCase()), old.key)
        : await freeProjectKey(service, sourceKey ?? `IMP${rows.length + 1}`, userId, usedKeys),
      name: source.name ?? old?.name,
      automations: source.automations ?? old?.automations ?? [],
      smart_assign_rules: source.smart_assign_rules ?? old?.smart_assign_rules ?? {},
      // An archive written before the setting existed, or one that was edited,
      // keeps the project's current start status (MIN-957).
      smart_assign_from_status:
        parseSmartAssignFromStatus(source.smart_assign_from_status) ??
        smartAssignFromStatusOf(old),
      // An archive written before the setting existed keeps the project's
      // current working language (MIN-988).
      ai_language: "ai_language" in source
        ? normalizeAiLanguage(source.ai_language)
        : normalizeAiLanguage(old?.ai_language),
      encryption_version: existingRow?.encryption_version ?? 0,
    };
    rows.push(await encodeProject(candidate, { service }));
  }
  await upsertRows(service, "projects", rows);
  // The owner's instructions to Smart Fill and Smart Assign (MIN-988) live in
  // their own sealed row. An archive without them leaves the current ones.
  for (const source of document.owned_projects) {
    const sourceId = uuidValue(source, "id");
    const targetId = sourceId ? projectIds.get(sourceId) : null;
    if (!targetId || !("ai_instructions" in source)) continue;
    await writeAiInstructions(service, targetId, userId, normalizeAiInstructions(source.ai_instructions));
  }
  for (const source of document.owned_projects) {
    const sourceId = uuidValue(source, "id");
    const targetId = sourceId ? projectIds.get(sourceId) : null;
    const bytes = source.project_icon_base64;
    if (!targetId || typeof bytes !== "string") continue;
    const mime = typeof source.project_icon_mime_type === "string"
      ? source.project_icon_mime_type
      : "image/webp";
    await storeProjectIcon(targetId, Buffer.from(bytes, "base64"), mime,
      mime.includes("png") ? "png" : mime.includes("jpeg") ? "jpg" : "webp");
  }
  return { projectIds, remapped };
}

function addExistingProjectIds(
  existingProjectIds: Set<string>,
  projectIds: Map<string, string>,
): void {
  for (const id of existingProjectIds) {
    if (!projectIds.has(id)) projectIds.set(id, id);
  }
}

async function importSimpleEntity(
  service: Service,
  table: string,
  rows: TransferRow[],
  sourceUserId: string,
  userId: string,
  projectIds: Map<string, string>,
  idMap: Map<string, string>,
  columns: string[],
): Promise<number> {
  const sourceIds = rows.map((row) => uuidValue(row, "id")).filter((id): id is string => id !== null);
  const existing = await existingById(service, table, sourceIds);
  const out: TransferRow[] = [];
  for (const source of rows) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
    if (source.project_id !== undefined && !projectId) continue;
    if (!sourceId) continue;
    const targetId = existing.has(sourceId) ? sourceId : sourceId;
    idMap.set(sourceId, targetId);
    const row = pick(source, columns);
    row.id = targetId;
    if (row.project_id !== undefined) row.project_id = projectId;
    for (const key of ["created_by", "updated_by", "deleted_by", "author_id", "lead_user_id"]) {
      if (row[key] !== undefined) row[key] = remapUser(row[key], sourceUserId, userId);
    }
    out.push(row);
  }
  if (table === "objectives") {
    for (const input of out) {
      const { data: previous, error: readError } = await service.from("objectives").select("*")
        .eq("id", input.id).maybeSingle();
      if (readError || previous && previous.project_id !== input.project_id) {
        throw new Error("Unable to inspect imported objective");
      }
      const stored = await encodeObjective({ ...input, description: input.description ?? null },
        Number(previous?.encryption_version ?? 0));
      const write = previous
        ? service.from("objectives").update(stored).eq("id", input.id)
          .eq("project_id", input.project_id).eq("encryption_revision", previous.encryption_revision)
        : service.from("objectives").insert(stored);
      const { data, error } = await write.select("id");
      if (error || data?.length !== 1) throw new Error("Unable to import objective");
    }
  } else if (table === "categories") {
    for (const input of out) {
      const { data: previous, error: readError } = await service.from("categories").select("*")
        .eq("id", input.id).maybeSingle();
      if (readError || previous && previous.project_id !== input.project_id) {
        throw new Error("Unable to inspect imported category");
      }
      const stored = await encodeCategory(input, Number(previous?.encryption_version ?? 0));
      const write = previous
        ? service.from("categories").update(stored).eq("id", input.id)
          .eq("project_id", input.project_id).eq("encryption_revision", previous.encryption_revision)
        : service.from("categories").insert(stored);
      const { data, error } = await write.select("id");
      if (error || data?.length !== 1) throw new Error("Unable to import category");
    }
  } else await upsertRows(service, table, out);
  return out.length;
}

async function importAccountTransferCore(
  document: AccountTransferDocument,
  userId: string,
): Promise<AccountImportResult> {
  const service = getServiceClient();
  const scope = await validateAccountImportScope(service, document, userId);
  await enforceAccountImportLimits(service, document, userId, scope);
  const sourceUserId = stringValue(document.account, "id") ?? "";
  const warnings: string[] = [];
  const result: AccountImportResult = {
    projects: 0,
    issues: 0,
    pages: 0,
    objectives: 0,
    comments: 0,
    attachments: 0,
    personalData: 0,
    membershipsRestored: 0,
    remappedIds: 0,
    skippedMemberships: 0,
    warnings,
  };

  const projects = await importProjects(service, document, userId, warnings);
  result.projects = document.owned_projects.length;
  result.remappedIds += projects.remapped;
  addExistingProjectIds(scope.existingProjectIds, projects.projectIds);

  const objectiveIds = new Map<string, string>();
  result.objectives = await importSimpleEntity(
    service,
    "objectives",
    document.objectives,
    sourceUserId,
    userId,
    projects.projectIds,
    objectiveIds,
    ["id", "project_id", "name", "description", "status", "lead_user_id", "target_date", "color", "created_at", "updated_at", "deleted_at", "deleted_by"],
  );

  const categoryIds = new Map<string, string>();
  const categories = document.categories ?? [];
  result.personalData += await importSimpleEntity(
    service,
    "categories",
    categories,
    sourceUserId,
    userId,
    projects.projectIds,
    categoryIds,
    ["id", "project_id", "name", "color", "position", "created_at"],
  );

  const cycleIds = new Map<string, string>();
  if (document.cycles.length) {
    const cycleRows: TransferRow[] = [];
    for (const row of document.cycles) {
      const id = uuidValue(row, "id");
      if (!id) continue;
      cycleIds.set(id, id);
      cycleRows.push({ ...pick(row, ["id", "start_date", "end_date", "intensity", "target_points", "completed_points", "filled_at", "created_at", "updated_at"]), id, user_id: userId });
    }
    await upsertRows(service, "cycles", cycleRows);
    result.personalData += cycleRows.length;
  }

  const issueIds = new Map<string, string>();
  const issueRows: TransferRow[] = [];
  const existingIssues = await existingById(
    service,
    "issues",
    document.issues.map((row) => uuidValue(row, "id")).filter((id): id is string => id !== null),
    "id, project_id, number",
  );
  for (const source of document.issues) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projects.projectIds);
    if (!sourceId || !projectId) continue;
    const existing = existingIssues.get(sourceId);
    const targetId = existing && existing.project_id === projectId ? sourceId : randomUUID();
    if (targetId !== sourceId) {
      result.remappedIds += 1;
      warnings.push(`Issue ${sourceId} received a new ID because the original is already in use.`);
    }
    issueIds.set(sourceId, targetId);
  }
  // In a project the importer does not own, the archive may not choose issue
  // numbers, dates or a forge origin (MIN-1106): an existing issue keeps its
  // number, a new one takes the next free number, and the server-owned fields
  // are left out.
  const ownedTargets = new Set([...scope.ownedProjectIds]
    .map((id) => projects.projectIds.get(id) ?? id));
  const newIssueCounts = new Map<string, number>();
  for (const source of document.issues) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projects.projectIds);
    if (!sourceId || !projectId || ownedTargets.has(projectId)) continue;
    const targetId = issueIds.get(sourceId);
    if (targetId && existingIssues.get(targetId)?.project_id === projectId) continue;
    newIssueCounts.set(projectId, (newIssueCounts.get(projectId) ?? 0) + 1);
  }
  const nextNumber = new Map<string, number>();
  for (const [projectId, count] of newIssueCounts) {
    const { data, error } = await service.rpc("next_issue_numbers", {
      p_project_id: projectId, p_count: count,
    });
    if (error || typeof data !== "number") throw new Error("Unable to number imported issues");
    nextNumber.set(projectId, data);
  }
  const importedAt = new Date().toISOString();
  for (const source of document.issues) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projects.projectIds);
    if (!sourceId || !projectId) continue;
    const targetId = issueIds.get(sourceId);
    if (!targetId) continue;
    const owned = ownedTargets.has(projectId);
    const row: TransferRow = {
      ...pick(source, ["number", "title", "description", "plan", "status", "priority", "effort", "due_date", "position", "created_at", "updated_at", "completed_at", "deleted_at", "recurrence", "recurrence_interval", "automation_override",
        ...(owned ? ["remote_provider", "remote_repo_id", "remote_number", "remote_url"] : [])]),
      id: targetId,
      project_id: projectId,
      created_by: remapUser(source.created_by, sourceUserId, userId),
      assignee_id: remapUser(source.assignee_id, sourceUserId, userId),
      objective_id: mapId(source.objective_id, objectiveIds),
      parent_id: mapId(source.parent_id, issueIds),
      cycle_id: mapId(source.cycle_id, cycleIds),
    };
    if (owned && typeof row.remote_url === "string" && !/^https:\/\//i.test(row.remote_url)) {
      row.remote_url = null;
    }
    if (!owned) {
      const existing = existingIssues.get(targetId);
      if (existing && existing.project_id === projectId) {
        row.number = existing.number;
      } else {
        const number = nextNumber.get(projectId) ?? 0;
        nextNumber.set(projectId, number + 1);
        row.number = number;
        row.created_at = importedAt;
      }
      row.updated_at = importedAt;
    }
    issueRows.push(row);
  }
  await upsertRows(service, "issues", await Promise.all(issueRows.map((row) => encodeIssue(row))));
  result.issues = issueRows.length;
  // An owned project keeps the archive's numbers; its counter moves past them
  // so the next issue created there does not collide.
  for (const projectId of new Set(issueRows.map((row) => String(row.project_id)))) {
    if (ownedTargets.has(projectId)) await advanceIssueSequence(service, projectId);
  }

  const issueCategoryRows = (document.issue_categories ?? []).flatMap((row) => {
    const issueId = mapId(row.issue_id, issueIds);
    const categoryId = mapId(row.category_id, categoryIds);
    return issueId && categoryId ? [{ issue_id: issueId, category_id: categoryId }] : [];
  });
  await upsertRows(service, "issue_categories", issueCategoryRows, "issue_id,category_id");

  const pageIds = new Map<string, string>();
  const pageSourceIds = document.pages.map((row) => uuidValue(row, "id")).filter((id): id is string => id !== null);
  const existingPages = await existingById(service, "pages", pageSourceIds, "id, project_id");
  for (const source of document.pages) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projects.projectIds);
    if (!sourceId || !projectId) continue;
    const existing = existingPages.get(sourceId);
    const targetId = existing && existing.project_id === projectId ? sourceId : randomUUID();
    if (targetId !== sourceId) result.remappedIds += 1;
    pageIds.set(sourceId, targetId);
  }
  const pageRows = document.pages.flatMap((source) => {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projects.projectIds);
    const targetId = sourceId ? pageIds.get(sourceId) : null;
    if (!sourceId || !projectId || !targetId) return [];
    return [{
      ...pick(source, ["title", "icon", "content", "position", "favorite", "version", "database_revision", "created_at", "updated_at", "deleted_at", "deleted_by"]),
      icon: source.icon ?? null, database_schema: source.database_schema == null ? null : isDatabaseSchema(source.database_schema) ? source.database_schema : scopeError(),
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
    }
  }
  await upsertRows(service, "pages", await Promise.all(pageRows.map(row => encodePage(row, { service }))));
  result.pages = pageRows.length;

  const pageFiles: TransferRow[] = document.page_files.flatMap((source) => {
    const projectId = mapId(source.project_id, projects.projectIds);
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
  const protectAttachmentMetadata = await shouldEncryptAttachmentMetadata(service);
  if (protectAttachmentMetadata) {
    for (const row of pageFiles) {
      row.file_name = await encodeAttachmentValue("page_files",
        String(row.project_id), String(row.id), "file_name", String(row.file_name));
    }
  }
  await upsertRows(service, "page_files", pageFiles);
  result.attachments += pageFiles.length;

  const commentIds = new Map<string, string>();
  for (const source of document.comments) {
    const id = uuidValue(source, "id");
    if (id) commentIds.set(id, id);
  }
  // Whether Numo or an MCP agent wrote a comment is recorded by the server
  // that received it; an archive may not claim it (MIN-1106). Dates are kept
  // only in the importer's own projects.
  const issueProject = new Map(issueRows.map((row) => [String(row.id), String(row.project_id)]));
  const comments = document.comments.flatMap((source) => {
    const issueId = mapId(source.issue_id, issueIds);
    const id = uuidValue(source, "id");
    if (!id || !issueId) return [];
    const owned = ownedTargets.has(issueProject.get(issueId) ?? "");
    return [{
      ...pick(source, ["id", "body", ...(owned ? ["created_at", "updated_at"] : [])]),
      id,
      issue_id: issueId,
      author_id: userId,
      parent_id: mapId(source.parent_id, commentIds),
    }];
  });
  for (const comment of comments) await importComment(service, comment);
  result.comments = comments.length;

  const attachments: TransferRow[] = document.attachments.flatMap((source) => {
    const projectId = mapId(source.project_id, projects.projectIds);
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
  result.attachments = attachments.length;

  const isModelId = (value: unknown) => value === null || typeof value === "string" && /^[\w./:@-]{1,200}$/.test(value);
  // Exports made before the account chose a reasoning level, or before the
  // task tiers (MIN-1097), carry none.
  const isLevel = (value: unknown) => value === undefined || value === null || isReasoningLevel(value);
  for (const preference of document.numo_preferences ?? []) {
    if (typeof preference.provider !== "string" || !isKnownAgentProvider(preference.provider) ||
      !isModelId(preference.model) || !isLevel(preference.reasoning_level) ||
      !(preference.light_model === undefined || isModelId(preference.light_model)) ||
      !(preference.complex_model === undefined || isModelId(preference.complex_model)) ||
      !isLevel(preference.light_reasoning_level) || !isLevel(preference.complex_reasoning_level)) {
      throw new Error("Invalid imported Numo preference");
    }
    // An export from before the tiers held one choice for every tier.
    const tiered = preference.light_model !== undefined || preference.complex_model !== undefined;
    const reasoningLevel = preference.reasoning_level ?? null;
    const { error } = await service.from("user_numo_preferences").upsert({
      user_id: userId, provider: preference.provider, model: preference.model,
      reasoning_level: reasoningLevel,
      light_model: tiered ? preference.light_model ?? null : preference.model,
      light_reasoning_level: tiered ? preference.light_reasoning_level ?? null : reasoningLevel,
      complex_model: tiered ? preference.complex_model ?? null : preference.model,
      complex_reasoning_level: tiered ? preference.complex_reasoning_level ?? null : reasoningLevel,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,provider" });
    if (error) throw new Error("Could not import Numo preferences");
    result.personalData += 1;
  }
  // Decision settings (MIN-980). A provider names a credential by provider,
  // so it applies once the same provider is connected on this account.
  for (const preference of (document.decision_preferences ?? []).slice(0, 1)) {
    const engine = preference.engine ?? null;
    const modelEngine = preference.model_engine ?? null;
    const provider = preference.provider ?? null;
    const model = preference.model ?? null;
    if (!(engine === null || isDecisionEngine(engine)) ||
      !(modelEngine === null || isDecisionEngine(modelEngine)) ||
      !(provider === null || provider === MINDDY_CLOUD_PROVIDER ||
        (typeof provider === "string" && isKnownAgentProvider(provider))) ||
      !(model === null || typeof model === "string" && /^[\w./:@-]{1,200}$/.test(model)) ||
      (model === null) !== (modelEngine === null)) {
      throw new Error("Invalid imported decision preference");
    }
    const { error } = await service.from("user_ai_decision_preferences").upsert({
      user_id: userId, engine, provider, model, model_engine: modelEngine,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) throw new Error("Could not import decision preferences");
    result.personalData += 1;
  }
  // Numo's memory (MIN-915): a project memory follows its imported project;
  // one whose project is not part of the import is skipped. The account's
  // limit still applies, so the import stops adding at it.
  // A memory already kept with the same text and scope is not added again,
  // so importing the same file twice changes nothing.
  let memoryWarning = false;
  const memories = document.numo_memories ?? [];
  const keptMemories = new Set(memories.length
    ? (await listNumoMemories(service, userId)).map((memory) =>
        `${memory.project_id ?? ""}\n${memory.content}`)
    : []);
  for (const memory of memories) {
    const sourceProjectId = uuidValue(memory, "project_id");
    const projectId = sourceProjectId ? projects.projectIds.get(sourceProjectId) ?? null : null;
    if (sourceProjectId && !projectId) continue;
    const content = normalizeNumoMemoryContent(memory.content);
    if (content && keptMemories.has(`${projectId ?? ""}\n${content}`)) continue;
    try {
      await createNumoMemory(service, userId, { content: memory.content, projectId });
      if (content) keptMemories.add(`${projectId ?? ""}\n${content}`);
      result.personalData += 1;
    } catch (error) {
      if (!(error instanceof NumoMemoryError) || error.code === "database") {
        throw new Error("Could not import Numo's memory");
      }
      if (!memoryWarning) {
        warnings.push(error.code === "limit_reached"
          ? "Some of Numo's memories were not imported: the account already keeps the maximum."
          : "Some of Numo's memories were invalid and were not imported.");
        memoryWarning = true;
      }
      if (error.code === "limit_reached") break;
    }
  }
  if (document.scratchpad) {
    if (typeof document.scratchpad.content !== "string") throw new Error("Invalid imported scratchpad content");
    if (document.scratchpad.content.length > MAX_SCRATCHPAD_LENGTH) throw new Error("Imported scratchpad exceeds the content limit");
    const previous = await getScratchpad(service, userId);
    const saved = await setScratchpad(service, userId, document.scratchpad.content, previous.rev, { recordCompletions: false });
    if (saved.conflicted) throw new Error("Scratchpad changed during import; retry after reviewing the current note");
    result.personalData += 1;
  }
  await upsertRows(
    service,
    "views",
    (await Promise.all(document.views.map(async (source) => {
      const id = uuidValue(source, "id");
      if (!id) return null;
      const projectId = mapId(source.project_id, projects.projectIds);
      if (source.project_id !== undefined && !projectId) return null;
      return encodeView({ ...pick(source, ["id", "name", "filters", "sort", "display", "position", "created_at", "updated_at", "kind"]),
        id, project_id: projectId, user_id: userId }, { service });
    }))).filter((row): row is Record<string, unknown> => row !== null),
  );

  await upsertRows(service, "agent_routines",
    (await Promise.all((document.agent_routines ?? []).map(async (source) => {
      const id = uuidValue(source, "id");
      const projectId = mapId(source.project_id, projects.projectIds);
      if (!id || !projectId) return null;
      let trigger = parseRoutineTrigger(source.trigger);
      let validTrigger = true;
      try {
        const databaseId = trigger.type === "database" ? pageIds.get(trigger.databaseId) : undefined;
        trigger = remapRoutineTrigger(source.trigger, { pages: pageIds, issues: issueIds, categories: categoryIds, sourceUserId, targetUserId: userId, databaseSchema: trigger.type === "database" ? pageRows.find(page => page.id === databaseId)?.database_schema ?? undefined : undefined });
        await validateRoutineTrigger(trigger, projectId, userId);
      } catch {
        validTrigger = false;
        warnings.push("A routine contains unavailable trigger references and was imported paused. Review its trigger filters before enabling it.");
      }
      let nextRun: string | null = null;
      if (trigger.type === "schedule" && validTrigger && source.enabled) {
        try { nextRun = nextRunAt({ frequency: source.frequency as "daily" | "weekly" | "monthly", hour: source.hour as number, minute: source.minute as number, weekdays: source.weekdays as number[], daysOfMonth: source.days_of_month as number[], timezone: source.timezone as string }, new Date()).toISOString(); }
        catch { validTrigger = false; warnings.push("A routine has an invalid calendar schedule and was imported paused."); }
      }
      return encodeRoutine({ ...pick(source, ["title", "prompt",
        "prompt_mentions", "base_branch", "max_spend_percent",
        "frequency", "hour", "minute", "weekdays", "days_of_month",
        "timezone", "enabled", "next_run_at", "last_run_at",
        "last_error", "created_at", "updated_at", "deleted_at"]),
        trigger, trigger_type: trigger.type, trigger_activated_at: new Date().toISOString(),
        enabled: validTrigger && source.enabled === true, next_run_at: nextRun,
        deleted_by: remapUser(source.deleted_by, sourceUserId, userId),
        id, project_id: projectId, owner_id: userId },
        { service });
    }))).filter((row): row is Record<string, unknown> => row !== null));

  const conversationIds = new Map<string, string>();
  const { encodeConversationTitle, shouldProtectConversationTitle } = await import(
    "@/lib/server/numo/conversation-title-content"
  );
  const { encodeNumoUserMessage, shouldProtectNumoUserMessages } = await import(
    "@/lib/server/numo/user-message-content"
  );
  const { encodeNumoFinalMessage, shouldProtectNumoFinalContent } = await import(
    "@/lib/server/numo/final-content"
  );
  const { encodeNumoToolMessage, shouldProtectNumoToolContent } = await import(
    "@/lib/server/numo/tool-content"
  );
  const protectConversationTitles = await shouldProtectConversationTitle(service);
  const protectUserMessages = await shouldProtectNumoUserMessages(service);
  const protectFinalMessages = await shouldProtectNumoFinalContent(service);
  const protectToolMessages = await shouldProtectNumoToolContent(service);
  const conversations = (await Promise.all(document.assistant_conversations.map(async (source) => {
    const id = uuidValue(source, "id");
    if (!id) return null;
    conversationIds.set(id, id);
    const title = typeof source.title === "string" ? source.title : null;
    return {
      id,
      project_id: mapId(source.project_id, projects.projectIds),
      user_id: userId,
      title: protectConversationTitles
        ? await encodeConversationTitle(userId, id, title) : title,
      created_at: source.created_at,
      updated_at: source.updated_at,
    };
  }))).filter((row): row is NonNullable<typeof row> => row !== null);
  await upsertRows(service, "conversations", conversations);
  for (const conversation of document.assistant_conversations) {
    const conversationId = uuidValue(conversation, "id");
    const messages = Array.isArray(conversation.messages)
      ? await Promise.all((conversation.messages as unknown[]).flatMap((message) => {
          if (!message || typeof message !== "object") return [];
          const row = message as TransferRow;
          return conversationId
            ? [{ ...pick(row, ["role", "content", "context", "metadata",
              "tool_calls", "tool_call_id", "tool_name", "created_at"]),
              conversation_id: conversationId }]
            : [];
        }).map(async (row: TransferRow & { conversation_id: string }) => {
          if (row.role === "assistant" &&
              Array.isArray(row.tool_calls) && row.tool_calls.length &&
              protectToolMessages) {
            const id = randomUUID();
            const stored = await encodeNumoToolMessage(userId, id, {
              role: "assistant", content: typeof row.content === "string"
                ? row.content : null,
              tool_calls: row.tool_calls,
              context: row.context ?? null, metadata: row.metadata ?? {},
            });
            return { ...row, ...stored };
          }
          if (row.role === "assistant" && protectFinalMessages) {
            const id = randomUUID();
            const stored = await encodeNumoFinalMessage(userId, id, {
              content: typeof row.content === "string" ? row.content : null,
              context: row.context ?? null, metadata: row.metadata ?? {},
              tool_call_id: typeof row.tool_call_id === "string"
                ? row.tool_call_id : null,
              tool_name: typeof row.tool_name === "string" ? row.tool_name : null,
            });
            return { ...row, ...stored };
          }
          if (row.role === "tool" && protectToolMessages) {
            const id = randomUUID();
            const stored = await encodeNumoToolMessage(userId, id, {
              role: "tool", content: typeof row.content === "string"
                ? row.content : null,
              tool_calls: null, context: row.context ?? null,
              metadata: row.metadata ?? {},
            });
            return { ...row, ...stored };
          }
          if (row.role !== "user" || !protectUserMessages) return row;
          const id = randomUUID();
          const stored = await encodeNumoUserMessage(userId, id, {
            content: typeof row.content === "string" ? row.content : null,
            context: row.context ?? null, metadata: row.metadata ?? {},
            tool_calls: row.tool_calls ?? null,
            tool_call_id: typeof row.tool_call_id === "string"
              ? row.tool_call_id : null,
            tool_name: typeof row.tool_name === "string" ? row.tool_name : null,
          });
          return { ...row, ...stored };
        }))
      : [];
    await upsertRows(service, "assistant_messages", messages);
  }
  result.personalData += conversations.length;

  const notifications = importableNotifications(document).flatMap((source) => {
    const id = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projects.projectIds);
    if (!id || (source.project_id !== undefined && !projectId)) return [];
    return [{
      ...pick(source, ["id", "type", "read_at", "created_at"]),
      id,
      user_id: userId,
      project_id: projectId,
      issue_id: mapId(source.issue_id, issueIds),
      comment_id: mapId(source.comment_id, new Map()),
    }];
  });
  await upsertRows(service, "notifications", notifications);
  await appendStatEvents(service, document.statistics.map((source): StatEventRow => {
    if (source.kind !== "issue_created" && source.kind !== "issue_completed" && source.kind !== "scratchpad_task_completed") {
      throw new Error("Invalid statistics event kind");
    }
    if (typeof source.occurred_at !== "string" || !Number.isFinite(Date.parse(source.occurred_at))) {
      throw new Error("Invalid statistics event date");
    }
    for (const column of ["project_name", "issue_title", "task_text"]) {
      if (source[column] != null && typeof source[column] !== "string") throw new Error("Invalid statistics snapshot");
    }
    return {
      kind: source.kind,
      occurred_at: source.occurred_at,
      project_name: typeof source.project_name === "string" ? source.project_name : null,
      issue_title: typeof source.issue_title === "string" ? source.issue_title : null,
      task_text: typeof source.task_text === "string" ? source.task_text : null,
      issue_number: typeof source.issue_number === "number" ? source.issue_number : null,
      user_id: userId,
      project_id: mapId(source.project_id, projects.projectIds),
      issue_id: mapId(source.issue_id, issueIds),
    };
  }));
  // `ai_usage` is minddy's usage ledger, not the account's data: it is
  // exported for reading but never imported (MIN-1106).
  result.personalData += notifications.length + document.statistics.length;

  for (const membership of document.memberships) {
    const projectId = mapId(membership.project_id, projects.projectIds);
    if (!projectId || !scope.memberProjectIds.has(projectId)) {
      result.skippedMemberships += 1;
      continue;
    }
    result.membershipsRestored += 1;
  }

  // Hidden projects (MIN-692) come back only for projects the importer can
  // read at the destination; unknown or inaccessible ids are dropped.
  const hiddenProjectIds = new Set<string>();
  for (const hidden of document.hidden_projects ?? []) {
    const projectId = mapId(hidden.project_id, projects.projectIds);
    if (projectId && (scope.ownedProjectIds.has(projectId) || scope.memberProjectIds.has(projectId))) {
      hiddenProjectIds.add(projectId);
    }
  }
  if (hiddenProjectIds.size > 0) {
    await upsertRows(service, "hidden_projects",
      [...hiddenProjectIds].map((projectId) => ({ user_id: userId, project_id: projectId })), "user_id,project_id");
    result.personalData += hiddenProjectIds.size;
  }

  if (sourceUserId && document.account.user_metadata && typeof document.account.user_metadata === "object") {
    const { data: current } = await service.auth.admin.getUserById(userId);
    const currentMetadata = current?.user?.user_metadata ?? {};
    await service.auth.admin.updateUserById(userId, {
      user_metadata: mergeImportedAccountMetadata(currentMetadata, document.account.user_metadata),
    });
    result.personalData += 1;
  }

  return result;
}

/** Import snapshots without replaying product-event triggers. */
export async function importAccountTransfer(document: AccountTransferDocument, userId: string): Promise<AccountImportResult> {
  return withRoutineEventsSuppressed(() => importAccountTransferCore(document, userId));
}
