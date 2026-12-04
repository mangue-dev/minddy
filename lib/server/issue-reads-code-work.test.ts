import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1067: an agent reading an issue sees the commits that name it. Without
 * them, an issue a push had closed, then moved by hand, read as untouched.
 * The rows are the issue's whatever its status: the reads below never look at
 * it, and `listIssueCodeWork` is asked for pull request commits too.
 */

const h = vi.hoisted(() => ({
  listIssueCodeWork: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/git/issue-code-work", () => ({ listIssueCodeWork: h.listIssueCodeWork }));

import { readIssueCodeWork } from "./issue-reads";

const ctx = {
  db: {} as never,
  service: {} as never,
  projectId: "project-1",
  projectKey: "PRTF",
};

const commit = {
  sha: "89635880366c820453aab7fb445a4fa2646eab12",
  title: "feat: send_draft and send guardrails (PRTF-22)",
  authors: [
    { userId: "user-1", login: "mangue-dev", name: "Clément", avatarUrl: null },
    { userId: null, login: null, name: "Claude", avatarUrl: null },
  ],
  committedAt: "2026-12-04T21:49:42Z",
  url: "https://github.com/mangue-dev/Portfolio-V2/commit/8963588",
  onDefaultBranch: true,
  closes: true,
  inPullRequest: false,
  provider: "github" as const,
};

beforeEach(() => {
  h.listIssueCodeWork.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("readIssueCodeWork", () => {
  it("lists the commits that name the issue, pull request commits included", async () => {
    h.listIssueCodeWork.mockResolvedValue({
      commits: [commit, { ...commit, sha: "b".repeat(40), closes: false, inPullRequest: true }],
      commitCount: 2,
      branches: [{ name: "prtf-22-send", url: null, pushedAt: "2026-12-04T21:40:00Z", provider: "github" }],
    });

    const work = await readIssueCodeWork(ctx, { id: "issue-22", projectId: "project-1" });

    expect(h.listIssueCodeWork).toHaveBeenCalledWith(
      ctx.db,
      { id: "issue-22", projectId: "project-1" },
      expect.objectContaining({ pullRequestCommits: true }),
    );
    expect(work).toEqual({
      commits: [
        {
          sha: commit.sha,
          title: commit.title,
          url: commit.url,
          committed_at: commit.committedAt,
          authors: ["Clément (@mangue-dev)", "Claude"],
          on_default_branch: true,
          closes: true,
          in_pull_request: false,
        },
        expect.objectContaining({ sha: "b".repeat(40), closes: false, in_pull_request: true }),
      ],
      commit_count: 2,
      branches: [{ name: "prtf-22-send", url: null, pushed_at: "2026-12-04T21:40:00Z" }],
    });
  });

  it("is absent when no commit or branch names the issue", async () => {
    h.listIssueCodeWork.mockResolvedValue({ commits: [], commitCount: 0, branches: [] });
    await expect(readIssueCodeWork(ctx, { id: "issue-1", projectId: "project-1" })).resolves.toBeNull();
  });

  it("lets the issue read without it when the code work cannot be read", async () => {
    h.listIssueCodeWork.mockRejectedValue(new Error("Unable to read issue commits"));
    await expect(readIssueCodeWork(ctx, { id: "issue-1", projectId: "project-1" })).resolves.toBeNull();
  });
});
