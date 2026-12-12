import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, expect, it, vi } from "vitest";
import { SCHEDULED_JOBS, isJobDue } from "@/lib/scheduled-jobs";

const PATH = "/api/cron/encryption-maintenance";

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

it("schedules encryption maintenance every hour, caught up after a missed hour", () => {
  const job = SCHEDULED_JOBS.find((entry) => entry.path === PATH);
  expect(job?.schedule).toBe("47 * * * *");
  const now = new Date("2026-09-23T02:10:00Z");
  expect(isJobDue(job!.schedule, { lastRunAt: "2026-09-23T00:47:05Z", lastSuccessAt: "2026-09-23T00:47:05Z" }, now)).toBe(true);
  expect(isJobDue(job!.schedule, { lastRunAt: "2026-09-23T01:47:05Z", lastSuccessAt: "2026-09-23T01:47:05Z" }, now)).toBe(false);
});

it("calls the maintenance route with the cron secret when the app says it is due", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-09-23T00:47:10Z"));
  const secret = "x".repeat(32);
  const fetch = vi.fn(async (url: URL, _options: RequestInit) => {
    if (url.pathname === "/api/cron/schedule" && _options.method !== "POST") {
      return {
        status: 200,
        json: async () => ({ jobs: [{ path: PATH, due: true, occurrence: "2026-09-23T00:47:00.000Z" }] }),
      };
    }
    return { status: 200, json: async () => ({ ok: true }) };
  });
  runInNewContext(readFileSync("deploy/self-hosted/scheduler.mjs", "utf8"), {
    Date, URL, AbortSignal, JSON, setTimeout, setInterval, fetch,
    console: { log: vi.fn(), error: vi.fn() },
    process: { env: { CRON_SECRET: secret }, connected: false },
  });
  await vi.advanceTimersByTimeAsync(1_000);
  const call = fetch.mock.calls.find(([url]) => String(url).endsWith(PATH));
  expect(call).toBeDefined();
  expect(String(call![0])).toBe(`http://minddy:3000${PATH}`);
  expect(call![1]).toMatchObject({ headers: { Authorization: `Bearer ${secret}` } });
});
