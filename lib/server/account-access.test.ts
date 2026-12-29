import { beforeEach, describe, expect, it, vi } from "vitest";

/** Cutting what outlives a password change (MIN-1282), against an in-memory copy of the tables. */

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  /** Tables whose writes fail. */
  broken: new Set<string>(),
}));

vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: () => {} }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const filters: Array<(row: Row) => boolean> = [];
      let write: Row | "delete" | null = null;
      const run = () => {
        if (write && state.broken.has(table)) return { data: null, count: null, error: { message: `${table} down` } };
        const matched = (state.tables[table] ?? []).filter((row) => filters.every((filter) => filter(row)));
        if (write === "delete") state.tables[table] = state.tables[table]!.filter((row) => !matched.includes(row));
        else if (write) for (const row of matched) Object.assign(row, write);
        return { data: matched, count: matched.length, error: null };
      };
      const query: Record<string, unknown> = {
        select: () => query,
        update: (values: Row) => { write = values; return query; },
        delete: () => { write = "delete"; return query; },
        eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return query; },
        in: (column: string, values: unknown[]) => { filters.push((row) => values.includes(row[column])); return query; },
        is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return query; },
        gt: (column: string, value: string) => { filters.push((row) => String(row[column]) > value); return query; },
        then: (resolve: (value: unknown) => unknown) => Promise.resolve(run()).then(resolve),
      };
      return query;
    },
  }),
}));

const { countAccountAccess, revokeAccountAccess } = await import("./account-access");

const ADA = "ada";
const BOB = "bob";
const LATER = "2999-01-01T00:00:00.000Z";
const NONE = { computers: 0, apps: 0, apiKeys: 0 };

beforeEach(() => {
  state.broken.clear();
  state.tables = {
    code_runner_credentials: [
      { id: "c1", user_id: ADA, device_id: "server" },
      { id: "c2", user_id: ADA, device_id: "old", revoked_at: "2026-01-01" },
      { id: "c3", user_id: BOB, device_id: "bobs" },
    ],
    code_runner_pairings: [
      { id: "p1", user_id: ADA, expires_at: LATER },
      { id: "p2", user_id: BOB, expires_at: LATER },
    ],
    code_devices: [
      { id: "server", user_id: ADA, kind: "runner" },
      { id: "laptop", user_id: ADA, kind: "desktop" },
      { id: "bobs", user_id: BOB, kind: "runner" },
    ],
    oauth_grants: [
      { id: "g1", user_id: ADA, api_key_id: "k1" },
      { id: "g2", user_id: ADA, api_key_id: "k2", machine_id: "laptop" },
      { id: "g3", user_id: BOB, api_key_id: "k3" },
    ],
    api_keys: [{ id: "k1", user_id: ADA }, { id: "k2", user_id: ADA }, { id: "k3", user_id: BOB }],
    projects: [{ id: "hers", owner_id: ADA }, { id: "his", owner_id: BOB }],
    integrations: [
      { id: "i1", project_id: "hers", created_by: BOB },
      // Ada made it before the project went to Bob: it is his to manage now.
      { id: "i2", project_id: "his", created_by: ADA },
    ],
  };
});

const live = (table: string) => state.tables[table]!.filter((row) => !row.revoked_at).map((row) => row.id);

describe("account access", () => {
  it("counts the runners, apps and project keys still connected", async () => {
    expect(await countAccountAccess(ADA)).toEqual({ computers: 1, apps: 2, apiKeys: 1 });
    expect(await countAccountAccess("nobody")).toEqual(NONE);
  });

  it("cuts all of it, and nothing of anyone else's", async () => {
    await revokeAccountAccess(ADA);
    expect(await countAccountAccess(ADA)).toEqual(NONE);
    expect(live("code_runner_credentials")).toEqual(["c3"]);
    expect(live("oauth_grants")).toEqual(["g3"]);
    expect(live("api_keys")).toEqual(["k3"]);
    expect(live("integrations")).toEqual(["i2"]);
    // A desktop installation stays listed; its session and its grants are what gave it access.
    expect(state.tables.code_devices!.map((row) => row.id)).toEqual(["laptop", "bobs"]);
    expect(state.tables.code_runner_pairings!.map((row) => row.expires_at === LATER)).toEqual([false, true]);
  });

  it("cuts the rest when one kind fails, then finishes on the next try", async () => {
    state.broken.add("code_runner_credentials");
    await expect(revokeAccountAccess(ADA)).rejects.toThrow("Unable to revoke all access");
    expect(await countAccountAccess(ADA)).toEqual({ ...NONE, computers: 1 });
    state.broken.clear();
    await revokeAccountAccess(ADA);
    expect(await countAccountAccess(ADA)).toEqual(NONE);
  });
});
