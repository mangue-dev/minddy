import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The MCP access of the CLIs minddy runs, against an in-memory copy of the
 * three OAuth tables: one grant per person, computer and CLI, whose token is
 * extended while it is in use and replaced otherwise.
 */

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({ tables: {} as Record<string, Record<string, unknown>[]>, nextId: 0 }));

vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: () => {} }));
vi.mock("@/lib/server/api-key-usage", () => ({ recordApiKeyUse: () => {} }));
vi.mock("@/lib/server/api-key-content", () => ({ shouldProtectApiKeys: async () => false }));
vi.mock("@/lib/server/oauth/client-content", () => ({
  shouldProtectOAuthClients: async () => false,
  decodeOAuthClientContent: async (row: Row) => row,
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    rpc: async () => ({ error: null }),
    from: (table: string) => {
      const filters: Array<(row: Row) => boolean> = [];
      let write: { kind: "insert" | "update"; values: Row } | null = null;
      const run = () => {
        const rows = (state.tables[table] ??= []);
        if (write?.kind === "insert") {
          const row = { id: `${table}-${++state.nextId}`, scope: "minddy", revoked_at: null, created_at: "now", ...write.values };
          rows.push(row);
          return [row];
        }
        const matched = rows.filter((row) => filters.every((filter) => filter(row)));
        if (write) for (const row of matched) Object.assign(row, write.values);
        return matched.map((row) => ({ ...row, api_keys: state.tables.api_keys?.find((key) => key.id === row.api_key_id) }));
      };
      const query: Record<string, unknown> = {
        select: () => query,
        insert: (values: Row) => { write = { kind: "insert", values }; return query; },
        update: (values: Row) => { write = { kind: "update", values }; return query; },
        eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return query; },
        in: (column: string, values: unknown[]) => { filters.push((row) => values.includes(row[column])); return query; },
        is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return query; },
        gt: (column: string, value: string) => { filters.push((row) => String(row[column]) > value); return query; },
        single: async () => ({ data: run()[0] ?? null, error: null }),
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: run(), error: null }).then(resolve),
      };
      return query;
    },
  }),
}));

import { CODE_AGENT_CLIENT_PREFIX } from "@/lib/mcp-agents";
import { issueCodeAgentToken, revokeCodeAgentGrants } from "./code-agent";
import { verifyOAuthAccessToken } from "./grants";

const ALICE = "aaaaaaaa-0000-4000-8000-000000000001";
const BOB = "aaaaaaaa-0000-4000-8000-000000000002";
const LAPTOP = "cccccccc-0000-4000-8000-000000000001";
const DESKTOP = "cccccccc-0000-4000-8000-000000000002";
const PROJECT = "dddddddd-0000-4000-8000-000000000001";
const issue = (over: Partial<Parameters<typeof issueCodeAgentToken>[0]> = {}) =>
  issueCodeAgentToken({ userId: ALICE, deviceId: LAPTOP, cli: "claude", held: null, ...over });

beforeEach(() => {
  state.tables = {};
  state.nextId = 0;
});

describe("issueCodeAgentToken", () => {
  it("issues a token the MCP server accepts, attributed to the CLI", async () => {
    const issued = await issue();
    expect(issued?.token).toMatch(/^mdyat_/);
    // Long enough for any session (MIN-558).
    expect(issued!.expiresIn).toBeGreaterThan(24 * 3600);
    const verified = await verifyOAuthAccessToken(issued!.token!);
    expect(verified).toMatchObject({ userId: ALICE });
    expect(state.tables.api_keys).toEqual([expect.objectContaining({ id: verified!.keyId, agent: "claude",
      name: "Claude Code (minddy desktop)" })]);
    // Nobody can go through the consent page with this client.
    expect(state.tables.oauth_clients).toEqual([expect.objectContaining({ redirect_uris: [],
      client_id: expect.stringMatching(new RegExp(`^${CODE_AGENT_CLIENT_PREFIX}[\\w-]{22}$`)) })]);
  });

  it("extends the token already held instead of cutting the sessions that use it", async () => {
    const first = await issue();
    const again = await issue({ held: first!.token });
    expect(again).toEqual({ token: null, expiresIn: first!.expiresIn });
    expect(await verifyOAuthAccessToken(first!.token!)).not.toBeNull();
  });

  it("replaces a token that is revoked, unknown or another account's", async () => {
    const first = await issue();
    expect((await issue({ held: "mdyat_unknown" }))?.token).toMatch(/^mdyat_/);
    expect((await issue({ userId: BOB, held: first!.token }))?.token).toMatch(/^mdyat_/);

    const current = await issue();
    for (const grant of state.tables.oauth_grants) if (grant.user_id === ALICE) grant.revoked_at = "2026-12-17T10:00:00.000Z";
    const replaced = await issue({ held: current!.token });
    expect(replaced?.token).not.toBe(current!.token);
    expect(await verifyOAuthAccessToken(current!.token!)).toBeNull();
    expect(await verifyOAuthAccessToken(replaced!.token!)).toMatchObject({ userId: ALICE });
  });

  it("keeps one grant per person, computer and CLI", async () => {
    await issue();
    await issue();
    await issue({ cli: "codex" });
    await issue({ deviceId: DESKTOP });
    await issue({ userId: BOB });
    expect(new Set(state.tables.oauth_grants.map((grant) => grant.client_id)).size).toBe(4);
    expect(state.tables.oauth_grants).toHaveLength(4);
  });

  it("names the person's own computer to minddy's tools, never a teammate's (MIN-1292)", async () => {
    const own = await issue();
    expect(await verifyOAuthAccessToken(own!.token!)).toMatchObject({ machineId: LAPTOP });
    const share = { deviceUserId: ALICE, deviceId: LAPTOP, projectId: PROJECT };
    const guest = await issue({ userId: BOB, project: { projectId: PROJECT, limited: true, share } });
    expect(await verifyOAuthAccessToken(guest!.token!)).toMatchObject({ userId: BOB, machineId: null });

    // A grant made before grants named their computer learns it with its next token.
    for (const grant of state.tables.oauth_grants) grant.machine_id = null;
    const renewed = await issue();
    expect(state.tables.oauth_grants).toHaveLength(2);
    expect(await verifyOAuthAccessToken(renewed!.token!)).toMatchObject({ machineId: LAPTOP });
  });

  it("limits a shared runner's grant to its project, apart from the person's own (MIN-1215)", async () => {
    const own = await issue({ userId: BOB });
    const share = { deviceUserId: ALICE, deviceId: LAPTOP, projectId: PROJECT };
    const limited = await issue({ userId: BOB, project: { projectId: PROJECT, limited: true, share } });

    expect(await verifyOAuthAccessToken(own!.token!)).toMatchObject({ userId: BOB, projectId: null });
    expect(await verifyOAuthAccessToken(limited!.token!)).toMatchObject({ userId: BOB, projectId: PROJECT });
    expect(state.tables.oauth_grants.find((grant) => grant.project_id === PROJECT)).toMatchObject({
      user_id: BOB, shared_device_user_id: ALICE, shared_device_id: LAPTOP,
    });
    // Two grants: issuing the limited one cut neither token.
    expect(state.tables.oauth_grants).toHaveLength(2);
    expect(await verifyOAuthAccessToken(own!.token!)).not.toBeNull();
  });

  it("knows one computer however its id is written (MIN-1275)", async () => {
    const LETTERS = "ABCDEFAB-0000-4000-8000-000000000003";
    const first = await issue({ deviceId: LETTERS });
    expect((await issue({ deviceId: LETTERS.toLowerCase(), held: first!.token }))?.token).toBeNull();
    expect(state.tables.oauth_grants).toHaveLength(1);
  });

  it("gives a runner's owner one token per project, limited once the runner was shared (MIN-1275)", async () => {
    const project = (limited: boolean) => ({ projectId: PROJECT, limited, share: null });
    const whole = await issue({ project: project(false) });
    expect(await verifyOAuthAccessToken(whole!.token!)).toMatchObject({ userId: ALICE, projectId: null });

    await revokeCodeAgentGrants(ALICE, LAPTOP, { accountWide: true });
    expect(await verifyOAuthAccessToken(whole!.token!)).toBeNull();
    const limited = await issue({ project: project(true), held: whole!.token });
    expect(await verifyOAuthAccessToken(limited!.token!)).toMatchObject({ userId: ALICE, projectId: PROJECT });
    // Sharing it with one more project leaves the limited access as it is.
    await revokeCodeAgentGrants(ALICE, LAPTOP, { accountWide: true });
    expect(await verifyOAuthAccessToken(limited!.token!)).not.toBeNull();
  });

  it("never takes whole access up again for a limited one, even left unrevoked (MIN-1275)", async () => {
    const project = (limited: boolean) => ({ projectId: PROJECT, limited, share: null });
    const whole = await issue({ project: project(false) });
    const limited = await issue({ project: project(true), held: whole!.token });
    expect(limited!.token).not.toBeNull();
    expect(await verifyOAuthAccessToken(limited!.token!)).toMatchObject({ userId: ALICE, projectId: PROJECT });
  });

  it("ends everything the CLIs of a removed computer hold, and nothing else (MIN-1275)", async () => {
    const removed = [
      await issue(), await issue({ cli: "codex" }), await issue({ project: { projectId: PROJECT, limited: true, share: null } }),
    ];
    const kept = [await issue({ deviceId: DESKTOP }), await issue({ userId: BOB })];
    // A grant from before grants named their computer.
    delete state.tables.oauth_grants[0].machine_id;

    await revokeCodeAgentGrants(ALICE, LAPTOP);
    for (const token of removed) expect(await verifyOAuthAccessToken(token!.token!)).toBeNull();
    for (const token of kept) expect(await verifyOAuthAccessToken(token!.token!)).not.toBeNull();
    expect(state.tables.api_keys.filter((key) => key.revoked_at)).toHaveLength(3);
  });
});
