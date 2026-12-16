import { describe, expect, it, vi } from "vitest";

import { prDeploymentResponse, prDetailResponse } from "./pr-detail";
import { type PrScope } from "./pr-scope";

const identity = { accountTable: "git_connections", userAuthConfigured: () => true, botLogin: () => null };

describe("pull request detail and deployment reads", () => {
  it("starts independent forge reads together, the checks with the policy", async () => {
    let releaseReviews!: (value: null) => void;
    let releasePolicy!: (value: unknown) => void;
    const reviews = new Promise<null>((resolve) => { releaseReviews = resolve; });
    const policy = new Promise((resolve) => { releasePolicy = resolve; });
    const listReviews = vi.fn(() => reviews);
    const getRepositoryMergePolicy = vi.fn(() => policy);
    const listChecks = vi.fn(async (opts: { requiredCheckNames: PromiseLike<unknown>; checksRequired: PromiseLike<unknown> }) => {
      // Only the summary waits for the policy.
      expect(await opts.requiredCheckNames).toEqual(["build"]);
      expect(await opts.checksRequired).toBe(true);
      return { checks: [], deploymentUrl: null };
    });
    const getPullRequestDeployment = vi.fn(async () => ({ status: "none" }));
    const listPullRequestFiles = vi.fn(async () => ({ files: [], truncated: false }));
    const scope = {
      pr: { base_branch: "main", head_sha: "live-head" },
      target: { provider: "gitlab" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: async () => ({ state: "open", base: "main", headSha: "live-head" }),
        listReviews, getRepositoryMergePolicy, listChecks, getPullRequestDeployment, listPullRequestFiles,
        listReviewThreads: async () => null,
      },
    } as unknown as PrScope;
    const result = prDetailResponse(scope);
    await vi.waitFor(() => {
      expect(listReviews).toHaveBeenCalledOnce();
      expect(getRepositoryMergePolicy).toHaveBeenCalledOnce();
      expect(listPullRequestFiles).toHaveBeenCalledOnce();
      expect(listChecks).toHaveBeenCalledWith(expect.objectContaining({ sha: "live-head" }));
    });
    // The deployment card has its own route and never holds the detail back.
    expect(getPullRequestDeployment).not.toHaveBeenCalled();
    releasePolicy({ methods: [], requiredCheckNames: ["build"], checksMustPass: true });
    releaseReviews(null);
    expect((await result).status).toBe(200);
    expect(listChecks).toHaveBeenCalledOnce();
  });

  it("starts every read from the stored PR while the live one is still loading", async () => {
    let releasePr!: (value: unknown) => void;
    const listPullRequestFiles = vi.fn(async () => ({ files: [], truncated: false }));
    const getRepositoryMergePolicy = vi.fn(async () => ({ methods: [], requiredCheckNames: [], checksMustPass: false }));
    const listChecks = vi.fn(async () => ({ checks: [], state: "success" }));
    const scope = {
      pr: { base_branch: "main", head_sha: "stored-head" },
      target: { provider: "github" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: () => new Promise((resolve) => { releasePr = resolve; }),
        listPullRequestFiles,
        listReviews: async () => null,
        listReviewThreads: async () => null,
        getRepositoryMergePolicy,
        listChecks,
      },
    } as unknown as PrScope;
    const result = prDetailResponse(scope);
    expect(listPullRequestFiles).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(getRepositoryMergePolicy).toHaveBeenCalledWith(expect.objectContaining({ base: "main" }));
      expect(listChecks).toHaveBeenCalledWith(expect.objectContaining({ sha: "stored-head" }));
    });
    releasePr({ state: "open", base: "main", headSha: "stored-head" });
    expect((await result).status).toBe(200);
    expect(getRepositoryMergePolicy).toHaveBeenCalledOnce();
    expect(listChecks).toHaveBeenCalledOnce();
  });

  it("reads the checks again when the live head moved past the stored one", async () => {
    const getRepositoryMergePolicy = vi.fn(async () => ({ methods: [], requiredCheckNames: [], checksMustPass: false }));
    const listChecks = vi.fn(async ({ sha }: { sha: string }) => ({ checks: [], state: "success", sha }));
    const scope = {
      pr: { base_branch: "main", head_sha: "old-head" },
      target: { provider: "github" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: async () => ({ state: "open", base: "main", headSha: "new-head" }),
        listPullRequestFiles: async () => ({ files: [], truncated: false }),
        listReviews: async () => null,
        listReviewThreads: async () => null,
        getRepositoryMergePolicy,
        listChecks,
      },
    } as unknown as PrScope;
    const body = await (await prDetailResponse(scope)).json();
    expect(body.checks.sha).toBe("new-head");
    expect(listChecks.mock.calls.map(([opts]) => opts.sha)).toEqual(["old-head", "new-head"]);
    // The base did not move: its policy is kept.
    expect(getRepositoryMergePolicy).toHaveBeenCalledOnce();
  });

  it("reads how far the branch is behind apart from the merge verdict", async () => {
    let releasePr!: (value: unknown) => void;
    const getPullRequestBehindBy = vi.fn(async () => 0);
    const scope = {
      pr: { state: "open", base_branch: "main", head_sha: "stored-head" },
      target: { provider: "github" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: () => new Promise((resolve) => { releasePr = resolve; }),
        listPullRequestFiles: async () => ({ files: [], truncated: false }),
        listReviews: async () => null,
        listReviewThreads: async () => null,
        getRepositoryMergePolicy: async () => ({ available: true, methods: ["squash"], requiredCheckNames: [], checksMustPass: false }),
        listChecks: async () => ({ checks: [], state: "success" }),
        getPullRequestBehindBy,
      },
    } as unknown as PrScope;
    const result = prDetailResponse(scope);
    // Started from the stored refs, like the policy and the checks.
    await vi.waitFor(() => {
      expect(getPullRequestBehindBy).toHaveBeenCalledWith(
        expect.objectContaining({ base: "main", headSha: "stored-head", number: 42 }),
      );
    });
    // A required review hides the branch state behind GitHub's `blocked`.
    releasePr({ state: "open", base: "main", headSha: "stored-head", mergeabilityReason: "approval_required" });
    const body = await (await result).json();
    expect(getPullRequestBehindBy).toHaveBeenCalledOnce();
    expect(body.readiness.passed).toContainEqual(expect.objectContaining({ kind: "branch" }));
  });

  it("reads the branch again from a moved head, and survives a failed read", async () => {
    const getPullRequestBehindBy = vi.fn(async ({ headSha }: { headSha: string }) => {
      if (headSha === "new-head") throw new Error("compare failed");
      return 0;
    });
    const scope = {
      pr: { state: "open", base_branch: "main", head_sha: "old-head" },
      target: { provider: "github" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: async () => ({ state: "open", base: "main", headSha: "new-head", mergeabilityReason: "policy" }),
        listPullRequestFiles: async () => ({ files: [], truncated: false }),
        listReviews: async () => null,
        listReviewThreads: async () => null,
        getRepositoryMergePolicy: async () => ({ available: true, methods: ["squash"], requiredCheckNames: [], checksMustPass: false }),
        listChecks: async () => ({ checks: [], state: "success" }),
        getPullRequestBehindBy,
      },
    } as unknown as PrScope;
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await prDetailResponse(scope);
    errors.mockRestore();
    expect(response.status).toBe(200);
    expect(getPullRequestBehindBy.mock.calls.map(([opts]) => opts.headSha)).toEqual(["old-head", "new-head"]);
    // The count of the old head is not reused; without a count the branch
    // is not claimed current.
    const body = await response.json();
    expect(body.readiness.passed).not.toContainEqual(expect.objectContaining({ kind: "branch" }));
  });

  it("resolves the deployment from the live forge head", async () => {
    const getPullRequestDeployment = vi
      .fn()
      .mockResolvedValue({
        status: "success",
        url: "https://preview.example.com/live",
        startedAt: null,
        durationMs: 124_000,
      });
    const listChecks = vi.fn().mockResolvedValue({
      checks: [],
      deploymentUrl: null,
      state: "success",
      passing: 0,
      total: 0,
      startedAt: null,
      completedAt: null,
    });
    const scope = {
      pr: { head_sha: "stored-head" },
      target: { provider: "gitlab" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: async () => ({
          number: 42,
          url: "https://gitlab.example.com/acme/app/-/merge_requests/42",
          state: "open",
          head: "feature/preview",
          headFromBaseRepository: true,
          headSha: "live-head",
        }),
        listPullRequestFiles: async () => ({ files: [], truncated: false }),
        listReviews: async () => null,
        listReviewThreads: async () => null,
        listChecks,
        getPullRequestDeployment,
      },
    } as unknown as PrScope;

    const response = await prDeploymentResponse(scope);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      headSha: "live-head",
      deploymentUrl: "https://preview.example.com/live",
      deploymentStatus: "success",
      deploymentStartedAt: null,
      deploymentDurationMs: 124_000,
    });
    expect(getPullRequestDeployment).toHaveBeenCalledWith({
      token: "token",
      repoFullName: "acme/app",
      number: 42,
      branch: "feature/preview",
      sha: "live-head",
    });
    // The card needs the head only: no checks are read for it.
    expect(listChecks).not.toHaveBeenCalled();
  });

  it("answers the detail with the preview a successful check advertises", async () => {
    const scope = {
      pr: { head_sha: "stored-head" },
      target: { provider: "github" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: async () => ({
          number: 42,
          url: "https://github.com/acme/app/pull/42",
          state: "open",
          head: "feature/preview",
          headFromBaseRepository: true,
          headSha: "live-head",
        }),
        listPullRequestFiles: async () => ({ files: [], truncated: false }),
        listReviews: async () => null,
        listReviewThreads: async () => null,
        listChecks: async () => ({
          checks: [],
          deploymentUrl: "https://feature-preview.example.com/",
          state: "success",
          passing: 0,
          total: 0,
          startedAt: null,
          completedAt: null,
        }),
        getPullRequestDeployment: async () => ({
              status: "success",
              url: "https://immutable-commit.example.com/",
              startedAt: null,
              durationMs: null,
            }),
      },
    } as unknown as PrScope;

    const response = await prDetailResponse(scope);
    const body = await response.json();

    expect(body.deploymentUrl).toBe("https://feature-preview.example.com/");
  });

  it("does not look up an unqualified branch name for a fork pull request", async () => {
    const getPullRequestDeployment = vi
      .fn()
      .mockResolvedValue({
        status: "success",
        url: "https://immutable-head.example.com/",
        startedAt: null,
        durationMs: 84_000,
      });
    const scope = {
      pr: { head_sha: "stored-head" },
      target: { provider: "github" },
      call: { token: "token", repoFullName: "acme/app", number: 42 },
      actor: async () => ({ kind: "unavailable", reason: "notConfigured", login: null }),
      forge: {
        identity,
        getPullRequest: async () => ({
          number: 42,
          url: "https://github.com/acme/app/pull/42",
          state: "open",
          head: "main",
          headFromBaseRepository: false,
          headSha: "fork-head",
        }),
        listPullRequestFiles: async () => ({ files: [], truncated: false }),
        listReviews: async () => null,
        listReviewThreads: async () => null,
        listChecks: async () => ({
          checks: [],
          deploymentUrl: null,
          state: "success",
          passing: 0,
          total: 0,
          startedAt: null,
          completedAt: null,
        }),
        getPullRequestDeployment,
      },
    } as unknown as PrScope;

    const response = await prDeploymentResponse(scope);
    const body = await response.json();

    expect(body.deploymentUrl).toBe("https://immutable-head.example.com/");
    expect(getPullRequestDeployment).toHaveBeenCalledWith(
      expect.objectContaining({ branch: undefined, sha: "fork-head" }),
    );
  });
});
