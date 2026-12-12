import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../deploy/self-hosted/scheduler.mjs", import.meta.url), "utf8");
const cloudJobs = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8")).crons;
const secret = "scheduler-test-secret-with-32-characters";

test("self-hosted scheduling covers the Cloud job contract without omissions", () => {
  const jobs = runInNewContext(`${source}\nJOBS`, {
    process: { env: { CRON_SECRET: secret } },
    setTimeout: () => {},
  });
  assert.deepEqual(
    Array.from(jobs, ([schedule, path]) => `${path}:${schedule}`).sort(),
    cloudJobs.map(({ schedule, path }) => `${path}:${schedule}`).sort(),
  );
});

test("the minute tick drains persisted Numo turns with the configured authentication", async () => {
  const requests = [];
  class Minute extends Date {
    constructor() { super("2026-10-08T12:01:00Z"); }
    static now() { return new Minute().getTime(); }
  }
  await runInNewContext(`${source}\ntick()`, {
    process: { env: { CRON_SECRET: secret, MINDDY_SCHEDULER_URL: "http://instance.test:3000" } },
    Date: Minute,
    URL,
    AbortSignal,
    setTimeout: () => {},
    console: { log: () => {} },
    fetch: async (url, options) => {
      requests.push({ url: url.href, authorization: options.headers.Authorization });
      return { status: 200 };
    },
  });
  assert.ok(requests.some(request => request.url === "http://instance.test:3000/api/cron/numo-turns"));
  // Every minute: Numo turns, forge-relay deliveries, page materialization
  // and Smart Fill re-evaluation.
  assert.ok(requests.some(request => request.url === "http://instance.test:3000/api/cron/page-materialization"));
  assert.ok(requests.some(request => request.url === "http://instance.test:3000/api/cron/smart-fill-reevaluation"));
  assert.equal(requests.length, 4);
  assert.ok(requests.every(request => request.authorization === `Bearer ${secret}`));
});

// A virtual clock: each fetch advances it by the time the route takes, so a
// 60-second pass is measured without waiting for it.
function virtualRun(fetchFor) {
  let now = Date.parse("2026-10-08T12:01:00Z");
  const logs = [];
  const errors = [];
  const timeouts = [];
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const run = runInNewContext(`${source}\nrun`, {
    process: { env: { CRON_SECRET: secret } },
    Date: Clock,
    URL,
    AbortSignal: { timeout: (ms) => { timeouts.push(ms); return undefined; } },
    setTimeout: () => {},
    console: { log: (line) => logs.push(line), error: (line) => errors.push(line) },
    fetch: async (url) => {
      const { duration, status, error } = fetchFor(url.pathname);
      now += duration;
      if (error) throw error;
      return { status };
    },
  });
  return { run, logs, errors, timeouts };
}

test("a pass that takes a minute is waited for and logged as a success", async () => {
  const { run, logs, errors, timeouts } = virtualRun(() => ({ duration: 60_000, status: 200 }));
  await run("/api/cron/numo-turns");
  assert.ok(timeouts.every((ms) => ms >= 300_000), "the scheduler waits at least the routes' maxDuration");
  assert.deepEqual(errors, []);
  assert.equal(logs.length, 1);
  assert.match(logs[0], /\/api\/cron\/numo-turns 200 60000ms$/);
});

test("a rejected or failing pass is logged with its job, duration and reason", async () => {
  // Node's fetch rejects with "fetch failed" and puts the network error in `cause`.
  const connection = Object.assign(new Error("connect ECONNREFUSED 172.18.0.4:3000"), { code: "ECONNREFUSED" });
  const refused = virtualRun(() => ({ duration: 1_500, error: new TypeError("fetch failed", { cause: connection }) }));
  await refused.run("/api/cron/routines");
  assert.deepEqual(refused.logs, []);
  assert.match(refused.errors[0], /\/api\/cron\/routines failed after 1500ms: fetch failed: connect ECONNREFUSED 172\.18\.0\.4:3000$/);

  const timeout = Object.assign(new Error("aborted"), { name: "TimeoutError" });
  const slow = virtualRun(() => ({ duration: 300_000, error: timeout }));
  await slow.run("/api/cron/issue-index");
  assert.match(slow.errors[0], /issue-index failed after 300000ms: no response within 300 s/);

  // undici's own deadline for the response headers, also 300 seconds.
  const headers = Object.assign(new Error("Headers Timeout Error"), { code: "UND_ERR_HEADERS_TIMEOUT" });
  const silent = virtualRun(() => ({ duration: 300_000, error: new TypeError("fetch failed", { cause: headers }) }));
  await silent.run("/api/cron/data-retention");
  assert.match(silent.errors[0], /data-retention failed after 300000ms: no response within 300 s/);

  const broken = virtualRun(() => ({ duration: 200, status: 500 }));
  await broken.run("/api/cron/fx-rate");
  assert.match(broken.errors[0], /\/api\/cron\/fx-rate 500 200ms$/);
});

test("each run is recorded for the admin dashboard when a status file is set (MIN-1146)", async () => {
  const { mkdtempSync, readFileSync: read, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "scheduler-status-"));
  try {
    const statusFile = join(dir, "scheduler.json");
    class Minute extends Date {
      constructor(...args) { super(...(args.length ? args : ["2026-10-08T12:01:00Z"])); }
      static now() { return Date.parse("2026-10-08T12:01:00Z"); }
    }
    await runInNewContext(`${source}\ntick()`, {
      process: { env: { CRON_SECRET: secret, MINDDY_SCHEDULER_STATUS_FILE: statusFile }, getBuiltinModule: (name) => process.getBuiltinModule(name) },
      Date: Minute,
      URL,
      AbortSignal,
      setTimeout: () => {},
      console: { log: () => {}, error: () => {} },
      fetch: async (url) => {
        if (url.pathname === "/api/cron/numo-turns") throw new TypeError("fetch failed", { cause: { code: "ECONNREFUSED", message: "connect ECONNREFUSED" } });
        return { status: url.pathname === "/api/cron/page-materialization" ? 500 : 200 };
      },
    });
    const { jobs } = JSON.parse(read(statusFile, "utf8"));
    assert.equal(jobs.length, cloudJobs.length, "every job is listed, run or not");
    const byPath = Object.fromEntries(jobs.map((job) => [job.path, job]));
    assert.equal(byPath["/api/cron/smart-fill-reevaluation"].status, 200);
    assert.equal(byPath["/api/cron/smart-fill-reevaluation"].lastRunAt, "2026-10-08T12:01:00.000Z");
    assert.equal(byPath["/api/cron/page-materialization"].status, 500);
    assert.equal(byPath["/api/cron/numo-turns"].status, null);
    assert.match(byPath["/api/cron/numo-turns"].error, /ECONNREFUSED/);
    assert.equal(byPath["/api/cron/fx-rate"].lastRunAt, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
