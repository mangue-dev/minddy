import "server-only";

import en from "@/messages/en.json";
import { builtinWorkflow, BUILTIN_WORKFLOWS } from "@/lib/workflows/catalog";
import { BUILTIN_INSTRUCTIONS } from "@/lib/workflows/instructions";
import type { BuiltinWorkflowId, WorkflowContent, WorkflowStep } from "@/lib/workflows/schema";

/**
 * minddy's workflows as an agent reads them: in English, like every tool
 * answer. The person sees the same texts in their language
 * (lib/workflows/use-workflows.ts).
 */
export function builtinWorkflowContent(id: BuiltinWorkflowId): WorkflowContent {
  const { icon, category, changesCode, repeatable } = builtinWorkflow(id);
  const { title, summary, result, steps } = en.WorkflowCatalog[id];
  return {
    title, summary, result, icon, category, changesCode, repeatable,
    instructions: BUILTIN_INSTRUCTIONS[id],
    steps: Object.values(steps) as WorkflowStep[],
  };
}

export function builtinWorkflowContents(): Array<WorkflowContent & { id: BuiltinWorkflowId }> {
  return BUILTIN_WORKFLOWS.map(({ id }) => ({ id, ...builtinWorkflowContent(id) }));
}
