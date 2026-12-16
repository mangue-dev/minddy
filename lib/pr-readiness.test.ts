import { describe, expect, it } from "vitest";

import {
  blockerFallbackUrl,
  blockReadinessForRequestedReview,
  mapGithubMergePolicy,
  mapGitlabMergePolicy,
  reducePullRequestReadiness,
  type ReadinessInput,
} from "./pr-readiness";

const policy = mapGithubMergePolicy(
  {
    allow_squash_merge: true,
    allow_merge_commit: false,
    allow_rebase_merge: true,
  },
  {
    required_status_checks: { strict: true, contexts: ["test"] },
    required_pull_request_reviews: {
      required_approving_review_count: 2,
      require_code_owner_reviews: true,
    },
    required_conversation_resolution: { enabled: true },
  },
);

function input(overrides: Partial<ReadinessInput> = {}): ReadinessInput {
  return {
    state: "open",
    merged: false,
    draft: false,
    mergeabilityReason: "clean",
    policy,
    checks: [{ name: "test", state: "success", required: true }],
    checksStatus: "loaded",
    approvals: 2,
    changesRequested: 0,
    reviewThreads: [],
    canWrite: true,
    mergeFlowActive: false,
    ...overrides,
  };
}

describe("reducePullRequestReadiness", () => {
  it("enables only the repository methods when every required condition is satisfied", () => {
    expect(reducePullRequestReadiness(input())).toMatchObject({
      state: "ready",
      mergeAllowed: true,
      methods: ["squash", "rebase"],
      preferredMethod: "squash",
    });
    expect(
      reducePullRequestReadiness(input()).passed.map(
        (condition) => condition.kind,
      ),
    ).toEqual([
      "reviewable",
      "mergeability",
      "policy",
      "checks",
      "approvals",
      "conversations",
      "branch",
    ]);
  });

  it("keeps simultaneous blockers instead of collapsing the provider refusal", () => {
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "approval_required",
        approvals: 0,
        changesRequested: 1,
        reviewThreads: [
          {
            rootCommentId: 1,
            threadId: "thread",
            resolved: false,
            resolvedBy: null,
          },
        ],
      }),
    );
    expect(readiness.state).toBe("changes_requested");
    expect(readiness.blockers.map((blocker) => blocker.kind)).toEqual([
      "changes_requested",
      "approvals",
      "conversations",
    ]);
    expect(readiness.mergeAllowed).toBe(false);
  });

  it("keeps the aggregate pending while a required failure is already visible", () => {
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "checks",
        checks: [
          { name: "test", state: "failure", required: true },
          { name: "build", state: "pending", required: true },
        ],
      }),
    );
    expect(readiness.state).toBe("checks_running");
    expect(readiness.blockers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "checks-pending", status: "pending" }),
        expect.objectContaining({ id: "checks-failed", status: "blocked" }),
      ]),
    );
  });

  it("waits for a required check that has not reported yet instead of blaming a repository rule", () => {
    // GitHub reports `blocked` while an aggregate required job does not exist
    // yet; only optional jobs are visible at that point.
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "policy",
        checks: [{ name: "lint", state: "pending", required: false }],
      }),
    );
    expect(readiness.state).toBe("checks_running");
    expect(readiness.mergeAllowed).toBe(false);
    expect(readiness.blockers).toEqual([
      expect.objectContaining({
        id: "checks-pending",
        required: true,
        count: 2,
        checkNames: ["lint", "test"],
      }),
    ]);
    expect(readiness.passed.map((condition) => condition.kind)).not.toContain(
      "checks",
    );
  });

  it("keeps the repository rule when every required check has reported", () => {
    const readiness = reducePullRequestReadiness(
      input({ mergeabilityReason: "policy" }),
    );
    expect(readiness.blockers.map((blocker) => blocker.id)).toEqual([
      "provider-policy",
    ]);
  });

  it("waits for a running code scanning analysis instead of blaming a repository rule", () => {
    // MIN-1075: every required check is green, but the CodeQL rule keeps
    // GitHub on `blocked` until `Analyze (swift)` uploads its results.
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "policy",
        policy: { ...policy, rulesWaitOnChecks: true },
        checks: [
          { name: "test", state: "success", required: true },
          { name: "Analyze (swift)", state: "pending", required: false },
        ],
      }),
    );
    expect(readiness.state).toBe("checks_running");
    expect(readiness.mergeAllowed).toBe(false);
    expect(readiness.blockers).toEqual([
      expect.objectContaining({
        id: "checks-pending",
        required: true,
        count: 1,
        checkNames: ["Analyze (swift)"],
      }),
    ]);

    const finished = reducePullRequestReadiness(
      input({
        mergeabilityReason: "policy",
        policy: { ...policy, rulesWaitOnChecks: true },
      }),
    );
    expect(finished.blockers.map((blocker) => blocker.id)).toEqual([
      "provider-policy",
    ]);
  });

  it("keeps the repository rule beside optional running checks when no rule waits on them", () => {
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "policy",
        checks: [
          { name: "test", state: "success", required: true },
          { name: "preview", state: "pending", required: false },
        ],
      }),
    );
    expect(readiness.blockers).toEqual([
      expect.objectContaining({ id: "provider-policy", required: true }),
      expect.objectContaining({ id: "checks-pending", required: false }),
    ]);
  });

  it("reports failed checks once no check is still running", () => {
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "checks",
        checks: [{ name: "test", state: "failure", required: true }],
      }),
    );
    expect(readiness).toMatchObject({
      state: "checks_failing",
      mergeAllowed: false,
    });
  });

  it("blocks merge controls while the viewer's review is requested", () => {
    const ready = reducePullRequestReadiness(input());
    const reviewing = blockReadinessForRequestedReview(ready, true);

    expect(reviewing).toMatchObject({
      state: "review_requested",
      mergeAllowed: false,
    });
    expect(reviewing.blockers[0]).toMatchObject({
      id: "viewer-review-requested",
      kind: "review_requested",
      status: "pending",
      action: "approve",
    });
    expect(blockReadinessForRequestedReview(ready, false)).toBe(ready);
  });

  it("never presents computing or unavailable mergeability as ready", () => {
    expect(
      reducePullRequestReadiness(input({ mergeabilityReason: "checking" })),
    ).toMatchObject({
      state: "status_unavailable",
      mergeAllowed: false,
    });
    expect(reducePullRequestReadiness(input({ policy: null }))).toMatchObject({
      state: "status_unavailable",
      mergeAllowed: false,
    });
  });

  it("does not block merging when optional check details are unreadable", () => {
    const readiness = reducePullRequestReadiness(input({
      policy: { ...policy, checksMustPass: false, requiredCheckNames: [] },
      checks: null,
      checksStatus: "forbidden",
    }));
    expect(readiness.mergeAllowed).toBe(true);
    expect(readiness.blockers).toContainEqual(
      expect.objectContaining({ id: "checks-unavailable", required: false }),
    );
  });

  it("allows merging an outdated branch when the repository policy does not require updates", () => {
    const readiness = reducePullRequestReadiness(
      input({
        mergeabilityReason: "branch_out_of_date",
        policy: { ...policy, branchMustBeUpToDate: false },
      }),
    );

    expect(readiness.mergeAllowed).toBe(true);
    expect(readiness.blockers).toContainEqual(
      expect.objectContaining({
        id: "branch-out-of-date",
        required: false,
        status: "pending",
      }),
    );
  });

  it("reports a current branch that a review or repository rule keeps from merging", () => {
    const branchPass = (overrides: Partial<ReadinessInput>) =>
      reducePullRequestReadiness(input(overrides)).passed.find(
        (condition) => condition.kind === "branch",
      );

    expect(
      branchPass({ mergeabilityReason: "policy", branchBehindBy: 0 }),
    ).toMatchObject({ id: "branch-current", required: true });
    expect(
      branchPass({
        mergeabilityReason: "approval_required",
        approvals: 0,
        policy: { ...policy, branchMustBeUpToDate: false },
        branchBehindBy: 0,
      }),
    ).toMatchObject({ id: "branch-current", required: false });
    // GitHub computes mergeability after a push; the count does not wait.
    expect(branchPass({ mergeabilityReason: "checking", branchBehindBy: 0 })).toBeDefined();
  });

  it("never reports a branch current against a conflict or an outdated verdict", () => {
    for (const mergeabilityReason of ["conflicts", "branch_out_of_date"] as const) {
      const readiness = reducePullRequestReadiness(
        input({ mergeabilityReason, branchBehindBy: 0 }),
      );
      expect(readiness.passed.map((condition) => condition.kind)).not.toContain("branch");
    }
  });

  it("does not report a branch current that is behind its base", () => {
    const readiness = reducePullRequestReadiness(
      input({ mergeabilityReason: "clean", branchBehindBy: 3 }),
    );

    expect(readiness.passed.map((condition) => condition.kind)).not.toContain("branch");
    // The count alone never blocks a merge the forge allows.
    expect(readiness).toMatchObject({ state: "ready", mergeAllowed: true });
    expect(readiness.blockers).toEqual([]);
  });

  it("keeps the verdict-only branch condition when the count is unknown", () => {
    const kinds = (overrides: Partial<ReadinessInput>) =>
      reducePullRequestReadiness(input(overrides)).passed.map((condition) => condition.kind);

    for (const branchBehindBy of [null, undefined]) {
      expect(kinds({ mergeabilityReason: "clean", branchBehindBy })).toContain("branch");
      expect(kinds({ mergeabilityReason: "policy", branchBehindBy })).not.toContain("branch");
      expect(
        kinds({
          mergeabilityReason: "clean",
          policy: { ...policy, branchMustBeUpToDate: false },
          branchBehindBy,
        }),
      ).not.toContain("branch");
    }
  });

  it("blocks merging an outdated branch when the repository policy requires updates", () => {
    const readiness = reducePullRequestReadiness(
      input({ mergeabilityReason: "branch_out_of_date" }),
    );

    expect(readiness.mergeAllowed).toBe(false);
    expect(readiness.blockers).toContainEqual(
      expect.objectContaining({
        id: "branch-out-of-date",
        required: true,
        status: "blocked",
      }),
    );
  });
});

describe("provider merge policy mapping", () => {
  it("maps GitHub method and branch-protection settings", () => {
    expect(policy).toMatchObject({
      methods: ["squash", "rebase"],
      requiredApprovals: 2,
      checksMustPass: true,
      requiredCheckNames: ["test"],
      branchMustBeUpToDate: true,
    });
  });

  it("maps active GitHub rulesets without legacy branch-protection access", () => {
    expect(
      mapGithubMergePolicy(
        {
          allow_squash_merge: true,
          allow_merge_commit: true,
          allow_rebase_merge: true,
        },
        null,
        [
          {
            type: "pull_request",
            parameters: {
              allowed_merge_methods: ["squash"],
              required_approving_review_count: 1,
              require_code_owner_review: true,
              required_review_thread_resolution: true,
            },
          },
          {
            type: "required_status_checks",
            parameters: {
              strict_required_status_checks_policy: true,
              required_status_checks: [{ context: "Tests" }],
            },
          },
          { type: "code_scanning", parameters: null },
        ],
      ),
    ).toMatchObject({
      rulesWaitOnChecks: true,
      methods: ["squash"],
      requiredApprovals: 1,
      codeOwnerReviewRequired: true,
      conversationsMustBeResolved: true,
      checksMustPass: true,
      requiredCheckNames: ["Tests"],
      branchMustBeUpToDate: true,
    });
  });

  it("combines restrictions from every applicable GitHub ruleset", () => {
    expect(mapGithubMergePolicy(
      { allow_squash_merge: true, allow_merge_commit: true, allow_rebase_merge: true },
      null,
      [
        { type: "required_status_checks", parameters: { required_status_checks: [{ context: "Tests" }] } },
        { type: "required_status_checks", parameters: { strict_required_status_checks_policy: true, required_status_checks: [{ context: "Lint" }] } },
        { type: "pull_request", parameters: { allowed_merge_methods: ["merge", "squash"], required_approving_review_count: 1 } },
        { type: "pull_request", parameters: { allowed_merge_methods: ["squash", "rebase"], required_approving_review_count: 3, require_code_owner_review: true, required_review_thread_resolution: true } },
      ],
    )).toMatchObject({
      methods: ["squash"], requiredApprovals: 3, codeOwnerReviewRequired: true,
      conversationsMustBeResolved: true, requiredCheckNames: ["Tests", "Lint"],
      branchMustBeUpToDate: true,
    });
  });

  it("preserves GitLab project strategy and squash preference", () => {
    expect(
      mapGitlabMergePolicy({
        merge_method: "ff",
        squash_option: "default_off",
        only_allow_merge_if_pipeline_succeeds: true,
        only_allow_merge_if_all_discussions_are_resolved: true,
      }),
    ).toMatchObject({
      methods: ["merge", "squash"],
      preferredMethod: "merge",
      checksMustPass: true,
      conversationsMustBeResolved: true,
      linearHistoryRequired: true,
    });
  });

  it("treats enabled GitLab merge trains as a capability until enforcement requires them", () => {
    expect(
      mapGitlabMergePolicy({ merge_trains_enabled: true }).mergeQueueRequired,
    ).toBe(false);
    expect(
      mapGitlabMergePolicy({
        merge_trains_enabled: true,
        merge_train_enforcement: "allow_bypass",
      }).mergeQueueRequired,
    ).toBe(false);
    expect(
      mapGitlabMergePolicy({
        merge_trains_enabled: true,
        merge_train_enforcement: "enforce_for_all_users",
      }).mergeQueueRequired,
    ).toBe(true);
    expect(
      mapGitlabMergePolicy({
        merge_trains_enabled: true,
        merge_train_enforcement: "enforce_with_owner_override",
      }).mergeQueueRequired,
    ).toBe(true);
  });
});

describe("provider fallback links", () => {
  it("links directly to the provider surface that can clear the blocker", () => {
    expect(
      blockerFallbackUrl("github", "https://github.com/acme/repo/pull/42", {
        kind: "conversations",
      }),
    ).toBe("https://github.com/acme/repo/pull/42/files");
    expect(
      blockerFallbackUrl(
        "gitlab",
        "https://gitlab.com/acme/repo/-/merge_requests/42",
        {
          kind: "checks",
        },
      ),
    ).toBe("https://gitlab.com/acme/repo/-/merge_requests/42/pipelines");
  });
});
