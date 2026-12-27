import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The alerts about the instance's server (MIN-1294) on a simulated clock: a
 * real state file, passes five minutes apart, and a table that keeps the
 * conditional writes of `instance_alerts`.
 */

type Row = Record<string, string | null>;

const h = vi.hoisted(() => ({
  rows: new Map<string, Record<string, string | null>>(),
  config: new Map<string, string>(),
  insert: vi.fn(),
  email: false,
  auth: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/capabilities", () => ({ capability: () => ({ configured: h.email }) }));
vi.mock("@/lib/server/notifications", () => ({ insertNotifications: h.insert }));
vi.mock("@/lib/server/admin", () => ({ getAuthedAdmin: h.auth }));
vi.mock("@/lib/server/instance-variables", () => ({
  instanceAdminRecipients: async () => [
    { id: "admin-1", email: "ops@example.test" },
    { id: "admin-2", email: "lead@example.test" },
  ],
}));
vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValue: async (key: string) => h.config.get(key) ?? null,
  getAppConfigValues: async (keys: string[]) => Object.fromEntries(keys.map((key) => [key, h.config.get(key) ?? null])),
  setAppConfigValue: async (key: string, value: string) => void h.config.set(key, value),
}));
vi.mock("@/lib/supabase-service", () => {
  /** The few PostgREST calls the module makes, filters included. */
  function query(run: (match: (row: Row) => boolean) => Row[]) {
    const filters: Array<(row: Row) => boolean> = [];
    const builder = {
      eq: (column: string, value: string) => (filters.push((row) => row[column] === value), builder),
      neq: (column: string, value: string) => (filters.push((row) => row[column] !== value), builder),
      is: (column: string, value: null) => (filters.push((row) => row[column] === value), builder),
      not: (column: string, _operator: "is", value: null) => (filters.push((row) => row[column] !== value), builder),
      select: () => builder,
      then: (resolve: (result: { data: Row[]; error: null }) => void) =>
        resolve({ data: run((row) => filters.every((filter) => filter(row))), error: null }),
    };
    return builder;
  }
  const matching = (match: (row: Row) => boolean) => [...h.rows.values()].filter(match);
  return {
    getServiceClient: () => ({
      auth: { admin: { getUserById: async (id: string) => ({ data: { user: { id, user_metadata: { locale: id === "admin-2" ? "fr" : "en" } } } }) } },
      from: () => ({
        select: () => query((match) => matching(match).map((row) => ({ ...row }))),
        upsert: async (row: Row) => {
          h.rows.set(row.alert!, { alerted_at: null, ...h.rows.get(row.alert!), ...row });
          return { error: null };
        },
        update: (values: Row) => query((match) => matching(match).map((row) => Object.assign(row, values))),
        delete: () => query((match) => matching(match).filter((row) => h.rows.delete(row.alert!))),
      }),
    }),
  };
});

const { runInstanceAlertPass, watchSilentScheduler } = await import("./alerts");
const { jobRunKey } = await import("@/lib/server/scheduled-job-runs");
const { PUT } = await import("@/app/api/admin/instance/alerts/route");
const { GET } = await import("@/app/api/cron/instance-alerts/route");

const START = Date.parse("2026-12-27T12:00:00Z");
const MINUTE = 60_000;
const HEALTHY = {
  services: [
    { Service: "minddy", State: "running", Health: "healthy" },
    { Service: "continuous-backup", State: "running" },
  ],
  disk: { path: "/var/lib/docker", availableBytes: 60, totalBytes: 100 },
  memory: { availableBytes: 50, totalBytes: 100 },
  backup: { ok: true, finishedAt: "2026-12-27T02:00:00Z" },
  archive: { lastSentAt: "2026-12-27T11:58:00Z", pendingSince: null },
};
const STOPPED = [HEALTHY.services[0], { Service: "continuous-backup", State: "exited" }];

let dir: string;
let now: number;

/** One scheduler pass on this state, then five minutes go by. */
async function pass(state: Record<string, unknown> = {}, { generatedAt = now } = {}) {
  writeFileSync(path.join(dir, "state/status.json"), JSON.stringify({
    schema: 1, generatedAt: new Date(generatedAt).toISOString(), ...HEALTHY, ...state,
  }));
  const { alerted, resolved } = await runInstanceAlertPass({ schedulerReportedAt: new Date(now).toISOString() }, now);
  now += 5 * MINUTE;
  return { alerted, resolved };
}
const none = { alerted: [], resolved: [] };

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "instance-alerts-"));
  mkdirSync(path.join(dir, "state"));
  vi.stubEnv("MINDDY_OPS_DIR", dir);
  now = START;
  h.rows.clear();
  h.config.clear();
  h.insert.mockReset();
  h.email = false;
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("one problem", () => {
  it("is told once, stays quiet while it lasts, and is told again when it is over", async () => {
    expect(await pass()).toEqual(none);
    expect(await pass({ disk: { ...HEALTHY.disk, availableBytes: 9 } })).toEqual({ alerted: ["disk"], resolved: [] });
    for (let i = 0; i < 5; i += 1) expect(await pass({ disk: { ...HEALTHY.disk, availableBytes: 8 } })).toEqual(none);
    // Just above the limit is not recovered: the alert would come back.
    expect(await pass({ disk: { ...HEALTHY.disk, availableBytes: 11 } })).toEqual(none);
    expect(await pass()).toEqual(none);
    expect(await pass()).toEqual({ alerted: [], resolved: ["disk"] });
    expect(await pass()).toEqual(none);
    expect(h.rows.size).toBe(0);
  });

  it("reaches every administrator's inbox, without a project or an actor", async () => {
    await pass({ backup: { ok: false, finishedAt: "2026-12-27T02:00:00Z" } });
    expect(h.insert).toHaveBeenCalledTimes(1);
    expect(h.insert.mock.calls[0][1]).toEqual(["admin-1", "admin-2"].map((user_id) => ({
      user_id, project_id: null, type: "instance_alert", issue_id: null, actor_id: null, instance_alert: "backup",
    })));
  });

  it("sends one message when two processes find it at the same time", async () => {
    writeFileSync(path.join(dir, "state/status.json"), JSON.stringify({
      schema: 1, generatedAt: new Date(now).toISOString(), ...HEALTHY, disk: { ...HEALTHY.disk, availableBytes: 1 },
    }));
    const at = { schedulerReportedAt: new Date(now).toISOString() };
    const passes = await Promise.all([runInstanceAlertPass(at, now), runInstanceAlertPass(at, now)]);
    expect(passes.flatMap((result) => result.alerted)).toEqual(["disk"]);
    expect(h.insert).toHaveBeenCalledTimes(1);
  });
});

describe("what needs confirming", () => {
  it("ignores a service that restarts between two passes", async () => {
    expect(await pass({ services: STOPPED })).toEqual(none);
    expect(await pass()).toEqual(none);
    expect(h.insert).not.toHaveBeenCalled();
    expect(h.rows.size).toBe(0);
  });

  it("does not add up two sightings with nothing watching in between", async () => {
    expect(await pass({ services: STOPPED })).toEqual(none);
    now += 60 * MINUTE;
    expect(await pass({ services: STOPPED })).toEqual(none);
    expect(await pass({ services: STOPPED })).toEqual({ alerted: ["service:continuous-backup"], resolved: [] });
  });

  it("tells low memory only when it lasts", async () => {
    const memory = { availableBytes: 5, totalBytes: 100 };
    expect(await pass({ memory })).toEqual(none);
    expect(await pass({ memory })).toEqual(none);
    expect(await pass({ memory })).toEqual({ alerted: ["memory"], resolved: [] });
  });

  it("counts a service as working while one of its containers does", async () => {
    const services = [...HEALTHY.services, { Service: "minddy", State: "exited" }];
    for (let i = 0; i < 3; i += 1) expect(await pass({ services })).toEqual(none);
  });

  it("leaves services alone during an update", async () => {
    const update = { from: "0.60.1", to: "0.60.2", state: "running", step: "start", startedAt: new Date(START).toISOString() };
    for (let i = 0; i < 3; i += 1) expect(await pass({ services: STOPPED, update })).toEqual(none);
  });
});

describe("backups", () => {
  it("sends a single alert when the continuous backup service stops, then its recovery", async () => {
    const stopped = { services: STOPPED, archive: { lastSentAt: null, pendingSince: new Date(START).toISOString() } };
    const messages = [];
    for (let i = 0; i < 5; i += 1) messages.push(await pass(stopped));
    // Running again, with the oldest change still on its way.
    messages.push(await pass({ archive: stopped.archive }), await pass(), await pass());
    expect(messages.flatMap((message) => message.alerted)).toEqual(["service:continuous-backup"]);
    expect(messages.flatMap((message) => message.resolved)).toEqual(["service:continuous-backup"]);
  });

  it("tells changes that no longer leave while the service runs", async () => {
    const archive = { lastSentAt: null, pendingSince: new Date(START - 11 * MINUTE).toISOString() };
    expect(await pass({ archive })).toEqual(none);
    expect(await pass({ archive })).toEqual({ alerted: ["archive"], resolved: [] });
  });

  it("tells a daily backup that did not run, and nothing on a server that never had one", async () => {
    expect(await pass({ backup: { ok: true, finishedAt: "2026-12-26T02:00:00Z" } })).toEqual({ alerted: ["backup"], resolved: [] });
    h.rows.clear();
    expect(await pass({ backup: null })).toEqual(none);
  });
});

describe("a silent source", () => {
  it("tells that the agent stopped, without judging its last report", async () => {
    const stale = { generatedAt: START - 10 * MINUTE };
    const disk = { ...HEALTHY.disk, availableBytes: 1 };
    expect(await pass({ disk }, stale)).toEqual(none);
    expect(await pass({ disk }, stale)).toEqual({ alerted: ["agent"], resolved: [] });
  });

  it("finds the silent scheduler from the server itself, and lets a working one do the passes", async () => {
    const lastRun = (at: number) => h.config.set(jobRunKey("/api/cron/routines"), JSON.stringify({
      lastRunAt: new Date(at).toISOString(), status: 200, durationMs: 0, error: null,
      lastSuccessAt: null, lastFailureAt: null, lastFailure: null,
    }));
    lastRun(START - MINUTE);
    await watchSilentScheduler(START);
    expect(h.rows.size).toBe(0);
    await watchSilentScheduler(START + 20 * MINUTE);
    expect(h.insert).not.toHaveBeenCalled();
    await watchSilentScheduler(START + 25 * MINUTE);
    expect(h.insert.mock.calls[0][1][0]).toMatchObject({ type: "instance_alert", instance_alert: "scheduler" });

    // The scheduler is back: its own passes tell the recovery.
    now = START + 30 * MINUTE;
    expect(await pass()).toEqual(none);
    expect(await pass()).toEqual({ alerted: [], resolved: ["scheduler"] });
  });
});

describe("email", () => {
  it("groups the problems of a pass in one message, in each administrator's language", async () => {
    h.email = true;
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("INVITATION_EMAIL_FROM", "minddy@example.test");
    const send = vi.fn(async (_url: string, _init: { body: string }) => new Response("{}"));
    vi.stubGlobal("fetch", send);
    await pass({
      disk: { ...HEALTHY.disk, availableBytes: 1 },
      backup: { ok: false, finishedAt: "2026-12-27T02:00:00Z" },
    });
    const messages = send.mock.calls.map(([, init]) => JSON.parse(init.body) as { to: string[]; subject: string; text: string });
    expect(messages.map((message) => message.to)).toEqual([["ops@example.test"], ["lead@example.test"]]);
    expect(messages[0].subject).toMatch(/: 2 alerts$/);
    expect(messages[0].text).toContain("- Less than 10% of the disk is free\n- The daily backup failed or didn’t run");
    expect(messages[1].text).toContain("- Moins de 10 % du disque est libre");
    expect(messages[1].text).toContain("/admin?tab=instance");
  });
});

describe("the switch and the scheduler's route", () => {
  const put = (body: unknown) => PUT(new NextRequest("http://localhost/api/admin/instance/alerts", { method: "PUT", body: JSON.stringify(body) }));

  it("is for administrators, and off means no pass and no memory of the problems", async () => {
    const { NextResponse } = await import("next/server");
    h.auth.mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 403 }) });
    expect((await put({ enabled: false })).status).toBe(403);

    h.auth.mockResolvedValue({ ok: true });
    expect((await put({ enabled: "no" })).status).toBe(400);
    const disk = { ...HEALTHY.disk, availableBytes: 1 };
    await pass({ disk });
    expect(await (await put({ enabled: false })).json()).toEqual({ enabled: false, email: false });
    expect(h.rows.size).toBe(0);
    expect(await pass({ disk })).toEqual(none);
    // Back on, a problem that is still there is told again.
    await put({ enabled: true });
    expect(await pass({ disk })).toEqual({ alerted: ["disk"], resolved: [] });
  });

  it("answers only the scheduler", async () => {
    vi.stubEnv("CRON_SECRET", "s".repeat(40));
    const call = (secret: string) => GET(new NextRequest("http://localhost/api/cron/instance-alerts", { headers: { authorization: `Bearer ${secret}` } }));
    expect((await call("wrong")).status).toBe(401);
    expect(await (await call("s".repeat(40))).json()).toEqual({ ok: true, enabled: true, alerted: [], resolved: [] });
  });
});
