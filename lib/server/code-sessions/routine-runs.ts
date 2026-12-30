import "server-only";

import { codePermissionModeForKind } from "@/lib/code-agent/capabilities";
import { isCodeDeviceOnline, type CodeCommandFailure } from "@/lib/code-agent/remote";
import {
  codeRoutineProblem, isCodeRoutineError, type CodeRoutineError, type CodeRoutineRunStatus, type CodeRoutineSettings,
} from "@/lib/code-agent/routine-settings";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import { promptToMarkdown } from "@/lib/prompt-document";
import { buildWorkflowPrompt } from "@/lib/workflow-prompt";
import { isBuiltinWorkflowId } from "@/lib/workflows/schema";
import { afterOrNow } from "@/lib/server/after-safe";
import { markdownForReader } from "@/lib/server/mention-access";
import { getProjectAccess } from "@/lib/server/project-access";
import { decodeRoutine } from "@/lib/server/routine-content";
import { notifyRoutineLaunchFailure } from "@/lib/server/routine-hooks";
import { builtinWorkflowContent } from "@/lib/server/builtin-workflows";
import { withLatestInstruction } from "@/lib/server/routine-occurrences";
import { routineWorkflows } from "@/lib/server/routine-workflows";
import { stampRoutineError, type Routine } from "@/lib/server/routines";
import { getServiceClient } from "@/lib/supabase-service";
import { createCodeCommand, readCodeCommand, readCodeDevice } from "./remote";
import { archiveCodeSession, createCodeSession, type CodeSessionRow } from "./repository";

/**
 * The runs of the routines that start a code agent (MIN-1362).
 *
 * The agent runs on one of its owner's computers, which may be off when the
 * time comes. A run is therefore a row of its own before it is a
 * conversation: it waits for the computer, then its conversation is created
 * and started there by the same `start` command another device sends. When the
 * computer never took the command, the run goes back to waiting.
 *
 * One run of a routine waits at a time: a new one replaces it, so a computer
 * that comes back after a week away runs a daily routine once. A routine that
 * does not catch up has nothing waiting: its run is missed at once.
 *
 * The clock (`/api/cron/routines`) starts what is due and moves the waiting
 * ones; a computer that comes back starts its own without waiting for it.
 */

export interface CodeRoutineRunRow {
  id: string;
  routine_id: string;
  origin: "scheduled" | "manual";
  status: "waiting" | "started" | "failed" | "missed";
  scheduled_for: string | null;
  attempted_at: string | null;
  session_id: string | null;
  command_id: string | null;
  error_code: string | null;
  created_at: string;
}

type CodeRoutine = Routine & { code_settings: CodeRoutineSettings };

const RUN_COLUMNS =
  "id, routine_id, origin, status, scheduled_for, attempted_at, session_id, command_id, error_code, created_at";

/** A run still waiting after this is dropped: what it was for has passed. */
const WAITING_MAX_MS = 7 * 24 * 60 * 60_000;
/** A run just handed to its computer is not handed over again. */
const ATTEMPT_MS = 60_000;
/** A computer that took a run and said nothing for this long will not. */
const TAKEN_MAX_MS = 15 * 60_000;
/** Runs one tick of the clock moves at most. */
const SWEEP_LIMIT = 200;

const service = () => getServiceClient();

export function isCodeRoutine(routine: Routine): routine is CodeRoutine {
  return !!routine.code_settings;
}

const COMMAND_ERRORS: Partial<Record<CodeCommandFailure, CodeRoutineError>> = {
  device_offline: "machineOffline",
  busy: "machineOffline",
  no_repo: "folderMissing",
  clone_failed: "folderMissing",
  cli_missing: "agentMissing",
  account_missing: "agentMissing",
  unsupported: "machineOutdated",
  invalid_model: "modelUnavailable",
  worktree_failed: "worktreeFailed",
};

/** Moves a run that still waits. Null when something else moved it first. */
async function moveRun(run: Pick<CodeRoutineRunRow, "id">,
  change: Partial<Omit<CodeRoutineRunRow, "id" | "routine_id" | "created_at">>): Promise<CodeRoutineRunRow | null> {
  const { data, error } = await service().from("code_routine_runs").update(change)
    .eq("id", run.id).eq("status", "waiting").select(RUN_COLUMNS).maybeSingle();
  if (error) throw new Error("Unable to update the routine's run");
  return data as CodeRoutineRunRow | null;
}

/** The empty conversation of a run its computer did not start goes away. */
async function dropSession(run: CodeRoutineRunRow): Promise<void> {
  if (run.session_id) await archiveCodeSession({ id: run.session_id });
}

async function failRun(run: CodeRoutineRunRow, routine: Pick<Routine, "id" | "owner_id" | "project_id" | "last_error">,
  code: CodeRoutineError): Promise<void> {
  await dropSession(run);
  if (!(await moveRun(run, { status: "failed", error_code: code, session_id: null, command_id: null }))) return;
  await stampRoutineError(routine.id, "launchFailed");
  // Only the first failure in a row, and not the one its owner is watching.
  if (run.origin === "scheduled" && !routine.last_error) notifyRoutineLaunchFailure(routine);
}

/** Its computer is off: the run waits for it, or is missed when it cannot wait. */
async function deferRun(run: CodeRoutineRunRow, routine: CodeRoutine): Promise<void> {
  if (run.origin === "manual") return failRun(run, routine, "machineOffline");
  await dropSession(run);
  await moveRun(run, routine.code_settings.catchUp
    ? { session_id: null, command_id: null }
    : { status: "missed", session_id: null, command_id: null });
}

/** The instruction as its owner reads it: every mention named, and the typing still pending included. */
async function instructionOf(routine: Routine): Promise<Pick<Routine, "title"> & { text: string }> {
  const latest = await withLatestInstruction(routine);
  const text = await markdownForReader(routine.owner_id, promptToMarkdown(latest.prompt, latest.prompt_mentions ?? []));
  const workflow = (await routineWorkflows([routine.id], routine.owner_id)).get(routine.id);
  if (!workflow) return { title: latest.title, text };
  const title = workflow.title ?? (isBuiltinWorkflowId(workflow.id) ? builtinWorkflowContent(workflow.id).title : latest.title);
  return {
    title: latest.title,
    // The routine gives its agent the version its owner accepted, whatever the project's is now.
    text: buildWorkflowPrompt({ kind: "follow", id: workflow.id ?? routine.id, title, routineId: routine.id }, text),
  };
}

/**
 * Starts a waiting run on its computer, if it can take it now. Reserved
 * first: the clock and the computer's return may both get here.
 */
async function dispatchRun(run: CodeRoutineRunRow, routine: CodeRoutine): Promise<void> {
  if (run.command_id) return;
  if (run.origin === "scheduled" && (!routine.enabled || Date.parse(run.created_at) < Date.now() - WAITING_MAX_MS)) {
    await moveRun(run, { status: "missed" });
    return;
  }
  const { code_settings: settings } = routine;
  const [access, device] = await Promise.all([
    getProjectAccess(routine.owner_id, routine.project_id), readCodeDevice(routine.owner_id, settings.deviceId),
  ]);
  if (!access?.isOwner) return failRun(run, routine, "noAccess");
  const problem = codeRoutineProblem(device, settings);
  if (problem === "machineOffline") return deferRun(run, routine);
  if (problem) return failRun(run, routine, problem);

  if (run.attempted_at && Date.parse(run.attempted_at) > Date.now() - ATTEMPT_MS) return;
  let claim = service().from("code_routine_runs").update({ attempted_at: new Date().toISOString() })
    .eq("id", run.id).eq("status", "waiting").is("command_id", null);
  claim = run.attempted_at ? claim.eq("attempted_at", run.attempted_at) : claim.is("attempted_at", null);
  const { data, error } = await claim.select(RUN_COLUMNS).maybeSingle();
  if (error) throw new Error("Unable to reserve the routine's run");
  if (!data) return;
  // A conversation an interrupted attempt left behind.
  await dropSession(run);

  let started: CodeRoutineRunRow = { ...(data as CodeRoutineRunRow), session_id: null };
  try {
    const instruction = await instructionOf(routine);
    // Full access, whatever the CLI calls it; what it still asks is answered on the computer.
    const permissionMode = codePermissionModeForKind(device?.capabilities[settings.cli], "full_access")?.id ?? null;
    const session = await createCodeSession(routine.owner_id, {
      projectId: routine.project_id, origin: "free", cli: settings.cli, deviceId: settings.deviceId, title: instruction.title,
      model: settings.model, effort: settings.effort, fastMode: settings.fastMode, permissionMode,
      accountId: settings.accountId ?? null,
    }, routine.id);
    if (!session.ok) return await failRun(started, routine, "noAccess");
    started = { ...started, session_id: session.row.id };
    const command = await createCodeCommand(session.row, {
      kind: "start", text: instruction.text, model: settings.model, effort: settings.effort, fastMode: settings.fastMode,
      permissionMode, worktree: settings.worktree,
    });
    if (command.ok) {
      await moveRun(run, { session_id: session.row.id, command_id: command.command.id });
      return;
    }
    if (command.reason === "device_offline") return await deferRun(started, routine);
    await failRun(started, routine, command.reason === "unsupported" ? "machineOutdated" : "launchFailed");
  } catch (error) {
    console.error("[code-routines] start failed:", (error as Error).message);
    await failRun(started, routine, "launchFailed");
  }
}

/** Where the command that carried a run stands, and so the run. */
async function followRun(run: CodeRoutineRunRow, routine: CodeRoutine): Promise<void> {
  if (!run.command_id) return;
  const command = await readCodeCommand(routine.owner_id, run.command_id);
  if (command?.status === "done") {
    if (await moveRun(run, { status: "started" })) await stampRoutineError(routine.id, null);
    return;
  }
  if (command?.status === "failed") {
    const code = (command.reason && COMMAND_ERRORS[command.reason]) || "launchFailed";
    return code === "machineOffline" ? deferRun(run, routine) : failRun(run, routine, code);
  }
  const quiet = Date.parse(run.attempted_at ?? run.created_at) < Date.now() - TAKEN_MAX_MS;
  if (command && (command.cloning || !quiet)) return;
  // The computer took it and never said how it went: its conversation tells.
  const { data, error } = await service().from("code_sessions").select("heartbeat_at").eq("id", run.session_id ?? "").maybeSingle();
  if (error) throw new Error("Unable to read the run's conversation");
  if (data?.heartbeat_at) await moveRun(run, { status: "started" });
  else await failRun(run, routine, "launchFailed");
}

/** The live code routines of these runs, by id, their instruction readable. */
async function routinesOf(runs: readonly CodeRoutineRunRow[], filter: { ownerId?: string } = {}): Promise<Map<string, CodeRoutine>> {
  const ids = [...new Set(runs.map((run) => run.routine_id))];
  if (ids.length === 0) return new Map();
  let query = service().from("agent_routines").select("*, projects!inner(deleted_at)")
    .in("id", ids).is("deleted_at", null).is("projects.deleted_at", null);
  if (filter.ownerId) query = query.eq("owner_id", filter.ownerId);
  const { data, error } = await query;
  if (error) throw new Error("Unable to read the runs' routines");
  const routines = await Promise.all(((data ?? []) as Array<Record<string, unknown>>)
    .map(async ({ projects: _joined, ...row }) => await decodeRoutine(row) as unknown as Routine));
  return new Map(routines.filter(isCodeRoutine).map((routine) => [routine.id, routine]));
}

async function waitingRuns(limit: number): Promise<CodeRoutineRunRow[]> {
  const { data, error } = await service().from("code_routine_runs").select(RUN_COLUMNS)
    .eq("status", "waiting").order("attempted_at", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: true }).limit(limit);
  if (error) throw new Error("Unable to read the waiting runs");
  return (data ?? []) as CodeRoutineRunRow[];
}

/** Follows a run, then starts it if it waits again. One that fails leaves the others alone. */
async function moveOn(run: CodeRoutineRunRow, routine: CodeRoutine): Promise<void> {
  try {
    if (run.command_id) await followRun(run, routine);
    else await dispatchRun(run, routine);
  } catch (error) {
    console.error("[code-routines] run failed to move:", (error as Error).message);
  }
}

/** The waiting run of a routine gives way to a new one. */
async function replaceWaitingRun(routine: CodeRoutine): Promise<void> {
  const { data, error } = await service().from("code_routine_runs").select(RUN_COLUMNS)
    .eq("routine_id", routine.id).eq("status", "waiting").maybeSingle();
  if (error) throw new Error("Unable to read the routine's waiting run");
  const run = data as CodeRoutineRunRow | null;
  if (!run) return;
  if (run.command_id) await followRun(run, routine);
  const { error: missedError } = await service().from("code_routine_runs").update({ status: "missed" })
    .eq("id", run.id).eq("status", "waiting").is("command_id", null);
  if (missedError) throw new Error("Unable to replace the routine's waiting run");
}

async function insertRun(routine: CodeRoutine, origin: CodeRoutineRunRow["origin"],
  scheduledFor: string | null): Promise<CodeRoutineRunRow | null> {
  const { data, error } = await service().from("code_routine_runs")
    .insert({ routine_id: routine.id, origin, scheduled_for: scheduledFor }).select(RUN_COLUMNS).single();
  // This run exists already, or another one is on its way to the computer.
  if (error?.code === "23505") return null;
  if (error || !data) throw new Error("Unable to record the routine's run");
  return data as CodeRoutineRunRow;
}

/** The run due at `scheduledFor`, which the clock reserved: now, or when its computer is back. */
export async function startScheduledCodeRun(routine: CodeRoutine, scheduledFor: string): Promise<void> {
  await replaceWaitingRun(routine);
  const run = await insertRun(routine, "scheduled", scheduledFor);
  if (run) await dispatchRun(run, routine);
}

export type StartManualCodeRunResult = { ok: true; runId: string } | { ok: false; reason: CodeRoutineError | "alreadyStarting" };

/** "Run now": its owner is there, so a computer that cannot take it is said at once rather than waited for. */
export async function startManualCodeRun(routine: CodeRoutine): Promise<StartManualCodeRunResult> {
  const problem = codeRoutineProblem(await readCodeDevice(routine.owner_id, routine.code_settings.deviceId), routine.code_settings);
  if (problem) return { ok: false, reason: problem };
  await replaceWaitingRun(routine);
  const run = await insertRun(routine, "manual", null);
  if (!run) return { ok: false, reason: "alreadyStarting" };
  await dispatchRun(run, routine);
  const { data, error } = await service().from("code_routine_runs").select(RUN_COLUMNS).eq("id", run.id).maybeSingle();
  if (error) throw new Error("Unable to read the routine's run");
  const moved = data as CodeRoutineRunRow | null;
  return moved?.status === "failed"
    ? { ok: false, reason: isCodeRoutineError(moved.error_code) ? moved.error_code : "launchFailed" }
    : { ok: true, runId: run.id };
}

/**
 * The clock's pass over the waiting runs: how those handed over went, and
 * those whose computer is online or that waited too long. The others cost one
 * read of their computer, whose return starts them.
 */
export async function sweepCodeRoutineRuns(deadline: number): Promise<number> {
  const runs = await waitingRuns(SWEEP_LIMIT);
  if (runs.length === 0) return 0;
  const routines = await routinesOf(runs);
  const online = await onlineDevices([...routines.values()]);
  let moved = 0;
  for (const run of runs) {
    if (Date.now() >= deadline) break;
    const routine = routines.get(run.routine_id);
    // In the trash, or handed back to Numo: nothing starts, even once restored.
    if (!routine) {
      await moveRun(run, { status: "missed" });
      continue;
    }
    const expired = Date.parse(run.created_at) < Date.now() - WAITING_MAX_MS;
    if (!run.command_id && !expired && routine.enabled &&
      !online.has(`${routine.owner_id}:${routine.code_settings.deviceId}`)) continue;
    await moveOn(run, routine);
    moved += 1;
  }
  return moved;
}

/** Which of these routines' computers are online, as `owner:computer`. */
async function onlineDevices(routines: readonly CodeRoutine[]): Promise<Set<string>> {
  if (routines.length === 0) return new Set();
  const { data, error } = await service().from("code_devices").select("id, user_id, seen_at, offline_at")
    .in("id", [...new Set(routines.map((routine) => routine.code_settings.deviceId))]);
  if (error) throw new Error("Unable to read the routines' computers");
  return new Set(((data ?? []) as Array<{ id: string; user_id: string; seen_at: string; offline_at: string | null }>)
    .filter((device) => isCodeDeviceOnline({ seenAt: device.seen_at, offlineAt: device.offline_at }))
    .map((device) => `${device.user_id}:${device.id}`));
}

/** A computer is back: the runs that waited for it start. */
export async function catchUpCodeRoutines(ownerId: string, deviceId: string): Promise<void> {
  const runs = await waitingRuns(SWEEP_LIMIT);
  const routines = await routinesOf(runs, { ownerId });
  for (const run of runs) {
    const routine = routines.get(run.routine_id);
    if (routine?.code_settings.deviceId !== deviceId) continue;
    await moveOn(run, routine);
    // What it had been handed before it left waits again: this is its return.
    if (!run.command_id) continue;
    const { data } = await service().from("code_routine_runs").select(RUN_COLUMNS)
      .eq("id", run.id).eq("status", "waiting").is("command_id", null).maybeSingle();
    if (data) await moveOn(data as CodeRoutineRunRow, routine);
  }
}

/** A computer said how a command ended: the run it carried, if any, moves at once. */
export async function followCodeRoutineCommand(commandId: string): Promise<void> {
  const { data, error } = await service().from("code_routine_runs").select(RUN_COLUMNS)
    .eq("status", "waiting").eq("command_id", commandId).maybeSingle();
  if (error) throw new Error("Unable to read the command's run");
  if (!data) return;
  const run = data as CodeRoutineRunRow;
  const routine = (await routinesOf([run])).get(run.routine_id);
  if (routine) await followRun(run, routine);
}

/**
 * A run's agent stopped on an error: its owner hears it from the routine, as
 * for a run of Numo's. One that went well tells nobody. Best effort, after the
 * response.
 */
export function noteCodeRoutineOutcome(before: Pick<CodeSessionRow, "status">,
  after: Pick<CodeSessionRow, "status" | "routine_id">): void {
  const { routine_id: routineId } = after;
  if (!routineId || after.status !== "error" || before.status === "error") return;
  afterOrNow(async () => {
    const { data } = await service().from("agent_routines").select("id, owner_id, project_id, last_error")
      .eq("id", routineId).is("deleted_at", null).maybeSingle();
    if (!data) return;
    await stampRoutineError(routineId, "launchFailed");
    if (!data.last_error) notifyRoutineLaunchFailure(data as Pick<Routine, "id" | "owner_id" | "project_id">);
  });
}

/** One run as the routine's history reads it. */
export interface CodeRoutineRun {
  id: string;
  origin: CodeRoutineRunRow["origin"];
  status: CodeRoutineRunStatus;
  scheduledFor: string | null;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  sessionId: string | null;
  model: string | null;
  errorCode: CodeRoutineError | null;
}

/** The last runs of a routine, newest first. The caller's access to the routine is checked. */
export async function codeRunsOf(routineId: string, limit = 100): Promise<CodeRoutineRun[]> {
  const { data, error } = await service().from("code_routine_runs").select(RUN_COLUMNS)
    .eq("routine_id", routineId).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error("Unable to read the routine's runs");
  const runs = (data ?? []) as CodeRoutineRunRow[];
  const sessionIds = runs.flatMap((run) => run.session_id ?? []);
  const { data: sessions, error: sessionError } = sessionIds.length === 0 ? { data: [], error: null }
    : await service().from("code_sessions").select("id, status, heartbeat_at, updated_at, created_at, model")
      .in("id", sessionIds).is("archived_at", null);
  if (sessionError) throw new Error("Unable to read the runs' conversations");
  type SessionState = Pick<CodeSessionRow, "id" | "status" | "heartbeat_at" | "updated_at" | "created_at" | "model">;
  const held = new Map(((sessions ?? []) as SessionState[]).map((session) => [session.id, session]));
  const now = Date.now();
  return runs.map((run) => {
    const session = run.session_id ? held.get(run.session_id) : undefined;
    const shown = session
      ? shownCodeStatus({ status: session.status, heartbeatAt: session.heartbeat_at, updatedAt: session.updated_at }, now) : null;
    const status: CodeRoutineRunStatus = run.status === "waiting" ? (run.command_id ? "starting" : "waiting")
      : run.status !== "started" ? run.status
      : shown === "error" ? "failed" : shown === "running" || shown === "waiting_input" ? "running" : "completed";
    const started = run.status === "started" && session !== undefined;
    return {
      id: run.id, origin: run.origin, status, scheduledFor: run.scheduled_for, createdAt: run.scheduled_for ?? run.created_at,
      startedAt: started ? session.created_at : null,
      endedAt: started && status !== "running" ? session.updated_at : null,
      sessionId: session ? run.session_id : null,
      model: session?.model ?? null,
      errorCode: isCodeRoutineError(run.error_code) ? run.error_code : null,
    };
  });
}
