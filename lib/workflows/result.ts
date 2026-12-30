import { z } from "zod";

import { isWorkflowId } from "./schema";

/**
 * The card a workflow ends with (MIN-1284). The agent sends it once through
 * `minddy_publish_result`; the conversation keeps it as that call's arguments,
 * and draws it from them (components/workflows/result-card.tsx). Nothing else
 * stores it.
 *
 * The agent chooses the blocks and their order. minddy chooses the colors, the
 * buttons and what a linked record shows, from the record itself.
 */

/** Below the 20,000 characters a transcript keeps of a call's arguments (lib/code-agent/claude-parser.ts). */
export const RESULT_MAX_CHARS = 16_000;

export const RESULT_LIMITS = {
  type: 40,
  conclusion: 160,
  blocks: 6,
  rows: 20,
  rowTitle: 160,
  detail: 600,
  records: 20,
  text: 8_000,
} as const;

const line = (max: number) => z.string().trim().min(1).max(max);
const detail = z.string().trim().max(RESULT_LIMITS.detail).optional();
const title = line(RESULT_LIMITS.rowTitle);

/** What an argument does to the idea, or what became of a rule in a method. */
export const ARGUMENT_SIGNS = ["for", "against", "proposal", "added", "changed", "removed"] as const;
export type ArgumentSign = (typeof ARGUMENT_SIGNS)[number];

/** The severity's word is the method's own; the level gives it its color. */
export const FINDING_LEVELS = ["high", "medium", "low"] as const;
export type FindingLevel = (typeof FINDING_LEVELS)[number];

export const FINDING_STATES = ["done", "todo", "undecided"] as const;
export type FindingState = (typeof FINDING_STATES)[number];

export const MEASURE_TRENDS = ["better", "worse", "same"] as const;
export type MeasureTrend = (typeof MEASURE_TRENDS)[number];

const argumentsBlock = z.object({
  type: z.literal("arguments"),
  items: z.array(z.object({ sign: z.enum(ARGUMENT_SIGNS), title, detail }).strict())
    .min(1).max(RESULT_LIMITS.rows),
}).strict();

const findingsBlock = z.object({
  type: z.literal("findings"),
  items: z.array(z.object({
    severity: line(24),
    level: z.enum(FINDING_LEVELS),
    title,
    detail,
    /** A file and line, a screen, a page: where to look. */
    location: line(200).optional(),
    status: z.object({ label: line(32), state: z.enum(FINDING_STATES) }).strict().optional(),
  }).strict()).min(1).max(RESULT_LIMITS.rows),
}).strict();

const optionsBlock = z.object({
  type: z.literal("options"),
  items: z.array(z.object({
    title,
    summary: detail,
    pros: z.array(line(200)).max(5).optional(),
    cons: z.array(line(200)).max(5).optional(),
    recommended: z.boolean().optional(),
  }).strict()).min(2).max(4)
    .refine((items) => items.filter((item) => item.recommended).length <= 1, "Recommend one option at most"),
}).strict();

const measuresBlock = z.object({
  type: z.literal("measures"),
  items: z.array(z.object({
    label: line(120),
    before: line(40).optional(),
    after: line(40),
    /** The difference in words or a percentage: "-58%". */
    change: line(40).optional(),
    trend: z.enum(MEASURE_TRENDS).optional(),
  }).strict()).min(1).max(RESULT_LIMITS.rows),
}).strict();

const textBlock = z.object({
  type: z.literal("text"),
  title: line(120).optional(),
  markdown: line(RESULT_LIMITS.text),
}).strict();

export const resultBlockSchema = z.discriminatedUnion("type", [
  argumentsBlock,
  findingsBlock,
  optionsBlock,
  measuresBlock,
  textBlock,
]);
export type ResultBlock = z.infer<typeof resultBlockSchema>;
export type ResultBlockOf<Type extends ResultBlock["type"]> = Extract<ResultBlock, { type: Type }>;

export const RESULT_RECORD_TYPES = ["issue", "page", "pull_request", "workflow"] as const;
export type ResultRecordType = (typeof RESULT_RECORD_TYPES)[number];

/** What the work created or changed. The card shows the record itself, as it is today. */
export const resultRecordSchema = z.object({
  type: z.enum(RESULT_RECORD_TYPES),
  /** An id a minddy tool returned, or an issue's identifier such as MIN-42. */
  id: line(80),
  /** A workflow's version once saved: its undo goes no further than this change. */
  version: z.number().int().positive().optional(),
}).strict();

/** A record as minddy answers with it, once checked: a workflow says which project holds it. */
export const checkedRecordSchema = resultRecordSchema.extend({ project_id: z.string().uuid().optional() }).strict();
export type ResultRecord = z.infer<typeof checkedRecordSchema>;

export const workflowResultSchema = z.object({
  /** What this is, in the person's language: "Avis", "Security review". */
  type: line(RESULT_LIMITS.type),
  /** One sentence that says the outcome. */
  conclusion: line(RESULT_LIMITS.conclusion),
  blocks: z.array(resultBlockSchema).max(RESULT_LIMITS.blocks),
  records: z.array(resultRecordSchema).max(RESULT_LIMITS.records).optional(),
  /** The workflow followed, as `minddy_get_workflow` names it. */
  workflow: z.string().refine(isWorkflowId, "Not a workflow id").optional(),
}).strict();
export type WorkflowResult = Omit<z.infer<typeof workflowResultSchema>, "records"> & { records?: ResultRecord[] };

/**
 * The result in a call's arguments, or null when they were cut or do not hold
 * one: the conversation then keeps the ordinary line of a tool call. MCP
 * clients add arguments of their own (`project_id`), which the card ignores.
 */
export function readWorkflowResult(input: unknown): WorkflowResult | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const { type, conclusion, blocks, records, workflow } = input as Record<string, unknown>;
  const parsed = workflowResultSchema.safeParse({
    type, conclusion, blocks,
    // Some CLIs send an unset optional argument as null.
    records: records ?? undefined,
    workflow: workflow ?? undefined,
  });
  return parsed.success ? parsed.data : null;
}
