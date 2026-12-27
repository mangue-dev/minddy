/**
 * The scheduled jobs of minddy (MIN-865): one list, read by every scheduler.
 *
 * - `deploy/self-hosted/scheduler.mjs`, on a self-hosted instance and on
 *   minddy Cloud, holds no list of its own: every minute it asks `/api/cron/schedule` which jobs are
 *   due, calls them, and reports each run back.
 * - Vercel Cron, for a deployment on Vercel, calls them from `vercel.json`,
 *   which `lib/scheduled-jobs.test.ts` keeps identical to this list.
 *
 * Schedules are five-field cron expressions read in UTC. Each field is `*`,
 * `*\/n` or a comma-separated list of numbers; day of month and day of week
 * must both hold (no cron "either" rule), which no job here needs.
 *
 * A job is due when its latest scheduled time is later than its last recorded
 * run. A machine that slept through a pass therefore runs it once when it
 * wakes, never once per missed occurrence.
 */

/**
 * No run reported for this long means no scheduler runs: four jobs are due
 * every minute, so a working scheduler reports several runs a minute.
 */
export const SCHEDULER_SILENT_MS = 15 * 60_000;

export interface ScheduledJob {
  path: `/api/cron/${string}`;
  schedule: string;
}

export const SCHEDULED_JOBS: readonly ScheduledJob[] = [
  { path: "/api/cron/feedback-analysis", schedule: "0 * * * *" },
  { path: "/api/cron/numo-turns", schedule: "* * * * *" },
  // Retry backoff starts at 1 minute, so the delivery worker ticks every
  // minute to honor the at-least-once schedule.
  { path: "/api/cron/forge-relay-deliveries", schedule: "* * * * *" },
  // Live page typing is journaled first, and live descriptions write their
  // Markdown after typing rests; this writes what no request did.
  { path: "/api/cron/page-materialization", schedule: "* * * * *" },
  { path: "/api/cron/forge-relay-maintenance", schedule: "35 * * * *" },
  { path: "/api/cron/smart-assign", schedule: "*/5 * * * *" },
  // Smart Fill re-reads an edited issue five minutes after its text rests.
  { path: "/api/cron/smart-fill-reevaluation", schedule: "* * * * *" },
  { path: "/api/cron/issue-index", schedule: "25 * * * *" },
  // Commits pushed straight to the default branch, when no webhook brought them.
  { path: "/api/cron/default-branch-commits", schedule: "*/15 * * * *" },
  { path: "/api/cron/routines", schedule: "*/5 * * * *" },
  // The alerts about the server itself, sent to its administrators.
  { path: "/api/cron/instance-alerts", schedule: "*/5 * * * *" },
  { path: "/api/cron/billing-sync", schedule: "15 * * * *" },
  // After 4 p.m. CET, when the ECB publishes the rate of the day.
  { path: "/api/cron/fx-rate", schedule: "30 15 * * *" },
  // Off the :15 minute that billing-sync and the */5 and */15 jobs share, so
  // the encryption pass does not add to their load on the database.
  { path: "/api/cron/encryption-maintenance", schedule: "47 * * * *" },
  // Purges orphaned attachments and page files.
  { path: "/api/cron/data-retention", schedule: "45 3 * * *" },
  // Weekly, Monday: instructions proposed from corrected Smart Fill and
  // Smart Assign values. The request returns before a long run would end.
  { path: "/api/cron/ai-instruction-proposals", schedule: "20 4 * * 1" },
  // The onboarding email goes an hour after sign-up; four passes an hour
  // keep it within 15 minutes of that, off the minutes the others share.
  { path: "/api/cron/product-emails", schedule: "7,22,37,52 * * * *" },
];

/** A job's name as people read it: its path without `/api/cron/`. */
export function scheduledJobName(path: string): string {
  return path.replace(/^\/api\/cron\//, "");
}

type FieldMatcher = (value: number) => boolean;

const FIELD_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0, 59], // minute
  [0, 23], // hour
  [1, 31], // day of month
  [1, 12], // month
  [0, 6], // day of week, Sunday = 0
];

function fieldMatcher(expression: string, [min, max]: readonly [number, number]): FieldMatcher {
  if (expression === "*") return () => true;
  const step = /^\*\/(\d+)$/.exec(expression);
  if (step) {
    const every = Number(step[1]);
    if (every < 1 || every > max) throw new Error(`Unsupported cron step: ${expression}`);
    return (value) => value % every === 0;
  }
  const values = expression.split(",").map((part) => {
    if (!/^\d+$/.test(part)) throw new Error(`Unsupported cron field: ${expression}`);
    const value = Number(part);
    if (value < min || value > max) throw new Error(`Cron value out of range: ${expression}`);
    return value;
  });
  const set = new Set(values);
  return (value) => set.has(value);
}

const parsed = new Map<string, FieldMatcher[]>();

/** The five matchers of a schedule; throws on a grammar this module does not read. */
function matchers(schedule: string): FieldMatcher[] {
  let result = parsed.get(schedule);
  if (!result) {
    const fields = schedule.trim().split(/\s+/);
    if (fields.length !== 5) throw new Error(`A cron schedule has five fields: ${schedule}`);
    result = fields.map((field, index) => fieldMatcher(field, FIELD_RANGES[index]));
    parsed.set(schedule, result);
  }
  return result;
}

/** Whether the schedule fires at this minute (UTC). */
export function matchesSchedule(schedule: string, at: Date): boolean {
  const [minute, hour, dayOfMonth, month, dayOfWeek] = matchers(schedule);
  return minute(at.getUTCMinutes()) && hour(at.getUTCHours()) && dayOfMonth(at.getUTCDate()) &&
    month(at.getUTCMonth() + 1) && dayOfWeek(at.getUTCDay());
}

const MINUTE_MS = 60_000;
/** Farther than any schedule above repeats: a weekly job plus a day. */
const SEARCH_LIMIT_MINUTES = 8 * 24 * 60;

/** The latest time at or before `now` the schedule fired, to the minute; `null` past the search limit. */
export function previousOccurrence(schedule: string, now: Date): Date | null {
  const start = Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS;
  for (let step = 0; step <= SEARCH_LIMIT_MINUTES; step += 1) {
    const at = new Date(start - step * MINUTE_MS);
    if (matchesSchedule(schedule, at)) return at;
  }
  return null;
}

/** The first time strictly after `now` the schedule fires; `null` past the search limit. */
export function nextOccurrence(schedule: string, now: Date): Date | null {
  const start = Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS;
  for (let step = 1; step <= SEARCH_LIMIT_MINUTES; step += 1) {
    const at = new Date(start + step * MINUTE_MS);
    if (matchesSchedule(schedule, at)) return at;
  }
  return null;
}

/** The first retry of a failed run; each later one waits as long as the failures before it. */
export const JOB_RETRY_MS = 15 * MINUTE_MS;

/**
 * Whether a job should run now: its latest scheduled time is later than its
 * last recorded run, or it never ran. One run covers every occurrence it
 * missed, so a sleeping machine catches up once.
 *
 * A run that failed does not cover its occurrence: a machine that wakes
 * before its network would otherwise lose the day's catch-up. It is retried
 * 15 minutes later, then after as long as it has been failing for this
 * occurrence (15 minutes, 30 minutes, 1 hour…), until it succeeds or the
 * next occurrence comes.
 */
export function isJobDue(
  schedule: string,
  run: { lastRunAt: string | null; lastSuccessAt?: string | null; failingSince?: string | null } | null,
  now: Date,
): boolean {
  const occurrence = previousOccurrence(schedule, now);
  if (!occurrence) return false;
  if (!run?.lastRunAt) return true;
  const last = Date.parse(run.lastRunAt);
  // An unreadable record must not stop the job for good.
  if (Number.isNaN(last) || last < occurrence.getTime()) return true;
  const success = run.lastSuccessAt ? Date.parse(run.lastSuccessAt) : Number.NaN;
  if (!Number.isNaN(success) && success >= occurrence.getTime()) return false;
  const since = run.failingSince ? Date.parse(run.failingSince) : Number.NaN;
  const failingFrom = Number.isNaN(since) ? last : Math.max(since, occurrence.getTime());
  return now.getTime() - last >= Math.max(JOB_RETRY_MS, last - failingFrom);
}
