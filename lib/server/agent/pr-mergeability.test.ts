import { afterEach, describe, expect, it, vi } from "vitest";

import { getMergeRequestBehindBy } from "./mr";
import { getPullRequestBehindBy, refineGithubMergeabilityReason } from "./pr";

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("GitHub mergeability refinement", () => {
  it("preserves merge conflicts when a review is also required", () => {
    expect(
      refineGithubMergeabilityReason("conflicts", "REVIEW_REQUIRED"),
    ).toBe("conflicts");
    expect(
      refineGithubMergeabilityReason("conflicts", "CHANGES_REQUESTED"),
    ).toBe("conflicts");
  });

  it("refines a generic policy refusal with the review decision", () => {
    expect(refineGithubMergeabilityReason("policy", "REVIEW_REQUIRED")).toBe(
      "approval_required",
    );
    expect(
      refineGithubMergeabilityReason("policy", "CHANGES_REQUESTED"),
    ).toBe("changes_requested");
  });
});

describe("branch freshness reads", () => {
  it("compares the live GitHub base branch with the PR head", async () => {
    const fetchMock = vi.fn(async (_input: string | URL | Request) =>
      json({ status: "diverged", ahead_by: 2, behind_by: 5 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getPullRequestBehindBy({
        token: "token",
        repoFullName: "acme/app",
        base: "release/1.2",
        headSha: "abc123",
      }),
    ).resolves.toBe(5);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(
      /\/repos\/acme\/app\/compare\/release\/1\.2\.\.\.abc123\?per_page=1$/,
    );
  });

  it("answers null when GitHub omits the count, and fails on an HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "ahead" })));
    await expect(
      getPullRequestBehindBy({ token: "token", repoFullName: "acme/app", base: "main", headSha: "abc123" }),
    ).resolves.toBeNull();

    vi.stubGlobal("fetch", vi.fn(async () => json({ message: "Not Found" }, 404)));
    await expect(
      getPullRequestBehindBy({ token: "token", repoFullName: "acme/app", base: "main", headSha: "abc123" }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("asks GitLab for the merge request's diverged commit count", async () => {
    const fetchMock = vi.fn(async (_input: string | URL | Request) =>
      json({ iid: 42, diverged_commits_count: 0 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getMergeRequestBehindBy({ token: "token", repoFullName: "acme/app", number: 42 }),
    ).resolves.toBe(0);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(
      /\/projects\/acme%2Fapp\/merge_requests\/42\?include_diverged_commits_count=true$/,
    );

    vi.stubGlobal("fetch", vi.fn(async () => json({ iid: 42 })));
    await expect(
      getMergeRequestBehindBy({ token: "token", repoFullName: "acme/app", number: 42 }),
    ).resolves.toBeNull();
  });
});
