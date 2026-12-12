const JOBS = [
  ["0 * * * *", "/api/cron/feedback-analysis"],
  ["* * * * *", "/api/cron/numo-turns"],
  // Forge-relay delivery worker: retry backoff starts at 1 minute, so the
  // worker must tick every minute to honor the at-least-once schedule.
  ["* * * * *", "/api/cron/forge-relay-deliveries"],
  ["35 * * * *", "/api/cron/forge-relay-maintenance"],
  // Live page typing is journaled first, and live descriptions write their
  // Markdown after typing rests; this writes what no request did.
  ["* * * * *", "/api/cron/page-materialization"],
  ["*/5 * * * *", "/api/cron/smart-assign"],
  // Smart Fill re-reads an edited issue five minutes after its text rests.
  ["* * * * *", "/api/cron/smart-fill-reevaluation"],
  ["25 * * * *", "/api/cron/issue-index"],
  // Commits pushed straight to the default branch, when no webhook brought them.
  ["*/15 * * * *", "/api/cron/default-branch-commits"],
  ["*/5 * * * *", "/api/cron/routines"],
  ["15 * * * *", "/api/cron/billing-sync"],
  // Off the :15 minute that billing-sync and the */5 and */15 jobs share, so
  // the encryption pass does not add to their load on the database.
  ["47 * * * *", "/api/cron/encryption-maintenance"],
  ["30 15 * * *", "/api/cron/fx-rate"],
  ["45 3 * * *", "/api/cron/data-retention"],
  // Weekly, Monday: instructions proposed from corrected Smart Fill and
  // Smart Assign values. The request returns before a long run would end.
  ["20 4 * * 1", "/api/cron/ai-instruction-proposals"],
];

const secret = process.env.CRON_SECRET;
// Where the last run of each job is recorded for the admin dashboard
// (MIN-1146); unset, nothing is written.
const statusFile = process.env.MINDDY_SCHEDULER_STATUS_FILE?.trim() || null;
// Loaded only to write that record; the file stays a plain script otherwise.
const fs = () => process.getBuiltinModule("node:fs");
const baseUrl = process.env.MINDDY_SCHEDULER_URL ?? "http://minddy:3000";

if (!secret || secret.length < 32) {
  throw new Error("CRON_SECRET must contain at least 32 characters when scheduled jobs are enabled.");
}
// The .env.example placeholder passes the length rule (MIN-1106).
if (/^replace[-_]with\b/i.test(secret.trim())) {
  throw new Error("CRON_SECRET still holds the .env.example placeholder: generate one with openssl rand -hex 32.");
}

function matchesField(expression, value) {
  if (expression === "*") return true;
  if (expression.startsWith("*/")) return value % Number(expression.slice(2)) === 0;
  return expression.split(",").some((part) => Number(part) === value);
}

function matchesSchedule(schedule, now) {
  const [minute, hour, dayOfMonth, month, dayOfWeek] = schedule.split(" ");
  return [
    matchesField(minute, now.getUTCMinutes()),
    matchesField(hour, now.getUTCHours()),
    matchesField(dayOfMonth, now.getUTCDate()),
    matchesField(month, now.getUTCMonth() + 1),
    matchesField(dayOfWeek, now.getUTCDay()),
  ].every(Boolean);
}

// The longest cron route may run for 300 seconds (`maxDuration`), and Node's
// fetch gives up on a response whose headers take longer than that anyway
// (undici's `headersTimeout`). The scheduler waits that long, so a slow but
// successful pass is not reported as a failure. Each call runs on its own:
// a long job never delays the next minute's tick (MIN-1143).
const JOB_TIMEOUT_MS = 300_000;

/** Why a call failed. Node's fetch reports every network error as "fetch failed", with the cause beside it. */
function failureReason(error) {
  const cause = error?.cause;
  if (error?.name === "TimeoutError" || cause?.code === "UND_ERR_HEADERS_TIMEOUT") {
    return `no response within ${JOB_TIMEOUT_MS / 1000} s; the job may still be running in the app`;
  }
  const message = typeof error?.message === "string" ? error.message : String(error);
  const detail = typeof cause?.message === "string" && cause.message ? cause.message : cause?.code;
  return detail && detail !== message ? `${message}: ${detail}` : message;
}

/** Last run of each job, by path; the previous container's record is kept across restarts. */
const lastRuns = new Map();

function loadLastRuns() {
  if (!statusFile) return;
  try {
    const { jobs } = JSON.parse(fs().readFileSync(statusFile, "utf8"));
    for (const job of Array.isArray(jobs) ? jobs : []) {
      if (typeof job?.path === "string" && typeof job.lastRunAt === "string") lastRuns.set(job.path, job);
    }
  } catch {
    // No record yet, or an unreadable one: start afresh.
  }
}

function saveLastRuns() {
  if (!statusFile) return;
  const jobs = JOBS.map(([schedule, path]) => ({
    path,
    schedule,
    lastRunAt: null,
    status: null,
    durationMs: null,
    error: null,
    ...lastRuns.get(path),
  }));
  try {
    fs().writeFileSync(`${statusFile}.tmp`, `${JSON.stringify({ jobs }, null, 2)}\n`);
    fs().renameSync(`${statusFile}.tmp`, statusFile);
  } catch (error) {
    console.error(`${new Date().toISOString()} the run record ${statusFile} could not be written: ${error.message}`);
  }
}

function record(path, schedule, startedAt, status, error) {
  lastRuns.set(path, {
    path,
    schedule,
    lastRunAt: new Date(startedAt).toISOString(),
    status,
    durationMs: Date.now() - startedAt,
    error,
  });
}

async function run(path, schedule) {
  const startedAt = Date.now();
  try {
    const response = await fetch(new URL(path, baseUrl), {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(JOB_TIMEOUT_MS),
    });
    const line = `${new Date().toISOString()} ${path} ${response.status} ${Date.now() - startedAt}ms`;
    if (response.status >= 200 && response.status < 300) console.log(line);
    else console.error(line);
    record(path, schedule, startedAt, response.status, null);
  } catch (error) {
    const elapsed = Date.now() - startedAt;
    const reason = failureReason(error);
    console.error(`${new Date().toISOString()} ${path} failed after ${elapsed}ms: ${reason}`);
    record(path, schedule, startedAt, null, reason);
  }
  saveLastRuns();
}

async function tick() {
  const now = new Date();
  await Promise.all(JOBS.filter(([schedule]) => matchesSchedule(schedule, now)).map(([schedule, path]) => run(path, schedule)));
}

loadLastRuns();
saveLastRuns();

const initialDelay = 60_000 - (Date.now() % 60_000);
setTimeout(() => {
  void tick();
  setInterval(() => void tick(), 60_000);
}, initialDelay);
