import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../deploy/self-hosted/scheduler.mjs", import.meta.url), "utf8");
const secret = "scheduler-test-secret-with-32-characters";
const BASE = "http://instance.test:3000";

/**
 * The scheduler in a sandbox, on a virtual clock: each job call advances the
 * clock by its duration, so a five-minute pass is measured without waiting.
 * `due` answers `/api/cron/schedule`; `job` answers each job's route.
 */
function scheduler({ due, job = () => ({ duration: 100, status: 200 }), start = "2026-10-08T12:01:00Z" }) {
  let now = Date.parse(start);
  const calls = [];
  const reports = [];
  const logs = [];
  const errors = [];
  const timeouts = [];
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const sandbox = runInNewContext(`${source}\n({ tick, run })`, {
    process: { env: { CRON_SECRET: secret, MINDDY_SCHEDULER_URL: BASE } },
    Date: Clock,
    URL,
    JSON,
    AbortSignal: { timeout: (ms) => { timeouts.push(ms); return undefined; } },
    setTimeout: () => {},
    setInterval: () => {},
    console: { log: (line) => logs.push(line), error: (line) => errors.push(line) },
    fetch: async (url, options = {}) => {
      assert.equal(options.headers.Authorization, `Bearer ${secret}`);
      if (url.pathname === "/api/cron/schedule") {
        if (options.method === "POST") {
          reports.push(JSON.parse(options.body));
          return { status: 200 };
        }
        const answer = due(new Date(now));
        if (answer instanceof Error) throw answer;
        return { status: 200, json: async () => ({ jobs: answer }) };
      }
      calls.push(url.href);
      const { duration, status, error, wait } = job(url.pathname);
      if (wait) await wait;
      now += duration;
      if (error) throw error;
      return { status };
    },
  });
  return { ...sandbox, calls, reports, logs, errors, timeouts, advance: (ms) => { now += ms; } };
}

const dueJob = (path, occurrence = "2026-10-08T12:01:00.000Z") => ({ path, due: true, occurrence });

test("a tick runs the jobs the app says are due, and only those, then reports each run", async () => {
  const s = scheduler({
    due: () => [
      dueJob("/api/cron/numo-turns"),
      dueJob("/api/cron/data-retention", "2026-10-08T03:45:00.000Z"),
      { path: "/api/cron/fx-rate", due: false, occurrence: "2026-10-07T15:30:00.000Z" },
    ],
  });
  await s.tick();
  assert.deepEqual(s.calls.sort(), [`${BASE}/api/cron/data-retention`, `${BASE}/api/cron/numo-turns`]);
  assert.deepEqual(s.reports.map((report) => report.path).sort(), ["/api/cron/data-retention", "/api/cron/numo-turns"]);
  const report = s.reports.find((entry) => entry.path === "/api/cron/numo-turns");
  assert.equal(report.status, 200);
  assert.equal(report.error, null);
  assert.equal(typeof report.durationMs, "number");
  assert.ok(!Number.isNaN(Date.parse(report.startedAt)));
});

test("an occurrence still running is not called again, while a minute job gets its next minute", async () => {
  let release;
  const hanging = new Promise((resolve) => { release = resolve; });
  let minute = "2026-10-08T12:01:00.000Z";
  const s = scheduler({
    due: () => [dueJob("/api/cron/issue-index", "2026-10-08T11:25:00.000Z"), dueJob("/api/cron/numo-turns", minute)],
    // The hourly job hangs until released; the minute job answers at once.
    job: (path) => (path.endsWith("/issue-index") ? { duration: 0, status: 200, wait: hanging } : { duration: 100, status: 200 }),
  });
  const first = s.tick();
  await new Promise((resolve) => setImmediate(resolve));
  minute = "2026-10-08T12:02:00.000Z";
  await s.tick();
  assert.equal(s.calls.filter((url) => url.endsWith("/issue-index")).length, 1, "the hourly occurrence runs once");
  assert.equal(s.calls.filter((url) => url.endsWith("/numo-turns")).length, 2, "the minute job runs each minute");
  release();
  await first;
  assert.equal(s.reports.filter((report) => report.path === "/api/cron/issue-index").length, 1);
});

test("the app out of reach means no job runs this minute, and says so", async () => {
  const s = scheduler({ due: () => new TypeError("fetch failed", { cause: { code: "ECONNREFUSED", message: "connect ECONNREFUSED" } }) });
  await s.tick();
  assert.deepEqual(s.calls, []);
  assert.match(s.errors[0], /\/api\/cron\/schedule failed: fetch failed: connect ECONNREFUSED; no job runs this minute$/);
});

test("a pass that takes a minute is waited for and logged as a success", async () => {
  const s = scheduler({ due: () => [], job: () => ({ duration: 60_000, status: 200 }) });
  await s.run(dueJob("/api/cron/numo-turns"));
  assert.ok(s.timeouts.some((ms) => ms >= 300_000), "the scheduler waits at least the routes' maxDuration");
  assert.deepEqual(s.errors, []);
  assert.match(s.logs[0], /\/api\/cron\/numo-turns 200 60000ms$/);
  assert.equal(s.reports[0].durationMs, 60_000);
});

test("a rejected or failing pass is logged and reported with its reason", async () => {
  // Node's fetch rejects with "fetch failed" and puts the network error in `cause`.
  const connection = Object.assign(new Error("connect ECONNREFUSED 172.18.0.4:3000"), { code: "ECONNREFUSED" });
  const refused = scheduler({ due: () => [], job: () => ({ duration: 1_500, error: new TypeError("fetch failed", { cause: connection }) }) });
  await refused.run(dueJob("/api/cron/routines"));
  assert.deepEqual(refused.logs, []);
  assert.match(refused.errors[0], /\/api\/cron\/routines failed after 1500ms: fetch failed: connect ECONNREFUSED 172\.18\.0\.4:3000$/);
  assert.equal(refused.reports[0].status, null);
  assert.match(refused.reports[0].error, /ECONNREFUSED/);

  const timeout = Object.assign(new Error("aborted"), { name: "TimeoutError" });
  const slow = scheduler({ due: () => [], job: () => ({ duration: 300_000, error: timeout }) });
  await slow.run(dueJob("/api/cron/issue-index"));
  assert.match(slow.errors[0], /issue-index failed after 300000ms: no response within 300 s/);

  // undici's own deadline for the response headers, also 300 seconds.
  const headers = Object.assign(new Error("Headers Timeout Error"), { code: "UND_ERR_HEADERS_TIMEOUT" });
  const silent = scheduler({ due: () => [], job: () => ({ duration: 300_000, error: new TypeError("fetch failed", { cause: headers }) }) });
  await silent.run(dueJob("/api/cron/data-retention"));
  assert.match(silent.errors[0], /data-retention failed after 300000ms: no response within 300 s/);

  const broken = scheduler({ due: () => [], job: () => ({ duration: 200, status: 500 }) });
  await broken.run(dueJob("/api/cron/fx-rate"));
  assert.match(broken.errors[0], /\/api\/cron\/fx-rate 500 200ms$/);
  assert.equal(broken.reports[0].status, 500);
});

test("a placeholder or short CRON_SECRET stops the scheduler before any call", () => {
  for (const value of ["short", "replace-with-a-long-random-value-of-64-characters-xxxxxxxxxx"]) {
    assert.throws(() => runInNewContext(source, { process: { env: { CRON_SECRET: value } }, setTimeout: () => {} }), /CRON_SECRET/);
  }
});
