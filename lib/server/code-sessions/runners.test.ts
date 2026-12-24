import { beforeEach, describe, expect, it, vi } from "vitest";

/** Pairing codes and machine tokens against an in-memory copy of their tables (MIN-1275). */

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  /** What Auth answers for the account; null when it cannot. */
  account: null as Record<string, unknown> | null,
}));

vi.mock("./code-session-content", () => ({
  encodeCodeMachineName: async (_table: string, _id: string, _user: string, name: string | null) => name,
  decodeCodeMachineName: async (_table: string, _id: string, _user: string, name: string | null) => name,
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById: async () => state.account
      ? { data: { user: state.account }, error: null } : { data: { user: null }, error: new Error("unavailable") } } },
    from: (table: string) => {
      const filters: Array<(row: Row) => boolean> = [];
      let values: Row | null = null;
      const rows = (state.tables[table] ??= []);
      const run = () => {
        const matched = rows.filter((row) => filters.every((filter) => filter(row)));
        if (values) for (const row of matched) Object.assign(row, values);
        return matched;
      };
      const add = async (row: Row) => { rows.push({ id: `${table}-${rows.length}`, ...row }); return { error: null }; };
      const query: Record<string, unknown> = {
        select: () => query, insert: add, upsert: add,
        update: (change: Row) => { values = change; return query; },
        eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return query; },
        is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return query; },
        gt: (column: string, value: string) => { filters.push((row) => String(row[column]) > value); return query; },
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: run(), error: null }).then(resolve),
      };
      return query;
    },
  }),
}));

const { createRunnerPairing, exchangeRunnerPairing, verifyRunnerToken } = await import("./runners");

const ADA = "dddddddd-0000-4000-8000-000000000001";
const BOB = "dddddddd-0000-4000-8000-000000000002";
const make = (userId = ADA) => createRunnerPairing(userId, { name: null, icon: null });
const exchange = (code: string) => exchangeRunnerPairing({ code, platform: "linux", version: "0.50.0" });

beforeEach(() => {
  state.tables = {};
  state.account = { id: ADA, email: "ada@example.test", user_metadata: { display_name: "Ada" } };
});

describe("pairing a runner", () => {
  it("takes only the last code its owner made, once", async () => {
    const first = await make();
    const theirs = await make(BOB);
    await new Promise((resolve) => setTimeout(resolve, 2));
    const last = await make();
    expect(await exchange(first.code)).toBeNull();
    expect(await exchange(last.code)).toMatchObject({ deviceId: last.deviceId });
    expect(await exchange(last.code)).toBeNull();
    expect(await exchange(theirs.code)).toMatchObject({ deviceId: theirs.deviceId });
  });

  it("tells the machine whose account it joins", async () => {
    expect(await exchange((await make()).code)).toMatchObject({ account: "Ada (ada@example.test)" });
    state.account = { id: ADA, email: "ada@example.test", user_metadata: {} };
    expect((await exchange((await make()).code))?.account).toContain("ada@example.test");
    state.account = null;
    expect(await exchange((await make()).code)).not.toHaveProperty("account");
  });
});

describe("a machine token", () => {
  it("stops working while its account is suspended, not while Auth is silent", async () => {
    const { token } = (await exchange((await make()).code))!;
    state.account = null;
    expect(await verifyRunnerToken(token)).toMatchObject({ userId: ADA });
    state.account = { id: ADA, banned_until: new Date(Date.now() + 3600_000).toISOString() };
    // Every request, not one in ten minutes.
    expect(await verifyRunnerToken(token)).toBeNull();
    expect(await verifyRunnerToken(token)).toBeNull();
    state.account = { id: ADA, banned_until: null };
    expect(await verifyRunnerToken(token)).toMatchObject({ userId: ADA });
  });
});
