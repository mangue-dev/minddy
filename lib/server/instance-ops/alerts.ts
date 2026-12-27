import "server-only";

import {
  planInstanceAlerts,
  readInstanceAlerts,
  type InstanceAlertId,
  type InstanceAlertMeasures,
  type InstanceAlertRow,
} from "@/lib/instance-alerts";
import { SCHEDULER_SILENT_MS } from "@/lib/scheduled-jobs";
import { sendInstanceAlertMessages } from "@/lib/server/instance-ops/alert-messages";
import { instanceAlertsEnabled } from "@/lib/server/instance-ops/alert-settings";
import { opsDir, readAgentState, type AgentStateRead } from "@/lib/server/instance-ops/state";
import { jobStates, readJobRuns } from "@/lib/server/scheduled-job-runs";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * Watches the instance's own server (MIN-1294) from what the host agent and
 * the scheduler already report, and tells administrators once when a measure
 * leaves its normal range, once when it is back (`lib/instance-alerts.ts`
 * holds the rules).
 *
 * The scheduler runs a pass every five minutes. It cannot report its own
 * silence, so each server process also looks every five minutes and runs the
 * pass itself while no scheduler does. If the whole server is down, nothing
 * here runs: only a service outside it could tell.
 */

const WATCHDOG_MS = 5 * 60_000;

export function alertMeasures(read: AgentStateRead, schedulerReportedAt: string | null): InstanceAlertMeasures {
  // What an agent that stopped last wrote says nothing about now.
  const state = read.kind === "fresh" ? read.state : null;
  return {
    agent: read.kind === "absent" ? null : state ? "reporting" : "stopped",
    services: (state?.services ?? []).map((service) => ({
      name: service.Service,
      state: service.State,
      health: service.Health ?? "",
    })),
    disk: state?.disk ? { availableBytes: state.disk.availableBytes, totalBytes: state.disk.totalBytes ?? null } : null,
    memory: state?.memory ?? null,
    backup: state?.backup ? { ok: state.backup.ok, finishedAt: state.backup.finishedAt ?? null } : null,
    archive: state?.archive ?? null,
    update: state?.update ? { state: state.update.state, startedAt: state.update.startedAt ?? null } : null,
    schedulerReportedAt,
  };
}

export interface InstanceAlertPass {
  enabled: boolean;
  alerted: InstanceAlertId[];
  resolved: InstanceAlertId[];
}

/**
 * One pass. Every change of a stored problem is a conditional write, so of
 * several processes evaluating at once only one sends each message. Throws
 * after sending when a write failed: the scheduler then records the failure.
 */
export async function runInstanceAlertPass(
  { schedulerReportedAt }: { schedulerReportedAt: string | null },
  now = Date.now(),
): Promise<InstanceAlertPass> {
  if (!(await instanceAlertsEnabled())) return { enabled: false, alerted: [], resolved: [] };
  const dir = opsDir();
  const read: AgentStateRead = dir ? await readAgentState(dir, now) : { kind: "absent" };
  const service = getServiceClient();
  const stored = await service.from("instance_alerts")
    .select("alert, first_seen_at, last_seen_at, alerted_at, cleared_at");
  if (stored.error) throw new Error(`Unable to read the instance alerts: ${stored.error.message}`);
  const rows = (stored.data ?? []) as InstanceAlertRow[];
  const alertedBefore = new Set(rows.filter((row) => row.alerted_at !== null).map((row) => row.alert));
  const readings = readInstanceAlerts(alertMeasures(read, schedulerReportedAt), alertedBefore, now);

  const at = new Date(now).toISOString();
  const alerted: InstanceAlertId[] = [];
  const resolved: InstanceAlertId[] = [];
  const failures: string[] = [];
  const table = () => service.from("instance_alerts");
  for (const step of planInstanceAlerts(rows, readings, now)) {
    let error: { message: string } | null = null;
    if (step.do === "watch") {
      // `alerted_at` is not among the columns, so a conflict keeps it.
      ({ error } = await table().upsert(
        { alert: step.alert, first_seen_at: step.firstSeenAt, last_seen_at: at, cleared_at: null },
        { onConflict: "alert" },
      ));
      if (!error && step.tell) {
        const claim = await table().update({ alerted_at: at }).eq("alert", step.alert).is("alerted_at", null).select("alert");
        error = claim.error;
        if (claim.data?.length) alerted.push(step.alert);
      }
    } else if (step.do === "forget") {
      ({ error } = await table().delete().eq("alert", step.alert).is("alerted_at", null));
    } else if (step.do === "clear") {
      ({ error } = await table().update({ cleared_at: at }).eq("alert", step.alert).is("cleared_at", null));
    } else {
      const claim = await table().delete().eq("alert", step.alert).not("cleared_at", "is", null).select("alert");
      error = claim.error;
      if (claim.data?.length) resolved.push(step.alert);
    }
    if (error) failures.push(error.message);
  }

  if (alerted.length > 0 || resolved.length > 0) await sendInstanceAlertMessages(alerted, resolved);
  if (failures.length > 0) throw new Error(`Unable to store the instance alerts: ${failures[0]}`);
  return { enabled: true, alerted, resolved };
}

/** Runs the pass when no scheduler has reported a run for a while; nothing otherwise. */
export async function watchSilentScheduler(now = Date.now()): Promise<void> {
  try {
    const { lastReportAt } = jobStates(await readJobRuns(), new Date(now));
    if (lastReportAt === null || now - Date.parse(lastReportAt) <= SCHEDULER_SILENT_MS) return;
    await runInstanceAlertPass({ schedulerReportedAt: lastReportAt }, now);
  } catch (error) {
    console.error("[instance-alerts] pass failed:", (error as Error).message);
  }
}

const TIMER_KEY = Symbol.for("minddy.instanceAlertWatchdog");

/**
 * Called once by `instrumentation.ts`. Production servers only: a development
 * server shares another instance's database, and a Vercel function does not
 * live long enough to watch anything.
 */
export function startInstanceAlertWatchdog(): void {
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL) return;
  const holder = globalThis as unknown as Record<symbol, ReturnType<typeof setInterval> | undefined>;
  if (holder[TIMER_KEY]) return;
  const timer = setInterval(() => void watchSilentScheduler(), WATCHDOG_MS);
  timer.unref?.();
  holder[TIMER_KEY] = timer;
}
