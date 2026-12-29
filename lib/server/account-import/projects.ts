import "server-only";

import { randomUUID } from "node:crypto";
import { normalizeAiInstructions, normalizeAiLanguage } from "@/lib/ai-instructions";
import { writeAiInstructions } from "@/lib/server/ai-instructions";
import { parseSmartAssignFromStatus, smartAssignFromStatusOf } from "@/lib/smart-assign-config";
import { storeProjectIcon } from "@/lib/server/project-icon";
import { decodeProject, encodeProject } from "@/lib/server/project-content";
import { encodeObjective } from "@/lib/server/objective-store";
import { encodeCategory } from "@/lib/server/category-store";
import type { AccountTransferDocument, TransferRow } from "@/lib/account-transfer";
import {
  existingById,
  mapId,
  pick,
  remapUser,
  stringValue,
  upsertRows,
  uuidValue,
  type ImportContext,
  type Service,
} from "./shared";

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

async function importProjectRows(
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
        "pr_security_scan_enabled",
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

/** `owned_projects`: the projects themselves, their icons and AI instructions. */
export async function importOwnedProjects(context: ImportContext): Promise<void> {
  const { service, document, userId, warnings, result, scope } = context;
  const projects = await importProjectRows(service, document, userId, warnings);
  result.projects = document.owned_projects.length;
  result.remappedIds += projects.remapped;
  for (const id of scope.existingProjectIds) {
    if (!projects.projectIds.has(id)) projects.projectIds.set(id, id);
  }
  for (const [source, target] of projects.projectIds) context.ids.projects.set(source, target);
  // In a project the importer does not own, the archive may not choose issue
  // numbers, dates or a forge origin (MIN-1106).
  for (const id of [...scope.ownedProjectIds].map((projectId) => projects.projectIds.get(projectId) ?? projectId)) {
    context.ownedTargets.add(id);
  }
}

/**
 * Objectives and categories share their row preparation: the project is
 * remapped and the person fields point at the destination account.
 */
function simpleEntityRows(
  context: ImportContext,
  rows: TransferRow[],
  idMap: Map<string, string>,
  columns: string[],
): TransferRow[] {
  const { userId, sourceUserId } = context;
  const projectIds = context.ids.projects;
  const out: TransferRow[] = [];
  for (const source of rows) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
    if (source.project_id !== undefined && !projectId) continue;
    if (!sourceId) continue;
    idMap.set(sourceId, sourceId);
    const row = pick(source, columns);
    row.id = sourceId;
    if (row.project_id !== undefined) row.project_id = projectId;
    for (const key of ["created_by", "updated_by", "deleted_by", "author_id", "lead_user_id"]) {
      if (row[key] !== undefined) row[key] = remapUser(row[key], sourceUserId, userId);
    }
    out.push(row);
  }
  return out;
}

export async function importObjectives(context: ImportContext): Promise<void> {
  const { service, document, result } = context;
  const out = simpleEntityRows(context, document.objectives, context.ids.objectives,
    ["id", "project_id", "name", "description", "status", "lead_user_id", "target_date", "color", "created_at", "updated_at", "deleted_at", "deleted_by"]);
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
  result.objectives = out.length;
}

export async function importCategories(context: ImportContext): Promise<void> {
  const { service, document, result } = context;
  const out = simpleEntityRows(context, document.categories ?? [], context.ids.categories,
    ["id", "project_id", "name", "color", "position", "created_at"]);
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
  result.personalData += out.length;
}

/**
 * `memberships`: nothing is written. A membership is counted as restored
 * when the importer already belongs to the project at the destination.
 */
export async function importMemberships(context: ImportContext): Promise<void> {
  const { document, result, scope } = context;
  const projectIds = context.ids.projects;
  for (const membership of document.memberships) {
    const projectId = mapId(membership.project_id, projectIds);
    if (!projectId || !scope.memberProjectIds.has(projectId)) {
      result.skippedMemberships += 1;
      continue;
    }
    result.membershipsRestored += 1;
  }
}

/**
 * `hidden_projects` (MIN-692) come back only for projects the importer can
 * read at the destination; unknown or inaccessible ids are dropped.
 */
export async function importHiddenProjects(context: ImportContext): Promise<void> {
  const { service, document, userId, result, scope } = context;
  const projectIds = context.ids.projects;
  const hiddenProjectIds = new Set<string>();
  for (const hidden of document.hidden_projects ?? []) {
    const projectId = mapId(hidden.project_id, projectIds);
    if (projectId && (scope.ownedProjectIds.has(projectId) || scope.memberProjectIds.has(projectId))) {
      hiddenProjectIds.add(projectId);
    }
  }
  if (hiddenProjectIds.size > 0) {
    await upsertRows(service, "hidden_projects",
      [...hiddenProjectIds].map((projectId) => ({ user_id: userId, project_id: projectId })), "user_id,project_id");
    result.personalData += hiddenProjectIds.size;
  }
}
