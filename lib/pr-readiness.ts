import { isTerminalPrState } from "@/lib/pull-request-contract";
import type { ReviewThreadState } from "./pr-review-threads";

/** Merge methods a forge can offer (MIN-138). */
export type MergeMethod = "merge" | "squash" | "rebase";

/** Normalized state of a CI check (MIN-138). */
export type CheckState = "pending" | "success" | "failure" | "neutral";

export type MergeabilityReason =
  | "clean"
  | "checking"
  | "conflicts"
  | "checks"
  | "approval_required"
  | "changes_requested"
  | "unresolved_conversations"
  | "branch_out_of_date"
  | "draft"
  | "policy"
  | "unavailable";

export interface RepositoryMergePolicy {
  provider: "github" | "gitlab";
  available: boolean;
  methods: MergeMethod[];
  preferredMethod: MergeMethod | null;
  requiredApprovals: number | null;
  codeOwnerReviewRequired: boolean | null;
  conversationsMustBeResolved: boolean | null;
  checksMustPass: boolean | null;
  requiredCheckNames: string[] | null;
  branchMustBeUpToDate: boolean | null;
  linearHistoryRequired: boolean | null;
  mergeQueueRequired: boolean | null;
  /**
   * A repository rule whose verdict comes from workflow runs rather than from
   * a named status check: GitHub code scanning (CodeQL waits for every
   * analysis to upload) or required workflows. Their run names do not match
   * the rule, so the policy only records that such a rule applies.
   */
  rulesWaitOnChecks?: boolean | null;
  autoMergeAllowed: boolean | null;
  commitMessages: RepositoryCommitMessagePolicy;
  unavailableReason?: "forbidden" | "unknown";
}

export interface RepositoryCommitMessagePolicy {
  github: {
    squashTitle: "PR_TITLE" | "COMMIT_OR_PR_TITLE";
    squashMessage: "PR_BODY" | "COMMIT_MESSAGES" | "BLANK";
    mergeTitle: "PR_TITLE" | "MERGE_MESSAGE";
    mergeMessage: "PR_BODY" | "PR_TITLE" | "BLANK";
  } | null;
  gitlab: {
    squashTemplate: string | null;
    mergeTemplate: string | null;
    mergeCreatesCommit: boolean;
  } | null;
}

export interface ReadinessCheck {
  name: string;
  state: CheckState;
  required: boolean | null;
}

export type ReadinessBlockerKind =
  | "mergeability"
  | "draft"
  | "review_requested"
  | "checks"
  | "changes_requested"
  | "approvals"
  | "conversations"
  | "branch"
  | "conflicts"
  | "policy";

export type ReadinessAction =
  | "mark_ready"
  | "approve"
  | "resolve_conversations"
  | "update_branch"
  | "rerun_checks"
  | "enable_auto_merge"
  | "open_forge";

export interface ReadinessBlocker {
  id: string;
  kind: ReadinessBlockerKind;
  required: boolean;
  status: "pending" | "blocked" | "unavailable";
  source:
    "pull_request" | "repository" | "reviews" | "conversations" | "checks";
  action: ReadinessAction;
  count?: number;
  expected?: number;
  checkNames?: string[];
}

export type ReadinessPassedConditionKind =
  | "mergeability"
  | "reviewable"
  | "checks"
  | "approvals"
  | "conversations"
  | "branch"
  | "policy";

export interface ReadinessPassedCondition {
  id: string;
  kind: ReadinessPassedConditionKind;
  required: boolean;
  source: ReadinessBlocker["source"];
  count?: number;
  expected?: number;
}

export type PullRequestReadinessState =
  | "ready"
  | "review_requested"
  | "checks_running"
  | "checks_failing"
  | "changes_requested"
  | "approval_required"
  | "unresolved_conversations"
  | "branch_out_of_date"
  | "conflicts"
  | "policy_blocked"
  | "status_unavailable"
  | "draft"
  | "merged"
  | "closed";

export interface PullRequestReadiness {
  state: PullRequestReadinessState;
  blockers: ReadinessBlocker[];
  passed: ReadinessPassedCondition[];
  mergeAllowed: boolean;
  methods: MergeMethod[];
  preferredMethod: MergeMethod | null;
}

export interface ReadinessInput {
  state: "open" | "closed";
  merged: boolean;
  draft: boolean;
  mergeabilityReason: MergeabilityReason | null | undefined;
  policy: RepositoryMergePolicy | null;
  checks: ReadinessCheck[] | null;
  checksStatus: "loaded" | "loading" | "forbidden" | "unavailable";
  approvals: number | null;
  changesRequested: number | null;
  reviewThreads: ReviewThreadState[] | null;
  canWrite: boolean;
  mergeFlowActive?: boolean;
  /**
   * Commits the base branch tip has that the head does not, read apart from
   * the merge verdict (GitHub's comparison, GitLab's diverged count). A forge
   * that refuses the merge for another reason (a required review, a
   * repository rule) does not say whether the branch is current; this count
   * does. `null` or absent: not read, or the read failed.
   */
  branchBehindBy?: number | null;
}

const PRIMARY_STATE: Record<ReadinessBlockerKind, PullRequestReadinessState> = {
  mergeability: "status_unavailable",
  draft: "draft",
  review_requested: "review_requested",
  checks: "checks_running",
  changes_requested: "changes_requested",
  approvals: "approval_required",
  conversations: "unresolved_conversations",
  branch: "branch_out_of_date",
  conflicts: "conflicts",
  policy: "policy_blocked",
};

const BLOCKER_PRIORITY: ReadinessBlockerKind[] = [
  "mergeability",
  "draft",
  "review_requested",
  "checks",
  "changes_requested",
  "approvals",
  "conversations",
  "branch",
  "conflicts",
  "policy",
];

/**
 * Reduces provider data into the single readiness state rendered by the PR view.
 * Every independently known condition remains in `blockers`; the state is only
 * the highest-priority summary. Pending work intentionally takes precedence over
 * failures so a running suite never appears final.
 */
export function reducePullRequestReadiness(
  input: ReadinessInput,
): PullRequestReadiness {
  const methods = input.policy?.methods ?? [];
  const preferredMethod =
    input.policy?.preferredMethod &&
    methods.includes(input.policy.preferredMethod)
      ? input.policy.preferredMethod
      : (methods[0] ?? null);

  if (input.merged) {
    return {
      state: "merged",
      blockers: [],
      passed: [],
      mergeAllowed: false,
      methods,
      preferredMethod,
    };
  }
  if (input.state === "closed") {
    return {
      state: "closed",
      blockers: [],
      passed: [],
      mergeAllowed: false,
      methods,
      preferredMethod,
    };
  }

  const blockers: ReadinessBlocker[] = [];
  const add = (blocker: ReadinessBlocker) => {
    if (!blockers.some((existing) => existing.id === blocker.id))
      blockers.push(blocker);
  };

  if (input.draft || input.mergeabilityReason === "draft") {
    add({
      id: "draft",
      kind: "draft",
      required: true,
      status: "blocked",
      source: "pull_request",
      action: "mark_ready",
    });
  }

  if (!input.policy || !input.policy.available) {
    add({
      id: "policy-unavailable",
      kind: "mergeability",
      required: true,
      status: "unavailable",
      source: "repository",
      action: "open_forge",
    });
  }

  if (
    input.mergeabilityReason == null ||
    input.mergeabilityReason === "checking" ||
    input.mergeabilityReason === "unavailable"
  ) {
    add({
      id: "mergeability-unavailable",
      kind: "mergeability",
      required: true,
      status:
        input.mergeabilityReason === "checking" ? "pending" : "unavailable",
      source: "pull_request",
      action: "open_forge",
    });
  }

  if (input.mergeabilityReason === "conflicts") {
    add({
      id: "conflicts",
      kind: "conflicts",
      required: true,
      status: "blocked",
      source: "pull_request",
      action: "open_forge",
    });
  }
  if (input.mergeabilityReason === "branch_out_of_date") {
    const required = input.policy?.branchMustBeUpToDate === true;
    add({
      id: "branch-out-of-date",
      kind: "branch",
      required,
      status: required ? "blocked" : "pending",
      source: "repository",
      action: "update_branch",
    });
  }
  if (input.mergeabilityReason === "policy") {
    add({
      id: "provider-policy",
      kind: "policy",
      required: true,
      status: "blocked",
      source: "repository",
      action: input.policy?.mergeQueueRequired
        ? "enable_auto_merge"
        : "open_forge",
    });
  }

  const reportedChecks = new Set(input.checks?.map((check) => check.name));
  const expectedChecks =
    input.checksStatus === "loaded" && input.checks
      ? (input.policy?.requiredCheckNames ?? []).filter(
          (name) => !reportedChecks.has(name),
        )
      : [];

  if (input.checksStatus === "loading") {
    add({
      id: "checks-loading",
      kind: "checks",
      required: true,
      status: "pending",
      source: "checks",
      action: "open_forge",
    });
  } else if (
    input.checksStatus === "forbidden" ||
    input.checksStatus === "unavailable"
  ) {
    add({
      id: "checks-unavailable",
      kind: "mergeability",
      required: input.policy?.checksMustPass === true,
      status: "unavailable",
      source: "checks",
      action: "open_forge",
    });
  } else if (input.checks) {
    const pending = input.checks.filter((check) => check.state === "pending");
    const failedRequired = input.checks.filter(
      (check) => check.state === "failure" && check.required === true,
    );
    // A required check that has not reported yet (an aggregate job created
    // once its dependencies finish, for example) is what GitHub waits for
    // when it reports the pull request as blocked. Counting it as pending
    // names the real reason instead of a generic repository-rule refusal.
    // A code scanning or required-workflow rule also keeps GitHub on
    // `blocked` until its analyses finish, and those runs are never required
    // status checks. While they run, the running checks are the likely reason
    // for the refusal; if GitHub still refuses once they finish, the generic
    // repository-rule row comes back.
    const rulesWaitOnPending =
      input.mergeabilityReason === "policy" &&
      input.policy?.rulesWaitOnChecks === true &&
      pending.length > 0;
    if (expectedChecks.length > 0 || pending.length > 0) {
      add({
        id: "checks-pending",
        kind: "checks",
        required:
          expectedChecks.length > 0 ||
          rulesWaitOnPending ||
          pending.some((check) => check.required !== false),
        status: "pending",
        source: "checks",
        action: "open_forge",
        count: pending.length + expectedChecks.length,
        checkNames: [
          ...pending.map((check) => check.name),
          ...expectedChecks,
        ],
      });
    }
    if (failedRequired.length > 0 || input.mergeabilityReason === "checks") {
      add({
        id: "checks-failed",
        kind: "checks",
        required: true,
        status: "blocked",
        source: "checks",
        action: "rerun_checks",
        count: failedRequired.length || undefined,
        checkNames: failedRequired.map((check) => check.name),
      });
    }
  }

  if (
    (input.changesRequested ?? 0) > 0 ||
    input.mergeabilityReason === "changes_requested"
  ) {
    add({
      id: "changes-requested",
      kind: "changes_requested",
      required: true,
      status: "blocked",
      source: "reviews",
      action: "open_forge",
      count: input.changesRequested ?? undefined,
    });
  }

  const requiredApprovals = input.policy?.requiredApprovals;
  if (
    (requiredApprovals != null && requiredApprovals > (input.approvals ?? 0)) ||
    input.mergeabilityReason === "approval_required"
  ) {
    add({
      id: "approvals-required",
      kind: "approvals",
      required: true,
      status: "blocked",
      source: "reviews",
      action: "approve",
      count: input.approvals ?? 0,
      expected: requiredApprovals ?? undefined,
    });
  }

  if (input.reviewThreads) {
    const unresolved = input.reviewThreads.filter(
      (thread) => !thread.resolved,
    ).length;
    if (unresolved > 0) {
      const required =
        input.policy?.conversationsMustBeResolved === true ||
        input.mergeabilityReason === "unresolved_conversations";
      add({
        id: "unresolved-conversations",
        kind: "conversations",
        required,
        status: required ? "blocked" : "pending",
        source: "conversations",
        action: "resolve_conversations",
        count: unresolved,
      });
    }
  }

  if (input.policy?.mergeQueueRequired && !input.mergeFlowActive) {
    add({
      id: "merge-queue",
      kind: "policy",
      required: true,
      status: "blocked",
      source: "repository",
      action: "enable_auto_merge",
    });
  }
  if (input.policy?.mergeQueueRequired && input.mergeFlowActive) {
    add({
      id: "merge-queue-active",
      kind: "policy",
      required: true,
      status: "pending",
      source: "repository",
      action: "open_forge",
    });
  }

  const genericPolicyIndex = blockers.findIndex(
    (blocker) => blocker.id === "provider-policy",
  );
  if (
    genericPolicyIndex >= 0 &&
    blockers.some(
      (blocker) =>
        blocker.id !== "provider-policy" &&
        blocker.kind !== "mergeability" &&
        blocker.required,
    )
  ) {
    blockers.splice(genericPolicyIndex, 1);
  }

  const pendingChecks = blockers.find(
    (blocker) => blocker.kind === "checks" && blocker.status === "pending",
  );
  const primary =
    pendingChecks ??
    BLOCKER_PRIORITY.flatMap((kind) =>
      blockers.filter((b) => b.kind === kind),
    )[0];
  const requiredBlocker = blockers.some((blocker) => blocker.required);
  const mergeabilityAllowsMerge =
    input.mergeabilityReason === "clean" ||
    (input.mergeabilityReason === "branch_out_of_date" &&
      input.policy?.branchMustBeUpToDate === false);
  const passed: ReadinessPassedCondition[] = [];
  const pass = (condition: ReadinessPassedCondition) => passed.push(condition);
  if (!input.draft && input.mergeabilityReason !== "draft") {
    pass({
      id: "reviewable",
      kind: "reviewable",
      required: true,
      source: "pull_request",
    });
  }
  if (input.mergeabilityReason === "clean") {
    pass({
      id: "mergeable",
      kind: "mergeability",
      required: true,
      source: "pull_request",
    });
  }
  if (input.policy?.available) {
    pass({
      id: "policy-readable",
      kind: "policy",
      required: true,
      source: "repository",
    });
  }
  if (input.checksStatus === "loaded" && input.checks) {
    const requiredChecks = input.checks.filter(
      (check) => check.required === true,
    );
    if (
      expectedChecks.length === 0 &&
      requiredChecks.every(
        (check) => check.state === "success" || check.state === "neutral",
      )
    ) {
      pass({
        id: "checks-passed",
        kind: "checks",
        required:
          input.policy?.checksMustPass === true || requiredChecks.length > 0,
        source: "checks",
        count: requiredChecks.length,
      });
    }
  }
  if (
    input.policy?.requiredApprovals != null &&
    input.policy.requiredApprovals > 0 &&
    (input.approvals ?? 0) >= input.policy.requiredApprovals
  ) {
    pass({
      id: "approvals-passed",
      kind: "approvals",
      required: true,
      source: "reviews",
      count: input.approvals ?? 0,
      expected: input.policy.requiredApprovals,
    });
  }
  if (input.policy?.conversationsMustBeResolved && input.reviewThreads) {
    if (input.reviewThreads.every((thread) => thread.resolved)) {
      pass({
        id: "conversations-passed",
        kind: "conversations",
        required: true,
        source: "conversations",
      });
    }
  }
  // A head that contains the base tip is current whatever else blocks the
  // merge. A forge verdict of conflicts or an outdated branch wins over the
  // count, which may have been read a moment apart from it. Without a count,
  // a clean verdict under a policy that requires an up-to-date branch still
  // proves it current.
  const branchCurrent =
    input.mergeabilityReason !== "conflicts" &&
    input.mergeabilityReason !== "branch_out_of_date" &&
    (input.branchBehindBy != null
      ? input.branchBehindBy === 0
      : input.policy?.branchMustBeUpToDate === true &&
        input.mergeabilityReason === "clean");
  if (branchCurrent) {
    pass({
      id: "branch-current",
      kind: "branch",
      required: input.policy?.branchMustBeUpToDate === true,
      source: "repository",
    });
  }
  return {
    state:
      primary?.kind === "checks" && primary.status === "blocked"
        ? "checks_failing"
        : primary
          ? PRIMARY_STATE[primary.kind]
          : "ready",
    blockers,
    passed,
    mergeAllowed:
      input.canWrite &&
      !requiredBlocker &&
      mergeabilityAllowsMerge &&
      methods.length > 0,
    methods,
    preferredMethod,
  };
}

/**
 * Adds a review request addressed to the current forge account to readiness.
 *
 * The server computes repository readiness before the resolved viewer is compared
 * with the forge's pending reviewer list. The PR panel applies this final,
 * user-specific condition so the header and checklist both explain why its merge
 * controls remain unavailable until the requested review is submitted.
 */
export function blockReadinessForRequestedReview(
  readiness: PullRequestReadiness,
  requested: boolean,
): PullRequestReadiness {
  if (!requested || isTerminalPrState(readiness.state)) {
    return readiness;
  }
  const blocker: ReadinessBlocker = {
    id: "viewer-review-requested",
    kind: "review_requested",
    required: true,
    status: "pending",
    source: "reviews",
    action: "approve",
  };
  return {
    ...readiness,
    state: "review_requested",
    mergeAllowed: false,
    blockers: [
      blocker,
      ...readiness.blockers.filter((item) => item.id !== blocker.id),
    ],
  };
}

export interface GithubRepositoryPolicyInput {
  allow_merge_commit?: boolean;
  allow_squash_merge?: boolean;
  allow_rebase_merge?: boolean;
  allow_auto_merge?: boolean;
  squash_merge_commit_title?: "PR_TITLE" | "COMMIT_OR_PR_TITLE";
  squash_merge_commit_message?: "PR_BODY" | "COMMIT_MESSAGES" | "BLANK";
  merge_commit_title?: "PR_TITLE" | "MERGE_MESSAGE";
  merge_commit_message?: "PR_BODY" | "PR_TITLE" | "BLANK";
}

export interface GithubBranchPolicyInput {
  required_status_checks?: {
    strict?: boolean;
    contexts?: string[];
    checks?: Array<{ context?: string }>;
  } | null;
  required_pull_request_reviews?: {
    required_approving_review_count?: number;
    require_code_owner_reviews?: boolean;
  } | null;
  required_conversation_resolution?: { enabled?: boolean } | null;
  required_linear_history?: { enabled?: boolean } | null;
}

export interface GithubRuleInput {
  type?: string;
  parameters?: {
    merge_method?: "MERGE" | "SQUASH" | "REBASE" | string;
    allowed_merge_methods?: Array<MergeMethod | string>;
    required_approving_review_count?: number;
    require_code_owner_review?: boolean;
    required_review_thread_resolution?: boolean;
    strict_required_status_checks_policy?: boolean;
    required_status_checks?: Array<{ context?: string }>;
  } | null;
}

export function mapGithubMergePolicy(
  repository: GithubRepositoryPolicyInput,
  branch: GithubBranchPolicyInput | null,
  rules: GithubRuleInput[] = [],
): RepositoryMergePolicy {
  const methods: MergeMethod[] = [];
  if (repository.allow_squash_merge) methods.push("squash");
  if (repository.allow_merge_commit) methods.push("merge");
  if (repository.allow_rebase_merge) methods.push("rebase");
  const statusCheckRules = rules.filter(
    (rule) => rule.type === "required_status_checks",
  );
  const ruleContexts = statusCheckRules.flatMap(
    (rule) =>
      rule.parameters?.required_status_checks
        ?.map((check) => check.context)
        .filter((context): context is string => !!context) ?? [],
  );
  const branchContexts = [
    ...(branch?.required_status_checks?.contexts ?? []),
    ...(branch?.required_status_checks?.checks ?? [])
      .map((check) => check.context)
      .filter((context): context is string => !!context),
  ];
  const contexts = [...new Set([...branchContexts, ...ruleContexts])];
  const pullRequestRules = rules.filter((rule) => rule.type === "pull_request");
  const allowedMethodSets = pullRequestRules
    .map((rule) =>
      rule.parameters?.allowed_merge_methods?.filter(
        (method): method is MergeMethod =>
          method === "merge" || method === "squash" || method === "rebase",
      ),
    )
    .filter((allowed): allowed is MergeMethod[] => !!allowed?.length);
  const policyMethods = methods.filter((method) =>
    allowedMethodSets.every((allowed) => allowed.includes(method)),
  );
  const mergeQueue = rules.find((rule) => rule.type === "merge_queue");
  const queueMethod = mergeQueue?.parameters?.merge_method?.toLowerCase() as
    MergeMethod | undefined;
  const queueMethods =
    queueMethod && policyMethods.includes(queueMethod)
      ? [queueMethod]
      : policyMethods;
  const branchApprovals =
    branch?.required_pull_request_reviews?.required_approving_review_count ?? 0;
  const rulesetApprovals = Math.max(
    0,
    ...pullRequestRules.map(
      (rule) => rule.parameters?.required_approving_review_count ?? 0,
    ),
  );
  return {
    provider: "github",
    available: true,
    methods: queueMethods,
    preferredMethod: queueMethods[0] ?? null,
    requiredApprovals: Math.max(branchApprovals, rulesetApprovals),
    codeOwnerReviewRequired:
      (branch?.required_pull_request_reviews?.require_code_owner_reviews ??
        false) ||
      pullRequestRules.some(
        (rule) => rule.parameters?.require_code_owner_review ?? false,
      ),
    conversationsMustBeResolved:
      (branch?.required_conversation_resolution?.enabled ?? false) ||
      pullRequestRules.some(
        (rule) => rule.parameters?.required_review_thread_resolution ?? false,
      ),
    checksMustPass: contexts.length > 0,
    requiredCheckNames: contexts,
    branchMustBeUpToDate:
      (branch?.required_status_checks?.strict ?? false) ||
      statusCheckRules.some(
        (rule) => rule.parameters?.strict_required_status_checks_policy ?? false,
      ),
    linearHistoryRequired:
      branch?.required_linear_history?.enabled ??
      rules.some((rule) => rule.type === "required_linear_history"),
    mergeQueueRequired: !!mergeQueue,
    rulesWaitOnChecks: rules.some(
      (rule) => rule.type === "code_scanning" || rule.type === "workflows",
    ),
    autoMergeAllowed: repository.allow_auto_merge ?? false,
    commitMessages: {
      github: {
        squashTitle: repository.squash_merge_commit_title ?? "COMMIT_OR_PR_TITLE",
        squashMessage: repository.squash_merge_commit_message ?? "COMMIT_MESSAGES",
        mergeTitle: repository.merge_commit_title ?? "MERGE_MESSAGE",
        mergeMessage: repository.merge_commit_message ?? "PR_TITLE",
      },
      gitlab: null,
    },
  };
}

export interface GitlabProjectPolicyInput {
  merge_method?: "merge" | "rebase_merge" | "ff" | string;
  squash_option?: "never" | "always" | "default_on" | "default_off" | string;
  only_allow_merge_if_pipeline_succeeds?: boolean;
  only_allow_merge_if_all_discussions_are_resolved?: boolean;
  approvals_before_merge?: number;
  merge_trains_enabled?: boolean;
  merge_train_enforcement?:
    | "allow_bypass"
    | "enforce_for_all_users"
    | "enforce_with_owner_override"
    | string;
  squash_commit_template?: string | null;
  merge_commit_template?: string | null;
}

export function mapGitlabMergePolicy(
  project: GitlabProjectPolicyInput,
): RepositoryMergePolicy {
  const squash = project.squash_option;
  const methods: MergeMethod[] =
    squash === "always"
      ? ["squash"]
      : squash === "never"
        ? ["merge"]
        : squash === "default_on"
          ? ["squash", "merge"]
          : ["merge", "squash"];
  const mergeTrainRequired =
    project.merge_trains_enabled === true &&
    (project.merge_train_enforcement === "enforce_for_all_users" ||
      project.merge_train_enforcement === "enforce_with_owner_override");
  return {
    provider: "gitlab",
    available: true,
    methods,
    preferredMethod: methods[0],
    requiredApprovals: project.approvals_before_merge ?? null,
    codeOwnerReviewRequired: null,
    conversationsMustBeResolved:
      project.only_allow_merge_if_all_discussions_are_resolved ?? false,
    checksMustPass: project.only_allow_merge_if_pipeline_succeeds ?? false,
    requiredCheckNames: null,
    branchMustBeUpToDate: project.merge_method === "rebase_merge" ? true : null,
    linearHistoryRequired:
      project.merge_method === "ff" || project.merge_method === "rebase_merge",
    // Enabling merge trains exposes the capability but still allows direct
    // merges by default. Only GitLab's enforcement setting makes the train a
    // repository requirement; older instances omit this field and therefore
    // retain their bypass behavior.
    mergeQueueRequired: mergeTrainRequired,
    rulesWaitOnChecks: false,
    autoMergeAllowed: true,
    commitMessages: {
      github: null,
      gitlab: {
        squashTemplate: project.squash_commit_template ?? null,
        mergeTemplate: project.merge_commit_template ?? null,
        mergeCreatesCommit: project.merge_method !== "ff",
      },
    },
  };
}

export function unavailableMergePolicy(
  provider: "github" | "gitlab",
  reason: "forbidden" | "unknown",
): RepositoryMergePolicy {
  return {
    provider,
    available: false,
    methods: [],
    preferredMethod: null,
    requiredApprovals: null,
    codeOwnerReviewRequired: null,
    conversationsMustBeResolved: null,
    checksMustPass: null,
    requiredCheckNames: null,
    branchMustBeUpToDate: null,
    linearHistoryRequired: null,
    mergeQueueRequired: null,
    rulesWaitOnChecks: null,
    autoMergeAllowed: null,
    commitMessages: { github: null, gitlab: null },
    unavailableReason: reason,
  };
}

export function blockerFallbackUrl(
  provider: "github" | "gitlab",
  pullRequestUrl: string,
  blocker: Pick<ReadinessBlocker, "kind">,
): string {
  if (provider === "github") {
    if (blocker.kind === "conversations") return `${pullRequestUrl}/files`;
    if (blocker.kind === "checks") return `${pullRequestUrl}/checks`;
    if (blocker.kind === "conflicts") return `${pullRequestUrl}/conflicts`;
    return pullRequestUrl;
  }
  if (blocker.kind === "conversations") return `${pullRequestUrl}#notes`;
  if (blocker.kind === "checks") return `${pullRequestUrl}/pipelines`;
  if (blocker.kind === "conflicts") return `${pullRequestUrl}/conflicts`;
  if (blocker.kind === "branch")
    return `${pullRequestUrl}#merge-request-widget`;
  return pullRequestUrl;
}
