import { z } from "zod";

import { CODE_ACCOUNT_ID, declaredCodeAccounts } from "./accounts";
import { CODE_AGENT_CLIS } from "./capabilities";
import { canRunCodeRoutine, isCodeDeviceOnline, type CodeDevice } from "./remote";

/**
 * What a routine's code agent runs with (MIN-1362), stored whole on the
 * routine. Client-safe: the wizard and the routine's settings build it, the
 * factory (`lib/server/routines.ts`) validates it.
 *
 * It names no permission mode: a run has full access and never asks, since
 * nobody is there to answer.
 */

const label = (max: number) => z.string().trim().min(1).max(max);

export const codeRoutineSettingsSchema = z.object({
  cli: z.enum(CODE_AGENT_CLIS),
  /** One of the routine owner's own computers. */
  deviceId: z.uuid().toLowerCase(),
  /** One of the accounts added to the CLI on that computer (MIN-1280); absent or null: the CLI's own. */
  accountId: z.string().regex(CODE_ACCOUNT_ID).nullable().optional(),
  /** Null follows the CLI's own default. */
  model: label(200).nullable(),
  effort: label(50).nullable(),
  fastMode: z.boolean(),
  /** Each run works in a git worktree of its own rather than in the project's folder. */
  worktree: z.boolean(),
  /** A run missed while the computer was off happens once, when it is back. */
  catchUp: z.boolean(),
}).strict();
export type CodeRoutineSettings = z.infer<typeof codeRoutineSettingsSchema>;

/** Why a run did not start, as its row in the history says it. */
export const CODE_ROUTINE_ERRORS = [
  /** The computer was removed from the account. */
  "machineMissing",
  "machineOffline",
  /** Its minddy would leave the agent waiting for an answer. */
  "machineOutdated",
  /** The CLI is no longer installed there, or its account no longer signed in. */
  "agentMissing",
  "modelUnavailable",
  "folderMissing",
  "worktreeFailed",
  /** The routine's owner can no longer run it in this project. */
  "noAccess",
  "launchFailed",
] as const;
export type CodeRoutineError = (typeof CODE_ROUTINE_ERRORS)[number];

export function isCodeRoutineError(value: unknown): value is CodeRoutineError {
  return typeof value === "string" && (CODE_ROUTINE_ERRORS as readonly string[]).includes(value);
}

/**
 * Where a run stands. `waiting`: its computer is off, and it starts when it is
 * back. `starting`: handed to its computer. The others are its agent's own.
 */
export type CodeRoutineRunStatus =
  | "waiting" | "starting" | "running" | "completed" | "failed" | "missed";

/** What prevents a run on this computer now; null when nothing does. */
export function codeRoutineProblem(device: CodeDevice | null, { cli, accountId = null }: Pick<CodeRoutineSettings, "cli" | "accountId">,
  now = Date.now()): CodeRoutineError | null {
  if (!device) return "machineMissing";
  // Before the rest: what a computer that is off last declared may have changed.
  if (!isCodeDeviceOnline(device, now)) return "machineOffline";
  if (!canRunCodeRoutine(device)) return "machineOutdated";
  return device.clis.includes(cli) && declaredCodeAccounts(device.accounts, cli).some((account) => account.id === accountId)
    ? null : "agentMissing";
}
