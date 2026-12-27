import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1238: replacing an integration's key, against an in-memory table so the
 * real authentication reads what the regeneration wrote.
 */

type Row = Record<string, unknown>;
const state = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  deferred: [] as (() => Promise<void>)[],
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from(table: string) {
      const filters: ((row: Row) => boolean)[] = [];
      let update: Row | undefined;
      const finish = () => {
        const row = state.tables[table].find((r) => filters.every((f) => f(r)));
        if (row && update) Object.assign(row, update);
        return { data: row ? { ...row } : null, error: null };
      };
      const q = {
        select: () => q,
        eq: (key: string, value: unknown) => { filters.push((r) => r[key] === value); return q; },
        is: (key: string, value: unknown) => { filters.push((r) => (r[key] ?? null) === value); return q; },
        update: (values: Row) => { update = values; return q; },
        maybeSingle: async () => finish(),
        then: (resolve: (result: unknown) => unknown) => Promise.resolve(finish()).then(resolve),
      };
      return q;
    },
  }),
}));
vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (work: () => Promise<void>) => { state.deferred.push(work); },
}));
vi.mock("@/lib/server/project-content", () => ({ decodeProjectName: async () => "Minddy" }));
vi.mock("@/lib/server/integration-content", () => ({
  decodeIntegration: async (row: unknown) => row,
  decodeIntegrationField: async (_row: unknown, _field: string, value: string) => value,
  shouldProtectIntegrations: async () => false,
}));

const { regenerateIntegrationKey } = await import("./integrations");
const { authenticateIntegrationKey } = await import("./integration-auth");
const { hashIntegrationKey } = await import("./integration-key");

const OLD_KEY = "mdy_old";
const target = { projectId: "p1", integrationId: "i1" };
const integration = () => state.tables.integrations[0];

beforeEach(() => {
  state.deferred = [];
  state.tables = {
    projects: [{ id: "p1", name: null, key: "MIN" }],
    integrations: [{
      id: "i1", project_id: "p1", name: "Site", kind: "issues", objective_id: null,
      key_hash: hashIntegrationKey(OLD_KEY), key_prefix: OLD_KEY,
      last_used_at: "2026-12-01T00:00:00.000Z", revoked_at: null,
      webhook_url: "https://app.example.com/hook", webhook_events: ["issue.created"],
      webhook_scope: "integration", webhook_last_status: "ok",
    }],
  };
});

describe("regenerateIntegrationKey", () => {
  it.each(["issues", "feedback"])("refuses the old key and accepts the new one on an %s integration", async (kind) => {
    integration().kind = kind;
    const result = await regenerateIntegrationKey(target);
    if (!result.ok) throw new Error(result.errorKey);

    const refused = await authenticateIntegrationKey(OLD_KEY);
    expect(!refused.ok && refused.response.status).toBe(401);
    expect(await authenticateIntegrationKey(result.key)).toMatchObject({ ok: true, integration: { id: "i1", kind } });
  });

  it("keeps the integration's settings and never returns or stores more than the new key", async () => {
    const result = await regenerateIntegrationKey(target);
    if (!result.ok) throw new Error(result.errorKey);

    expect(result.integration).toMatchObject({
      id: "i1", name: "Site", last_used_at: null,
      webhook_url: "https://app.example.com/hook", webhook_events: ["issue.created"],
    });
    expect(result.key.startsWith(result.integration.key_prefix)).toBe(true);
    expect(JSON.stringify(integration())).not.toContain(result.key);
  });

  it.each([
    ["revoked", { revoked_at: "2026-12-02T00:00:00.000Z" }],
    ["another project's", { project_id: "p2" }],
  ])("leaves %s integration untouched", async (_case, change) => {
    Object.assign(integration(), change);
    const before = { ...integration() };
    expect(await regenerateIntegrationKey(target)).toEqual({ ok: false, status: 404, errorKey: "integrationNotFound" });
    expect(integration()).toEqual(before);
  });

  it("does not credit the new key with a last use of the old one", async () => {
    await authenticateIntegrationKey(OLD_KEY);
    await regenerateIntegrationKey(target);
    await Promise.all(state.deferred.map((work) => work()));
    expect(integration().last_used_at).toBeNull();
  });
});
