import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, string>());

vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValues: vi.fn(async (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, store.get(key) ?? null]))),
  setAppConfigValue: vi.fn(async (key: string, value: string) => { store.set(key, value); }),
}));

import { GET, POST } from "@/app/api/cron/schedule/route";
import { SCHEDULED_JOBS } from "@/lib/scheduled-jobs";
import { jobRunKey, jobStates, nextRecord, readJobRuns } from "@/lib/server/scheduled-job-runs";

const SECRET = "s".repeat(40);
const request = (init?: { method?: string; body?: unknown; secret?: string }) =>
  new NextRequest("http://localhost/api/cron/schedule", {
    method: init?.method ?? "GET",
    headers: { authorization: `Bearer ${init?.secret ?? SECRET}`, "content-type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });

async function due(): Promise<Map<string, boolean>> {
  const response = await GET(request());
  const { jobs } = await response.json() as { jobs: Array<{ path: string; due: boolean }> };
  return new Map(jobs.map((job) => [job.path, job.due]));
}

async function report(path: string, startedAt: string, status: number | null, error: string | null = null) {
  return POST(request({ method: "POST", body: { path, startedAt, status, durationMs: 1_200, error } }));
}

beforeEach(() => {
  store.clear();
  vi.useRealTimers();
  vi.stubEnv("CRON_SECRET", SECRET);
});

describe("/api/cron/schedule", () => {
  it("answers only the scheduler", async () => {
    expect((await GET(request({ secret: "wrong" }))).status).toBe(401);
    expect((await POST(request({ method: "POST", secret: "wrong", body: {} }))).status).toBe(401);
  });

  it("refuses a report for a job that is not on the list", async () => {
    expect((await report("/api/cron/not-a-job", new Date().toISOString(), 200)).status).toBe(404);
    expect((await POST(request({ method: "POST", body: { path: "/api/cron/fx-rate" } }))).status).toBe(400);
  });

  it("makes a missed daily pass due once after a gap, then not again until its next time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Every job ran at 1:00, then the machine slept until 9:00.
    vi.setSystemTime(new Date("2026-12-12T01:00:00Z"));
    for (const job of SCHEDULED_JOBS) await report(job.path, "2026-12-12T01:00:00.100Z", 200);

    vi.setSystemTime(new Date("2026-12-12T09:00:20Z"));
    const afterWake = await due();
    expect(afterWake.get("/api/cron/data-retention")).toBe(true);
    expect(afterWake.get("/api/cron/routines")).toBe(true);
    // Weekly, Monday 4:20: not due on a Saturday.
    expect(afterWake.get("/api/cron/ai-instruction-proposals")).toBe(false);

    await report("/api/cron/data-retention", "2026-12-12T09:00:20.500Z", 200);
    vi.setSystemTime(new Date("2026-12-12T09:01:00Z"));
    expect((await due()).get("/api/cron/data-retention")).toBe(false);
    vi.setSystemTime(new Date("2026-12-13T03:45:00Z"));
    expect((await due()).get("/api/cron/data-retention")).toBe(true);
  });

  it("retries a failed run 15 minutes later, then waits as long as it has been failing", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T15:30:05Z"));
    await report("/api/cron/fx-rate", "2026-12-12T15:30:00.100Z", 500);
    vi.setSystemTime(new Date("2026-12-12T15:31:00Z"));
    expect((await due()).get("/api/cron/fx-rate")).toBe(false);
    vi.setSystemTime(new Date("2026-12-12T15:45:01Z"));
    expect((await due()).get("/api/cron/fx-rate")).toBe(true);
    await report("/api/cron/fx-rate", "2026-12-12T15:45:01.000Z", 500);
    vi.setSystemTime(new Date("2026-12-12T15:59:00Z"));
    expect((await due()).get("/api/cron/fx-rate")).toBe(false);
    vi.setSystemTime(new Date("2026-12-12T16:00:02Z"));
    expect((await due()).get("/api/cron/fx-rate")).toBe(true);
    await report("/api/cron/fx-rate", "2026-12-12T16:00:02.000Z", 200);
    vi.setSystemTime(new Date("2026-12-12T20:00:00Z"));
    expect((await due()).get("/api/cron/fx-rate")).toBe(false);
  });
});

describe("the job record", () => {
  it("keeps the last failure after a later success", () => {
    const now = new Date("2026-12-12T10:00:00Z");
    const failed = nextRecord(null, { path: "/api/cron/fx-rate", startedAt: "2026-12-11T15:30:00Z", status: null, durationMs: 300_000, error: "no response within 300 s" }, now);
    expect(failed).toMatchObject({ status: null, error: "no response within 300 s", lastFailureAt: "2026-12-11T15:30:00.000Z", lastSuccessAt: null });
    const fixed = nextRecord(failed, { path: "/api/cron/fx-rate", startedAt: "2026-12-12T09:00:00Z", status: 200, durationMs: 800 }, now);
    expect(fixed).toMatchObject({
      lastRunAt: "2026-12-12T09:00:00.000Z",
      error: null,
      lastSuccessAt: "2026-12-12T09:00:00.000Z",
      lastFailureAt: "2026-12-11T15:30:00.000Z",
      lastFailure: "no response within 300 s",
    });
  });

  it("reads a start in the future as now, so a fast clock cannot hold a job back", () => {
    const now = new Date("2026-12-12T10:00:00Z");
    const record = nextRecord(null, { path: "/api/cron/fx-rate", startedAt: "2026-12-13T10:00:00Z", status: 200, durationMs: 10 }, now);
    expect(record.lastRunAt).toBe(now.toISOString());
  });

  it("gives the Instance tab every job, its next run and the last report", async () => {
    store.set(jobRunKey("/api/cron/numo-turns"), JSON.stringify(nextRecord(null, {
      path: "/api/cron/numo-turns", startedAt: "2026-12-12T09:59:00Z", status: 200, durationMs: 4_000,
    }, new Date("2026-12-12T10:00:00Z"))));
    store.set(jobRunKey("/api/cron/fx-rate"), "{ not json");
    const { jobs, lastReportAt } = jobStates(await readJobRuns(), new Date("2026-12-12T10:00:30Z"));
    expect(jobs).toHaveLength(SCHEDULED_JOBS.length);
    const byPath = new Map(jobs.map((job) => [job.path, job]));
    expect(byPath.get("/api/cron/numo-turns")).toMatchObject({ ok: true, nextRunAt: "2026-12-12T10:01:00.000Z" });
    // An unreadable record reads as never run.
    expect(byPath.get("/api/cron/fx-rate")).toMatchObject({ lastRunAt: null, ok: null, nextRunAt: "2026-12-12T15:30:00.000Z" });
    expect(lastReportAt).toBe("2026-12-12T09:59:04.000Z");
  });
});
