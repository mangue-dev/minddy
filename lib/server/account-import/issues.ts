import "server-only";

import { randomUUID } from "node:crypto";
import { encodeIssue } from "@/lib/server/issue-store";
import { importComment } from "@/lib/server/comment-store";
import { appendStatEvents, type StatEventRow } from "@/lib/server/stat-events";
import type { TransferRow } from "@/lib/account-transfer";
import { importableNotifications } from "./scope";
import {
  advanceIssueSequence,
  existingById,
  mapId,
  pick,
  remapUser,
  upsertRows,
  uuidValue,
  type ImportContext,
} from "./shared";

export async function importIssues(context: ImportContext): Promise<void> {
  const { service, document, userId, sourceUserId, warnings, result } = context;
  const projectIds = context.ids.projects;
  const objectiveIds = context.ids.objectives;
  const cycleIds = context.ids.cycles;
  const issueIds = context.ids.issues;
  const issueRows: TransferRow[] = [];
  const existingIssues = await existingById(
    service,
    "issues",
    document.issues.map((row) => uuidValue(row, "id")).filter((id): id is string => id !== null),
    "id, project_id, number",
  );
  for (const source of document.issues) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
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
  const { ownedTargets } = context;
  const newIssueCounts = new Map<string, number>();
  for (const source of document.issues) {
    const sourceId = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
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
    const projectId = mapId(source.project_id, projectIds);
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
  for (const row of issueRows) context.issueProjects.set(String(row.id), String(row.project_id));
  // An owned project keeps the archive's numbers; its counter moves past them
  // so the next issue created there does not collide.
  for (const projectId of new Set(issueRows.map((row) => String(row.project_id)))) {
    if (ownedTargets.has(projectId)) await advanceIssueSequence(service, projectId);
  }
}

export async function importIssueCategories(context: ImportContext): Promise<void> {
  const { service, document } = context;
  const { issues: issueIds, categories: categoryIds } = context.ids;
  const issueCategoryRows = (document.issue_categories ?? []).flatMap((row) => {
    const issueId = mapId(row.issue_id, issueIds);
    const categoryId = mapId(row.category_id, categoryIds);
    return issueId && categoryId ? [{ issue_id: issueId, category_id: categoryId }] : [];
  });
  await upsertRows(service, "issue_categories", issueCategoryRows, "issue_id,category_id");
}

export async function importComments(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  const issueIds = context.ids.issues;
  const { ownedTargets } = context;
  const commentIds = context.ids.comments;
  for (const source of document.comments) {
    const id = uuidValue(source, "id");
    if (id) commentIds.set(id, id);
  }
  // Whether Numo or an MCP agent wrote a comment is recorded by the server
  // that received it; an archive may not claim it (MIN-1106). Dates are kept
  // only in the importer's own projects.
  const issueProject = context.issueProjects;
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
}

export async function importNotifications(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  const projectIds = context.ids.projects;
  const issueIds = context.ids.issues;
  const notifications = importableNotifications(document).flatMap((source) => {
    const id = uuidValue(source, "id");
    const projectId = mapId(source.project_id, projectIds);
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
  result.personalData += notifications.length;
}

/**
 * `statistics`. `ai_usage` is minddy's usage ledger, not the account's data:
 * it is exported for reading but never imported (MIN-1106).
 */
export async function importStatistics(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  const projectIds = context.ids.projects;
  const issueIds = context.ids.issues;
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
      project_id: mapId(source.project_id, projectIds),
      issue_id: mapId(source.issue_id, issueIds),
    };
  }));
  result.personalData += document.statistics.length;
}
