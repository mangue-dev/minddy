import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1060: a share link is a tab of the collaboration board because the
 * link says so (`on_board`). A protected link placed there shows its name
 * and a lock; a link off the board is announced nowhere.
 */

interface ShareRow {
  id: string;
  token: string;
  level: "public" | "password";
  on_board: boolean;
  views?: { id: string; name: string; project_id: string; filters: object; display: object } | null;
  pages?: { id: string; title: string; project_id: string; icon?: string | null; page_is_database?: boolean } | null;
}

let shares: ShareRow[] = [];
let board: Record<string, unknown> | null = null;
/** The `.eq()`/`.is()` filters actually installed — the guard IS the filter. */
let filters: [string, unknown][] = [];

vi.mock("@/lib/server/feedback/boards", () => ({
  getPublicBoardForProject: async () => board,
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      const api = {
        select: () => api,
        eq: (col: string, value: unknown) => {
          filters.push([col, value]);
          return api;
        },
        is: (col: string, value: unknown) => {
          filters.push([col, value]);
          return api;
        },
        order: () => api,
        then: (resolve: (v: { data: ShareRow[]; error: null }) => unknown) =>
          Promise.resolve(
            resolve({
              data: shares.filter((s) =>
                filters.every(([col, value]) =>
                  col === "on_board" ? s.on_board === value : true
                )
              ),
              error: null,
            })
          ),
      };
      return api;
    },
  }),
}));

const { boardLandingPath, getPublicSiteTabs } = await import("@/lib/server/feedback/public-nav");

const ask = (current: Parameters<typeof getPublicSiteTabs>[0]["current"] = { kind: "feedback" }) =>
  getPublicSiteTabs({
    projectId: "proj", feedbackLabel: "Feedback", untitledLabel: "Untitled page", current,
  });

beforeEach(() => {
  filters = [];
  board = { enabled: true, show_feedback: true, token: "board-token" };
  shares = [
    {
      id: "share-open", token: "tok-open", level: "public", on_board: true,
      views: { id: "view-open", name: "Roadmap", project_id: "proj", filters: {}, display: {} },
    },
    {
      id: "share-locked", token: "tok-locked", level: "password", on_board: true,
      views: { id: "view-locked", name: "Partners", project_id: "proj", filters: {}, display: {} },
    },
    {
      id: "share-direct", token: "tok-direct", level: "public", on_board: false,
      views: { id: "view-direct", name: "Internal", project_id: "proj", filters: {}, display: {} },
    },
  ];
});

describe("getPublicSiteTabs", () => {
  it("lists the links placed on the board, protected ones marked", async () => {
    const tabs = await ask();
    expect(tabs).toEqual([
      { kind: "feedback", label: "Feedback", href: "/f/board-token", active: true },
      { kind: "view", label: "Roadmap", href: "/share/tok-open", active: false, protected: false },
      { kind: "view", label: "Partners", href: "/share/tok-locked", active: false, protected: true },
    ]);
    // The guard is the query: a link off the board and a disabled link are
    // never read.
    expect(filters).toContainEqual(["on_board", true]);
    expect(filters).toContainEqual(["disabled_at", null]);
  });

  it("says nothing of a link that is off the board", async () => {
    const payload = JSON.stringify(await ask());
    expect(payload).not.toContain("tok-direct");
    expect(payload).not.toContain("Internal");
  });

  it("shows no navigation on a link that is off the board", async () => {
    expect(await ask({ kind: "view", shareToken: "tok-direct" })).toEqual([]);
  });

  it("shows no navigation when the board is off or holds feedback alone", async () => {
    shares = shares.filter((share) => !share.on_board);
    expect(await ask()).toEqual([]);
    board = { enabled: false, show_feedback: true, token: "board-token" };
    expect(await ask()).toEqual([]);
    board = null;
    expect(await ask()).toEqual([]);
  });

  it("leaves Feedback out of a board that does not carry it", async () => {
    board = { enabled: true, show_feedback: false, token: "board-token" };
    const tabs = await ask({ kind: "view", shareToken: "tok-open" });
    expect(tabs.map((tab) => tab.label)).toEqual(["Roadmap", "Partners"]);
    // The board's own address then opens its first link.
    expect(await boardLandingPath("proj")).toBe("/share/tok-open");
    shares = [];
    expect(await boardLandingPath("proj")).toBeNull();
  });

  it("follows the owner's order, with unnamed tabs after it", async () => {
    board = {
      enabled: true, show_feedback: true, token: "board-token",
      tab_order: ["share-locked", "feedback", "share-gone"],
    };
    expect((await ask()).map((tab) => tab.label)).toEqual(["Partners", "Feedback", "Roadmap"]);
    // With Feedback first no longer, the board's address still opens Feedback
    // while it carries it; without it, the first tab of the order.
    board = { ...board, show_feedback: false };
    expect(await boardLandingPath("proj")).toBe("/share/tok-locked");
  });

  it("lists pages after the views and marks the current one", async () => {
    shares.push({
      id: "share-page", token: "tok-page", level: "password", on_board: true,
      pages: { id: "page-doc", title: "Guide", project_id: "proj" },
    });
    const tabs = await ask({ kind: "page", shareToken: "tok-page" });
    expect(tabs.map((tab) => tab.href)).toEqual([
      "/f/board-token", "/share/tok-open", "/share/tok-locked", "/p/tok-page",
    ]);
    expect(tabs[3]).toEqual({ kind: "page", icon: null, label: "Guide", href: "/p/tok-page", active: true, protected: true });
  });

  it("falls back to the untitled label for a page without a title", async () => {
    shares.push({
      id: "share-page", token: "tok-page", level: "public", on_board: true,
      pages: { id: "page-doc", title: "", project_id: "proj" },
    });
    expect((await ask()).at(-1)?.label).toBe("Untitled page");
  });

  it("gives a database its kind and a page its own icon", async () => {
    shares.push({
      id: "share-db", token: "tok-db", level: "public", on_board: true,
      pages: { id: "page-db", title: "Suppliers", project_id: "proj", icon: "📦", page_is_database: true },
    });
    expect((await ask()).at(-1)).toMatchObject({ kind: "database", icon: "📦" });
  });
});
