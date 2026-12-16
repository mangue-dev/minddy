import { structuredPatch } from "diff";
import type { RepoProviderId } from "@/lib/repo-providers";
import type { CheckState } from "@/lib/pr-readiness";
import type { PrTimelineEvent } from "@/lib/pr-timeline";
import type { ReviewThreadState } from "@/lib/pr-review-threads";
import type { ReviewCommentReaction, ReviewReactionContent } from "@/lib/pr-review-reactions";
import type {
  ChecksSummary,
  PullRequestCheck,
  PullRequestComment,
  PullRequestCommit,
  PullRequestFile,
  PullRequestRef,
  PullRequestReviewComment,
  RepoMember,
} from "@/lib/pull-request-contract";
import type { CommitExtras } from "../pr";
import type { Forge } from "../forge";
import { ForgeApiError } from "../forge-error";
import { reviewFallbackPrefix } from "../review-copy";
import { demoSha } from "./fixtures";
import {
  demoBotLogin,
  demoMergeMethods,
  demoWebBase,
  parseDemoCredential,
  type DemoComment,
  type DemoCommit,
  type DemoFile,
  type DemoPull,
  type DemoRepoState,
  type DemoReviewComment,
} from "./model";

/**
 * The demo forge (MIN-1094): the `Forge` surface served from a demo
 * repository's state instead of a forge API. No network call: reads come
 * from the document, gestures change it, and the interface reacts as it does
 * on a real forge. It answers with the same errors a forge gives (404 for an
 * unknown pull request, 405 for an unmergeable one, 422 for a line outside the
 * diff), so the routes take their usual paths.
 *
 * The store is injected: the server one keeps the document in the database
 * (`state.ts`), a test keeps it in memory.
 */

export interface DemoRepoHandle {
  /** Login of the connection's demo account, which owns the repository. */
  accountLogin: string;
  read(): Promise<DemoRepoState>;
  /** Applies `mutate` to a fresh copy and saves it; retried on a concurrent write. */
  update<T>(mutate: (state: DemoRepoState) => T): Promise<T>;
}

export interface DemoStore {
  /** The repository `repoFullName` of the connection the credential names, or a 404. */
  open(opts: { connectionId: string; provider: RepoProviderId; repoFullName: string }): Promise<DemoRepoHandle>;
}

/** How long a rerun check stays pending before it settles. */
export const DEMO_RERUN_SECONDS = 20;

const notFound = () => new ForgeApiError("Not Found", 404);

function displayName(login: string): string {
  if (login.endsWith("[bot]")) return login;
  return login.split(/[-_]/).filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

const account = (login: string) => ({ login, avatar_url: null });

// ── Diffs ───────────────────────────────────────────────────────────────────

interface Hunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: string[];
}

function hunksOf(file: DemoFile): Hunk[] {
  return structuredPatch(file.previousPath ?? file.path, file.path, file.before ?? "", file.after ?? "",
    "", "", { context: 3 }).hunks;
}

function patchText(hunks: Hunk[]): string {
  return hunks.map((hunk) =>
    [`@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`, ...hunk.lines].join("\n"))
    .join("\n");
}

function countLines(hunks: Hunk[]) {
  let additions = 0;
  let deletions = 0;
  for (const hunk of hunks) {
    for (const line of hunk.lines) {
      if (line.startsWith("+")) additions += 1;
      else if (line.startsWith("-")) deletions += 1;
    }
  }
  return { additions, deletions };
}

function toPullRequestFile(file: DemoFile): PullRequestFile {
  const hunks = hunksOf(file);
  const status = file.before === null ? "added"
    : file.after === null ? "removed"
      : file.previousPath ? "renamed" : "modified";
  return {
    filename: file.path,
    status,
    ...countLines(hunks),
    patch: patchText(hunks),
    ...(file.previousPath ? { previous_filename: file.previousPath } : {}),
  };
}

/** The diff line numbers a comment may anchor to, per side. */
function anchorableLines(file: DemoFile): { LEFT: Set<number>; RIGHT: Set<number> } {
  const sides = { LEFT: new Set<number>(), RIGHT: new Set<number>() };
  for (const hunk of hunksOf(file)) {
    let oldLine = hunk.oldStart;
    let newLine = hunk.newStart;
    for (const line of hunk.lines) {
      if (line.startsWith("-")) sides.LEFT.add(oldLine++);
      else if (line.startsWith("+")) sides.RIGHT.add(newLine++);
      else if (!line.startsWith("\\")) {
        sides.LEFT.add(oldLine++);
        sides.RIGHT.add(newLine++);
      }
    }
  }
  return sides;
}

/** GitHub's `diff_hunk`: the hunk from its header down to the commented line. */
function diffHunkFor(file: DemoFile, line: number, side: "LEFT" | "RIGHT"): string {
  for (const hunk of hunksOf(file)) {
    let oldLine = hunk.oldStart;
    let newLine = hunk.newStart;
    const kept = [`@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`];
    for (const text of hunk.lines) {
      kept.push(text);
      const isOld = !text.startsWith("+");
      const isNew = !text.startsWith("-");
      if ((side === "LEFT" && isOld && oldLine === line) || (side === "RIGHT" && isNew && newLine === line)) {
        return kept.join("\n");
      }
      if (isOld) oldLine += 1;
      if (isNew) newLine += 1;
    }
  }
  return "";
}

// ── Pull request state ──────────────────────────────────────────────────────

function pullOf(state: DemoRepoState, number: number): DemoPull {
  const pull = state.pulls.find((candidate) => candidate.number === number);
  if (!pull) throw notFound();
  return pull;
}

/** A rerun check settles once its delay has passed, as a CI run would. */
function settleChecks(pull: DemoPull, now: number): void {
  for (const check of pull.checks) {
    if (check.state === "pending" && check.settlesAt && Date.parse(check.settlesAt) <= now) {
      check.state = check.rerunOutcome ?? "success";
      check.completedAt = check.settlesAt;
      check.description = check.state === "success" ? "Passed on rerun" : check.description;
      check.settlesAt = null;
      check.rerunOutcome = null;
    }
  }
}

function settle(state: DemoRepoState, now: number): DemoRepoState {
  for (const pull of state.pulls) settleChecks(pull, now);
  return state;
}

/** Each reviewer's latest verdict, as GitHub reduces them. */
function latestVerdicts(pull: DemoPull): Map<string, "approved" | "changes_requested"> {
  const verdicts = new Map<string, "approved" | "changes_requested">();
  for (const review of [...pull.reviews].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))) {
    if (review.state === "approved" || review.state === "changes_requested") verdicts.set(review.author, review.state);
    if (review.state === "dismissed") verdicts.delete(review.author);
  }
  return verdicts;
}

function reviewTally(pull: DemoPull) {
  const verdicts = [...latestVerdicts(pull).values()];
  return {
    approvals: verdicts.filter((verdict) => verdict === "approved").length,
    changesRequested: verdicts.filter((verdict) => verdict === "changes_requested").length,
  };
}

/** The approvals the demo repository requires before a merge. */
const REQUIRED_APPROVALS = 1;
const REQUIRED_CHECKS = ["build", "test"];

function reviewDecision(pull: DemoPull): PullRequestRef["reviewDecision"] {
  const tally = reviewTally(pull);
  if (tally.changesRequested > 0) return "CHANGES_REQUESTED";
  return tally.approvals >= REQUIRED_APPROVALS ? "APPROVED" : "REVIEW_REQUIRED";
}

function mergeability(pull: DemoPull): Pick<PullRequestRef, "mergeable" | "mergeableState" | "mergeabilityReason"> {
  if (pull.state !== "open") return { mergeable: null, mergeableState: null, mergeabilityReason: null };
  if (pull.conflict) return { mergeable: false, mergeableState: "dirty", mergeabilityReason: "conflicts" };
  if (pull.draft) return { mergeable: true, mergeableState: "draft", mergeabilityReason: "draft" };
  if (pull.behind) return { mergeable: true, mergeableState: "behind", mergeabilityReason: "branch_out_of_date" };
  const required = pull.checks.filter((check) => REQUIRED_CHECKS.includes(check.name));
  const blocked = required.some((check) => check.state !== "success") ||
    pull.threads.some((thread) => !thread.resolved) ||
    reviewDecision(pull) !== "APPROVED";
  if (!blocked) return { mergeable: true, mergeableState: "clean", mergeabilityReason: "clean" };
  const decision = reviewDecision(pull);
  return {
    mergeable: true,
    mergeableState: "blocked",
    mergeabilityReason: decision === "CHANGES_REQUESTED" ? "changes_requested"
      : decision === "REVIEW_REQUIRED" ? "approval_required" : "policy",
  };
}

function pullUrl(state: DemoRepoState, number: number): string {
  const base = `${demoWebBase(state.provider)}/${state.repoFullName}`;
  return state.provider === "gitlab" ? `${base}/-/merge_requests/${number}` : `${base}/pull/${number}`;
}

function commitUrl(state: DemoRepoState, sha: string): string {
  const base = `${demoWebBase(state.provider)}/${state.repoFullName}`;
  return state.provider === "gitlab" ? `${base}/-/commit/${sha}` : `${base}/commit/${sha}`;
}

function toRef(state: DemoRepoState, pull: DemoPull): PullRequestRef {
  const gitlab = state.provider === "gitlab";
  return {
    number: pull.number,
    url: pullUrl(state, pull.number),
    state: pull.state === "open" ? "open" : "closed",
    draft: pull.draft,
    merged: pull.state === "merged",
    // GitLab carries the draft flag in the title.
    title: gitlab && pull.draft ? `Draft: ${pull.title}` : pull.title,
    body: pull.body,
    head: pull.head,
    headLabel: `${state.repoFullName.split("/")[0]}:${pull.head}`,
    headFromBaseRepository: true,
    base: pull.base,
    headSha: pull.headSha,
    commitCount: gitlab ? undefined : pull.commits.length,
    user: account(pull.author),
    createdAt: pull.createdAt,
    updatedAt: pull.updatedAt,
    mergedAt: pull.mergedAt,
    mergeCommitShas: pull.mergeCommitSha ? [pull.mergeCommitSha] : undefined,
    nodeId: gitlab ? undefined : `DEMO_PR_${pull.number}`,
    ...mergeability(pull),
    mergeFlowActive: pull.autoMerge,
    reviewDecision: gitlab || pull.state !== "open" ? null : reviewDecision(pull),
    requestedReviewers: pull.requestedReviewers.map(account),
    ...(gitlab
      ? {
          defaultMergeCommitMessage: `Merge branch '${pull.head}' into '${pull.base}'\n\n${pull.title}\n\nSee merge request ${state.repoFullName}!${pull.number}`,
          defaultSquashCommitMessage: pull.title,
        }
      : {}),
  };
}

// ── Commits ─────────────────────────────────────────────────────────────────

function commitFiles(pull: DemoPull, commit: DemoCommit): DemoFile[] {
  return pull.files.filter((file) => commit.paths.includes(file.path));
}

function commitWeight(pull: DemoPull, commit: DemoCommit) {
  return commitFiles(pull, commit).reduce((sum, file) => {
    const lines = countLines(hunksOf(file));
    return { additions: sum.additions + lines.additions, deletions: sum.deletions + lines.deletions };
  }, { additions: 0, deletions: 0 });
}

function toCommit(state: DemoRepoState, pull: DemoPull, commit: DemoCommit): PullRequestCommit {
  const gitlab = state.provider === "gitlab";
  const name = displayName(commit.author);
  return {
    sha: commit.sha,
    message: commit.message,
    // GitLab's commit API names no account.
    author: gitlab ? null : account(commit.author),
    authorName: name,
    authorEmail: `${commit.author}@example.com`,
    authoredAt: commit.authoredAt,
    url: commitUrl(state, commit.sha),
    verified: gitlab ? null : true,
    parentSha: commit.parentSha,
    ...commitWeight(pull, commit),
    authors: [{ login: gitlab ? null : commit.author, name, avatar_url: null }],
  };
}

function findCommit(state: DemoRepoState, sha: string): { pull: DemoPull; commit: DemoCommit } | null {
  if (sha.length < 7) return null;
  for (const pull of state.pulls) {
    const commit = pull.commits.find((candidate) => candidate.sha.startsWith(sha.toLowerCase()));
    if (commit) return { pull, commit };
  }
  return null;
}

/** The content of `path` at `ref`: a branch name, the base, the head or one of the commits. */
function contentAt(state: DemoRepoState, path: string, ref: string): string | null {
  for (const pull of state.pulls) {
    const file = pull.files.find((candidate) => candidate.path === path || candidate.previousPath === path);
    if (!file) continue;
    if (ref === pull.baseSha) return file.previousPath === path || file.path === path ? file.before : null;
    if (ref === pull.headSha || ref === pull.head) return file.path === path ? file.after : null;
    const index = pull.commits.findIndex((commit) => commit.sha === ref);
    if (index >= 0) {
      const changed = pull.commits.slice(0, index + 1).some((commit) => commit.paths.includes(file.path));
      return changed ? (file.path === path ? file.after : null) : file.before;
    }
  }
  // The default branch holds what the open pull requests start from.
  if (ref === state.defaultBranch) {
    for (const pull of state.pulls) {
      const file = pull.files.find((candidate) => (candidate.previousPath ?? candidate.path) === path);
      if (file) return file.before;
    }
  }
  return null;
}

// ── Checks ──────────────────────────────────────────────────────────────────

function aggregateCheckState(states: CheckState[]): CheckState | null {
  if (states.length === 0) return null;
  if (states.includes("pending")) return "pending";
  if (states.includes("failure")) return "failure";
  return "success";
}

function toChecks(state: DemoRepoState, pull: DemoPull, now: number): ChecksSummary {
  const checks: PullRequestCheck[] = pull.checks.map((check) => ({
    name: check.name,
    state: check.state,
    queued: false,
    url: `${pullUrl(state, pull.number)}/checks`,
    appName: check.appName,
    appAvatarUrl: null,
    description: check.description,
    durationMs: check.startedAt
      ? (check.completedAt ? Date.parse(check.completedAt) : now) - Date.parse(check.startedAt)
      : null,
    startedAt: check.startedAt,
    completedAt: check.completedAt,
    required: check.required,
    rerunRef: check.state === "pending" ? null : {
      kind: state.provider === "gitlab" ? "gitlab_pipeline" : "github_check_suite",
      id: check.id,
    },
  }));
  const started = pull.checks.map((check) => check.startedAt).filter((at): at is string => !!at).sort();
  const completed = pull.checks.map((check) => check.completedAt).filter((at): at is string => !!at).sort();
  const settled = checks.every((check) => check.state !== "pending");
  return {
    checks,
    deploymentUrl: pull.deploymentUrl &&
      pull.checks.some((check) => check.appName === "Vercel" && check.state === "success")
      ? pull.deploymentUrl : null,
    state: aggregateCheckState(checks.map((check) => check.state)),
    passing: checks.filter((check) => check.state === "success" || check.state === "neutral").length,
    total: checks.length,
    startedAt: started[0] ?? null,
    completedAt: settled ? completed.at(-1) ?? null : null,
  };
}

/** The required checks run again after the head moves. */
function rerunRequiredChecks(pull: DemoPull, now: number): void {
  for (const check of pull.checks) {
    if (!check.required) continue;
    check.rerunOutcome = check.state === "failure" ? check.rerunOutcome ?? "failure" : "success";
    check.state = "pending";
    check.startedAt = new Date(now).toISOString();
    check.completedAt = null;
    check.settlesAt = new Date(now + DEMO_RERUN_SECONDS * 1000).toISOString();
  }
}

// ── Comments ────────────────────────────────────────────────────────────────

function toConversationComment(state: DemoRepoState, pull: DemoPull, comment: DemoComment): PullRequestComment {
  return {
    id: comment.id,
    body: comment.body,
    user: account(comment.author),
    created_at: comment.createdAt,
    updated_at: comment.updatedAt,
    html_url: `${pullUrl(state, pull.number)}#note_${comment.id}`,
  };
}

function toReviewComment(state: DemoRepoState, pull: DemoPull, comment: DemoReviewComment): PullRequestReviewComment {
  const file = pull.files.find((candidate) => candidate.path === comment.path);
  return {
    id: comment.id,
    body: comment.body,
    path: comment.path,
    line: comment.line,
    original_line: comment.line,
    side: comment.side,
    start_line: comment.startLine,
    original_start_line: comment.startLine,
    start_side: comment.startLine ? comment.side : null,
    in_reply_to_id: comment.inReplyTo,
    review_id: comment.reviewId,
    diff_hunk: state.provider === "gitlab" || !file ? "" : diffHunkFor(file, comment.line, comment.side),
    user: account(comment.author),
    created_at: comment.createdAt,
    html_url: `${pullUrl(state, pull.number)}#discussion_r${comment.id}`,
  };
}

function toReactions(pull: DemoPull, surface: "review" | "conversation", viewer: string | null): ReviewCommentReaction[] {
  return pull.reactions
    .filter((reaction) => reaction.surface === surface && reaction.logins.length > 0)
    .map((reaction) => ({
      commentId: reaction.commentId,
      content: reaction.content,
      count: reaction.logins.length,
      mine: viewer !== null && reaction.logins.includes(viewer),
    }));
}

function toggleReaction(pull: DemoPull, surface: "review" | "conversation", commentId: number,
  content: ReviewReactionContent, on: boolean, login: string): void {
  let reaction = pull.reactions.find((candidate) =>
    candidate.surface === surface && candidate.commentId === commentId && candidate.content === content);
  if (!reaction) {
    if (!on) return;
    reaction = { surface, commentId, content, logins: [] };
    pull.reactions.push(reaction);
  }
  reaction.logins = reaction.logins.filter((existing) => existing !== login);
  if (on) reaction.logins.push(login);
}

// ── The forge ───────────────────────────────────────────────────────────────

export function createDemoForge(
  provider: RepoProviderId,
  store: DemoStore,
  clock: () => number = () => Date.now(),
): Forge {
  async function open(opts: { token: string; repoFullName: string }) {
    const credential = parseDemoCredential(opts.token);
    // Only a demo handle reaches the demo forge: anything else is a routing error.
    if (!credential) throw new ForgeApiError("Bad credentials", 401);
    const handle = await store.open({ connectionId: credential.connectionId, provider, repoFullName: opts.repoFullName });
    // minddy signs as its bot on GitHub; GitLab has none, so it acts as the
    // linking account (MIN-146), as on the real forge.
    const actor = credential.actor ?? demoBotLogin(provider) ?? handle.accountLogin;
    return { handle, actor, viewer: credential.actor };
  }

  async function read(opts: { token: string; repoFullName: string }) {
    const { handle, actor, viewer } = await open(opts);
    return { state: settle(await handle.read(), clock()), actor, viewer };
  }

  /** Changes one pull request and stamps its activity. */
  async function write<T>(
    opts: { token: string; repoFullName: string; number: number },
    mutate: (pull: DemoPull, ctx: { state: DemoRepoState; actor: string; now: number; nowIso: string }) => T,
  ): Promise<T> {
    const { handle, actor } = await open(opts);
    return handle.update((state) => {
      const now = clock();
      settle(state, now);
      const pull = pullOf(state, opts.number);
      const nowIso = new Date(now).toISOString();
      const result = mutate(pull, { state, actor, now, nowIso });
      pull.updatedAt = nowIso;
      if (!state.members.includes(actor)) state.members.push(actor);
      return result;
    });
  }

  const nextId = (state: DemoRepoState) => state.nextId++;
  const event = (state: DemoRepoState, pull: DemoPull, kind: DemoPull["timeline"][number]["kind"],
    actor: string, nowIso: string, extra: Partial<DemoPull["timeline"][number]> = {}) => {
    pull.timeline.push({ id: `event:${nextId(state)}`, kind, actor, createdAt: nowIso, ...extra });
  };
  const requireOpen = (pull: DemoPull) => {
    if (pull.state !== "open") throw new ForgeApiError("Pull request is not open", 422);
  };

  return {
    provider,
    mergeMethods: demoMergeMethods(provider),
    reactionsNeedCommentIds: provider === "gitlab",
    sharesConcurrentReads: false,
    identity: {
      accountTable: provider === "github" ? "git_user_identities" : "git_connections",
      // Every member acts under a demo identity: there is nothing to connect.
      userAuthConfigured: () => true,
      botLogin: () => demoBotLogin(provider),
    },

    async requestPullRequestReviewer(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        if (!state.members.includes(opts.login)) throw new ForgeApiError("Reviewer is not a collaborator", 422);
        if (pull.requestedReviewers.includes(opts.login)) return;
        pull.requestedReviewers.push(opts.login);
        event(state, pull, "review_requested", actor, nowIso, { subject: opts.login });
      });
    },

    async listRepoMembers(opts) {
      const { state } = await read(opts);
      return state.members.map((login): RepoMember => ({
        login,
        avatar_url: null,
        name: provider === "gitlab" ? displayName(login) : null,
      }));
    },

    async listPullRequests(opts) {
      const { state } = await read(opts);
      const pulls = state.pulls
        .filter((pull) => (opts.state === "open" ? pull.state === "open" : true))
        .filter((pull) => !opts.updatedSince || pull.updatedAt >= opts.updatedSince)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((pull) => toRef(state, pull));
      return { pulls, truncated: false };
    },

    async getPullRequest(opts) {
      const { state } = await read(opts);
      return toRef(state, pullOf(state, opts.number));
    },

    async getRepositoryMergePolicy(opts) {
      await read(opts);
      return {
        provider,
        available: true,
        methods: demoMergeMethods(provider),
        preferredMethod: "squash",
        requiredApprovals: REQUIRED_APPROVALS,
        codeOwnerReviewRequired: false,
        conversationsMustBeResolved: true,
        checksMustPass: true,
        requiredCheckNames: REQUIRED_CHECKS,
        branchMustBeUpToDate: true,
        linearHistoryRequired: false,
        mergeQueueRequired: false,
        rulesWaitOnChecks: false,
        autoMergeAllowed: true,
        commitMessages: provider === "gitlab"
          ? { github: null, gitlab: { squashTemplate: null, mergeTemplate: null, mergeCreatesCommit: true } }
          : { github: { squashTitle: "PR_TITLE", squashMessage: "COMMIT_MESSAGES", mergeTitle: "MERGE_MESSAGE", mergeMessage: "PR_TITLE" }, gitlab: null },
      };
    },

    async listPullRequestFiles(opts) {
      const { state } = await read(opts);
      return { files: pullOf(state, opts.number).files.map(toPullRequestFile), truncated: false };
    },

    async listPullRequestCommits(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      return { commits: pull.commits.map((commit) => toCommit(state, pull, commit)), truncated: false };
    },

    async compareCommits(opts) {
      const { state } = await read(opts);
      const pull = state.pulls.find((candidate) => candidate.head === opts.head || candidate.headSha === opts.head);
      if (!pull) return { commits: [], truncated: false };
      const from = pull.commits.findIndex((commit) => commit.sha === opts.base);
      return {
        commits: pull.commits.slice(from + 1).map((commit) => toCommit(state, pull, commit)),
        truncated: false,
      };
    },

    async getBranchHeadSha(opts) {
      const { state } = await read(opts);
      if (opts.branch === state.defaultBranch) {
        const merged = state.pulls.filter((pull) => pull.mergeCommitSha)
          .sort((a, b) => (a.mergedAt ?? "").localeCompare(b.mergedAt ?? ""));
        return merged.at(-1)?.mergeCommitSha ?? demoSha(`${state.provider}:${state.repoFullName}:main`);
      }
      return state.pulls.find((pull) => pull.head === opts.branch && pull.state === "open")?.headSha ?? null;
    },

    async getPullRequestBehindBy(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      // The model knows whether the base moved, not by how many commits: one
      // stands for any. A conflict implies a base that moved past the head.
      return pull.behind || pull.conflict ? 1 : 0;
    },

    async getCommit(opts) {
      const { state } = await read(opts);
      const found = findCommit(state, opts.sha);
      return found ? toCommit(state, found.pull, found.commit) : null;
    },

    async listCommitPullRequestNumbers(opts) {
      const { state } = await read(opts);
      return state.pulls
        .filter((pull) => pull.mergeCommitSha === opts.sha || pull.commits.some((commit) => commit.sha === opts.sha))
        .map((pull) => pull.number);
    },

    async listPullRequestCommitExtras(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      return new Map<string, CommitExtras>(pull.commits.map((commit) => {
        const view = toCommit(state, pull, commit);
        return [commit.sha, {
          additions: view.additions ?? 0,
          deletions: view.deletions ?? 0,
          authors: view.authors ?? [],
        }];
      }));
    },

    async getCommitDiff(opts) {
      const { state } = await read(opts);
      const found = findCommit(state, opts.sha);
      if (!found) throw notFound();
      const files = commitFiles(found.pull, found.commit).map(toPullRequestFile);
      return {
        files,
        additions: files.reduce((sum, file) => sum + file.additions, 0),
        deletions: files.reduce((sum, file) => sum + file.deletions, 0),
        url: commitUrl(state, found.commit.sha),
        parentSha: found.commit.parentSha,
      };
    },

    async getMergeBaseSha(opts) {
      const { state } = await read(opts);
      return pullOf(state, opts.number).baseSha;
    },

    async getFileAtRef(opts) {
      const { state } = await read(opts);
      return contentAt(state, opts.path, opts.ref);
    },

    async findFilesNamed(opts) {
      await read(opts);
      return [];
    },

    async getFileBytesAtRef(opts) {
      const { state } = await read(opts);
      const text = contentAt(state, opts.path, opts.ref);
      if (text === null) return null;
      const bytes = new TextEncoder().encode(text);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    },

    async mergePullRequest(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        requireOpen(pull);
        if (opts.method && !demoMergeMethods(provider).includes(opts.method)) {
          throw new ForgeApiError("Merge method is not allowed on this repository", 405);
        }
        if (pull.draft || pull.conflict) throw new ForgeApiError("Pull Request is not mergeable", 405);
        pull.state = "merged";
        pull.mergedAt = nowIso;
        pull.closedAt = nowIso;
        pull.autoMerge = false;
        pull.mergeCommitSha = demoSha(`${state.repoFullName}:${pull.number}:merge:${nowIso}`);
        event(state, pull, "merged", actor, nowIso, { sha: pull.mergeCommitSha });
      });
    },

    async updatePullRequestBranch(opts) {
      await write(opts, (pull, { state, actor, now, nowIso }) => {
        requireOpen(pull);
        if (pull.conflict) throw new ForgeApiError("merge conflict between base and head", 422);
        const sha = demoSha(`${state.repoFullName}:${pull.number}:update:${nowIso}`);
        pull.commits.push({
          sha,
          message: `Merge branch '${pull.base}' into ${pull.head}`,
          author: actor,
          authoredAt: nowIso,
          parentSha: pull.headSha,
          paths: [],
        });
        pull.headSha = sha;
        pull.behind = false;
        rerunRequiredChecks(pull, now);
      });
    },

    async rerunPullRequestCheck(opts) {
      await write(opts, (pull, { now }) => {
        const check = pull.checks.find((candidate) => candidate.id === opts.ref.id);
        if (!check) throw notFound();
        if (check.state === "pending") throw new ForgeApiError("This check is already running", 422);
        check.rerunOutcome = check.rerunOutcome ?? check.state;
        check.state = "pending";
        check.startedAt = new Date(now).toISOString();
        check.completedAt = null;
        check.settlesAt = new Date(now + DEMO_RERUN_SECONDS * 1000).toISOString();
      });
    },

    async updatePullRequestTitle(opts) {
      const title = opts.title.trim();
      if (!title) throw new ForgeApiError("Title can't be blank", 422);
      return write(opts, (pull, { state, actor, nowIso }) => {
        const previous = pull.title;
        // GitLab's draft marker lives in the title: writing it back toggles the flag.
        const draftPrefix = /^(draft:|\[draft\]|\(draft\))\s*/i;
        pull.title = provider === "gitlab" ? title.replace(draftPrefix, "") : title;
        if (provider === "gitlab") pull.draft = draftPrefix.test(title);
        if (previous !== pull.title) event(state, pull, "renamed", actor, nowIso, { from: previous, to: pull.title });
        return toRef(state, pull);
      });
    },

    async updatePullRequestBody(opts) {
      return write(opts, (pull, { state }) => {
        pull.body = opts.body;
        return toRef(state, pull);
      });
    },

    async enablePullRequestMergeFlow(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        requireOpen(pull);
        if (pull.autoMerge) return;
        pull.autoMerge = true;
        event(state, pull, "auto_merge_enabled", actor, nowIso);
      });
    },

    async disablePullRequestMergeFlow(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        if (!pull.autoMerge) return;
        pull.autoMerge = false;
        event(state, pull, "auto_merge_disabled", actor, nowIso);
      });
    },

    async submitReview(opts) {
      return write(opts, (pull, { state, actor, nowIso }) => {
        requireOpen(pull);
        // A forge refuses a verdict on one's own pull request, and GitLab has
        // no "request changes": the verdict then lands as a comment.
        const ownPullRequest = actor === pull.author;
        const published = opts.verdict === "comment" ? "review"
          : ownPullRequest || (provider === "gitlab" && opts.verdict === "request_changes") ? "comment" : "review";
        if (opts.verdict !== "comment" && published === "review") {
          pull.reviews.push({
            id: nextId(state),
            author: actor,
            state: opts.verdict === "approve" ? "approved" : "changes_requested",
            body: provider === "gitlab" ? "" : opts.body,
            submittedAt: nowIso,
          });
          pull.requestedReviewers = pull.requestedReviewers.filter((login) => login !== actor);
        }
        // A text without a verdict to carry lands in the conversation, on both forges.
        const carriedByReview = published === "review" && opts.verdict !== "comment" && provider === "github";
        const prefix = published === "comment" && opts.verdict !== "comment"
          ? reviewFallbackPrefix(opts.verdict, opts.locale) : "";
        const body = carriedByReview ? "" : `${prefix}\n\n${opts.body}`.trim();
        if (body) pull.comments.push({ id: nextId(state), author: actor, body, createdAt: nowIso, updatedAt: nowIso });
        return { published };
      });
    },

    async listReviews(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      return {
        ...reviewTally(pull),
        // GitLab reports its approval rule with the approvals.
        ...(provider === "gitlab" ? { requiredApprovals: REQUIRED_APPROVALS, changesRequested: 0 } : {}),
      };
    },

    async listChecks(opts) {
      const { state } = await read(opts);
      return toChecks(state, pullOf(state, opts.number), clock());
    },

    async markReadyForReview(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        requireOpen(pull);
        if (!pull.draft) return;
        pull.draft = false;
        event(state, pull, "ready_for_review", actor, nowIso);
      });
    },

    async convertToDraft(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        requireOpen(pull);
        if (pull.draft) return;
        pull.draft = true;
        event(state, pull, "converted_to_draft", actor, nowIso);
      });
    },

    async closePullRequest(opts) {
      await write(opts, (pull, { state, actor, nowIso }) => {
        requireOpen(pull);
        pull.state = "closed";
        pull.closedAt = nowIso;
        pull.autoMerge = false;
        event(state, pull, "closed", actor, nowIso);
      });
    },

    async reopenPullRequest(opts) {
      return write(opts, (pull, { state, actor, nowIso }) => {
        if (pull.state !== "closed") throw new ForgeApiError("Pull request is not closed", 422);
        pull.state = "open";
        pull.closedAt = null;
        event(state, pull, "reopened", actor, nowIso);
        return toRef(state, pull);
      });
    },

    async listPullRequestComments(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      return pull.comments.map((comment) => toConversationComment(state, pull, comment));
    },

    async listTimeline(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      const events: PrTimelineEvent[] = [
        ...pull.commits.map((commit): PrTimelineEvent => ({
          id: `commit:${commit.sha}`,
          kind: "committed",
          actor: { login: displayName(commit.author), avatar_url: null },
          createdAt: commit.authoredAt,
          sha: commit.sha,
          commitCount: 1,
          body: commit.message.split("\n")[0],
          url: commitUrl(state, commit.sha),
        })),
        ...pull.reviews.map((review): PrTimelineEvent => ({
          id: `review:${review.id}`,
          kind: "reviewed",
          actor: account(review.author),
          createdAt: review.submittedAt,
          reviewState: review.state,
          reviewId: review.id,
          body: review.body.trim() || undefined,
          url: `${pullUrl(state, pull.number)}#pullrequestreview-${review.id}`,
        })),
        ...pull.timeline.map((entry): PrTimelineEvent => ({
          id: entry.id,
          kind: entry.kind,
          actor: entry.actor ? account(entry.actor) : null,
          createdAt: entry.createdAt,
          ...(entry.subject ? { subject: entry.subject } : {}),
          ...(entry.from !== undefined ? { from: entry.from } : {}),
          ...(entry.to !== undefined ? { to: entry.to } : {}),
          ...(entry.sha ? { sha: entry.sha } : {}),
        })),
      ];
      return events.sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
    },

    async getPullRequestDeployment(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      const deployed = pull.checks.find((check) => check.appName === "Vercel");
      if (!pull.deploymentUrl || !deployed) return { status: "none", url: null, startedAt: null, durationMs: null };
      if (deployed.state === "pending") {
        return { status: "in_progress", url: pull.deploymentUrl, startedAt: deployed.startedAt, durationMs: null };
      }
      return {
        status: deployed.state === "success" ? "success" : "none",
        url: deployed.state === "success" ? pull.deploymentUrl : null,
        startedAt: null,
        durationMs: deployed.startedAt && deployed.completedAt
          ? Date.parse(deployed.completedAt) - Date.parse(deployed.startedAt) : null,
      };
    },

    async createPullRequestComment(opts) {
      if (!opts.body.trim()) throw new ForgeApiError("Body can't be blank", 422);
      return write(opts, (pull, { state, actor, nowIso }) => {
        const comment = { id: nextId(state), author: actor, body: opts.body, createdAt: nowIso, updatedAt: nowIso };
        pull.comments.push(comment);
        return toConversationComment(state, pull, comment);
      });
    },

    async updatePullRequestComment(opts) {
      if (!opts.body.trim()) throw new ForgeApiError("Body can't be blank", 422);
      return write(opts, (pull, { state, actor, nowIso }) => {
        const comment = pull.comments.find((candidate) => candidate.id === opts.commentId);
        if (!comment) throw notFound();
        if (comment.author !== actor) throw new ForgeApiError("Only the author can edit this comment", 403);
        comment.body = opts.body;
        comment.updatedAt = nowIso;
        return toConversationComment(state, pull, comment);
      });
    },

    // Comments written on a demo pull request stay on it: none is mirrored to a ticket.
    async listCommentMirrors(opts) {
      await read(opts);
      return [];
    },

    async listImageAssets(opts) {
      await read(opts);
      return new Map<string, string>();
    },

    async listPullRequestReviewComments(opts) {
      const { state } = await read(opts);
      const pull = pullOf(state, opts.number);
      return pull.reviewComments.map((comment) => toReviewComment(state, pull, comment));
    },

    async createPullRequestReviewComment(opts) {
      if (!opts.body.trim()) throw new ForgeApiError("Body can't be blank", 422);
      return write(opts, (pull, { state, actor, nowIso }) => {
        const file = pull.files.find((candidate) => candidate.path === opts.path);
        const lines = file ? anchorableLines(file)[opts.side] : null;
        const startLine = provider === "github" ? opts.startLine ?? null : null;
        if (!lines || !lines.has(opts.line) || (startLine !== null && !lines.has(startLine))) {
          throw new ForgeApiError("Line must be part of the diff", 422);
        }
        // On GitHub a single line comment is a review of its own.
        let reviewId: number | null = null;
        if (provider === "github") {
          reviewId = nextId(state);
          pull.reviews.push({ id: reviewId, author: actor, state: "commented", body: "", submittedAt: nowIso });
        }
        const comment: DemoReviewComment = {
          id: nextId(state),
          author: actor,
          body: opts.body,
          path: opts.path,
          line: opts.line,
          side: opts.side,
          startLine,
          inReplyTo: null,
          reviewId,
          createdAt: nowIso,
        };
        pull.reviewComments.push(comment);
        pull.threads.push({ rootId: comment.id, resolved: false, resolvedBy: null });
        return toReviewComment(state, pull, comment);
      });
    },

    async replyToPullRequestReviewComment(opts) {
      if (!opts.body.trim()) throw new ForgeApiError("Body can't be blank", 422);
      return write(opts, (pull, { state, actor, nowIso }) => {
        const target = pull.reviewComments.find((candidate) => candidate.id === opts.commentId);
        if (!target) throw notFound();
        const root = target.inReplyTo
          ? pull.reviewComments.find((candidate) => candidate.id === target.inReplyTo) ?? target
          : target;
        const reply: DemoReviewComment = {
          ...root,
          id: nextId(state),
          author: actor,
          body: opts.body,
          startLine: null,
          inReplyTo: root.id,
          reviewId: null,
          createdAt: nowIso,
        };
        pull.reviewComments.push(reply);
        return toReviewComment(state, pull, reply);
      });
    },

    async listReviewThreads(opts) {
      const { state } = await read(opts);
      return pullOf(state, opts.number).threads.map((thread): ReviewThreadState => ({
        rootCommentId: thread.rootId,
        threadId: `demo-thread-${thread.rootId}`,
        resolved: thread.resolved,
        resolvedBy: thread.resolvedBy,
        outdated: false,
      }));
    },

    async setReviewThreadResolved(opts) {
      await write(opts, (pull, { actor }) => {
        const rootId = Number(opts.threadId.replace(/^demo-thread-/, ""));
        const thread = pull.threads.find((candidate) => candidate.rootId === rootId);
        if (!thread) throw notFound();
        thread.resolved = opts.resolved;
        thread.resolvedBy = opts.resolved ? actor : null;
      });
    },

    async listReviewCommentReactions(opts) {
      const { state, viewer } = await read(opts);
      return toReactions(pullOf(state, opts.number), "review", opts.viewerIsActor ? viewer : null);
    },

    async setReviewCommentReaction(opts) {
      await write(opts, (pull, { actor }) => {
        if (!pull.reviewComments.some((comment) => comment.id === opts.commentId)) throw notFound();
        toggleReaction(pull, "review", opts.commentId, opts.content, opts.on, actor);
      });
    },

    async listConversationReactions(opts) {
      const { state, viewer } = await read(opts);
      return toReactions(pullOf(state, opts.number), "conversation", opts.viewerIsActor ? viewer : null);
    },

    async setConversationReaction(opts) {
      await write(opts, (pull, { actor }) => {
        if (opts.commentId !== 0 && !pull.comments.some((comment) => comment.id === opts.commentId)) throw notFound();
        toggleReaction(pull, "conversation", opts.commentId, opts.content, opts.on, actor);
      });
    },
  };
}
