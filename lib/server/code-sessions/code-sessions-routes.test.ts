import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import { EncryptedStore } from "@/lib/server/encryption/store";

vi.mock("server-only", () => ({}));

type Row = Record<string, unknown>;

/**
 * An in-memory stand-in for the service client, enough for the code session
 * repository: filters, ordering, insert, upsert with ignored duplicates and
 * update, over plain rows.
 */
function createDatabase() {
  const tables: Record<string, Row[]> = {
    code_sessions: [], code_session_events: [], pull_request_issues: [], pull_requests: [], issues: [],
  };
  const defaults: Record<string, () => Row> = {
    code_sessions: () => ({ status: "idle", heartbeat_at: null, archived_at: null, native_session_id: null,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
    code_session_events: () => ({ created_at: new Date().toISOString() }),
  };

  function query(table: string) {
    const filters: Array<(row: Row) => boolean> = [];
    let ordering: { column: string; ascending: boolean } | null = null;
    let limit = Infinity;
    let mutation: { kind: "insert" | "upsert" | "update"; values: Row | Row[]; options?: Row } | null = null;

    const run = (): { data: Row[]; error: null } => {
      const rows = tables[table];
      if (mutation?.kind === "insert" || mutation?.kind === "upsert") {
        const added: Row[] = [];
        for (const value of [mutation.values].flat()) {
          if (mutation.kind === "upsert") {
            const keys = String(mutation.options?.onConflict).split(",");
            if (rows.some((row) => keys.every((key) => row[key] === value[key]))) continue;
          }
          const row = { ...defaults[table]?.(), ...value };
          rows.push(row);
          added.push(row);
        }
        return { data: added.map((row) => ({ ...row })), error: null };
      }
      let selected = rows.filter((row) => filters.every((filter) => filter(row)));
      if (mutation?.kind === "update") {
        for (const row of selected) Object.assign(row, mutation.values);
      }
      if (ordering) {
        const { column, ascending } = ordering;
        selected = [...selected].sort((a, b) =>
          (typeof a[column] === "number" ? (a[column] as number) - (b[column] as number)
            : String(a[column]) < String(b[column]) ? -1 : String(a[column]) > String(b[column]) ? 1 : 0) *
          (ascending ? 1 : -1));
      }
      return { data: selected.slice(0, limit).map((row) => ({ ...row })), error: null };
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return builder; },
      is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return builder; },
      gt: (column: string, value: number) => { filters.push((row) => (row[column] as number) > value); return builder; },
      gte: (column: string, value: string) => { filters.push((row) => String(row[column]) >= value); return builder; },
      lte: (column: string, value: string) => { filters.push((row) => String(row[column]) <= value); return builder; },
      lt: (column: string, value: string) => { filters.push((row) => String(row[column]) < value); return builder; },
      in: (column: string, values: unknown[]) => { filters.push((row) => values.includes(row[column])); return builder; },
      or: (expression: string) => {
        const match = /^issue_id\.eq\.([^,]+),pull_request_id\.in\.\((.*)\)$/.exec(expression);
        if (!match) throw new Error(`Unsupported or(): ${expression}`);
        const ids = match[2].split(",");
        filters.push((row) => row.issue_id === match[1] || ids.includes(row.pull_request_id as string));
        return builder;
      },
      order: (column: string, options?: { ascending?: boolean }) => {
        ordering = { column, ascending: options?.ascending ?? true };
        return builder;
      },
      limit: (count: number) => { limit = count; return builder; },
      insert: (values: Row | Row[]) => { mutation = { kind: "insert", values }; return builder; },
      upsert: (values: Row[], options: Row) => { mutation = { kind: "upsert", values, options }; return builder; },
      update: (values: Row) => { mutation = { kind: "update", values }; return builder; },
      single: async () => ({ data: run().data[0] ?? null, error: null }),
      maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve().then(run).then(resolve, reject),
    };
    return builder;
  }

  return { tables, client: { from: (table: string) => query(table) } };
}

const PROJECT = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER_PROJECT = "aaaaaaaa-0000-4000-8000-000000000002";
const ISSUE = "bbbbbbbb-0000-4000-8000-000000000001";
const OTHER_ISSUE = "bbbbbbbb-0000-4000-8000-000000000002";
const PULL_REQUEST = "cccccccc-0000-4000-8000-000000000001";
const OWNER = "dddddddd-0000-4000-8000-000000000001";
const MEMBER = "dddddddd-0000-4000-8000-000000000002";
const READER = "dddddddd-0000-4000-8000-000000000003";
const STRANGER = "dddddddd-0000-4000-8000-000000000004";
const DEVICE = "eeeeeeee-0000-4000-8000-000000000001";

const roles: Record<string, Record<string, "owner" | "member" | "reader">> = {
  [PROJECT]: { [OWNER]: "owner", [MEMBER]: "member", [READER]: "reader" },
  [OTHER_PROJECT]: { [OWNER]: "owner" },
};

const state = vi.hoisted(() => ({ db: null as unknown as ReturnType<typeof createDatabase>, actor: "" }));

const key = Buffer.alloc(32, 7);
const store = new EncryptedStore({
  current: async () => ({ version: 1, bytes: Buffer.from(key) }),
  byVersion: async (_scope, version) => ({ version, bytes: Buffer.from(key) }),
});

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => state.db.client }));
vi.mock("@/lib/server/encryption/registry", () => ({ getEncryptedStore: () => store }));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: state.actor }, supabase: state.db.client }),
}));
vi.mock("@/lib/server/issue-store", () => ({ issueStore: (client: { from: (table: string) => unknown }) => client.from("issues") }));
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: async (userId: string, projectId: string) => {
    const role = roles[projectId]?.[userId];
    return role ? { role, isOwner: role === "owner", isMember: true, canWrite: role !== "reader", canComment: true } : null;
  },
  accessibleProjectIds: async (userId: string, projectIds: string[]) =>
    new Set(projectIds.filter((projectId) => roles[projectId]?.[userId])),
}));
vi.mock("@/lib/server/auth-users", () => ({
  fetchAuthUsersById: async (_client: unknown, ids: string[]) =>
    new Map(ids.map((id) => [id, { id, email: "member@example.test", user_metadata: { display_name: `Name ${id.slice(-1)}` } }])),
  toNamed: (user: { email: string; user_metadata: { display_name: string } } | undefined) =>
    ({ email: user?.email ?? null, full_name: user?.user_metadata.display_name ?? null }),
}));
vi.mock("@/lib/server/avatar-seeds", () => ({
  fetchAvatarSeeds: async (_client: unknown, ids: string[]) => new Map(ids.map((id) => [id, `seed-${id.slice(-1)}`])),
}));
vi.mock("@/lib/server/agent/pull-requests", async (original) => ({
  ...(await original<typeof import("@/lib/server/agent/pull-requests")>()),
  findPullRequestsWithProjects: async (ids: string[]) =>
    ids.includes(PULL_REQUEST) ? [{ pullRequest: { id: PULL_REQUEST }, projectIds: [PROJECT] }] : [],
}));

const listRoute = await import("@/app/api/code-sessions/route");
const runningRoute = await import("@/app/api/code-sessions/running/route");
const sessionRoute = await import("@/app/api/code-sessions/[id]/route");
const eventsRoute = await import("@/app/api/code-sessions/[id]/events/route");

function request(path: string, method = "GET", body?: unknown) {
  return new NextRequest(`http://localhost${path}`, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: body === undefined ? undefined : { "content-type": "application/json" },
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });

async function as<T>(actor: string, call: () => Promise<Response>): Promise<{ status: number; body: T }> {
  state.actor = actor;
  const response = await call();
  return { status: response.status, body: await response.json() as T };
}

type SessionBody = { session: { id: string; owner: { name: string; avatarSeed: string }; [key: string]: unknown } };

async function createSession(actor: string, input: Record<string, unknown>) {
  return as<SessionBody>(actor, () => listRoute.POST(request("/api/code-sessions", "POST", {
    projectId: PROJECT, cli: "claude", deviceId: DEVICE, ...input,
  })));
}

const event = (seq: number, body: Record<string, unknown>) => ({ seq, at: "2026-12-17T10:00:00.000Z", ...body });

beforeEach(() => {
  state.db = createDatabase();
  state.db.tables.issues.push(
    { id: ISSUE, project_id: PROJECT, deleted_at: null },
    { id: OTHER_ISSUE, project_id: OTHER_PROJECT, deleted_at: null },
  );
  vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "true");
});

describe("code session routes", () => {
  it("lets every project member read a session with all its parameters, and only the owner write it", async () => {
    const created = await createSession(OWNER, {
      origin: "issue", issueId: ISSUE, title: "Fix the login form", branch: "min-42-login",
      cliVersion: "2.1.300", model: "opus", effort: "high", permissionMode: "default",
    });
    expect(created.status).toBe(201);
    const id = created.body.session.id;

    const read = await as<SessionBody & { events: unknown[] }>(READER, () =>
      sessionRoute.GET(request(`/api/code-sessions/${id}`), context(id)));
    expect(read.status).toBe(200);
    expect(read.body.session).toMatchObject({
      origin: "issue", issueId: ISSUE, cli: "claude", cliVersion: "2.1.300", model: "opus", effort: "high",
      permissionMode: "default", branch: "min-42-login", title: "Fix the login form", deviceId: DEVICE,
      owner: { id: OWNER, name: "Name 1", avatarSeed: "seed-1" },
    });
    expect(JSON.stringify(read.body)).not.toContain("example.test");

    const patch = { status: "running", model: "sonnet" };
    expect((await as(MEMBER, () => sessionRoute.PATCH(request(`/api/code-sessions/${id}`, "PATCH", patch), context(id)))).status).toBe(403);
    expect((await as(MEMBER, () => eventsRoute.POST(request(`/api/code-sessions/${id}/events`, "POST", {
      events: [event(0, { type: "user_message", text: "hi" })],
    }), context(id)))).status).toBe(403);
    expect((await as(MEMBER, () => sessionRoute.DELETE(request(`/api/code-sessions/${id}`, "DELETE"), context(id)))).status).toBe(403);

    const updated = await as<SessionBody>(OWNER, () =>
      sessionRoute.PATCH(request(`/api/code-sessions/${id}`, "PATCH", patch), context(id)));
    expect(updated.body.session).toMatchObject({ status: "running", model: "sonnet", effort: "high" });
  });

  it("hides a session from anyone outside its project", async () => {
    const { body } = await createSession(OWNER, { origin: "free" });
    const id = body.session.id;
    expect((await as(STRANGER, () => sessionRoute.GET(request(`/api/code-sessions/${id}`), context(id)))).status).toBe(404);
    expect((await as(STRANGER, () => sessionRoute.PATCH(request(`/api/code-sessions/${id}`, "PATCH", { status: "idle" }), context(id)))).status).toBe(404);
  });

  it("finds a session by its short code", async () => {
    const { body } = await createSession(OWNER, { origin: "free" });
    const code = body.session.id.slice(0, 8);
    const read = await as<SessionBody>(MEMBER, () => sessionRoute.GET(request(`/api/code-sessions/${code}`), context(code)));
    expect(read.body.session.id).toBe(body.session.id);
  });

  it("refuses to create a session for a reader, for an issue of another project or for an unlinked pull request", async () => {
    expect((await createSession(READER, { origin: "free" })).status).toBe(403);
    expect((await createSession(STRANGER, { origin: "free" })).status).toBe(404);
    expect((await createSession(OWNER, { origin: "issue", issueId: OTHER_ISSUE })).status).toBe(404);
    expect((await createSession(OWNER, { origin: "pull_request",
      pullRequestId: "cccccccc-0000-4000-8000-000000000009" })).status).toBe(404);
    expect((await createSession(OWNER, { origin: "issue" })).status).toBe(400);
    expect((await createSession(OWNER, { origin: "free", issueId: ISSUE })).status).toBe(400);
  });

  it("stores events once per seq, sealed, and returns them in clear and in order", async () => {
    const { body } = await createSession(OWNER, { origin: "free", title: "Spike" });
    const id = body.session.id;
    const batch = [
      event(0, { type: "user_message", text: "Add a subtract function" }),
      event(1, { type: "turn_started", turnId: "t1", model: "opus", effort: "low" }),
      event(2, { type: "text", messageId: "m1", text: "Done." }),
    ];
    const post = (events: unknown[]) => as<{ added: number }>(OWNER, () =>
      eventsRoute.POST(request(`/api/code-sessions/${id}/events`, "POST", { events }), context(id)));

    expect((await post(batch)).body.added).toBe(3);
    expect((await post(batch)).body.added).toBe(0);
    expect((await post([...batch.slice(1), event(3, { type: "turn_finished", turnId: "t1", reason: "done" })])).body.added).toBe(1);

    const stored = state.db.tables.code_session_events;
    expect(stored).toHaveLength(4);
    expect(stored.every((row) => String(row.payload).startsWith("mdyw1:"))).toBe(true);
    expect(JSON.stringify(state.db.tables.code_sessions)).not.toContain("Spike");

    const read = await as<{ events: Array<{ seq: number; type: string }> }>(MEMBER, () =>
      sessionRoute.GET(request(`/api/code-sessions/${id}?afterSeq=0`), context(id)));
    expect(read.body.events.map((item) => [item.seq, item.type])).toEqual([
      [1, "turn_started"], [2, "text"], [3, "turn_finished"],
    ]);
    expect(read.body.events[1]).toMatchObject({ text: "Done.", messageId: "m1", at: "2026-12-17T10:00:00.000Z" });
  });

  it("pages a long conversation, by rows and by size, without losing an event", async () => {
    const { body } = await createSession(OWNER, { origin: "free" });
    const id = body.session.id;
    const post = (events: unknown[]) => as(OWNER, () =>
      eventsRoute.POST(request(`/api/code-sessions/${id}/events`, "POST", { events }), context(id)));
    for (let first = 0; first < 1_200; first += 200) {
      // The last 200 events hold command outputs, over one page once sealed.
      await post(Array.from({ length: 200 }, (_, index) => first < 1_000
        ? event(first + index, { type: "text", messageId: `m${first + index}`, text: "ok" })
        : event(first + index, { type: "tool_finished", toolId: `t${first + index}`, ok: true, output: "x".repeat(16_000) })));
    }
    // A row that no longer validates is skipped, and does not end the reading.
    state.db.tables.code_session_events.find((row) => row.seq === 500)!.kind = "retired";

    const seqs: number[] = [];
    const pages: number[] = [];
    for (let after: number | null = -1; after !== null;) {
      const page: { body: { events: Array<{ seq: number }>; nextAfterSeq: number | null } } = await as(OWNER, () =>
        sessionRoute.GET(request(`/api/code-sessions/${id}?afterSeq=${after}`), context(id)));
      pages.push(page.body.events.length);
      seqs.push(...page.body.events.map((item) => item.seq));
      after = page.body.nextAfterSeq;
    }
    expect(pages.length).toBe(3);
    expect(pages[0]).toBe(999);
    expect(seqs).toEqual(Array.from({ length: 1_200 }, (_, seq) => seq).filter((seq) => seq !== 500));
  });

  it("rejects live deltas and batches whose seq does not increase", async () => {
    const { body } = await createSession(OWNER, { origin: "free" });
    const id = body.session.id;
    const post = (events: unknown[]) => as(OWNER, () =>
      eventsRoute.POST(request(`/api/code-sessions/${id}/events`, "POST", { events }), context(id)));
    expect((await post([event(0, { type: "text_delta", messageId: "m1", delta: "Do" })])).status).toBe(400);
    expect((await post([event(1, { type: "error", message: "a" }), event(1, { type: "error", message: "b" })])).status).toBe(400);
  });

  it("names a session's pull request as its forge does", async () => {
    state.db.tables.pull_requests.push({ id: PULL_REQUEST, provider: "gitlab", number: 12 });
    const linked = await createSession(MEMBER, { origin: "pull_request", pullRequestId: PULL_REQUEST });
    expect(linked.body.session).toMatchObject({ pullRequestId: PULL_REQUEST, pullRequestRef: "!12" });
    expect((await createSession(MEMBER, { origin: "free" })).body.session).toMatchObject({ pullRequestRef: null });
  });

  it("lists an issue's sessions with those of its pull requests, and the assistant's without the issues'", async () => {
    state.db.tables.pull_request_issues.push({ issue_id: ISSUE, pull_request_id: PULL_REQUEST });
    const fromIssue = (await createSession(OWNER, { origin: "issue", issueId: ISSUE })).body.session.id;
    const fromPullRequest = (await createSession(MEMBER, { origin: "pull_request", pullRequestId: PULL_REQUEST })).body.session.id;
    const free = (await createSession(MEMBER, { origin: "free" })).body.session.id;

    const issueList = await as<{ sessions: Array<{ id: string; owner: { id: string } }> }>(READER, () =>
      listRoute.GET(request(`/api/code-sessions?issueId=${ISSUE}`)));
    expect(issueList.body.sessions.map((session) => session.id).sort()).toEqual([fromIssue, fromPullRequest].sort());

    const mine = await as<{ sessions: Array<{ id: string }> }>(MEMBER, () => listRoute.GET(request("/api/code-sessions?mine=1")));
    expect(mine.body.sessions.map((session) => session.id).sort()).toEqual([fromPullRequest, free].sort());

    const ownerMine = await as<{ sessions: Array<{ id: string }> }>(OWNER, () => listRoute.GET(request("/api/code-sessions?mine=1")));
    expect(ownerMine.body.sessions).toEqual([]);
  });

  it("shows the agents at work on the issues of the caller's projects, until their computer goes silent", async () => {
    state.db.tables.pull_request_issues.push({ issue_id: OTHER_ISSUE, pull_request_id: PULL_REQUEST });
    const start = async (actor: string, input: Record<string, unknown>, status: string) => {
      const id = (await createSession(actor, { model: "opus", effort: "high", ...input })).body.session.id;
      await as(actor, () => sessionRoute.PATCH(request(`/api/code-sessions/${id}`, "PATCH", { status, heartbeat: true }), context(id)));
      return id;
    };
    const onIssue = await start(OWNER, { origin: "issue", issueId: ISSUE }, "running");
    const onPullRequest = await start(MEMBER, { origin: "pull_request", pullRequestId: PULL_REQUEST }, "waiting_input");
    await start(MEMBER, { origin: "issue", issueId: ISSUE }, "idle");
    await start(MEMBER, { origin: "free" }, "running");
    await start(OWNER, { origin: "free", projectId: OTHER_PROJECT }, "running");

    type Running = { agents: Array<Record<string, unknown> & { sessionId: string }> };
    const running = (actor: string, ...projectIds: string[]) => as<Running>(actor, () =>
      runningRoute.GET(request(`/api/code-sessions/running?${projectIds.map((id) => `projectId=${id}`).join("&")}`)));
    const { body } = await running(READER, PROJECT, OTHER_PROJECT);
    expect(body.agents).toHaveLength(2);
    expect(body.agents.find((agent) => agent.sessionId === onIssue)).toEqual({
      sessionId: onIssue, issueIds: [ISSUE], status: "running", cli: "claude", model: "opus", effort: "high",
      owner: { id: OWNER, name: "Name 1", avatarSeed: "seed-1" },
    });
    expect(body.agents.find((agent) => agent.sessionId === onPullRequest))
      .toMatchObject({ issueIds: [OTHER_ISSUE], status: "waiting_input", owner: { id: MEMBER } });
    expect((await running(STRANGER, PROJECT)).body.agents).toEqual([]);
    expect((await running(OWNER)).status).toBe(400);

    const stored = state.db.tables.code_sessions.find((row) => row.id === onIssue)!;
    stored.heartbeat_at = new Date(Date.now() - 6 * 60_000).toISOString();
    expect((await running(READER, PROJECT)).body.agents.map((agent) => agent.sessionId)).toEqual([onPullRequest]);

    // The computer wakes up: its heartbeat moves the row, so boards hear of it.
    stored.updated_at = "2026-12-17T10:00:00.000Z";
    const beat = () => as(OWNER, () =>
      sessionRoute.PATCH(request(`/api/code-sessions/${onIssue}`, "PATCH", { heartbeat: true }), context(onIssue)));
    await beat();
    const woken = stored.updated_at;
    expect(woken).not.toBe("2026-12-17T10:00:00.000Z");
    await beat();
    expect(stored.updated_at).toBe(woken);
    expect((await running(READER, PROJECT)).body.agents).toHaveLength(2);
  });

  it("lists what a computer left working, to its owner only", async () => {
    const id = (await createSession(OWNER, { origin: "issue", issueId: ISSUE })).body.session.id;
    await createSession(OWNER, { origin: "free" });
    await as(OWNER, () => sessionRoute.PATCH(request(`/api/code-sessions/${id}`, "PATCH", { status: "waiting_input" }), context(id)));
    const working = async (actor: string, device: string) => (await as<{ sessions: Array<{ id: string }> }>(actor, () =>
      listRoute.GET(request(`/api/code-sessions?workingOn=${device}`)))).body.sessions.map((session) => session.id);
    expect(await working(OWNER, DEVICE)).toEqual([id]);
    expect(await working(OWNER, "eeeeeeee-0000-4000-8000-000000000002")).toEqual([]);
    expect(await working(MEMBER, DEVICE)).toEqual([]);
  });

  it("drops a deleted session from every list and read", async () => {
    const id = (await createSession(OWNER, { origin: "issue", issueId: ISSUE })).body.session.id;
    expect((await as(OWNER, () => sessionRoute.DELETE(request(`/api/code-sessions/${id}`, "DELETE"), context(id)))).status).toBe(200);
    const list = await as<{ sessions: unknown[] }>(OWNER, () => listRoute.GET(request(`/api/code-sessions?issueId=${ISSUE}`)));
    expect(list.body.sessions).toEqual([]);
    expect((await as(OWNER, () => sessionRoute.GET(request(`/api/code-sessions/${id}`), context(id)))).status).toBe(404);
    expect(state.db.tables.code_sessions[0].archived_at).not.toBeNull();
  });
});
