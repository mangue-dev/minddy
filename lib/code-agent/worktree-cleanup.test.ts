import { describe, expect, it } from "vitest";

import type { CodeWorktreeSummary } from "./desktop";
import { CODE_WORKTREE_IDLE_MS, cleanupReason } from "./worktree-cleanup";

const NOW = Date.parse("2026-12-17T12:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

const worktree = (input: Partial<CodeWorktreeSummary> = {}): CodeWorktreeSummary => ({
  id: "bbbbbbbb-0000-4000-8000-000000000001/min-42-login", projectId: "bbbbbbbb-0000-4000-8000-000000000001",
  issueId: null, sessionIds: [], folderName: "min-42-login", branch: "min-42-login", sizeBytes: null, changes: 0,
  inUse: false, usedAt: new Date(NOW - 2 * DAY).toISOString(), ...input,
});
const ended = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString();

describe("cleanupReason", () => {
  it("takes a worktree whose work ended after its last conversation started", () => {
    expect(cleanupReason(worktree(), { verdict: "finished", endedAt: ended(1) }, NOW)).toBe("finished");
    // A conversation started after the merge: the work went on.
    expect(cleanupReason(worktree(), { verdict: "finished", endedAt: ended(3) }, NOW)).toBeNull();
  });

  it("never takes one with uncommitted changes or where a CLI runs", () => {
    const over = { verdict: "finished" as const, endedAt: ended(1) };
    expect(cleanupReason(worktree({ changes: 1 }), over, NOW)).toBeNull();
    expect(cleanupReason(worktree({ inUse: true }), over, NOW)).toBeNull();
    const old = { usedAt: new Date(NOW - CODE_WORKTREE_IDLE_MS - DAY).toISOString() };
    expect(cleanupReason(worktree({ ...old, changes: 3 }), undefined, NOW)).toBeNull();
  });

  it("takes one nobody used for a long time, unless its work goes on", () => {
    const old = worktree({ usedAt: new Date(NOW - CODE_WORKTREE_IDLE_MS).toISOString() });
    expect(cleanupReason(old, undefined, NOW)).toBe("idle");
    expect(cleanupReason(old, { verdict: "unknown", endedAt: null }, NOW)).toBe("idle");
    expect(cleanupReason(old, { verdict: "active", endedAt: null }, NOW)).toBeNull();
    expect(cleanupReason(worktree(), { verdict: "unknown", endedAt: null }, NOW)).toBeNull();
    expect(cleanupReason(worktree({ usedAt: null }), undefined, NOW)).toBeNull();
  });
});
