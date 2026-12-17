import { beforeEach, expect, it, vi } from "vitest";

import type { CodeWorktreeSummary } from "./desktop";
import type { DesktopCodeBridge } from "@/lib/desktop/bridge";

/** The automatic cleanup asks the server only about worktrees it could remove, and the app checks again. */

const h = vi.hoisted(() => ({ fetchWork: vi.fn() }));
vi.mock("@/lib/code-sessions-api", () => ({ fetchCodeWorktreeWork: h.fetchWork }));

import { cleanUpCodeWorktrees } from "./use-code-worktrees";

const NOW = Date.parse("2026-12-17T12:00:00.000Z");
const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";
const worktree = (name: string, input: Partial<CodeWorktreeSummary> = {}): CodeWorktreeSummary => ({
  id: `${PROJECT}/${name}`, projectId: PROJECT, issueId: null, sessionIds: [], folderName: name, branch: name,
  sizeBytes: null, changes: 0, inUse: false, usedAt: "2026-12-10T12:00:00.000Z", ...input,
});

function bridge(worktrees: CodeWorktreeSummary[]) {
  return {
    worktrees: vi.fn(async () => worktrees),
    removeWorktrees: vi.fn(async (input: { ids: string[] }) =>
      input.ids.map((id) => ({ id, status: id.endsWith("busy") ? "busy" as const : "removed" as const }))),
  };
}

beforeEach(() => {
  h.fetchWork.mockReset();
});

it("removes the worktrees whose work is over, never one with changes or in use", async () => {
  const app = bridge([
    worktree("merged"), worktree("open"), worktree("dirty", { changes: 2 }), worktree("in-use", { inUse: true }),
    worktree("merged-busy"),
  ]);
  const over = { verdict: "finished", endedAt: "2026-12-12T12:00:00.000Z" };
  h.fetchWork.mockResolvedValue({
    [`${PROJECT}/merged`]: over, [`${PROJECT}/merged-busy`]: over, [`${PROJECT}/open`]: { verdict: "active", endedAt: null },
  });

  expect(await cleanUpCodeWorktrees(app as unknown as DesktopCodeBridge, NOW)).toBe(1);
  expect(app.worktrees).toHaveBeenCalledWith({ size: false });
  expect(h.fetchWork.mock.calls[0][0].map((query: { id: string }) => query.id))
    .toEqual([`${PROJECT}/merged`, `${PROJECT}/open`, `${PROJECT}/merged-busy`]);
  expect(app.removeWorktrees).toHaveBeenCalledWith({
    ids: [`${PROJECT}/merged`, `${PROJECT}/merged-busy`], force: false, unusedOnly: true,
  });
});

it("keeps every recent worktree when the server cannot be reached", async () => {
  const app = bridge([worktree("recent")]);
  h.fetchWork.mockRejectedValue(new Error("offline"));
  expect(await cleanUpCodeWorktrees(app as unknown as DesktopCodeBridge, NOW)).toBe(0);
  expect(app.removeWorktrees).not.toHaveBeenCalled();
});
