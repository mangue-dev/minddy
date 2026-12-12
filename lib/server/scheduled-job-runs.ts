import "server-only";

import { z } from "zod";

import { getAppConfigValues, setAppConfigValue } from "@/lib/server/app-config";
import {
  SCHEDULED_JOBS,
  isJobDue,
  nextOccurrence,
  previousOccurrence,
  scheduledJobName,
  type ScheduledJob,
} from "@/lib/scheduled-jobs";

/**
 * The runs of the scheduled jobs on a self-hosted instance (MIN-865), as the
 * scheduler reports them to `/api/cron/schedule`.
 *
 * One `app_config` row per job, so two jobs finishing together never
 * overwrite each other's record; `app_config` is encrypted at rest by the
 * system-scope codec and readable by `service_role` only. Vercel Cron on the
 * Cloud reports nothing: it needs no catch-up and has no Instance tab.
 */

const KEY_PREFIX = "scheduled_job_run:";

export const jobRunKey = (path: string) => `${KEY_PREFIX}${scheduledJobName(path)}`;

/** The longest error message kept; the scheduler's are one line. */
const MAX_ERROR_CHARS = 500;

const isoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)));

const recordSchema = z.object({
  /** When the last run started, as the scheduler saw it. */
  lastRunAt: isoDate,
  /** Its HTTP status; `null` when the route never answered. */
  status: z.number().int().nullable(),
  durationMs: z.number().nonnegative().nullable(),
  error: z.string().nullable(),
  lastSuccessAt: isoDate.nullable(),
  lastFailureAt: isoDate.nullable(),
  /** What the last failed run said, kept after later successes. */
  lastFailure: z.string().nullable(),
  /** The first of the failed runs since the last success; spaces the retries. */
  failingSince: isoDate.nullable().optional(),
});

export type ScheduledJobRun = z.infer<typeof recordSchema>;

/** What the scheduler sends after each run. */
export const reportSchema = z.object({
  path: z.string(),
  startedAt: isoDate,
  status: z.number().int().min(100).max(599).nullable(),
  durationMs: z.number().nonnegative().max(24 * 60 * 60_000).nullable(),
  error: z.string().nullable().optional(),
});

export type ScheduledJobReport = z.infer<typeof reportSchema>;

export const succeeded = (status: number | null) => status !== null && status >= 200 && status < 300;

function parseRecord(raw: string | null | undefined): ScheduledJobRun | null {
  if (!raw) return null;
  try {
    const parsed = recordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The last run of every job, by path; a job with no readable record is absent. */
export async function readJobRuns(): Promise<Map<string, ScheduledJobRun>> {
  const values = await getAppConfigValues(SCHEDULED_JOBS.map((job) => jobRunKey(job.path)));
  const runs = new Map<string, ScheduledJobRun>();
  for (const job of SCHEDULED_JOBS) {
    const record = parseRecord(values[jobRunKey(job.path)]);
    if (record) runs.set(job.path, record);
  }
  return runs;
}

/**
 * The record after one more run. A start the scheduler places in the future
 * (a clock ahead of the app's) is read as now, so it cannot hold the job back.
 */
export function nextRecord(
  previous: ScheduledJobRun | null,
  report: ScheduledJobReport,
  now: Date,
): ScheduledJobRun {
  const startedAt = Math.min(Date.parse(report.startedAt), now.getTime());
  const lastRunAt = new Date(startedAt).toISOString();
  const ok = succeeded(report.status);
  const error = ok
    ? null
    : (report.error?.trim() || (report.status !== null ? `HTTP ${report.status}` : "no answer")).slice(0, MAX_ERROR_CHARS);
  return {
    lastRunAt,
    status: report.status,
    durationMs: report.durationMs,
    error,
    lastSuccessAt: ok ? lastRunAt : previous?.lastSuccessAt ?? null,
    lastFailureAt: ok ? previous?.lastFailureAt ?? null : lastRunAt,
    lastFailure: ok ? previous?.lastFailure ?? null : error,
    failingSince: ok ? null : (previous?.error != null && previous.failingSince) || lastRunAt,
  };
}

/**
 * Records one run. Only this route writes these rows, and a write clears the
 * process's `app_config` cache, so the reads above see every recorded run.
 */
export async function recordJobRun(
  job: ScheduledJob,
  report: ScheduledJobReport,
  now = new Date(),
): Promise<ScheduledJobRun> {
  const key = jobRunKey(job.path);
  const previous = parseRecord((await getAppConfigValues([key]))[key]);
  const record = nextRecord(previous, report, now);
  await setAppConfigValue(key, JSON.stringify(record));
  return record;
}

/**
 * Each job, whether it should run now (see `isJobDue`), and the scheduled
 * time a run now covers: the scheduler calls an occurrence once, however long
 * the run takes to be recorded.
 */
export function dueJobs(
  runs: Map<string, ScheduledJobRun>,
  now: Date,
): Array<{ path: string; due: boolean; occurrence: string | null }> {
  return SCHEDULED_JOBS.map((job) => ({
    path: job.path,
    due: isJobDue(job.schedule, runs.get(job.path) ?? null, now),
    occurrence: previousOccurrence(job.schedule, now)?.toISOString() ?? null,
  }));
}

export interface ScheduledJobState {
  path: string;
  schedule: string;
  lastRunAt: string | null;
  status: number | null;
  ok: boolean | null;
  durationMs: number | null;
  error: string | null;
  nextRunAt: string | null;
  lastFailureAt: string | null;
  lastFailure: string | null;
}

/** The jobs as the Instance tab shows them, with the time of the last report from any scheduler. */
export function jobStates(runs: Map<string, ScheduledJobRun>, now: Date): {
  jobs: ScheduledJobState[];
  lastReportAt: string | null;
} {
  let lastReport = Number.NEGATIVE_INFINITY;
  const jobs = SCHEDULED_JOBS.map((job) => {
    const run = runs.get(job.path) ?? null;
    if (run) lastReport = Math.max(lastReport, Date.parse(run.lastRunAt) + (run.durationMs ?? 0));
    return {
      path: job.path,
      schedule: job.schedule,
      lastRunAt: run?.lastRunAt ?? null,
      status: run?.status ?? null,
      ok: run ? succeeded(run.status) : null,
      durationMs: run?.durationMs ?? null,
      error: run?.error ?? null,
      nextRunAt: nextOccurrence(job.schedule, now)?.toISOString() ?? null,
      lastFailureAt: run?.lastFailureAt ?? null,
      lastFailure: run?.lastFailure ?? null,
    };
  });
  return {
    jobs,
    lastReportAt: Number.isFinite(lastReport) ? new Date(lastReport).toISOString() : null,
  };
}
