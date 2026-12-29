import "server-only";
import { withoutUuidPatterns } from "@/lib/server/json-schema-compact";

import { z } from "zod";
import type { RoutineCondition } from "@/lib/routine-triggers";

import { ROUTINE_FREQUENCIES } from "@/lib/routine-schedule";

/**
 * The routine tool schemas and descriptions, written once (MIN-185).
 *
 * Numo and the MCP both use the tool descriptions; the MCP re-describes the
 * parameters in Zod, as its SDK requires. The description cannot differ
 * between surfaces: it defines what a routine IS, and a model that reads two
 * definitions of the same thing invents a third.
 *
 * The description must say the following, because the model sees it nowhere else:
 * - **this is NOT a recurring issue** (`recurrence` on an issue): a routine
 *   runs on schedules and product events, and a client that confuses the two
 *   creates the wrong thing;
 * - **each occurrence is a Numo conversation** that can use Minddy tools and
 *   runs unattended, never asking questions;
 * - **only the project owner can create one**;
 * - **the time zone cannot be guessed**.
 */

const FREQUENCY_VALUES = [...ROUTINE_FREQUENCIES];

export const CREATE_ROUTINE_DESCRIPTION =
  "Create a ROUTINE: an instruction that starts a private Numo conversation on a " +
  "schedule or a product event — triage, status change, a board column becoming empty, assignment, comment, feedback, or database entry. It is NOT a recurring ticket (that is an issue with a `recurrence`) " +
  ". Choose one trigger: schedule, event, or a new page database entry. Every occurrence " +
  "has its own Numo conversation and history. There " +
  "is NO name to pass: minddy writes the routine's title from its " +
  "instruction, and rewrites it whenever the instruction changes. `prompt` IS the " +
  "instruction Numo receives, so WRITE it from the user's request rather than " +
  "copying their sentence. Numo uses Minddy tools directly; a project does not " +
  "need a linked repository to create or run a routine. " +
  "An occurrence never gets instance administration (the AI model configuration, " +
  "AI costs or accounts): a routine whose instruction needs it reports that an " +
  "instance administrator must do that step in a Numo conversation or through " +
  "background Numo, so tell the user. " +
  "An occurrence runs unattended and cannot ask questions: when a real decision " +
  "is missing, it leaves a note for the owner instead. OWNER ONLY: only the project's " +
  "owner can create a routine, because it is their usage budget that leaves every " +
  "occurrence — a member gets a refusal, and there is no way around it. An " +
  "occurrence stops at 15% of the " +
  "owner's monthly usage budget by default — it cannot silently take the whole " +
  "month (`max_spend_percent`). It cannot create a routine in Code mode, which runs a " +
  "code agent on the owner's computer: the owner sets that up on the Routines page.";

/** The `update_routine` description, pointing at the surface's own list tool. */
export function updateRoutineDescription(listTool: string): string {
  return (
    "Change an existing routine: turn it on or off (`enabled`), move its cadence, " +
    "replace its trigger or nested AND/OR conditions, or rewrite its instruction (its title follows). OWNER ONLY. " +
    "Configuration changes invalidate pending armings; re-enabling listens to future events without replaying the past. " +
    "Touching the cadence or re-enabling it recomputes the next run — so 'move it to 7am' takes effect at the " +
    "NEXT occurrence, not at the one already scheduled. A routine whose `mode` is 'code' runs a code agent on the " +
    "owner's computer: only `enabled` and its cadence can change here, the owner writes its instruction. " +
    "Get the id from " + listTool + "."
  );
}

export const LIST_ROUTINES_DESCRIPTION =
  "List the routines of a project without loading every instruction: id, title " +
  "(written by minddy from the instruction), trigger and conditions, cadence for schedules, " +
  "the spending cap of one occurrence, whether it is enabled, when it last ran " +
  "and when it runs next, and the " +
  "code of the last missed occurrence. `mode` says what runs it: 'chat' for Numo, 'code' for a code " +
  "agent on the owner's computer. " +
  "The compact list deliberately omits instructions so a project with many long " +
  "routines still fits in one tool result. Pass `routine_id` after finding the " +
  "routine to read that routine again with its full instruction. " +
  "Call it before creating one, to reuse or adjust what is already scheduled instead " +
  "of stacking a second routine that does the same job.";

/**
 * The spending ceiling for one occurrence. Without the sentence about the
 * default, a client resets it to 100 "to stay out of the way" and reopens the
 * hole the ceiling closes.
 */
const MAX_SPEND_PERCENT_PROPERTY = {
  type: "number",
  description:
    "Cap on what ONE occurrence may spend, as a percentage (1–100) of " +
    "the owner's monthly usage budget. OMIT IT unless the user asks for a cap: " +
    "the default (15) leaves room for a routine to run all month without eating " +
    "the budget, and passing 100 removes the cap entirely. Raise it for a " +
    "routine that runs rarely and must finish its job (a monthly security review " +
    "at 50); lower it for one that runs every day (an inventory at 5). It is a " +
    "share of the PLAN's budget, so it follows an upgrade on its own — and it " +
    "does not apply to owners running on their own API key.",
};

/** Schedule fields — shared by `create_routine` and `update_routine`. */
export const ROUTINE_SCHEDULE_PROPERTIES: Record<string, unknown> = {
  frequency: {
    type: "string",
    enum: FREQUENCY_VALUES,
    description:
      "How often it runs: 'daily', 'weekly' (then pass weekdays) or 'monthly' " +
      "(then pass days_of_month).",
  },
  hour: {
    type: "number",
    description: "Hour of the run, 0–23, IN `timezone`. Ask or default to 9 (morning).",
  },
  minute: {
    type: "number",
    description: "Minute of the run, 0–59. Defaults to 0.",
  },
  weekdays: {
    type: "array",
    items: { type: "number" },
    description:
      "Days of the week a 'weekly' routine runs on: 0 = Sunday, 1 = Monday … " +
      "6 = Saturday. SEVERAL are allowed — [1, 4] is 'every Monday and Thursday', " +
      "and it runs on each of them. At least one is required for 'weekly', and the " +
      "field is REFUSED on the other cadences.",
  },
  days_of_month: {
    type: "array",
    items: { type: "number" },
    description:
      "Days of the month a 'monthly' routine runs on, 1–31. SEVERAL are allowed — " +
      "[1, 15] is 'the 1st and the 15th'. On a shorter month a day falls back to " +
      "that month's last day (31 in February means the 28th) and never skips the " +
      "month. At least one is required for 'monthly', and the field is REFUSED on " +
      "the other cadences.",
  },
  timezone: {
    type: "string",
    description:
      "IANA timezone the hour is expressed in ('Europe/Paris', 'America/New_York'). " +
      "Pass the USER'S timezone — it is in your context; never guess one and never " +
      "default to UTC, or the routine runs hours off every single time. An unknown " +
      "name is refused.",
  },
};

/** Recursive, typed conditions shared with the MCP registration. */
export const ROUTINE_CONDITION_SCHEMA: z.ZodType<RoutineCondition> = z.lazy(() => z.union([
  z.object({ operator: z.enum(["and", "or"]), children: z.array(ROUTINE_CONDITION_SCHEMA).min(1).max(16) }).strict(),
  z.object({ field: z.enum(["status", "assignee", "category", "priority", "effort", "property"]), propertyId: z.string().uuid().optional(), operator: z.enum(["eq", "neq", "in", "contains", "present", "absent", "gt", "gte", "lt", "lte"]), value: z.union([z.string().max(2000), z.array(z.string()).max(100), z.number(), z.boolean(), z.null()]).optional() }).strict(),
]));
export const ROUTINE_TRIGGER_SCHEMA = z.union([
  z.object({ type: z.literal("schedule") }).strict(),
  z.object({ type: z.literal("event"), event: z.enum(["issue.created", "issue.status_changed", "issue.column_emptied", "issue.assigned", "issue.comment_added", "feedback.received"]), status: z.string().optional(), assigneeId: z.string().uuid().optional(), issueId: z.string().uuid().optional(), delayMinutes: z.number().int().min(0).max(120).optional(), conditions: ROUTINE_CONDITION_SCHEMA.optional() }).strict(),
  z.object({ type: z.literal("database"), databaseId: z.string().uuid(), delayMinutes: z.number().int().min(0).max(120).optional(), conditions: ROUTINE_CONDITION_SCHEMA.optional() }).strict(),
]).describe("One trigger. Omit for a schedule; cadence fields are schedule-only. A status event requires its target status; issue.column_emptied requires the status of the column, and fires when the last issue leaves it (its conditions read that issue); a comment requires a followed issueId; a database requires databaseId. Conditions are nested and/or groups with children or typed leaves (field, operator, optional value/propertyId). An unmatched item stays armed until an edit satisfies the conditions; status exit cancels it, and so does an issue entering the emptied column. Resolve all IDs in this project. Max depth 6, 64 nodes, 16 KiB. No code or arbitrary expressions.");
/**
 * Nested AND/OR groups advertised to Numo's models. Two levels express
 * "A and (B or C)"; the server still accepts the full depth that
 * `lib/routine-triggers.ts` validates. Each level repeats the leaf schema in
 * both trigger branches of both tools, so this number is paid on every request.
 */
export const ROUTINE_CONDITION_GROUP_LEVELS = 2;

function referencesDefinition(node: unknown, ref: string): boolean {
  if (Array.isArray(node)) return node.some((child) => referencesDefinition(child, ref));
  if (!node || typeof node !== "object") return false;
  return Object.entries(node).some(([key, value]) =>
    (key === "$ref" && value === ref) || referencesDefinition(value, ref));
}

function inlineDefinition(node: unknown, ref: string, definition: unknown, levels: number): unknown {
  if (Array.isArray(node)) return node.map((child) => inlineDefinition(child, ref, definition, levels));
  if (!node || typeof node !== "object") return node;
  if ((node as { $ref?: unknown }).$ref === ref) return expandDefinition(ref, definition, levels);
  return Object.fromEntries(Object.entries(node).map(([key, value]) =>
    [key, inlineDefinition(value, ref, definition, levels)]));
}

/**
 * One level of a self-referencing `anyOf`: its recursive options point to the
 * next level, and the last level keeps only the options that do not recurse.
 */
function expandDefinition(ref: string, definition: unknown, levels: number): unknown {
  if (levels > 0) return inlineDefinition(definition, ref, definition, levels - 1);
  const options = (definition as { anyOf?: unknown[] }).anyOf;
  if (!Array.isArray(options)) throw new Error(`Cannot bound the recursive schema ${ref}`);
  const leaves = options.filter((option) => !referencesDefinition(option, ref));
  if (leaves.length === 0) throw new Error(`The recursive schema ${ref} has no terminal option`);
  return leaves.length === 1 ? leaves[0] : { ...(definition as object), anyOf: leaves };
}

/**
 * The trigger as plain JSON Schema, without `$defs` or `$ref` (MIN-950). Some
 * upstreams reject a recursive tool schema outright (Meta's Muse models answer
 * 400 "Recursive JSON schemas are not currently supported"), and Numo sends
 * every tool on every round, so one recursive schema broke the whole chat.
 * MCP keeps the recursive Zod schema: its clients resolve references.
 */
function boundedTriggerProperty(): Record<string, unknown> {
  const { $defs: definitions, $schema: _draft, ...trigger } = withoutUuidPatterns(z.toJSONSchema(
    ROUTINE_TRIGGER_SCHEMA,
    { target: "draft-2020-12" },
  )) as Record<string, unknown> & { $defs?: Record<string, unknown> };
  let property: unknown = trigger;
  for (const [name, definition] of Object.entries(definitions ?? {})) {
    property = inlineDefinition(property, `#/$defs/${name}`, definition, ROUTINE_CONDITION_GROUP_LEVELS);
  }
  if (JSON.stringify(property).includes("\"$ref\"")) {
    throw new Error("The routine trigger schema still references a definition");
  }
  return property as Record<string, unknown>;
}

const TRIGGER_PROPERTY = boundedTriggerProperty();

/** Complete `create_routine` parameters. */
export const CREATE_ROUTINE_PARAMETERS = {
  type: "object" as const,
  properties: {
    prompt: {
      type: "string",
      description:
        "The instruction Numo receives at every occurrence, in the user's language. It " +
        "must stand on its own: say what to look at, what counts as a finding, and " +
        "what to do with one. Numo may use Minddy tools; it cannot ask the owner " +
        "anything, so ask for a note when a decision is theirs.",
    },
    trigger: TRIGGER_PROPERTY,
    ...ROUTINE_SCHEDULE_PROPERTIES,
    max_spend_percent: MAX_SPEND_PERCENT_PROPERTY,
  } as Record<string, unknown>,
  // `minute`, `weekdays` and `days_of_month` stay outside `required`: the last
  // two depend on the schedule, and a field required but forbidden for some
  // frequencies is a trap. `timezone` IS required: a small model does not fill
  // an optional field, and a missing timezone runs the routine hours off without
  // anyone noticing. No `title`: minddy writes it from the instruction.
  required: ["prompt", "timezone"],
};

/** `update_routine` parameters — everything is optional except the target. */
export const UPDATE_ROUTINE_PARAMETERS = {
  type: "object" as const,
  properties: {
    routine_id: { type: "string", description: "Routine id, from list_routines." },
    prompt: {
      type: "string",
      description:
        "New instruction (REPLACES the current one). The routine's title is rewritten " +
        "from it automatically — there is no name to pass.",
    },
    enabled: {
      type: "boolean",
      description:
        "false pauses the routine without deleting it (its past runs stay readable); " +
        "true re-arms it on its next occurrence.",
    },
    trigger: TRIGGER_PROPERTY,
    ...ROUTINE_SCHEDULE_PROPERTIES,
    max_spend_percent: MAX_SPEND_PERCENT_PROPERTY,
  } as Record<string, unknown>,
  required: ["routine_id"],
};
