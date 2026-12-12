// The scheduled jobs of a self-hosted instance (MIN-865).
//
// The list of jobs lives in the app (`lib/scheduled-jobs.ts`), not here. Every
// minute this asks `/api/cron/schedule` which jobs are due, calls each one's
// route, and reports the run back. The app counts a job as due when its latest
// scheduled time is later than its last recorded run, so a pass missed while
// the machine slept, or while minddy was stopped, runs once on the first tick
// after: never once per missed occurrence.

const secret = process.env.CRON_SECRET;
const baseUrl = process.env.MINDDY_SCHEDULER_URL ?? "http://minddy:3000";

if (!secret || secret.length < 32) {
  throw new Error("CRON_SECRET must contain at least 32 characters when scheduled jobs are enabled.");
}
// The .env.example placeholder passes the length rule (MIN-1106).
if (/^replace[-_]with\b/i.test(secret.trim())) {
  throw new Error("CRON_SECRET still holds the .env.example placeholder: generate one with openssl rand -hex 32.");
}

const SCHEDULE_PATH = "/api/cron/schedule";

// The longest cron route may run for 300 seconds (`maxDuration`), and Node's
// fetch gives up on a response whose headers take longer than that anyway
// (undici's `headersTimeout`). The scheduler waits that long, so a slow but
// successful pass is not reported as a failure. Each call runs on its own:
// a long job never delays the next minute's tick (MIN-1143).
const JOB_TIMEOUT_MS = 300_000;
// Asking what is due and reporting a run are two small reads and writes.
const SCHEDULE_TIMEOUT_MS = 30_000;

const headers = { Authorization: `Bearer ${secret}` };

/** Why a call failed. Node's fetch reports every network error as "fetch failed", with the cause beside it. */
function failureReason(error, timeoutMs = JOB_TIMEOUT_MS) {
  const cause = error?.cause;
  if (error?.name === "TimeoutError" || cause?.code === "UND_ERR_HEADERS_TIMEOUT") {
    return `no response within ${timeoutMs / 1000} s; the job may still be running in the app`;
  }
  const message = typeof error?.message === "string" ? error.message : String(error);
  const detail = typeof cause?.message === "string" && cause.message ? cause.message : cause?.code;
  return detail && detail !== message ? `${message}: ${detail}` : message;
}

/**
 * Occurrences called and not recorded yet, as `path@occurrence`. A job that
 * outlasts its minute is not called again for the same occurrence, while a
 * job due every minute still gets one call per minute, as on Vercel Cron.
 */
const running = new Set();

async function report(path, startedAt, status, error) {
  try {
    const response = await fetch(new URL(SCHEDULE_PATH, baseUrl), {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        path,
        startedAt: new Date(startedAt).toISOString(),
        status,
        durationMs: Date.now() - startedAt,
        error,
      }),
      signal: AbortSignal.timeout(SCHEDULE_TIMEOUT_MS),
    });
    if (response.status < 200 || response.status >= 300) {
      console.error(`${new Date().toISOString()} ${path} run not recorded: ${SCHEDULE_PATH} answered ${response.status}`);
    }
  } catch (error) {
    // Unrecorded, the job stays due and the next tick runs it again.
    console.error(`${new Date().toISOString()} ${path} run not recorded: ${failureReason(error, SCHEDULE_TIMEOUT_MS)}`);
  }
}

async function run({ path, occurrence }) {
  const key = `${path}@${occurrence}`;
  running.add(key);
  const startedAt = Date.now();
  try {
    const response = await fetch(new URL(path, baseUrl), {
      headers,
      signal: AbortSignal.timeout(JOB_TIMEOUT_MS),
    });
    const line = `${new Date().toISOString()} ${path} ${response.status} ${Date.now() - startedAt}ms`;
    if (response.status >= 200 && response.status < 300) console.log(line);
    else console.error(line);
    await report(path, startedAt, response.status, null);
  } catch (error) {
    const elapsed = Date.now() - startedAt;
    const reason = failureReason(error);
    console.error(`${new Date().toISOString()} ${path} failed after ${elapsed}ms: ${reason}`);
    await report(path, startedAt, null, reason);
  } finally {
    running.delete(key);
  }
}

/** The jobs due now, as the app answers; an empty list when it cannot be reached. */
async function dueJobs() {
  try {
    const response = await fetch(new URL(SCHEDULE_PATH, baseUrl), {
      headers,
      signal: AbortSignal.timeout(SCHEDULE_TIMEOUT_MS),
    });
    if (response.status < 200 || response.status >= 300) {
      console.error(`${new Date().toISOString()} ${SCHEDULE_PATH} ${response.status}: no job runs this minute`);
      return [];
    }
    const { jobs } = await response.json();
    return Array.isArray(jobs)
      ? jobs.filter((job) => job?.due === true && typeof job.path === "string" && job.path.startsWith("/api/cron/"))
      : [];
  } catch (error) {
    console.error(`${new Date().toISOString()} ${SCHEDULE_PATH} failed: ${failureReason(error, SCHEDULE_TIMEOUT_MS)}; no job runs this minute`);
    return [];
  }
}

async function tick() {
  const due = (await dueJobs()).filter((job) => !running.has(`${job.path}@${job.occurrence}`));
  await Promise.all(due.map((job) => run(job)));
}

// Started by the local launcher (scripts/self-hosting-local.mjs) with an IPC
// channel: it stops with the launcher, even one that was killed.
if (process.connected) process.once("disconnect", () => process.exit(0));

// A first tick right away catches up what was missed while stopped, then one
// at the start of every minute.
setTimeout(() => void tick(), 0);
const initialDelay = 60_000 - (Date.now() % 60_000);
setTimeout(() => {
  void tick();
  setInterval(() => void tick(), 60_000);
}, initialDelay);
