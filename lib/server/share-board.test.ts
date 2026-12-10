import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1060: a link sits on the collaboration board because its own row says
 * so. These are the only writers of that flag.
 */

vi.mock("server-only", () => ({}));

type Row = {
  id: string; on_board: boolean; view_id?: string; page_id?: string;
  views?: { project_id: string; user_id: string | null };
  pages?: { project_id: string; deleted_at: string | null };
};
let rows: Row[] = [];
const writes: { ids: string[]; on_board: boolean }[] = [];

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      let family: "views" | "pages" = "views";
      let project = "";
      const read = {
        select: (columns: string) => { family = columns.includes("pages!inner") ? "pages" : "views"; return read; },
        eq: (_column: string, value: string) => { project = value; return read; },
        is: () => read,
        then: (resolve: (value: { data: Row[]; error: null }) => unknown) =>
          Promise.resolve(resolve({
            data: rows.filter((row) => row[family]?.project_id === project
              && (family === "views" || !row.pages?.deleted_at)),
            error: null,
          })),
        update: (patch: { on_board: boolean }) => ({
          in: async (_column: string, ids: string[]) => {
            writes.push({ ids, on_board: patch.on_board });
            for (const row of rows) if (ids.includes(row.id)) row.on_board = patch.on_board;
            return { error: null };
          },
        }),
      };
      return read;
    },
  }),
}));

const { boardTargets, setBoardFamily, setShareOnBoard } = await import("@/lib/server/share-board");

beforeEach(() => {
  writes.length = 0;
  rows = [
    { id: "s-team", on_board: false, view_id: "v-team", views: { project_id: "p1", user_id: null } },
    { id: "s-mine", on_board: true, view_id: "v-mine", views: { project_id: "p1", user_id: "me" } },
    { id: "s-page", on_board: true, page_id: "pg-1", pages: { project_id: "p1", deleted_at: null } },
    { id: "s-trashed", on_board: true, page_id: "pg-2", pages: { project_id: "p1", deleted_at: "2026-12-01" } },
    { id: "s-other", on_board: false, view_id: "v-other", views: { project_id: "p2", user_id: null } },
  ];
});

describe("setShareOnBoard", () => {
  it("puts a link of the project on the board, and takes it off", async () => {
    expect(await setShareOnBoard({ projectId: "p1", shareId: "s-team", actorId: "me", onBoard: true })).toBe(true);
    expect(rows[0].on_board).toBe(true);
    expect(await setShareOnBoard({ projectId: "p1", shareId: "s-team", actorId: "me", onBoard: false })).toBe(true);
    expect(rows[0].on_board).toBe(false);
  });

  it("writes nothing when the link already says so", async () => {
    expect(await setShareOnBoard({ projectId: "p1", shareId: "s-page", actorId: "me", onBoard: true })).toBe(true);
    expect(writes).toEqual([]);
  });

  it("refuses another project's link, a trashed page's and someone else's personal view", async () => {
    for (const [shareId, actorId] of [["s-other", "me"], ["s-trashed", "me"], ["s-mine", "someone"]]) {
      expect(await setShareOnBoard({ projectId: "p1", shareId, actorId, onBoard: true })).toBe(false);
    }
    expect(writes).toEqual([]);
  });
});

describe("the agent contract", () => {
  it("reads the board from the links", async () => {
    expect(await boardTargets("p1")).toEqual({ viewIds: ["v-mine"], pageIds: ["pg-1"] });
  });

  it("replaces one family's selection and leaves the other alone", async () => {
    await setBoardFamily("p1", "view", ["v-team", "v-unknown"], "me");
    expect(await boardTargets("p1")).toEqual({ viewIds: ["v-team"], pageIds: ["pg-1"] });
    await setBoardFamily("p1", "page", [], "me");
    expect(await boardTargets("p1")).toEqual({ viewIds: ["v-team"], pageIds: [] });
  });

  it("leaves someone else's personal view where its owner put it (MIN-1106)", async () => {
    await setBoardFamily("p1", "view", ["v-team"], "owner");
    expect(await boardTargets("p1")).toEqual({ viewIds: ["v-team", "v-mine"], pageIds: ["pg-1"] });
    rows[1].on_board = false;
    await setBoardFamily("p1", "view", ["v-mine"], "owner");
    expect(rows[1].on_board).toBe(false);
  });
});
