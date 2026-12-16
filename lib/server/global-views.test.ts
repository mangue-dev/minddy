import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The cross-project board keeps the "My issues" system view alone (MIN-1154):
 * its baseline seeds no default view, and no view of one's own is created
 * there any more.
 */

type Row = Record<string, unknown>;
const inserted: Row[] = [];
const reads: string[] = [];

vi.mock("@/lib/server/view-content", () => ({
  decodeView: async (row: Row) => row,
  encodeView: async (row: Row) => row,
  viewContentValues: (row: Row) => row,
}));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: vi.fn() }));
vi.mock("@/lib/supabase-service", () => {
  const from = () => {
    const query = {
      select: () => query,
      eq: () => query,
      is: () => query,
      or: () => query,
      maybeSingle: async () => {
        reads.push("system");
        return { data: null, error: null };
      },
      then: (resolve: (value: unknown) => unknown) => {
        reads.push("custom-count");
        return Promise.resolve({ count: 0, error: null }).then(resolve);
      },
      insert: async (row: Row) => {
        inserted.push(row);
        return { error: null };
      },
    };
    return query;
  };
  return { getServiceClient: () => ({ from }) };
});

const { createView, ensureBaselineViews } = await import("@/lib/server/views");

beforeEach(() => {
  inserted.length = 0;
  reads.length = 0;
});

describe("the cross-project My issues board", () => {
  it("seeds the system view alone, without counting custom views", async () => {
    await ensureBaselineViews({ projectId: null, userId: "user-global", systemViewName: "My issues" });
    expect(inserted.map((row) => [row.kind, row.project_id, row.user_id])).toEqual([["my", null, "user-global"]]);
    expect(reads).toEqual(["system"]);
  });

  it("still seeds a project's default view next to its system view", async () => {
    await ensureBaselineViews({
      projectId: "project-1",
      userId: "user-project",
      systemViewName: "My issues",
      defaultViewName: "All",
    });
    expect(inserted.map((row) => [row.kind, row.name])).toEqual([["my", "My issues"], ["custom", "All"]]);
  });

  it("refuses to create a view of one's own", async () => {
    const result = await createView({ projectId: null, actorId: "user-global", input: { name: "Bugs" } });
    expect(result).toMatchObject({ ok: false, status: 400, errorKey: "globalViewRetired" });
    expect(inserted).toEqual([]);
  });
});
