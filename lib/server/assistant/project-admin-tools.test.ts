import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";

/**
 * Numo's owner tools on routines and integrations, inside the project the
 * dispatcher resolved and gated for the call (MIN-1107).
 */

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ROUTINE = "22222222-2222-4222-8222-222222222222";

const h = vi.hoisted(() => ({ getProjectAccess: vi.fn(), updateRoutine: vi.fn() }));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: h.getProjectAccess,
}));
vi.mock("@/lib/server/routines", async (original) => ({
  ...await original<typeof import("@/lib/server/routines")>(),
  updateRoutine: h.updateRoutine,
}));

const { executeTool } = await import("./execute-tool");

/** A client whose every query throws: the user's RLS client, which may not read integrations. */
const userClient = new Proxy({}, {
  get() {
    throw new Error("integrations are not readable under the user's RLS");
  },
}) as SupabaseClient;

function serviceWith(rows: Array<Record<string, unknown>>) {
  const filters: Array<[string, unknown]> = [];
  const query: Record<string, unknown> = {};
  for (const method of ["select", "order"]) query[method] = () => query;
  query.eq = (column: string, value: unknown) => { filters.push([column, value]); return query; };
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(resolve);
  const tables: string[] = [];
  const client = { from: (table: string) => { tables.push(table); return query; } } as unknown as SupabaseClient;
  return { client, filters, tables };
}

function context(service: SupabaseClient) {
  return {
    mode: turnToolMode({}),
    projectId: null,
    userId: "owner",
    supabase: userClient,
    service,
    locale: "en",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  h.getProjectAccess.mockResolvedValue({
    project: { id: PROJECT, key: "MIN", name: "minddy", owner_id: "owner" },
    isOwner: true, isMember: true, role: "owner", canWrite: true, canComment: true,
  });
});

describe("Numo update_routine", () => {
  it("changes a routine only in the project the call names", async () => {
    h.updateRoutine.mockResolvedValue({ ok: false, status: 404, errorKey: "routineNotFound" });
    const result = await executeTool("update_routine",
      { project_id: PROJECT, routine_id: ROUTINE, enabled: false }, context(serviceWith([]).client));
    expect(h.updateRoutine).toHaveBeenCalledWith(expect.objectContaining({
      routineId: ROUTINE, projectId: PROJECT, actorId: "owner", enabled: false,
    }));
    expect(result).toEqual({ success: false, result: { error: "No routine with that id in this project. List the routines to find the right id." } });
  });
});

describe("Numo list_integrations", () => {
  it("reads the project's integrations with the service client, in that project only", async () => {
    const service = serviceWith([{
      id: "integration-1", project_id: PROJECT, name: "App", kind: "issues", objective_id: null,
      revoked_at: null, webhook_url: null, webhook_events: null, webhook_scope: null,
      webhook_last_status: null, webhook_last_at: null,
    }]);
    const result = await executeTool("list_integrations", { project_id: PROJECT }, context(service.client));
    expect(result).toEqual({ success: true, result: { integrations: [{
      id: "integration-1", name: "App", kind: "issues", objective_id: null, revoked_at: null, webhook: null,
    }] } });
    expect(service.tables).toEqual(["integrations"]);
    expect(service.filters).toEqual([["project_id", PROJECT]]);
  });
});
