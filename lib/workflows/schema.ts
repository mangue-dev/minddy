import { z } from "zod";

import { isUuid } from "@/lib/app-urls";

/**
 * A workflow (MIN-1284): a method the code agent follows with a person, up to
 * a result. Client-safe: the collection, the window, the MCP tools and the
 * `SKILL.md` reader all describe one with this schema.
 *
 * The person reads the name, the sentence, the steps and the result. The agent
 * reads `instructions`, which the window shows in full before an import.
 *
 * "Workflow" is minddy's word here. Claude Code has workflows of its own, whose
 * tool calls the conversation names `code_workflow` (lib/code-agent/events.ts).
 */

/** What the collection sorts workflows by. */
export const WORKFLOW_CATEGORIES = ["think", "check", "improve", "understand"] as const;
export type WorkflowCategory = (typeof WORKFLOW_CATEGORIES)[number];

/** Named by what they show, so an agent can choose one (components/workflows/workflow-icon.tsx draws them). */
export const WORKFLOW_ICONS = [
  "chat",
  "shield",
  "palette",
  "bug",
  "compare",
  "guide",
  "tag",
  "speed",
  "test",
  "text",
  "database",
  "feedback",
  "rocket",
  "search",
  "idea",
  "tools",
] as const;
export type WorkflowIcon = (typeof WORKFLOW_ICONS)[number];

export const WORKFLOW_LIMITS = {
  title: 80,
  summary: 200,
  steps: 8,
  stepTitle: 60,
  stepDetail: 240,
  instructions: 30_000,
  result: 300,
} as const;

/**
 * Characters that show nothing or reorder what is read: whoever writes a
 * workflow others import could use them to tell the agent what they do not see.
 * The joiners that some scripts and emoji need are kept.
 */
const UNSEEN = /[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\u{E0000}-\u{E0FFF}]/gu;

export const withoutUnseen = (text: string): string => text.replace(UNSEEN, "");

const line = (max: number) =>
  z.string().trim().min(1).max(max).refine((value) => !/[\r\n]/.test(value), "Must fit on one line");

export const workflowStepSchema = z.object({
  title: line(WORKFLOW_LIMITS.stepTitle),
  detail: z.string().trim().max(WORKFLOW_LIMITS.stepDetail),
}).strict();
export type WorkflowStep = z.infer<typeof workflowStepSchema>;

export const workflowContentSchema = z.object({
  title: line(WORKFLOW_LIMITS.title),
  /** One sentence: what the workflow does for the person. */
  summary: line(WORKFLOW_LIMITS.summary),
  icon: z.enum(WORKFLOW_ICONS),
  category: z.enum(WORKFLOW_CATEGORIES),
  /** What the person sees happen, in order. An imported skill may have none. */
  steps: z.array(workflowStepSchema).max(WORKFLOW_LIMITS.steps),
  /** Markdown the agent follows. */
  instructions: z.string().trim().min(1).max(WORKFLOW_LIMITS.instructions),
  /** What the person gets at the end. An imported skill may not say. */
  result: z.string().trim().max(WORKFLOW_LIMITS.result),
  /** It edits the repository, and delivers in a pull request. */
  changesCode: z.boolean(),
  /** Doing it again later makes sense, so its result offers a routine. */
  repeatable: z.boolean(),
}).strict();
export type WorkflowContent = z.infer<typeof workflowContentSchema>;

/** The workflows minddy provides (lib/workflows/catalog.ts). */
export const BUILTIN_WORKFLOW_IDS = [
  "challenge-idea",
  "security-review",
  "interface-pass",
  "break-it",
  "explore-redesign",
  "explain-project",
  "find-slow-spots",
  "test-what-matters",
  "review-copy",
  "convert-skills",
] as const;
export type BuiltinWorkflowId = (typeof BUILTIN_WORKFLOW_IDS)[number];

export function isBuiltinWorkflowId(value: unknown): value is BuiltinWorkflowId {
  return (BUILTIN_WORKFLOW_IDS as readonly unknown[]).includes(value);
}

/** One of minddy's by its name, or a project's by its id. */
export function isWorkflowId(value: unknown): value is string {
  return isBuiltinWorkflowId(value) || (typeof value === "string" && isUuid(value));
}

/** A project's workflow, as the API serves it. */
export interface ProjectWorkflow extends WorkflowContent {
  id: string;
  projectId: string;
  /** Grows with each change: an agent sends back the one it read. */
  version: number;
  /** The last change can be undone. */
  undoable: boolean;
  /** Null once their account is deleted. */
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** One zod problem in words an agent can act on: `steps.0.title: …`. */
export function workflowProblems(error: z.ZodError): string {
  return error.issues
    .slice(0, 8)
    .map((issue) => `${issue.path.join(".") || "value"}: ${issue.message}`)
    .join("; ");
}
