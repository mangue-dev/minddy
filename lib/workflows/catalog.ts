import type { BuiltinWorkflowId, WorkflowCategory, WorkflowIcon } from "./schema";

/**
 * The workflows minddy provides (MIN-1284). They live in the code: they are
 * neither edited nor shared, and a new minddy version changes them for
 * everyone. What the person reads (name, sentence, steps, result) is in the
 * `WorkflowCatalog` namespace of `messages/*.json`, and what the agent follows
 * in lib/workflows/instructions.ts.
 */
export interface BuiltinWorkflow {
  id: BuiltinWorkflowId;
  icon: WorkflowIcon;
  category: WorkflowCategory;
  changesCode: boolean;
  repeatable: boolean;
  /** How many steps its messages describe. */
  steps: number;
}

export const BUILTIN_WORKFLOWS: readonly BuiltinWorkflow[] = [
  { id: "challenge-idea", icon: "chat", category: "think", changesCode: false, repeatable: false, steps: 4 },
  { id: "security-review", icon: "shield", category: "check", changesCode: true, repeatable: true, steps: 4 },
  { id: "interface-pass", icon: "palette", category: "improve", changesCode: true, repeatable: false, steps: 3 },
  { id: "break-it", icon: "bug", category: "check", changesCode: false, repeatable: true, steps: 3 },
  { id: "explore-redesign", icon: "compare", category: "think", changesCode: false, repeatable: false, steps: 4 },
  { id: "explain-project", icon: "guide", category: "understand", changesCode: false, repeatable: false, steps: 3 },
  { id: "find-slow-spots", icon: "speed", category: "improve", changesCode: true, repeatable: true, steps: 3 },
  { id: "test-what-matters", icon: "test", category: "check", changesCode: true, repeatable: true, steps: 3 },
  { id: "review-copy", icon: "text", category: "improve", changesCode: true, repeatable: false, steps: 3 },
  { id: "convert-skills", icon: "tools", category: "improve", changesCode: false, repeatable: false, steps: 4 },
];

export function builtinWorkflow(id: BuiltinWorkflowId): BuiltinWorkflow {
  return BUILTIN_WORKFLOWS.find((workflow) => workflow.id === id)!;
}
