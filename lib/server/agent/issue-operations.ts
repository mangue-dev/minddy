import "server-only";

import {
  MAX_PLAN_LENGTH,
  appendToPlan,
  parsePlan,
  setTaskState,
  type PlanTaskState,
} from "@/lib/plan";
import { isDoneByCodeWork } from "@/lib/server/agent/issue-status-sync";
import { issueStore } from "@/lib/server/issue-store";
import {
  MAX_DESCRIPTION_LENGTH,
  updateIssueFields,
  type UpdateIssueResult,
} from "@/lib/server/update-issue";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Issue operations that Numo and the MCP run the same way (MIN-1116). Each
 * surface keeps its own argument parsing, scoping and result envelope; the
 * rule itself lives here once.
 */

/** Whether code work completed the issue. A failed read lets the write through. */
async function doneByCodeWork(issueId: string): Promise<boolean> {
  try {
    return await isDoneByCodeWork(issueId);
  } catch {
    console.error("[agent] code work status read failed");
    return false;
  }
}

export interface AgentIssueUpdate {
  issueId: string;
  actorId: string;
  input: Record<string, unknown>;
  /** The caller asked, in words, to reopen work that code completed. */
  reopen?: boolean;
  /** Attribution of the write: Numo, or an MCP key. */
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}

export type AgentIssueUpdateOutcome =
  | {
      /** `null`: nothing was left to write once the status was kept. */
      result: UpdateIssueResult | null;
      /** The status the caller asked for and the rule refused. */
      statusKept: { requested: string } | null;
    };

/**
 * Writes the fields an agent sent. An agent closing its task must not reopen
 * what its own push just completed (MIN-1067): when a merged pull request or a
 * commit that closes the issue made it done, a status other than done is left
 * out and the other fields are written, unless `reopen` is set.
 */
export async function updateIssueForAgent(
  update: AgentIssueUpdate,
): Promise<AgentIssueUpdateOutcome> {
  let input = update.input;
  let statusKept: { requested: string } | null = null;
  const requested = input.status;
  if (
    !update.reopen &&
    typeof requested === "string" &&
    requested !== "done" &&
    (await doneByCodeWork(update.issueId))
  ) {
    const { status: _kept, ...rest } = input;
    input = rest;
    statusKept = { requested };
  }
  if (Object.keys(input).length === 0) return { result: null, statusKept };
  const result = await updateIssueFields({
    issueId: update.issueId,
    actorId: update.actorId,
    input,
    viaAssistant: update.viaAssistant,
    mcpKeyId: update.mcpKeyId,
  });
  return { result, statusKept };
}

/** The sentence both surfaces give when a status is kept (MIN-1067). */
export function statusKeptReason(identifier: string): string {
  return (
    `${identifier} stays done: a merged pull request or a commit that closes it ` +
    "on the default branch completed it. Pass reopen: true only if the user " +
    "asked to reopen it."
  );
}

export type PlanTaskChange = { index: number; state: PlanTaskState };

/**
 * Flips the state of plan tasks. All or nothing: a stale index points at
 * another task, so one bad index refuses the whole batch.
 */
export function applyPlanTaskChanges(
  plan: string,
  changes: readonly PlanTaskChange[],
):
  | { ok: true; plan: string }
  | { ok: false; invalid: number[]; taskCount: number } {
  const parsed = parsePlan(plan);
  const invalid = [...new Set(changes.map((c) => c.index).filter((i) => !parsed.tasks[i]))];
  if (invalid.length > 0) return { ok: false, invalid, taskCount: parsed.tasks.length };
  let next = plan;
  for (const change of changes) {
    // setTaskState only rewrites the state marker, so line numbers stay stable.
    next = setTaskState(next, parsed.tasks[change.index].line, change.state);
  }
  return { ok: true, plan: next };
}

/**
 * Appends a block to the plan or the description. The plan keeps its
 * `## Questions` section last, so a new checkbox is not read as a question.
 */
export function appendBlockToIssueText(
  current: string,
  field: "plan" | "description",
  markdown: string,
  section: string | null,
):
  | { ok: true; text: string }
  | { ok: false; reason: "sectionNotFound" }
  | { ok: false; reason: "tooLong"; cap: number; length: number } {
  const next = appendToPlan(current, markdown, section, { beforeQuestions: field === "plan" });
  if (next === null) return { ok: false, reason: "sectionNotFound" };
  const cap = field === "plan" ? MAX_PLAN_LENGTH : MAX_DESCRIPTION_LENGTH;
  if (next.length > cap) return { ok: false, reason: "tooLong", cap, length: next.length };
  return { ok: true, text: next };
}

/**
 * Removes an issue from the user's own current cycle, or puts it in. Taking
 * an issue out only works for the user's OWN current cycle, never someone
 * else's: project access alone would otherwise allow draining it.
 */
export async function setIssueCycleForAgent(opts: {
  service: SupabaseClient;
  issueId: string;
  actorId: string;
  currentCycleId: string;
  remove: boolean;
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}): Promise<{ ok: true } | { ok: false; notInCurrentCycle: true } | { ok: false; failure: Extract<UpdateIssueResult, { ok: false }> }> {
  if (opts.remove) {
    const { data: row } = await issueStore(opts.service).select("cycle_id")
      .is("deleted_at", null)
      .eq("id", opts.issueId)
      .maybeSingle();
    if (!row || row.cycle_id !== opts.currentCycleId) {
      return { ok: false, notInCurrentCycle: true };
    }
  }
  const result = await updateIssueFields({
    issueId: opts.issueId,
    actorId: opts.actorId,
    input: { cycle_id: opts.remove ? null : opts.currentCycleId },
    viaAssistant: opts.viaAssistant,
    mcpKeyId: opts.mcpKeyId,
  });
  return result.ok ? { ok: true } : { ok: false, failure: result };
}
