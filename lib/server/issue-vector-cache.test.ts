import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The in-memory issue vectors (MIN-1366): a search reads only what changed
 * since the previous one, and never ranks a vector the database no longer has.
 */

const h = vi.hoisted(() => ({
  rows: [] as { issue_id: string; content_version: string; embedding: number[] }[],
  read: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/issue-embedding-store", () => ({
  listProjectEmbeddingVersions: async (_s: unknown, _p: string, _v: string, max: number) =>
    h.rows.slice(0, max).map(({ issue_id, content_version }) => ({ issue_id, content_version })),
  readProjectEmbeddings: h.read,
}));

import { clearIssueVectorCache, loadProjectVectors } from "./issue-vector-cache";

const load = (projectId = "p1", maxRows = 3_000, maxBytes?: number) =>
  loadProjectVectors({} as never, projectId, "v", maxRows, maxBytes);
const readIds = () => h.read.mock.calls.flatMap((call) => call[3] as string[]).sort();

beforeEach(() => {
  vi.useFakeTimers();
  clearIssueVectorCache();
  h.rows = [
    { issue_id: "a", content_version: "1", embedding: [1, 0.5] },
    { issue_id: "b", content_version: "1", embedding: [0, 1] },
  ];
  h.read.mockReset().mockImplementation(async (_s: unknown, _p: string, _v: string, ids: string[]) =>
    h.rows.filter((row) => ids.includes(row.issue_id)));
});
afterEach(() => vi.useRealTimers());

describe("loadProjectVectors", () => {
  it("reads every vector once, then none while nothing changes", async () => {
    const first = await load();
    expect(first).toEqual([
      { issue_id: "a", project_id: "p1", embedding: new Int8Array([127, 64]) },
      { issue_id: "b", project_id: "p1", embedding: new Int8Array([0, 127]) },
    ]);
    expect(readIds()).toEqual(["a", "b"]);
    h.read.mockClear();
    expect(await load()).toEqual(first);
    expect(h.read).not.toHaveBeenCalled();
  });

  it("reloads an edited issue, adds a new one and drops a removed one", async () => {
    await load();
    h.read.mockClear();
    h.rows = [
      { issue_id: "c", content_version: "1", embedding: [1, 1] },
      { issue_id: "a", content_version: "2", embedding: [0, 1] },
    ];
    const vectors = await load();
    expect(readIds()).toEqual(["a", "c"]);
    expect(new Map(vectors.map((row) => [row.issue_id, [...row.embedding]]))).toEqual(
      new Map([["c", [127, 127]], ["a", [0, 127]]]),
    );
  });

  it("never serves one project's vectors to another", async () => {
    await load("p1");
    h.rows = [];
    expect(await load("p2")).toEqual([]);
  });

  it("reads large projects in bounded chunks", async () => {
    h.rows = Array.from({ length: 450 }, (_, i) => ({ issue_id: `i${i}`, content_version: "1", embedding: [1, 0] }));
    expect(await load()).toHaveLength(450);
    expect(h.read.mock.calls.map((call) => (call[3] as string[]).length)).toEqual([100, 100, 100, 100, 50]);
  });

  it("keeps what a failed read had loaded for the next search", async () => {
    h.rows = Array.from({ length: 150 }, (_, i) => ({ issue_id: `i${i}`, content_version: "1", embedding: [1, 0] }));
    const read = h.read.getMockImplementation()!;
    h.read.mockImplementationOnce(read).mockRejectedValueOnce(new Error("aborted"));
    await expect(load()).rejects.toThrow("aborted");
    h.read.mockClear();
    expect(await load()).toHaveLength(150);
    expect(readIds()).toHaveLength(50);
  });

  it("forgets a project after ten minutes without a search", async () => {
    await load();
    await vi.advanceTimersByTimeAsync(9 * 60_000);
    await load();
    h.read.mockClear();
    await vi.advanceTimersByTimeAsync(9 * 60_000);
    await load();
    expect(h.read).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    await load();
    expect(readIds()).toEqual(["a", "b"]);
  });

  it("drops the least recently searched project when full", async () => {
    // Two 2-byte vectors per project: room for two projects.
    await load("p1", 3_000, 8);
    await load("p2", 3_000, 8);
    await load("p1", 3_000, 8);
    await load("p3", 3_000, 8);
    h.read.mockClear();
    await load("p1", 3_000, 8);
    expect(h.read).not.toHaveBeenCalled();
    await load("p2", 3_000, 8);
    expect(h.read).toHaveBeenCalled();
  });
});
