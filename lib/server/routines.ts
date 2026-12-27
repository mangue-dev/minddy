import "server-only";
import { mentionPlainText } from "@/lib/mention-link";
import { markdownForReader } from "@/lib/server/mention-access";

import { codeRoutineSettingsSchema, type CodeRoutineSettings } from "@/lib/code-agent/routine-settings";
import { readCodeDevice } from "@/lib/server/code-sessions/remote";
import { RoutineTriggerError, type RoutineTrigger } from "@/lib/routine-triggers";
import { validateRoutineTrigger } from "@/lib/server/routine-trigger-validation";

import { randomUUID } from "node:crypto";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeRoutine, encodeRoutine, routineContentValues } from
  "@/lib/server/routine-content";
import { getProjectAccess, hasProjectAccess } from "@/lib/server/project-access";
import { capability } from "@/lib/server/capabilities";
import { softDeleteItem } from "@/lib/server/trash";
import { syncDescriptionWrite } from "@/lib/server/description-collaboration";
import { promptToMarkdown } from "@/lib/prompt-document";
import { userHasByokKey } from "@/lib/server/agent/model";
import { getResolvedBilling } from "@/lib/server/billing-accounts";
import { isManagedAiEnabled } from "@/lib/managed-services";
import type { AssistantMention } from "@/lib/assistant-types";
import {
  DEFAULT_MAX_SPEND_PERCENT,
  NO_SPEND_CAP_PERCENT,
  clampSpendPercent,
} from "@/lib/routine-budget";
import { generateShortTitle, SHORT_TITLE_MODEL_KEY } from "@/lib/server/short-title";
import { hasInstancePlanBudget } from "@/lib/server/usage";
import { surfaceForModelKey } from "@/lib/ai-surfaces";
import { routineWorkflows, setRoutineWorkflow } from "@/lib/server/routine-workflows";
import type { RoutineWorkflow } from "@/lib/workflows/routine";
import {
  RoutineScheduleError,
  isRoutineFrequency,
  nextRunAt,
  type RoutineFrequency,
  type RoutineSchedule,
} from "@/lib/routine-schedule";

/**
 * The FACTORY of routines (MIN-185) — just one, for four doors.
 *
 * The wizard, Numo, and MCP tools all know how to create a routine; none of
 * those entry points owns validation. Project ownership, schedule consistency,
 * spending caps, and the next occurrence calculation all live here.
 *
 * **Only the OWNER of the project creates, modifies or deletes a routine.** A
 * routine commits a budget every Monday morning without anyone clicking:
 * it is up to the person who pays to set it. A member SEES it (read RLS is
 * `can_access_project`) and reads its executions, but is denied writing
 * in `403 ownerOnly` — just like project settings
 * (`update-project.ts`) and inviting members (`members.ts`). A repository is
 * deliberately not required here because many Numo routine tasks do not need
 * code delegation.
 */

export interface Routine {
  id: string;
  project_id: string;
  owner_id: string;
  title: string;
  prompt: string;
  prompt_mentions: AssistantMention[];
  base_branch: string | null;
  /**
 * Share of the plan's monthly usage budget that ONE passage has the right to spend
 * (1–100, 15 by default). See `routineRunBudgetUsd`.
 */
  max_spend_percent: number;
  /** What its code agent runs with (MIN-1362); absent or null, it starts a Numo conversation. */
  code_settings?: CodeRoutineSettings | null;
  /** The workflow its code agent follows (MIN-1284), attached to what a person reads. */
  workflow?: RoutineWorkflow | null;
  trigger?: RoutineTrigger;
  trigger_type?: RoutineTrigger["type"];
  trigger_revision?: number;
  legacy_source_key?: string | null;
  waiting_count?: number;
  trigger_error?: string | null;
  frequency: RoutineFrequency;
  hour: number;
  minute: number;
  weekdays: number[];
  days_of_month: number[];
  timezone: string;
  enabled: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  /** CODE of the last missed passage, never a sentence — the UI translates. */
  last_error: RoutineErrorCode | string | null;
  created_at: string;
  updated_at: string;
}

/** Missed passage reasons, written by the cron and translated by the UI. */
export type RoutineErrorCode =
  | "quota"
  | "managedServiceUnavailable"
  | "launchFailed";

export type RoutineErrorKey =
  | "projectNotFound"
  | "ownerOnly"
  | "routineNotFound"
  | "promptRequired"
  | "invalidTrigger"
  | "invalidCode"
  | "codeScheduleOnly"
  | "codeInstructionLocked"
  | "invalidWorkflow"
  | "invalidSchedule"
  | "unknownTimezone"
  | "noFieldsToUpdate"
  | "schedulerUnavailable"
  | "databaseError";

export type RoutineResult<T> =
  | { ok: true; routine: T }
  | {
      ok: false;
      status: number;
      errorKey: RoutineErrorKey;
      /** Cadence refusal code (`invalidWeekday`, `invalidHour`…). */
      scheduleCode?: string;
    };

/** Writing terminals — beyond that we truncate, like everywhere else (MIN-118). */
const MAX_TITLE_LENGTH = 120;
const MAX_PROMPT_LENGTH = 20_000;

/**
 * What one occurrence of this routine may spend, in USD. The cap is carried by
 * the parent Numo turn and shared with any workers it delegates.
 *
 * `null` = no own ceiling, and this is true in two cases :
 * - **100%**, the setting which says "only my quota limits me" (the old
 * behavior, kept accessible);
 * - **BYOK**, where the budget of the plan no longer limits anything: the user pays his
 * tokens, and a percentage of the included plan budget does not apply.
 *
 * The basis is the PLAN budget and not the rest of the month: a ceiling which
 * would melt with consumption would make the routine work less and less less
 * far as the month progresses, without its setting having changed. What
 * limits the remainder is the quota — the other half of the `min()` of the loop.
 */
export async function routineRunBudgetUsd(routine: {
  owner_id: string;
  max_spend_percent: number;
}): Promise<number | null> {
  const percent = clampSpendPercent(routine.max_spend_percent);
  if (percent >= NO_SPEND_CAP_PERCENT) return null;
  // An occurrence runs on the assistant surface: a validated BYOK key is not
  // metered, and on a self-hosted instance the tokens belong to the operator.
  if (await userHasByokKey(routine.owner_id, "assistant")) return null;
  if (!isManagedAiEnabled()) return null;
  const { plan } = await getResolvedBilling(routine.owner_id);
  return (plan.includedUsageUsd * percent) / 100;
}

export interface CreateRoutineInput {
  projectId: string;
  /** Who asks. The owner check applies to this account, whatever the entry point. */
  actorId: string;
  /**
   * No title: a small model writes it from the instruction, here and nowhere
   * else (see `titleFor`). No entry point accepts one: a typed name is one
   * more field to fill in, and it stops matching the instruction at the first
   * rewrite.
   */
  prompt: string;
  promptMentions?: AssistantMention[] | null;
  /** Per-occurrence cap as a percentage of monthly usage (1–100). Default: 15. */
  maxSpendPercent?: number | null;
  /** Runs a code agent with these settings rather than Numo (MIN-1362). */
  code?: unknown;
  /** The workflow that code agent follows: one of minddy's, or the project's (MIN-1284). */
  workflow?: string | null;
  trigger?: unknown;
  frequency?: string;
  hour?: number;
  minute?: number | null;
  weekdays?: number[] | null;
  daysOfMonth?: number[] | null;
  timezone: string;
  enabled?: boolean;
  /** Internal, idempotent archive conversion key; never exposed by creation doors. */
  legacySourceKey?: string;
}

/** Cadence fields read from raw input, normalized. */
function toSchedule(input: {
  frequency: string;
  hour: number;
  minute?: number | null;
  weekdays?: number[] | null;
  daysOfMonth?: number[] | null;
  timezone: string;
}): RoutineSchedule {
  const frequency = isRoutineFrequency(input.frequency) ? input.frequency : "weekly";
  // Deduplicated and sorted upon entry: twice on the same day is not two
  // occurrences, and the order of entry does not have to survive until display.
  const uniq = (days: number[] | null | undefined) =>
    [...new Set(days ?? [])].sort((a, b) => a - b);
  return {
    frequency,
    hour: Number(input.hour),
    minute: Number(input.minute ?? 0),
    // Daytime fields ONLY exist for their cadence: let them drag
    // from one cadence to another would make `assertSchedule` seem like a whim.
    weekdays: frequency === "weekly" ? uniq(input.weekdays) : [],
    daysOfMonth: frequency === "monthly" ? uniq(input.daysOfMonth) : [],
    timezone: String(input.timezone ?? ""),
  };
}

/**
 * The TITLE of a routine: written by the small model which already names the
 * notebook sessions and Numo's conversations, from its instruction.
 *
 * It is never asked of the user, and it is rewritten each time the
 * instruction changes: a name typed once stops describing the routine at the
 * first rewrite, and nobody thinks to correct it. The call costs about a
 * thousand tokens once per edit, against the per-run title that MIN-185
 * removed, which was paid on every run.
 *
 * The expense is that of routine (`routine_code`), like everything else it
 * does.
 *
 * Fallback if the model does not respond: the first sentence of the instruction,
 * cut off. An untitled routine has no readable line in the column. The same
 * fallback, without a call, when the account's usage plan on a self-hosted
 * instance leaves it no instance AI for the title (MIN-864).
 */
async function titleFor(prompt: string, userId: string, projectId: string): Promise<string> {
  // Typed mentions (MIN-872) read as the names their author sees.
  const text = mentionPlainText(await markdownForReader(userId, prompt));
  const budget = await hasInstancePlanBudget(userId, surfaceForModelKey(SHORT_TITLE_MODEL_KEY), SHORT_TITLE_MODEL_KEY);
  const generated = budget
    ? await generateShortTitle({
        text,
        kind: "note",
        // The language of the title is that of the instruction, without having to
        // know here — this is the person who wrote it.
        locale: "auto",
        usage: { feature: "routine_code", userId, projectId },
      }).catch(() => null)
    : null;
  if (generated?.trim()) return generated.trim().slice(0, MAX_TITLE_LENGTH);
  const first = text.trim().split(/[.\n!?]/)[0]?.trim() ?? "";
  return (first || text.trim()).slice(0, MAX_TITLE_LENGTH);
}

/** Translates a cadence refusal into a factory result. */
function scheduleRefusal(err: unknown): Extract<RoutineResult<never>, { ok: false }> | null {
  if (!(err instanceof RoutineScheduleError)) return null;
  return err.code === "unknownTimezone"
    ? { ok: false, status: 400, errorKey: "unknownTimezone", scheduleCode: err.code }
    : { ok: false, status: 400, errorKey: "invalidSchedule", scheduleCode: err.code };
}

/**
 * The settings of a code routine: they name one of the actor's own computers.
 * A teammate's shared runner is refused, for the agent has full access and
 * nobody watches it.
 */
async function codeSettings(value: unknown, actorId: string): Promise<CodeRoutineSettings | null> {
  const parsed = codeRoutineSettingsSchema.safeParse(value);
  return parsed.success && await readCodeDevice(actorId, parsed.data.deviceId) ? parsed.data : null;
}

/** Creates a routine. Project owner only. */
export async function createRoutine(
  input: CreateRoutineInput,
): Promise<RoutineResult<Routine>> {
  const access = await getProjectAccess(input.actorId, input.projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  // Guard BEFORE everything else: no need to validate a cadence that we are going to
  // refuse, and the refusal must be the same regardless of the door.
  if (!access.isOwner) return { ok: false, status: 403, errorKey: "ownerOnly" };
  // A routine runs from the scheduler; without one it would never run (MIN-863).
  if (!capability("scheduler").configured) {
    return { ok: false, status: 503, errorKey: "schedulerUnavailable" };
  }

  const prompt = input.prompt?.trim() ?? "";
  if (!prompt) return { ok: false, status: 400, errorKey: "promptRequired" };

  let trigger: RoutineTrigger;
  try { trigger = await validateRoutineTrigger(input.trigger, input.projectId, input.actorId); }
  catch (error) {
    if (error instanceof RoutineTriggerError) return { ok: false, status: 400, errorKey: "invalidTrigger", scheduleCode: error.code };
    throw error;
  }
  if (trigger.type !== "schedule" && [input.frequency, input.hour, input.minute, input.weekdays, input.daysOfMonth].some(v => v != null)) {
    return { ok: false, status: 400, errorKey: "invalidTrigger" };
  }
  let code: CodeRoutineSettings | null = null;
  if (input.code != null) {
    if (trigger.type !== "schedule") return { ok: false, status: 400, errorKey: "codeScheduleOnly" };
    code = await codeSettings(input.code, input.actorId);
    if (!code) return { ok: false, status: 400, errorKey: "invalidCode" };
  }
  // Only the code agent follows one.
  if (input.workflow && !code) return { ok: false, status: 400, errorKey: "invalidWorkflow" };
  const schedule = toSchedule(trigger.type === "schedule" ? { ...input, frequency: input.frequency ?? "weekly", hour: input.hour ?? 9 } : { frequency: "daily", hour: 0, timezone: input.timezone });
  let next: Date;
  try {
    next = nextRunAt(schedule, new Date());
  } catch (err) {
    const refusal = scheduleRefusal(err);
    if (refusal) return refusal;
    throw err;
  }

  // The title LAST: after all the refusals, to avoid paying a call from
  // naming a routine that we are about to refuse.
  const title = await titleFor(prompt, input.actorId, input.projectId);
  const enabled = input.enabled !== false;
  const service = getServiceClient();
  const row = await encodeRoutine({
      id: randomUUID(),
      project_id: input.projectId,
      owner_id: input.actorId,
      title,
      ...(code ? { code_settings: code } : {}),
      trigger,
      trigger_type: trigger.type,
      trigger_revision: 1,
      ...(input.legacySourceKey ? { legacy_source_key: input.legacySourceKey } : {}),
      prompt: prompt.slice(0, MAX_PROMPT_LENGTH),
      prompt_mentions: input.promptMentions?.length ? input.promptMentions : [],
      base_branch: null,
      last_error: null,
      max_spend_percent: input.maxSpendPercent == null
        ? DEFAULT_MAX_SPEND_PERCENT : clampSpendPercent(input.maxSpendPercent),
      frequency: schedule.frequency,
      hour: schedule.hour,
      minute: schedule.minute,
      weekdays: schedule.weekdays,
      days_of_month: schedule.daysOfMonth,
      timezone: schedule.timezone,
      enabled,
      next_run_at: enabled && trigger.type === "schedule" ? next.toISOString() : null,
    }, { service });
  const { data, error } = await service
    .from("agent_routines")
    .insert(row)
    .select("*")
    .single();
  if (error || !data) {
    console.error("[routines] create failed:", error?.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const created = await decodeRoutine(data, input.actorId) as unknown as Routine;
  if (!input.workflow) return { ok: true, routine: created };
  const refused = await followWorkflow(created, input.workflow, input.actorId);
  if (refused) {
    // Without its method it would do something else than what was asked.
    await service.from("agent_routines").delete().eq("id", created.id);
    return refused;
  }
  return { ok: true, routine: await withWorkflow(created, input.actorId) };
}

/** Gives the routine its workflow, or takes it off; the refusal when it cannot. */
async function followWorkflow(routine: Pick<Routine, "id" | "project_id">, workflowId: string | null, actorId: string,
  version?: number): Promise<Extract<RoutineResult<never>, { ok: false }> | null> {
  try {
    return await setRoutineWorkflow({ routineId: routine.id, projectId: routine.project_id, workflowId, actorId, version })
      ? null : { ok: false, status: 409, errorKey: "invalidWorkflow" };
  } catch (error) {
    console.error("[routines] workflow failed:", (error as Error).message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
}

/** The routine with the workflow its code agent follows. */
async function withWorkflow(routine: Routine, actorId: string): Promise<Routine> {
  if (!routine.code_settings) return routine;
  return { ...routine, workflow: (await routineWorkflows([routine.id], actorId)).get(routine.id) ?? null };
}

export interface UpdateRoutineInput {
  trigger?: unknown;
  /** New settings of its code agent; null hands it back to Numo (MIN-1362). */
  code?: unknown;
  /**
   * The workflow its code agent follows from now on, null for none (MIN-1284).
   * Naming the current one again accepts the project's latest version, which
   * `workflowVersion` says the owner read.
   */
  workflow?: string | null;
  workflowVersion?: number;
  /**
   * A model asks, not the owner themselves. It may not say what a code routine
   * does: that agent has full access to the owner's computer, and what the
   * model read may come from anyone.
   */
  byAgent?: boolean;
  routineId: string;
  actorId: string;
  /**
   * The project the caller was authorized in (an agent tool call): a routine
   * of another project is not found, whatever the caller may do there.
   */
  projectId?: string;
  /** Rewriting the instruction rewrites the title (see `titleFor`). */
  prompt?: string;
  promptMentions?: AssistantMention[] | null;
  /**
   * The instruction is the live document's Markdown, written by its
   * materialization (MIN-832): the document already holds it, and the title
   * is redone once typing rests (`refreshTitle`), not on every pause.
   */
  promptFromDocument?: boolean;
  /** Redo the title from the instruction as it now stands. */
  refreshTitle?: boolean;
  /** New per-occurrence cap as a percentage of monthly usage (1–100). */
  maxSpendPercent?: number | null;
  frequency?: string;
  hour?: number;
  minute?: number | null;
  weekdays?: number[] | null;
  daysOfMonth?: number[] | null;
  timezone?: string;
  enabled?: boolean;
}

/**
 * Modifies a routine. Owner alone.
 *
 * Any key to the cadence or to `enabled` RECALCULATES `next_run_at`: without that,
 * changing the time would not change anything before the next passage — and reactivating
 * a routine would make it start on an expired deadline, so immediately.
 */
export async function updateRoutine(
  input: UpdateRoutineInput,
  attempt = 0,
): Promise<RoutineResult<Routine>> {
  const service = getServiceClient();
  const { data: current } = await service
    .from("agent_routines")
    .select("*")
    // A trashed routine cannot be modified: it is first restored.
    .is("deleted_at", null)
    .eq("id", input.routineId)
    .maybeSingle();
  if (!current) return { ok: false, status: 404, errorKey: "routineNotFound" };
  if (input.projectId !== undefined && current.project_id !== input.projectId) {
    return { ok: false, status: 404, errorKey: "routineNotFound" };
  }
  const access = await getProjectAccess(input.actorId, current.project_id as string);
  if (!access) return { ok: false, status: 404, errorKey: "routineNotFound" };
  if (!access.isOwner) return { ok: false, status: 403, errorKey: "ownerOnly" };
  // Resuming a paused routine needs the scheduler that runs it (MIN-863);
  // pausing, editing and deleting stay open.
  if (input.enabled === true && current.enabled !== true && !capability("scheduler").configured) {
    return { ok: false, status: 503, errorKey: "schedulerUnavailable" };
  }
  const routine = await decodeRoutine(current, input.actorId) as unknown as Routine;

  if (input.byAgent && routine.code_settings && (input.prompt !== undefined || input.trigger !== undefined || input.workflow !== undefined)) {
    return { ok: false, status: 403, errorKey: "codeInstructionLocked" };
  }

  const updates: Record<string, unknown> = {};
  let trigger = routine.trigger ?? { type: "schedule" } as RoutineTrigger;
  if (input.trigger !== undefined || input.enabled === true) {
    try { trigger = await validateRoutineTrigger(input.trigger ?? trigger, routine.project_id, input.actorId); }
    catch (error) {
      if (error instanceof RoutineTriggerError) return { ok: false, status: 400, errorKey: "invalidTrigger", scheduleCode: error.code };
      throw error;
    }
    updates.trigger = trigger;
    updates.trigger_type = trigger.type;
  }
  if (trigger.type !== "schedule" && [input.frequency, input.hour, input.minute, input.weekdays, input.daysOfMonth].some(v => v != null)) {
    return { ok: false, status: 400, errorKey: "invalidTrigger" };
  }
  if (input.code !== undefined) {
    const code = input.code === null ? null : await codeSettings(input.code, input.actorId);
    if (input.code !== null && !code) return { ok: false, status: 400, errorKey: "invalidCode" };
    updates.code_settings = code;
  }
  if ((input.code === undefined ? routine.code_settings : updates.code_settings) && trigger.type !== "schedule") {
    return { ok: false, status: 400, errorKey: "codeScheduleOnly" };
  }
  const runsCode = !!(input.code === undefined ? routine.code_settings : updates.code_settings);
  if (input.workflow && !runsCode) return { ok: false, status: 400, errorKey: "invalidWorkflow" };
  // Handed back to Numo, it follows none.
  const workflow = runsCode ? input.workflow : routine.code_settings ? null : undefined;
  if (workflow !== undefined && attempt === 0) {
    const refused = await followWorkflow(routine, workflow, input.actorId, input.workflowVersion);
    if (refused) return refused;
    // The other screens learn it from the routine's own row.
    updates.updated_at = new Date().toISOString();
  }
  if (typeof input.prompt === "string") {
    const prompt = input.prompt.trim();
    if (!prompt) return { ok: false, status: 400, errorKey: "promptRequired" };
    updates.prompt = prompt.slice(0, MAX_PROMPT_LENGTH);
    // The title FOLLOWS the instruction. A routine whose work has been rewritten
    // would otherwise keep the name of what she did before — and that’s the name
    // which we read in the column to decide if it is still useful.
    if (prompt !== routine.prompt) {
      if (!input.promptFromDocument) updates.title = await titleFor(prompt, input.actorId, routine.project_id);
      if (input.promptMentions === undefined) updates.prompt_mentions = [];
    }
  }
  if (input.refreshTitle) {
    updates.title = await titleFor(String(updates.prompt ?? routine.prompt), input.actorId, routine.project_id);
  }
  if (input.promptMentions !== undefined) {
    updates.prompt_mentions = input.promptMentions?.length
      ? input.promptMentions
      : [];
  }
  if (input.maxSpendPercent != null) {
    updates.max_spend_percent = clampSpendPercent(input.maxSpendPercent);
  }

  // The cadence is reread ENTIRELY, merging what exists and what changes:
  // validating an isolated field would allow “monthly + a weekday” to pass,
  // which is only consistent with two.
  const cadenceTouched =
    input.frequency !== undefined ||
    input.hour !== undefined ||
    input.minute !== undefined ||
    input.weekdays !== undefined ||
    input.daysOfMonth !== undefined ||
    input.timezone !== undefined;
  const enabledTouched = typeof input.enabled === "boolean";
  const enabled = enabledTouched ? (input.enabled as boolean) : routine.enabled;

  let schedule: RoutineSchedule | null = null;
  if (cadenceTouched || enabledTouched || input.trigger !== undefined) {
    schedule = toSchedule({
      frequency: input.frequency ?? routine.frequency,
      hour: input.hour ?? routine.hour,
      minute: input.minute ?? routine.minute,
      weekdays: input.weekdays !== undefined ? input.weekdays : routine.weekdays,
      daysOfMonth:
        input.daysOfMonth !== undefined ? input.daysOfMonth : routine.days_of_month,
      timezone: input.timezone ?? routine.timezone,
    });
    try {
      const next = nextRunAt(schedule, new Date());
      updates.next_run_at = enabled && trigger.type === "schedule" ? next.toISOString() : null;
    } catch (err) {
      const refusal = scheduleRefusal(err);
      if (refusal) return refusal;
      throw err;
    }
    if (cadenceTouched) {
      updates.frequency = schedule.frequency;
      updates.hour = schedule.hour;
      updates.minute = schedule.minute;
      updates.weekdays = schedule.weekdays;
      updates.days_of_month = schedule.daysOfMonth;
      updates.timezone = schedule.timezone;
    }
    if (enabledTouched) updates.enabled = enabled;
  }

  if (Object.keys(updates).length === 0) {
    return { ok: false, status: 400, errorKey: "noFieldsToUpdate" };
  }

  const encoded = await encodeRoutine({ ...routine, ...updates,
    encryption_version: current.encryption_version }, { service });
  let query = service
    .from("agent_routines")
    .update({ ...updates, ...routineContentValues(encoded) })
    .eq("id", input.routineId);
  if (current.content_revision !== undefined) {
    query = query.eq("content_revision", current.content_revision);
  }
  const { data, error } = await query.select("*").maybeSingle();
  if (!error && !data && attempt < 2) return updateRoutine(input, attempt + 1);
  if (error || !data) {
    console.error("[routines] update failed:", error?.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const updated = await decodeRoutine(data, input.actorId) as unknown as Routine;
  // The live instruction (MIN-832): a rewrite from Numo, MCP or a saved form
  // reaches the open editors as steps, rebased over their typing.
  if (!input.promptFromDocument && ("prompt" in updates || "prompt_mentions" in updates) &&
      (updated.prompt !== routine.prompt ||
        JSON.stringify(updated.prompt_mentions) !== JSON.stringify(routine.prompt_mentions))) {
    await syncDescriptionWrite({
      kind: "routine",
      id: updated.id,
      projectId: updated.project_id,
      markdown: promptToMarkdown(updated.prompt, updated.prompt_mentions ?? []),
      authorId: input.actorId,
    });
  }
  return { ok: true, routine: await withWorkflow(updated, input.actorId) };
}

/**
 * Deletes a routine — in the TRASH (MIN-201), not for good.
 *
 * This used to be a hard `delete` that took every run with it: the
 * conversations they wrote vanished in one click, with no way back. A routine
 * now goes to the trash like issues, objectives, feedback and projects:
 * marked, hidden from the app, restorable for 30 days exactly as it was
 * (cadence, instruction, model, limit and history), since nothing is detached.
 * The nightly purge decides what happens after that.
 *
 * The owner check and the write both live in `softDeleteItem`: two
 * implementations of "trash a routine" (here, and for the trash screen and
 * the Numo tool) would drift apart.
 */
export async function deleteRoutine(input: {
  routineId: string;
  actorId: string;
  /** As in `UpdateRoutineInput`: a routine of another project is not found. */
  projectId?: string;
}): Promise<{ ok: true } | Extract<RoutineResult<never>, { ok: false }>> {
  if (input.projectId !== undefined) {
    const { data } = await getServiceClient().from("agent_routines")
      .select("project_id").eq("id", input.routineId).maybeSingle();
    if (data?.project_id !== input.projectId) return { ok: false, status: 404, errorKey: "routineNotFound" };
  }
  const result = await softDeleteItem("routine", input.routineId, input.actorId);
  if (result.ok) return { ok: true };
  // For a routine the trash returns only these three keys; the fallback covers
  // any other rather than pass on a key the UI cannot translate.
  const errorKey: RoutineErrorKey =
    result.errorKey === "routineNotFound" || result.errorKey === "ownerOnly"
      ? result.errorKey
      : "databaseError";
  return { ok: false, status: result.status, errorKey };
}

/**
 * A routine by its id, with caller access (read = members). A
 * trash routine no longer exists for anyone (MIN-201): it is
 * restored from the trash, it is not reread by its old URL.
 */
async function routineWaitingState(routine: Routine): Promise<Routine> {
  if (!routine.trigger || routine.trigger.type === "schedule") return routine;
  const result = await getServiceClient().from("routine_armings").select("state,error_code")
    .eq("routine_id", routine.id).eq("revision", routine.trigger_revision ?? 1)
    .in("state", ["armed", "reserved", "failed"]);
  if (result.error) throw new Error(result.error.message);
  return { ...routine, waiting_count: (result.data ?? []).filter(a => a.state !== "failed").length,
    trigger_error: result.data?.find(a => a.error_code)?.error_code ?? null };
}

/** A routine row read for the detail view, with the caller's access decision. */
export type RoutineDetailRead = {
  row: Record<string, unknown>;
  isOwner: boolean;
} | null;

/**
 * The routine row and the caller's access to its project, still undecoded. A
 * side-effect-free read (no decryption, no audit), so a route can start it while
 * the live session check runs; `getRoutineForUser` decodes it afterwards.
 */
export async function readRoutineDetail(
  routineId: string,
  userId: string,
): Promise<RoutineDetailRead> {
  const service = getServiceClient();
  const { data } = await service
    .from("agent_routines")
    .select("*")
    .eq("id", routineId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  // The access decision without decoding the project, which the detail never uses.
  const access = await hasProjectAccess(userId, data.project_id as string);
  return access ? { row: data, isOwner: access.isOwner } : null;
}

export async function getRoutineForUser(
  routineId: string,
  userId: string,
  prefetched?: RoutineDetailRead,
): Promise<{ routine: Routine; isOwner: boolean } | null> {
  const found = prefetched === undefined ? await readRoutineDetail(routineId, userId) : prefetched;
  if (!found) return null;
  return { routine: await withWorkflow(await routineWaitingState(await decodeRoutine(found.row, userId) as unknown as Routine), userId),
    isOwner: found.isOwner };
}

/** The accessible routine rows of a user, still undecoded. */
export type RoutineListRead = Array<Routine & { projects?: unknown }>;

/**
 * The stored rows behind `listRoutinesForUser`: project ids, then the routines
 * of those projects. Side-effect free, so a route can start it while the live
 * session check runs.
 */
export async function readRoutineList(userId: string): Promise<RoutineListRead> {
  const service = getServiceClient();
  const [{ data: owned }, { data: member }] = await Promise.all([
    service
      .from("projects")
      .select("id")
      .eq("owner_id", userId)
      .is("deleted_at", null),
    service
      .from("project_members")
      .select("project_id")
      .eq("user_id", userId),
  ]);
  const ids = new Set<string>([
    ...((owned ?? []) as { id: string }[]).map((p) => p.id),
    ...((member ?? []) as { project_id: string }[]).map((m) => m.project_id),
  ]);
  if (ids.size === 0) return [];

  const { data } = await service
    .from("agent_routines")
    // Same guard as the cron scan: a trashed project leaves the
    // list. Path "member" cannot filter `deleted_at` itself
    // (`project_members` does not carry it), and without this join a member
    // read in the column a routine whose detail corresponds to 404 —
    // `getProjectAccess` discards trashed projects.
    .select("*, projects!inner(deleted_at)")
    .is("projects.deleted_at", null)
    // And the routine itself, trashed in turn (MIN-201).
    .is("deleted_at", null)
    .in("project_id", [...ids])
    .order("created_at", { ascending: false });
  return (data ?? []) as RoutineListRead;
}

/**
 * Project routines accessible to the user — owner AND members. The
 * reading is open: a member must be able to see what is running on the repository
 * that they share, even if they cannot put it down or stop it.
 */
export async function listRoutinesForUser(
  userId: string,
  prefetched?: RoutineListRead,
): Promise<Routine[]> {
  const rows = prefetched ?? await readRoutineList(userId);
  const [routines, workflows] = await Promise.all([
    Promise.all(rows.map(async ({ projects: _joined, ...routine }) =>
      await routineWaitingState(await decodeRoutine(routine, userId) as unknown as Routine))),
    routineWorkflows(rows.filter((routine) => routine.code_settings).map((routine) => routine.id), userId),
  ]);
  return routines.map((routine) => (routine.code_settings
    ? { ...routine, workflow: workflows.get(routine.id) ?? null } : routine));
}

/**
 * Routines whose deadline has passed — scanning the cron.
 *
 * **A project in the TRASH no longer makes anyone work.** Deleting
 * of a project is gentle (`deleted_at`, MIN-133): the routine survives sa
 * line — and without this filter it would start every Monday on a project that
 * its owner believes deleted, by spending his budget, without appearing anywhere
 * share in the screen (`listRoutinesForUser` excludes trashed projects,
 * like `getProjectAccess`). Same doctrine as the automation engine,
 * which excludes trashed projects from its own scanning.
 *
 * **A routine in the trash either** (MIN-201): its deadline remains armed
 * so that the restoration returns it as it is, and without this filter it
 * would leave during its retention as if nothing had happened.
 *
 * The join is INTERNAL and the filter is IN the query, never after:
 * discarded in JS, a trashed project routine would keep its place at the top of
 * the window (its deadline does not moves more, so it always sorts first) and
 * would starve live routines.
 */
export async function dueRoutines(limit = 20): Promise<Routine[]> {
  const service = getServiceClient();
  const { data } = await service
    .from("agent_routines")
    .select("*, projects!inner(deleted_at)")
    .is("projects.deleted_at", null)
    .is("deleted_at", null)
    .eq("enabled", true)
    .not("next_run_at", "is", null)
    .lte("next_run_at", new Date().toISOString())
    .order("next_run_at", { ascending: true })
    .limit(limit);
  // The join adds a key to the return: it does not travel further.
  return Promise.all(((data ?? []) as Array<Routine & { projects?: unknown }>)
    .map(async ({ projects: _joined, ...routine }) =>
      await decodeRoutine(routine) as unknown as Routine));
}

/**
 * RESERVES a deadline: compare-and-set on `next_run_at`. This is the ONLY
 * lock against a double start — two overlapping crons read the same
 * routine, only one wins the write, the other leaves without casting anything.
 *
 * We advance the deadline BEFORE launching, and we never make up for missed passages
 *: a routine left for three days without a budget starts again tomorrow, it does not
 * play three times.
 */
export async function claimRoutine(
  routine: Routine,
): Promise<{ claimed: boolean; nextRunAt: string | null }> {
  if (routine.trigger_type && routine.trigger_type !== "schedule") return { claimed: false, nextRunAt: null };
  if (!routine.next_run_at) return { claimed: false, nextRunAt: null };
  const schedule = routineSchedule(routine);
  let next: string | null;
  try {
    // Since NOW and not since the missed deadline: a reawakened routine
    // late must start again on the next real occurrence.
    next = nextRunAt(schedule, new Date()).toISOString();
  } catch {
    // Cadence become unreadable (time zone removed from ICU, data tinkered with): we
    // disarm rather than replaying it in a loop each time the cron wakes up.
    next = null;
  }

  const service = getServiceClient();
  const { data, error } = await service
    .from("agent_routines")
    .update({ next_run_at: next, last_run_at: new Date().toISOString() })
    .eq("id", routine.id)
    // The compare-and-set: the deadline that we read must still be there.
    .eq("next_run_at", routine.next_run_at)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[routines] claim failed:", error.message);
    return { claimed: false, nextRunAt: null };
  }
  return { claimed: !!data, nextRunAt: next };
}

/**
 * "Launch now": the pass is not the one on the calendar, but it's in
 * is a — `last_run_at` says so, and the alert for the previous pass goes off,
 * exactly like the cron does when its launch leaves.
 *
 * Without that, a hand-triggered pass left `last_run_at` on the previous
 * deadline, and the two surfaces that render it (cat's `list_routines` and
 * MCP, both announced as "when it ran for the last
 * time") responded next to it. **`next_run_at` is not affected**: try your
 * routine on a Tuesday does not skip the following Monday.
 */
export async function stampRoutineLaunched(routineId: string): Promise<void> {
  const service = getServiceClient();
  const { error } = await service
    .from("agent_routines")
    .update({ last_run_at: new Date().toISOString(), last_error: null })
    .eq("id", routineId);
  if (error) console.error("[routines] stamp launch failed:", error.message);
}

/**
 * Writes the reason for the last pass — a CODE, never a phrase. `null` clears
 * (a passage that restarts normally should clear the alert from the screen).
 */
export async function stampRoutineError(
  routineId: string,
  code: RoutineErrorCode | null,
): Promise<void> {
  const service = getServiceClient();
  const { error } = await service
    .from("agent_routines")
    .update({ last_error: code })
    .eq("id", routineId);
  if (error) console.error("[routines] stamp error failed:", error.message);
}

/** The cadence of a routine, such as `describeSchedule`/`nextRunAt` expects it. */
export function routineSchedule(routine: Routine): RoutineSchedule {
  if (routine.trigger_type && routine.trigger_type !== "schedule") throw new RoutineTriggerError("scheduleOnly");
  return {
    frequency: routine.frequency,
    hour: routine.hour,
    minute: routine.minute,
    weekdays: routine.weekdays,
    daysOfMonth: routine.days_of_month,
    timezone: routine.timezone,
  };
}
