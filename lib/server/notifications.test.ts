import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { NOTIF_COMMENT_META_KEY, NOTIF_PAGE_META_KEY } from "@/lib/notification-prefs";

/**
 * MIN-183 — the connection of the push to the notification insertion point.
 *
 * What this test protects is not the sending (covered by `push/send.test.ts`)
 * but the three conditions of the connection, none of which are visible in trying
 * the app:
 *
 * • the push follows `kept`, AFTER the preferences filter (MIN-82) — a cut
 * category must silence BOTH surfaces. One day when someone
 * moved the call before the filter, the inbox would remain silent and the
 * phone would still ring: exactly the bug that we only notice
 * by undergoing it;
 * • the push ONLY goes off if the insert was successful — otherwise a notification that one
 * did not know how to write would ring on a telephone leaving the inbox empty;
 * • `afterOrNow` and not a detached `void`: half of the producers turn
 * outside the request (cf. lib/server/after-safe.ts).
 */

const H = vi.hoisted(() => ({
  after: vi.fn<(fn: () => void | Promise<void>) => void>(),
  // Explicit signatures: without them, `mock.calls` is typed on an empty tuple
  // and reading `c[1]` doesn't compile.
  sendPushToDevices: vi.fn<
    (
      service: unknown,
      devices: { subscription: { id: string } | null }[],
      payload: unknown
    ) => Promise<{ sent: number; gone: number; failed: number }>
  >(async () => ({ sent: 1, gone: 0, failed: 0 })),
  notificationDevicesOf: vi.fn<
    (service: unknown, userId: string, channel: string) => Promise<unknown[]>
  >(),
  loadPushContext: vi.fn<(service: unknown, rows: unknown) => Promise<never>>(
    async () => ({}) as never
  ),
  toPushLocale: vi.fn((raw: string | null | undefined) => {
    if (raw?.toLowerCase().startsWith("fr")) return "fr";
    if (raw?.toLowerCase().startsWith("de")) return "de";
    return "en";
  }),
  buildPushPayload: vi.fn<
    (context: unknown, row: unknown, locale: string) => {
      title: string;
      body: string;
      lang: string;
      url: string;
      tag: string;
    }
  >(() => ({
    title: "T",
    body: "B",
    lang: "en-GB",
    url: "/u",
    tag: "/u",
  })),
}));

vi.mock("next/server", () => ({ after: H.after }));
vi.mock("./push/send", () => ({ sendPushToDevices: H.sendPushToDevices }));
vi.mock("./push/routing", () => ({ notificationDevicesOf: H.notificationDevicesOf }));
vi.mock("./push/payload", () => ({
  loadPushContext: H.loadPushContext,
  buildPushPayload: H.buildPushPayload,
  toPushLocale: H.toPushLocale,
}));

const { insertNotifications } = await import("./notifications");

const ALICE = "11111111-1111-1111-1111-111111111111";
const BOB = "22222222-2222-2222-2222-222222222222";

/** Minimal Supabase Client: The insert succeeds or fails on command, and each account's
 * preferences come out of the table below. */
function stubService(opts: {
  insertError?: string | { code: string; message: string; details: string };
  insertThrow?: Error;
  upsertedRows?: unknown[];
  prefs?: Record<string, Record<string, unknown>>;
  projectOwners?: Record<string, string>;
  memberships?: { project_id: string; user_id: string }[];
  accessError?: string;
  tableErrors?: Record<string, string>;
  tables?: Partial<Record<string, Record<string, unknown>[]>>;
}) {
  const inserted: unknown[] = [];
  const upserted: unknown[] = [];
  const deleted: Record<string, unknown>[] = [];
  const projectOwners = opts.projectOwners ?? { p1: ALICE };
  const memberships = opts.memberships ?? [{ project_id: "p1", user_id: BOB }];
  const service = {
    from: (table: string) => {
      if (table === "notifications") {
        return {
          delete: () => {
            const filters: Record<string, unknown> = {};
            deleted.push(filters);
            const chain = {
              eq: (column: string, value: unknown) => { filters[column] = value; return chain; },
              or: (filter: string) => { filters.or = filter; return Promise.resolve({ error: null }); },
            };
            return chain;
          },
          insert: (rows: unknown[]) => {
            inserted.push(...rows);
            if (opts.insertThrow) return Promise.reject(opts.insertThrow);
            return Promise.resolve({
              error: typeof opts.insertError === "string" ? { message: opts.insertError } : opts.insertError ?? null,
            });
          },
          upsert: (rows: unknown[], options: unknown) => {
            upserted.push({ rows, options });
            return {
              select: () =>
                Promise.resolve({
                  data: opts.upsertedRows ?? rows,
                  error: typeof opts.insertError === "string" ? { message: opts.insertError } : opts.insertError ?? null,
                }),
            };
          },
        };
      }

      const defaults: Record<string, Record<string, unknown>[]> = {
        projects: Object.entries(projectOwners).map(([id, owner_id]) => ({
          id,
          owner_id,
        })),
        project_members: memberships,
        issues: [{ id: "i1", project_id: "p1" }],
        pages: [{ id: "page-1", project_id: "p1" }],
        pull_requests: [
          {
            id: "pr-1",
            provider: "github",
            repo_full_name: "org/repo",
          },
        ],
        project_git_links: [
          {
            project_id: "p1",
            provider: "github",
            repo_full_name: "org/repo",
          },
        ],
      };
      const data = opts.tables?.[table] ?? defaults[table] ?? [];
      const result = {
        data,
        error:
          opts.tableErrors?.[table] || opts.accessError
            ? { message: opts.tableErrors?.[table] ?? opts.accessError ?? "error" }
            : null,
      };
      const chain: Record<string, unknown> = {
        select: () => chain,
        in: () => chain,
        then: (resolve: (value: typeof result) => unknown) =>
          Promise.resolve(resolve(result)),
      };
      return chain;
    },
    auth: {
      admin: {
        getUserById: (id: string) =>
          Promise.resolve({
            data: { user: { id, user_metadata: opts.prefs?.[id] ?? {} } },
            error: null,
          }),
      },
    },
  } as unknown as SupabaseClient;
  return { service, inserted, upserted, deleted };
}

const pageMentionRow = (userId: string) => ({
  user_id: userId,
  project_id: "p1",
  type: "page_mention" as const,
  issue_id: null,
  page_id: "page-1",
  block_id: "b2",
  actor_id: "someone",
});

const commentRow = (userId: string) => ({
  user_id: userId,
  project_id: "p1",
  type: "comment" as const,
  issue_id: "i1",
  actor_id: "someone",
});

const pullRequestOpenedRow = (userId: string) => ({
  user_id: userId,
  project_id: "p1",
  type: "pr_opened" as const,
  issue_id: null,
  pull_request_id: "pr-1",
  actor_id: null,
});

const routineRow = (userId: string) => ({
  user_id: userId,
  project_id: "p1",
  type: "agent_failed" as const,
  issue_id: null,
  routine_id: "routine-1",
  actor_id: null,
});

/** A phone per account, named after it. */
const phoneOf = (userId: string) => ({ id: `device-${userId}`, showsItself: false, subscription: { id: userId } });
/** The accounts whose device was pushed to. */
const pushedTo = () => H.sendPushToDevices.mock.calls.map(([, devices]) => devices[0].subscription?.id);

/** Executes what `afterOrNow` has queued. */
async function runScheduledWork() {
  for (const fn of H.after.mock.calls.map((c) => c[0])) await fn();
}

beforeEach(() => {
  H.after.mockReset();
  H.sendPushToDevices.mockClear();
  H.notificationDevicesOf.mockReset().mockImplementation(async (_service, userId) => [phoneOf(userId)]);
  H.loadPushContext.mockClear();
  H.buildPushPayload.mockClear();
  H.toPushLocale.mockClear();
});

describe("insertNotifications — volet push (MIN-183)", () => {
  it("pushes to each recipient after a successful insert", async () => {
    const { service, inserted } = stubService({
      prefs: {
        [ALICE]: { locale: "fr" },
        [BOB]: { locale: "de-DE" },
      },
    });

    await insertNotifications(service, [commentRow(ALICE), commentRow(BOB)]);

    expect(inserted).toHaveLength(2);
    // Deferred, not on critical path.
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
    expect(H.after).toHaveBeenCalledTimes(1);

    await runScheduledWork();
    expect(pushedTo()).toEqual([ALICE, BOB]);
    expect(H.buildPushPayload.mock.calls.map((call) => call[2])).toEqual([
      "fr",
      "de",
    ]);
    // Just one hydration for the whole lot.
    expect(H.loadPushContext).toHaveBeenCalledTimes(1);
  });

  it("ne pousse RIEN quand l'insert a échoué", async () => {
    const { service } = stubService({ insertError: "boom" });
    vi.spyOn(console, "error").mockImplementation(() => {});

    await insertNotifications(service, [commentRow(ALICE)]);
    await runScheduledWork();

    expect(H.after).not.toHaveBeenCalled();
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
  });

  // A single rocker, two surfaces: “Comments” cut at Bob must him
  // spare the inbox line AND the system notification.
  it("follows the preference filter: no row, no push", async () => {
    const { service, inserted } = stubService({
      prefs: { [BOB]: { [NOTIF_COMMENT_META_KEY]: false } },
    });

    await insertNotifications(service, [commentRow(ALICE), commentRow(BOB)]);
    await runScheduledWork();

    expect(inserted).toHaveLength(1);
    expect(H.sendPushToDevices).toHaveBeenCalledTimes(1);
    expect(pushedTo()).toEqual([ALICE]);
  });

  // MIN-278: the two signals from the wiki pass through the same door, therefore through the
  // same filter. Without this toggle, cutting “Pages” would have missed the
  // quotes — half of what we wanted to cut.
  it("respecte la bascule « Pages » comme n'importe quelle autre", async () => {
    const { service, inserted } = stubService({
      prefs: { [BOB]: { [NOTIF_PAGE_META_KEY]: false } },
    });

    await insertNotifications(service, [pageMentionRow(ALICE), pageMentionRow(BOB)]);
    await runScheduledWork();

    expect(inserted).toHaveLength(1);
    expect(H.sendPushToDevices).toHaveBeenCalledTimes(1);
    expect(pushedTo()).toEqual([ALICE]);
  });

  it("leaves the banner to an open desktop app, and pushes nothing", async () => {
    const { service, inserted } = stubService({});
    H.notificationDevicesOf.mockImplementation(async (_service, userId) => userId === ALICE
      ? [{ id: "windows", showsItself: true, subscription: null }, phoneOf(ALICE)]
      : [phoneOf(BOB)]);

    await insertNotifications(service, [commentRow(ALICE), commentRow(BOB)]);
    await runScheduledWork();

    expect(inserted).toEqual([{ ...commentRow(ALICE), banner_device_id: "windows" }, commentRow(BOB)]);
    expect(pushedTo()).toEqual([BOB]);
  });

  it("schedules nothing for an account no device can reach", async () => {
    H.notificationDevicesOf.mockResolvedValue([]);
    const { service, inserted } = stubService({});

    await insertNotifications(service, [commentRow(ALICE)]);

    // The inbox still works: it's the whole contract of extinction.
    expect(inserted).toHaveLength(1);
    expect(H.after).not.toHaveBeenCalled();
  });

  it("does not push an opening that the database already recorded", async () => {
    const { service, inserted, upserted } = stubService({ upsertedRows: [] });

    await insertNotifications(service, [pullRequestOpenedRow(ALICE)], {
      deduplicatePullRequestOpened: true,
    });
    await runScheduledWork();

    expect(inserted).toEqual([]);
    expect(upserted).toEqual([
      {
        rows: [pullRequestOpenedRow(ALICE)],
        options: {
          onConflict: "user_id,type,pull_request_id",
          ignoreDuplicates: true,
        },
      },
    ]);
    expect(H.after).not.toHaveBeenCalled();
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
  });

  it("lets news about a pull request take the place of what was not read about it", async () => {
    const { service, upserted, deleted } = stubService({});
    const merged = { ...pullRequestOpenedRow(ALICE), type: "pr_merged" as const };

    await insertNotifications(service, [merged], { replacePullRequestLine: true });
    await runScheduledWork();

    expect(deleted).toEqual([
      { user_id: ALICE, pull_request_id: "pr-1", or: "read_at.is.null,type.eq.pr_merged" },
    ]);
    expect(upserted).toEqual([expect.objectContaining({ rows: [merged] })]);
    expect(H.sendPushToDevices).toHaveBeenCalledTimes(1);
  });

  it("keeps an unread CI failure as it is: every failing suite of a commit reports", async () => {
    const { service, deleted } = stubService({ upsertedRows: [] });

    await insertNotifications(service, [{ ...pullRequestOpenedRow(ALICE), type: "pr_checks_failed" }],
      { replacePullRequestLine: true });
    await runScheduledWork();

    expect(deleted[0].or).toBe(
      "and(read_at.is.null,type.neq.pr_checks_failed),and(read_at.not.is.null,type.eq.pr_checks_failed)");
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
  });

  it("leaves the earlier lines of someone who turned that pull request event off", async () => {
    const { service, upserted, deleted } = stubService({ prefs: { [ALICE]: { notif_pr_merged: false } } });
    await insertNotifications(service, [{ ...pullRequestOpenedRow(ALICE), type: "pr_merged" }],
      { replacePullRequestLine: true });
    expect([deleted, upserted]).toEqual([[], []]);
  });

  it("rechecks access before a deferred push reaches a removed member", async () => {
    const { service, inserted } = stubService({ memberships: [] });

    await insertNotifications(service, [commentRow(BOB)]);
    expect(inserted).toHaveLength(1);

    await runScheduledWork();

    expect(H.loadPushContext).not.toHaveBeenCalled();
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: "routine",
      row: routineRow(ALICE),
      tables: {
        agent_routines: [{ id: "routine-1", project_id: "p2" }],
      },
    },
    {
      name: "pull request repository",
      row: pullRequestOpenedRow(ALICE),
      tables: {
        pull_requests: [
          {
            id: "pr-1",
            provider: "github",
            repo_full_name: "org/moved",
          },
        ],
      },
    },
    {
      name: "project repository link",
      row: pullRequestOpenedRow(ALICE),
      tables: {
        project_git_links: [
          {
            project_id: "p2",
            provider: "github",
            repo_full_name: "org/repo",
          },
        ],
      },
    },
  ])("drops a deferred push after a $name moves projects", async ({ row, tables }) => {
    const { service, inserted } = stubService({ tables });

    await insertNotifications(service, [row]);
    expect(inserted).toHaveLength(1);

    await runScheduledWork();

    expect(H.loadPushContext).not.toHaveBeenCalled();
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
  });

  it("sanitizes foreign actor and API-key attribution without dropping the push", async () => {
    const row = {
      ...commentRow(ALICE),
      actor_id: BOB,
      via_mcp: true,
      api_key_id: "foreign-key",
    };
    const { service } = stubService({
      memberships: [],
      tables: {
        api_keys: [{ id: "foreign-key", user_id: BOB }],
      },
    });

    await insertNotifications(service, [row]);
    await runScheduledWork();

    expect(H.loadPushContext).toHaveBeenCalledWith(service, [
      expect.objectContaining({ actor_id: null, api_key_id: null }),
    ]);
    expect(H.sendPushToDevices).toHaveBeenCalledTimes(1);
  });
});


describe("notification failure diagnostics", () => {
  it.each([false, true])("logs a constraint refusal once without replay or push (upsert: %s)", async (upsert) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { service, inserted, upserted } = stubService({ insertError: {
      code: "23514", message: 'new row violates check constraint "notifications_type_check"',
      details: "Private notification row",
    } });
    await insertNotifications(service, [routineRow(ALICE)], { deduplicatePullRequestOpened: upsert });
    expect(log).toHaveBeenCalledWith("[notifications] insert_failed", expect.objectContaining({
      correlation_id: expect.any(String), code: "23514", kind: "database_constraint",
      constraint: "notifications_type_check", row_count: 1,
      routine_ids: ["routine-1"], notification_types: ["agent_failed"],
    }));
    expect(inserted.length + upserted.length).toBe(1);
    expect(H.after).not.toHaveBeenCalled();
    expect(H.sendPushToDevices).not.toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("Private notification row");
    log.mockRestore();
  });

  it("logs thrown transport failures without replaying an uncertain insert", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { service, inserted } = stubService({ insertThrow:
      new TypeError("private endpoint", { cause: { code: "ECONNRESET" } }) });
    await expect(insertNotifications(service, [routineRow(ALICE)])).resolves.toBe(0);
    expect(inserted).toHaveLength(1);
    expect(log).toHaveBeenCalledWith("[notifications] insert_failed", expect.objectContaining({
      kind: "transport", code: "ECONNRESET",
    }));
    expect(H.after).not.toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("private endpoint");
    log.mockRestore();
  });
});
