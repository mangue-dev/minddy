import "server-only";

import { randomUUID } from "node:crypto";

import { getProjectAccess } from "@/lib/server/project-access";
import { decodeProjectWorkflow, encodeProjectWorkflow } from "@/lib/server/project-workflow-content";
import { getServiceClient } from "@/lib/supabase-service";
import { withoutUnseen, workflowContentSchema, workflowProblems, type ProjectWorkflow, type WorkflowContent } from "@/lib/workflows/schema";

/**
 * A project's workflows (MIN-1284): the one place that reads and writes them,
 * for the API, the MCP tools and the routines. The table is server-only, so
 * every access to the project is checked here: anyone in it reads them, whoever
 * may write in it creates, changes, undoes and trashes them.
 */

export type WorkflowErrorKey =
  | "projectNotFound"
  | "workflowNotFound"
  | "readOnlyProject"
  | "workflowInvalid"
  | "workflowStale"
  | "workflowNothingToUndo"
  | "workflowLimitReached"
  | "databaseError";

export interface WorkflowFailure {
  ok: false;
  status: number;
  errorKey: WorkflowErrorKey;
  /** What is wrong with the content, for an agent. */
  detail?: string;
}

export type WorkflowOutcome = { ok: true; workflow: ProjectWorkflow } | WorkflowFailure;

/** Far above what a team keeps, and low enough for one read to hold them all. */
export const MAX_PROJECT_WORKFLOWS = 100;

const COLUMNS =
  "id, project_id, version, content, previous_content, encrypted_content, encryption_version, " +
  "created_by, created_at, updated_at, deleted_at";

type Row = Record<string, unknown> & {
  id: string;
  project_id: string;
  version: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

const failure = (status: number, errorKey: WorkflowErrorKey, detail?: string): WorkflowFailure =>
  ({ ok: false, status, errorKey, ...(detail ? { detail } : {}) });

function databaseFailure(action: string, message: string | undefined): WorkflowFailure {
  console.error(`[workflows] ${action} failed:`, message);
  return failure(500, "databaseError");
}

async function shown(row: Row, actorId: string | null): Promise<ProjectWorkflow> {
  const { content, previous } = await decodeProjectWorkflow(row, actorId);
  return {
    ...content,
    id: row.id,
    projectId: row.project_id,
    version: row.version,
    undoable: previous !== null,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The live workflows of a project, by name. The caller's access to it is checked. */
export async function projectWorkflowsOf(projectId: string, actorId: string): Promise<ProjectWorkflow[]> {
  const { data, error } = await getServiceClient().from("project_workflows").select(COLUMNS)
    .eq("project_id", projectId).is("deleted_at", null)
    .order("created_at", { ascending: true }).limit(MAX_PROJECT_WORKFLOWS);
  if (error) throw new Error("Unable to read the project's workflows");
  const workflows = await Promise.all(((data ?? []) as unknown as Row[]).map((row) => shown(row, actorId)));
  return workflows.sort((a, b) => a.title.localeCompare(b.title));
}

export async function listProjectWorkflows(projectId: string, actorId: string):
  Promise<{ ok: true; workflows: ProjectWorkflow[] } | WorkflowFailure> {
  if (!await getProjectAccess(actorId, projectId)) return failure(404, "projectNotFound");
  return { ok: true, workflows: await projectWorkflowsOf(projectId, actorId) };
}

/**
 * A live workflow the actor may read. `projectId` narrows it to one project: a
 * connection limited to a project finds no other.
 */
async function readRow(id: string, actorId: string, options: { projectId?: string; write?: boolean }):
  Promise<{ ok: true; row: Row } | WorkflowFailure> {
  const { data, error } = await getServiceClient().from("project_workflows").select(COLUMNS)
    .eq("id", id).is("deleted_at", null).maybeSingle();
  if (error) return databaseFailure("read", error.message);
  const row = data as unknown as Row | null;
  if (!row || (options.projectId && row.project_id !== options.projectId)) return failure(404, "workflowNotFound");
  const access = await getProjectAccess(actorId, row.project_id);
  if (!access) return failure(404, "workflowNotFound");
  if (options.write && !access.canWrite) return failure(403, "readOnlyProject");
  return { ok: true, row };
}

export async function getProjectWorkflow(id: string, actorId: string, projectId?: string): Promise<WorkflowOutcome> {
  const found = await readRow(id, actorId, { projectId });
  return found.ok ? { ok: true, workflow: await shown(found.row, actorId) } : found;
}

/** Whether the actor may write that live workflow of the project. */
export async function writableWorkflow(id: string, actorId: string, projectId: string): Promise<{ ok: true } | WorkflowFailure> {
  const found = await readRow(id, actorId, { projectId, write: true });
  return found.ok ? { ok: true } : found;
}

function validated(content: unknown): { ok: true; content: WorkflowContent } | WorkflowFailure {
  // Kept with nothing hidden, so that a link of this instance shows all that it brings.
  const parsed = workflowContentSchema.safeParse(
    JSON.parse(JSON.stringify(content ?? null), (_key, value: unknown) => typeof value === "string" ? withoutUnseen(value) : value));
  return parsed.success ? { ok: true, content: parsed.data }
    : failure(400, "workflowInvalid", workflowProblems(parsed.error));
}

export async function createProjectWorkflow({ projectId, actorId, content }: {
  projectId: string;
  actorId: string;
  content: unknown;
}): Promise<WorkflowOutcome> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return failure(404, "projectNotFound");
  if (!access.canWrite) return failure(403, "readOnlyProject");
  const checked = validated(content);
  if (!checked.ok) return checked;
  const service = getServiceClient();
  const { count, error: countError } = await service.from("project_workflows")
    .select("id", { count: "exact", head: true }).eq("project_id", projectId).is("deleted_at", null);
  if (countError) return databaseFailure("count", countError.message);
  if ((count ?? 0) >= MAX_PROJECT_WORKFLOWS) return failure(409, "workflowLimitReached");
  const { data, error } = await service.from("project_workflows")
    .insert(await encodeProjectWorkflow({ id: randomUUID(), project_id: projectId, created_by: actorId },
      { content: checked.content, previous: null }, service))
    .select(COLUMNS).single();
  if (error || !data) return databaseFailure("create", error?.message);
  return { ok: true, workflow: await shown(data as unknown as Row, actorId) };
}

/** Writes both documents over the version that was read, or refuses when it moved. */
async function replace(row: Row, actorId: string, documents: Parameters<typeof encodeProjectWorkflow>[1]): Promise<WorkflowOutcome> {
  const service = getServiceClient();
  const sealed = await encodeProjectWorkflow({ id: row.id, project_id: row.project_id }, documents, service);
  const { data, error } = await service.from("project_workflows").update({
    version: row.version + 1,
    content: sealed.content,
    previous_content: sealed.previous_content,
    encrypted_content: sealed.encrypted_content,
    encryption_version: sealed.encryption_version,
  }).eq("id", row.id).eq("version", row.version).is("deleted_at", null).select(COLUMNS).maybeSingle();
  if (error) return databaseFailure("update", error.message);
  if (!data) return failure(409, "workflowStale");
  return { ok: true, workflow: await shown(data as unknown as Row, actorId) };
}

/** Changes the fields given, over the version the caller read. */
export async function updateProjectWorkflow({ id, actorId, projectId, version, changes }: {
  id: string;
  actorId: string;
  projectId?: string;
  version: number;
  changes: Record<string, unknown>;
}): Promise<WorkflowOutcome> {
  const found = await readRow(id, actorId, { projectId, write: true });
  if (!found.ok) return found;
  if (found.row.version !== version) return failure(409, "workflowStale");
  const { content } = await decodeProjectWorkflow(found.row, actorId);
  const checked = validated({ ...content, ...changes });
  if (!checked.ok) return checked;
  if (JSON.stringify(checked.content) === JSON.stringify(content)) {
    return { ok: true, workflow: await shown(found.row, actorId) };
  }
  return replace(found.row, actorId, { content: checked.content, previous: content });
}

/** Brings back what the last change replaced. Only that change, and only while nothing followed it. */
export async function undoProjectWorkflow({ id, actorId, projectId, version }: {
  id: string;
  actorId: string;
  projectId?: string;
  version: number;
}): Promise<WorkflowOutcome> {
  const found = await readRow(id, actorId, { projectId, write: true });
  if (!found.ok) return found;
  if (found.row.version !== version) return failure(409, "workflowStale");
  const { previous } = await decodeProjectWorkflow(found.row, actorId);
  if (!previous) return failure(409, "workflowNothingToUndo");
  return replace(found.row, actorId, { content: previous, previous: null });
}
