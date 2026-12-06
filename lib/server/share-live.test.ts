import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/env-secrets", () => ({ requireSecret: () => "test-secret" }));

type Row = Record<string, unknown>;
const state: { pages: Row[]; shares: Row[] } = { pages: [], shares: [] };

/** The two reads of the module: one page by id, then the shares on a chain of pages. */
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const filters: Array<(row: Row) => boolean> = [];
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), query),
        is: (column: string, value: unknown) => (filters.push((row) => (row[column] ?? null) === value), query),
        in: (column: string, values: unknown[]) => (filters.push((row) => values.includes(row[column])), query),
        maybeSingle: async () => ({
          data: state.pages.find((row) => filters.every((keep) => keep(row))) ?? null, error: null,
        }),
        then: (resolve: (value: { data: Row[]; error: null }) => unknown) =>
          resolve({ data: (table === "view_shares" ? state.shares : state.pages)
            .filter((row) => filters.every((keep) => keep(row))), error: null }),
      };
      return query;
    },
  }),
}));

import { shareLiveTopic, shareLiveTopicsForPage } from "./share-live";

const page = (id: string, parent_id: string | null): Row =>
  ({ id, parent_id, project_id: "p1", deleted_at: null });
const share = (id: string, page_id: string, extra: Row = {}): Row => ({
  id, page_id, level: "password", access: "edit", include_children: true,
  generation: 1, disabled_at: null, ...extra,
});

beforeEach(() => {
  state.pages = [page("root", null), page("child", "root"), page("leaf", "child"), page("other", null)];
  state.shares = [];
});

describe("share caret topics (MIN-1065)", () => {
  it("names a topic nobody can derive from the share id, and rotates it with the generation", () => {
    const first = shareLiveTopic({ id: "s1", generation: 1 });
    expect(first).toMatch(/^share-live:[0-9a-f]{64}$/);
    expect(first).not.toContain("s1");
    expect(shareLiveTopic({ id: "s1", generation: 1 })).toBe(first);
    expect(shareLiveTopic({ id: "s1", generation: 2 })).not.toBe(first);
    expect(shareLiveTopic({ id: "s2", generation: 1 })).not.toBe(first);
  });

  it("covers a page through its own link and through a link above that includes sub-pages", async () => {
    state.shares = [share("on-root", "root"), share("on-leaf", "leaf", { access: "comment" })];
    expect(await shareLiveTopicsForPage("p1", "leaf")).toEqual(expect.arrayContaining([
      shareLiveTopic({ id: "on-root", generation: 1 }),
      shareLiveTopic({ id: "on-leaf", generation: 1 }),
    ]));
    expect(await shareLiveTopicsForPage("p1", "other")).toEqual([]);
  });

  it("leaves out links that do not reach the page or grant no writing", async () => {
    state.shares = [
      share("no-children", "root", { include_children: false }),
      share("read-only", "child", { access: "read" }),
      share("public", "child", { level: "public", access: "read" }),
      share("disabled", "child", { disabled_at: "2026-12-01T00:00:00Z" }),
    ];
    expect(await shareLiveTopicsForPage("p1", "leaf")).toEqual([]);
    expect(await shareLiveTopicsForPage("p1", "root")).toEqual([
      shareLiveTopic({ id: "no-children", generation: 1 }),
    ]);
  });
});
