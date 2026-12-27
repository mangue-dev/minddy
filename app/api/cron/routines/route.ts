import { cleanupRoutineEvents, processRoutineEvents } from "@/lib/server/routine-event-processing";

import { NextResponse, type NextRequest } from "next/server";

import { verifyCronSecret } from "@/lib/server/cron-auth";
import {
  claimRoutine,
  dueRoutines,
  stampRoutineError,
  type Routine,
  type RoutineErrorCode,
} from "@/lib/server/routines";
import { isCodeRoutine, startScheduledCodeRun, sweepCodeRoutineRuns } from "@/lib/server/code-sessions/routine-runs";
import { startRoutineOccurrence } from "@/lib/server/routine-occurrences";
import { notifyRoutineLaunchFailure } from "@/lib/server/routine-hooks";
import { drainNumoEventBatches } from "@/lib/server/numo/event-batches";
import { triageNumoEventBatch } from "@/lib/server/numo/wake-triage";
import { runNumoWatchClock } from "@/lib/server/numo/watch-clock";
import { aiDeclinedInBackground, runAsBackgroundAiWork } from "@/lib/server/ai-consent";
import { hasAi } from "@/lib/server/ai-availability";

/**
 * The routines clock (MIN-185). Every five minutes it claims due schedules
 * and reserves one durable Numo conversation per due timestamp. It only
 * queues each occurrence's turn: `/api/cron/numo-turns` runs it in an
 * invocation of its own, as it does for event routines. Running the turns
 * here, one after the other, left the second routine of a busy tick with
 * whatever time the first one had not used, and the 300-second limit killed
 * it in the middle of a tool call (MIN-1008).
 *
 * `claimRoutine` advances the schedule before admission. A missed occurrence
 * is recorded but never replayed in a burst, preserving the existing cadence
 * and DST behavior. The occurrence's turn carries its configured spend cap.
 */

export const runtime = "nodejs";
// The journal, reminders and Numo batches below share this budget.
export const maxDuration = 300;

/** The next five-minute tick handles anything beyond this batch. */
const MAX_PER_TICK = 10;
/** Journal rows read per tick; each costs a few queries and no model call. */
const MAX_EVENTS_PER_TICK = 200;
/** Due Numo event batches handed out per tick (MIN-926). */
const MAX_BATCHES_PER_TICK = 20;
/**
 * The journal stops being read after this, so a backlog cannot crowd out the
 * schedules that follow; a killed tick would also strand its leased rows.
 */
const EVENT_BUDGET_MS = 120_000;
/** Numo's reminders get this long, so the schedules after them still run. */
const WATCH_BUDGET_MS = 45_000;
/** The runs of code routines get this long; a computer's own return starts them too. */
const CODE_RUNS_BUDGET_MS = 30_000;

/** Translates a launch refusal into a `last_error` code. */
function launchErrorCode(error: string): RoutineErrorCode {
  switch (error) {
    case "quotaExceeded":
    case "usage_budget_exceeded":
      return "quota";
    case "managedServiceUnavailable":
      return "managedServiceUnavailable";
    default:
      return "launchFailed";
  }
}

async function runRoutine(routine: Routine): Promise<{ id: string; outcome: string }> {
  // Claim the exact due timestamp before creating its idempotent occurrence.
  const scheduledFor = routine.next_run_at;
  const claim = await claimRoutine(routine);
  if (!claim.claimed) return { id: routine.id, outcome: "raced" };
  // A code agent on the owner's computer (MIN-1362): no AI of minddy's. The run
  // keeps its own state, and says itself why it could not start.
  if (isCodeRoutine(routine)) {
    await startScheduledCodeRun(routine, scheduledFor ?? new Date().toISOString());
    return { id: routine.id, outcome: "code" };
  }
  // The owner declined AI in the mobile app (MIN-907): this passage is
  // skipped, with no error to show; the next one runs if they allow it.
  if (await aiDeclinedInBackground(routine.owner_id)) return { id: routine.id, outcome: "aiDeclined" };
  // The owner has no AI any more (MIN-851): skipped the same way, not failed.
  if (!(await hasAi(routine.owner_id))) return { id: routine.id, outcome: "noAi" };

  try {
    const started = await startRoutineOccurrence({
      routine,
      origin: "scheduled",
      scheduledFor,
    });
    await stampRoutineError(routine.id, null);
    return { id: routine.id, outcome: started.turn.status };
  } catch (error) {
    const code = typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : (error as Error).message;
    await stampRoutineError(routine.id, launchErrorCode(code));
    // Only the first failure in a row: the next ticks keep retrying.
    if (!routine.last_error) notifyRoutineLaunchFailure(routine);
    return { id: routine.id, outcome: code };
  }
}

async function handle(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  const eventWork = await processRoutineEvents(MAX_PER_TICK, {
    eventLimit: MAX_EVENTS_PER_TICK,
    deadline: Date.now() + EVENT_BUDGET_MS,
  });
  // Numo's reminders (MIN-923): state reads only, and a few notes or
  // queued turns for the ones whose condition holds.
  const watchWork = await runNumoWatchClock({ deadline: Date.now() + WATCH_BUDGET_MS }).catch((error: Error) => {
    console.error("[cron/routines] numo watches:", error.message);
    return { expired: 0, fired: 0, canceled: 0, retried: 0 };
  });
  const due = await dueRoutines(MAX_PER_TICK);
  const results: Array<{ id: string; outcome: string }> = [];
  for (const routine of due) {
    try {
      results.push(await runRoutine(routine));
    } catch (err) {
      // A routine that lifts should not overwhelm the following ones.
      console.error(`[cron/routines] ${routine.id} threw:`, (err as Error).message);
      await stampRoutineError(routine.id, "launchFailed").catch(() => {});
      results.push({ id: routine.id, outcome: "threw" });
    }
  }
  // The runs that wait for their computer, or that it was just handed (MIN-1362).
  const codeRuns = await sweepCodeRoutineRuns(Date.now() + CODE_RUNS_BUDGET_MS).catch((error: Error) => {
    console.error("[cron/routines] code runs:", error.message);
    return 0;
  });
  // Last: a batch is minutes old by design and can wait for the schedules.
  // Routing ran above, so a batch that fell due during this tick goes out now.
  const batchWork = await drainNumoEventBatches(MAX_BATCHES_PER_TICK, triageNumoEventBatch, {
    // Ten seconds of margin under `maxDuration` for the response.
    deadline: startedAt + (maxDuration - 10) * 1_000,
  }).catch((error: Error) => {
    console.error("[cron/routines] numo batches:", error.message);
    return { claimed: 0, outcomes: [] };
  });
  // Housekeeping last: nothing above waits for it, and a failure here only
  // leaves old journal rows for the next tick.
  await cleanupRoutineEvents().catch((error: Error) => {
    console.error("[cron/routines] journal cleanup:", error.message);
  });
  return NextResponse.json({ ok: true, due: due.length, results, eventWork, watchWork, codeRuns, batchWork: { claimed: batchWork.claimed } });
}

const handleAsBackgroundAiWork = (request: NextRequest) => runAsBackgroundAiWork(() => handle(request));

export const GET = handleAsBackgroundAiWork;
export const POST = handleAsBackgroundAiWork;
