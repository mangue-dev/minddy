import "server-only";

import { builtinWorkflowContent } from "@/lib/server/builtin-workflows";
import { decodeRoutineWorkflow, encodeRoutineWorkflow } from "@/lib/server/project-workflow-content";
import { getProjectWorkflow } from "@/lib/server/project-workflows";
import { getServiceClient } from "@/lib/supabase-service";
import { workflowBrief } from "@/lib/workflows/conduct";
import type { RoutineWorkflow } from "@/lib/workflows/routine";
import { isBuiltinWorkflowId } from "@/lib/workflows/schema";

/**
 * The workflow a code routine follows (MIN-1284). A project's is copied when
 * the routine's owner chooses it: its agent works with full access and nobody
 * watching, so a change a teammate or an agent makes to the workflow reaches
 * it only once the owner accepts the new version. minddy's own change with the
 * product alone, and are read as they are.
 */

const COLUMNS =
  "routine_id, project_id, builtin_id, workflow_id, workflow_version, content, encrypted_content, encryption_version";

interface Row extends Record<string, unknown> {
  routine_id: string;
  project_id: string;
  builtin_id: string | null;
  workflow_id: string | null;
  workflow_version: number | null;
}

/** What each of these routines follows, by routine. Their access is the caller's to check. */
export async function routineWorkflows(routineIds: readonly string[], actorId: string | null): Promise<Map<string, RoutineWorkflow>> {
  if (routineIds.length === 0) return new Map();
  const service = getServiceClient();
  const { data, error } = await service.from("routine_workflows").select(COLUMNS).in("routine_id", [...routineIds]);
  if (error) throw new Error("Unable to read the routines' workflows");
  const rows = (data ?? []) as unknown as Row[];
  const ids = rows.flatMap((row) => row.workflow_id ?? []);
  const { data: current, error: currentError } = ids.length === 0 ? { data: [], error: null }
    : await service.from("project_workflows").select("id, version").in("id", ids).is("deleted_at", null);
  if (currentError) throw new Error("Unable to read the routines' workflows");
  const versions = new Map((current ?? []).map((row) => [row.id as string, row.version as number]));
  return new Map(await Promise.all(rows.map(async (row): Promise<[string, RoutineWorkflow]> => {
    if (row.builtin_id !== null) return [row.routine_id, { id: row.builtin_id, title: null, version: null, latest: null }];
    return [row.routine_id, {
      id: row.workflow_id,
      title: (await decodeRoutineWorkflow(row, actorId)).title,
      version: row.workflow_version,
      latest: row.workflow_id ? versions.get(row.workflow_id) ?? null : null,
    }];
  })));
}

/**
 * Gives a routine a workflow, as it is now, or takes it off (null). False when
 * the workflow is not one of minddy's nor of the routine's own project. The
 * caller checked that `actorId` owns the project.
 */
export async function setRoutineWorkflow({ routineId, projectId, workflowId, actorId, version }: {
  routineId: string; projectId: string; workflowId: string | null; actorId: string;
  /** The version the owner read. A later one is refused: they have not seen it. */
  version?: number;
}): Promise<boolean> {
  const table = getServiceClient().from("routine_workflows");
  if (workflowId === null) {
    const { error } = await table.delete().eq("routine_id", routineId);
    if (error) throw new Error("Unable to remove the routine's workflow");
    return true;
  }
  const row = { routine_id: routineId, project_id: projectId };
  let stored: Record<string, unknown>;
  if (isBuiltinWorkflowId(workflowId)) {
    stored = {
      ...row, builtin_id: workflowId, workflow_id: null, workflow_version: null, content: null,
      encrypted_content: null, encryption_version: 0,
    };
  } else {
    const found = await getProjectWorkflow(workflowId, actorId);
    if (!found.ok || found.workflow.projectId !== projectId) return false;
    if (version !== undefined && found.workflow.version !== version) return false;
    const { id, projectId: _project, version: current, undoable: _undoable, createdBy: _author,
      createdAt: _created, updatedAt: _updated, ...content } = found.workflow;
    stored = await encodeRoutineWorkflow({ ...row, builtin_id: null, workflow_id: id, workflow_version: current }, content);
  }
  const { error } = await table.upsert(stored, { onConflict: "routine_id" });
  if (error) throw new Error("Unable to save the routine's workflow");
  return true;
}

/** What a routine's agent is told, for the routine's owner alone: null for anyone else, or without a workflow. */
export async function routineWorkflowBrief(routineId: string, ownerId: string,
  /** The one project a key is limited to. */
  projectLimit?: string): Promise<{ title: string; brief: string } | null> {
  const service = getServiceClient();
  const { data: routine, error: routineError } = await service.from("agent_routines").select("id, project_id")
    .eq("id", routineId).eq("owner_id", ownerId).is("deleted_at", null).maybeSingle();
  if (routineError) throw new Error("Unable to read the routine");
  if (!routine || (projectLimit && routine.project_id !== projectLimit)) return null;
  const { data, error } = await service.from("routine_workflows").select(COLUMNS).eq("routine_id", routineId).maybeSingle();
  if (error) throw new Error("Unable to read the routine's workflow");
  const row = data as unknown as Row | null;
  if (!row) return null;
  if (row.builtin_id !== null && !isBuiltinWorkflowId(row.builtin_id)) return null;
  const content = isBuiltinWorkflowId(row.builtin_id)
    ? builtinWorkflowContent(row.builtin_id) : await decodeRoutineWorkflow(row, ownerId);
  return {
    title: content.title,
    brief: workflowBrief({ ...content, id: row.builtin_id ?? row.workflow_id, unattended: true }),
  };
}
