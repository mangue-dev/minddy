import "server-only";

import { ROUTINE_ERROR_TEXTS } from "@/lib/server/agent/error-texts";
import {
  createRoutine,
  deleteRoutine,
  listRoutinesForUser,
  updateRoutine,
  type Routine,
  type RoutineErrorKey,
} from "@/lib/server/routines";

/**
 * Routine operations that Numo and the MCP run the same way (MIN-1116): the
 * owner-only core, pinned to the project the call was authorized in, and one
 * sentence per refusal. Each surface parses its own arguments and shapes the
 * routine it returns.
 */

/** A model never sets what a code agent runs with: that is the owner's own choice (MIN-1362). */
type CreateInput = Omit<Parameters<typeof createRoutine>[0], "code">;
type UpdateInput = Omit<Parameters<typeof updateRoutine>[0], "code" | "byAgent">;

export type AgentRoutineFailure = { ok: false; errorKey: RoutineErrorKey; message: string };

function refused(errorKey: RoutineErrorKey): AgentRoutineFailure {
  return { ok: false, errorKey, message: ROUTINE_ERROR_TEXTS[errorKey] };
}

export async function createRoutineForAgent(
  input: CreateInput,
): Promise<{ ok: true; routine: Routine } | AgentRoutineFailure> {
  const result = await createRoutine(input);
  return result.ok ? { ok: true, routine: result.routine } : refused(result.errorKey);
}

export async function updateRoutineForAgent(
  input: UpdateInput,
): Promise<{ ok: true; routine: Routine } | AgentRoutineFailure> {
  const result = await updateRoutine({ ...input, byAgent: true });
  return result.ok ? { ok: true, routine: result.routine } : refused(result.errorKey);
}

export async function deleteRoutineForAgent(
  input: Parameters<typeof deleteRoutine>[0],
): Promise<{ ok: true } | AgentRoutineFailure> {
  const result = await deleteRoutine(input);
  return result.ok ? { ok: true } : refused(result.errorKey);
}

/** The routines of one project the user can see. */
export async function listProjectRoutinesForAgent(userId: string, projectId: string) {
  return (await listRoutinesForUser(userId)).filter((routine) => routine.project_id === projectId);
}
