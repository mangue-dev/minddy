/** The workflow a routine follows, as the API serves it (lib/server/routine-workflows.ts). */
export interface RoutineWorkflow {
  /** One of minddy's or the project's; null once the project's was deleted for good. */
  id: string | null;
  /** The copy's title; null for one of minddy's, which the reader's language names. */
  title: string | null;
  /** The version the routine follows; null for one of minddy's, always current. */
  version: number | null;
  /** The project's version now; null once it is deleted, and for one of minddy's. */
  latest: number | null;
}

/** The project changed the workflow since the owner chose it. */
export function routineWorkflowOutdated(workflow: RoutineWorkflow): boolean {
  return workflow.version !== null && workflow.latest !== null && workflow.latest > workflow.version;
}
