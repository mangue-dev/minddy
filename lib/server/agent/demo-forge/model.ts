import type { RepoProviderId } from "@/lib/repo-providers";
import type { CheckState, MergeMethod } from "@/lib/pr-readiness";
import type { PrTimelineKind, PrReviewState } from "@/lib/pr-timeline";
import type { ReviewReactionContent } from "@/lib/pr-review-reactions";
import type { DemoTemplateId } from "@/lib/demo-forge-templates";

/**
 * The state of one demo repository (MIN-1094): everything the demo forge
 * serves, as one JSON document. Pure data, no server import, so the fixtures
 * and the engine can be exercised without a database.
 */

export const DEMO_STATE_VERSION = 1;

/** A file of the demo repository, before and after the pull request. */
export interface DemoFile {
  path: string;
  /** Path before a rename. */
  previousPath?: string;
  /** Content on the base branch; null when the pull request adds the file. */
  before: string | null;
  /** Content on the head branch; null when the pull request deletes the file. */
  after: string | null;
}

export interface DemoCommit {
  sha: string;
  message: string;
  author: string;
  authoredAt: string;
  parentSha: string | null;
  /** Paths this commit touches, among the pull request's files. */
  paths: string[];
}

export interface DemoCheck {
  id: number;
  name: string;
  appName: string | null;
  state: CheckState;
  description: string | null;
  startedAt: string | null;
  completedAt: string | null;
  required: boolean;
  /** A rerun in flight: the check settles to `rerunOutcome` once read after `settlesAt`. */
  settlesAt?: string | null;
  rerunOutcome?: CheckState | null;
}

export interface DemoReview {
  id: number;
  author: string;
  state: PrReviewState;
  body: string;
  submittedAt: string;
}

export interface DemoComment {
  id: number;
  author: string;
  body: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface DemoReviewComment {
  id: number;
  author: string;
  body: string;
  path: string;
  line: number;
  side: "LEFT" | "RIGHT";
  startLine: number | null;
  inReplyTo: number | null;
  reviewId: number | null;
  createdAt: string;
}

export interface DemoThread {
  rootId: number;
  resolved: boolean;
  resolvedBy: string | null;
}

export interface DemoReaction {
  /** `conversation` covers the body (id 0) and the conversation comments. */
  surface: "review" | "conversation";
  commentId: number;
  content: ReviewReactionContent;
  logins: string[];
}

export interface DemoTimelineEvent {
  id: string;
  kind: PrTimelineKind;
  actor: string | null;
  createdAt: string;
  reviewState?: PrReviewState;
  reviewId?: number;
  body?: string;
  from?: string;
  to?: string;
  sha?: string;
  subject?: string;
}

export interface DemoPull {
  number: number;
  /** Fixture it was made from. */
  template: DemoTemplateId;
  title: string;
  body: string;
  author: string;
  head: string;
  base: string;
  state: "open" | "closed" | "merged";
  draft: boolean;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  baseSha: string;
  headSha: string;
  mergeCommitSha: string | null;
  /** The head conflicts with the base: the merge and the branch update are refused. */
  conflict: boolean;
  /** The base moved since the head was cut; a branch update fixes it. */
  behind: boolean;
  autoMerge: boolean;
  files: DemoFile[];
  commits: DemoCommit[];
  checks: DemoCheck[];
  reviews: DemoReview[];
  requestedReviewers: string[];
  comments: DemoComment[];
  reviewComments: DemoReviewComment[];
  threads: DemoThread[];
  reactions: DemoReaction[];
  timeline: DemoTimelineEvent[];
  /** A preview deployment, when the fixture has one. */
  deploymentUrl: string | null;
}

export interface DemoRepoState {
  version: typeof DEMO_STATE_VERSION;
  provider: RepoProviderId;
  repoFullName: string;
  defaultBranch: string;
  /** Next pull request number, and next id of a comment, review or check. */
  nextNumber: number;
  nextId: number;
  /** Accounts the forge knows: fixture authors, then the people who acted. */
  members: string[];
  pulls: DemoPull[];
}

export { DEMO_TEMPLATE_IDS, isDemoTemplateId, type DemoTemplateId } from "@/lib/demo-forge-templates";

/** The merge methods the demo repository offers, per forge. */
export function demoMergeMethods(provider: RepoProviderId): MergeMethod[] {
  return provider === "gitlab" ? ["squash", "merge"] : ["squash", "merge", "rebase"];
}

// ── Credentials ─────────────────────────────────────────────────────────────

/**
 * A demo connection has no token. Where a forge call takes one, the demo
 * forge receives this handle instead: it names the connection, and, for a
 * human gesture, the person acting. It grants nothing anywhere else: a real
 * forge would reject it, and the demo forge refuses anything else.
 */
const CREDENTIAL_PREFIX = "demo:";

export interface DemoCredential {
  connectionId: string;
  /** The person acting, or null for minddy itself. */
  actor: string | null;
}

export function demoCredential(connectionId: string, actor: string | null = null): string {
  return actor === null
    ? `${CREDENTIAL_PREFIX}${connectionId}`
    : `${CREDENTIAL_PREFIX}${connectionId}:${Buffer.from(actor, "utf8").toString("base64url")}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseDemoCredential(token: string): DemoCredential | null {
  if (!token.startsWith(CREDENTIAL_PREFIX)) return null;
  const [connectionId, encodedActor, ...rest] = token.slice(CREDENTIAL_PREFIX.length).split(":");
  if (rest.length > 0 || !connectionId || !UUID.test(connectionId)) return null;
  if (encodedActor === undefined) return { connectionId, actor: null };
  const actor = Buffer.from(encodedActor, "base64url").toString("utf8");
  return actor ? { connectionId, actor } : null;
}

// ── Accounts and repositories ───────────────────────────────────────────────

/** The login of a user's demo account: stable, and distinct per user. */
export function demoAccountLogin(userId: string): string {
  return `demo-${userId.replace(/-/g, "").slice(0, 8).toLowerCase()}`;
}

/** The repositories every demo account offers. */
export const DEMO_REPOSITORIES = [
  { name: "storefront", externalRepoId: "demo-storefront" },
  { name: "billing-api", externalRepoId: "demo-billing-api" },
  { name: "design-system", externalRepoId: "demo-design-system" },
] as const;

export const DEMO_DEFAULT_BRANCH = "main";

/** The demo repository a full name addresses, when it is one of the account's. */
export function demoRepositoryFor(login: string, repoFullName: string) {
  const slash = repoFullName.lastIndexOf("/");
  if (slash <= 0 || repoFullName.slice(0, slash) !== login) return null;
  const name = repoFullName.slice(slash + 1);
  return DEMO_REPOSITORIES.find((repo) => repo.name === name) ?? null;
}

/** The login minddy itself signs with on the demo forge, like the GitHub App's bot. */
export function demoBotLogin(provider: RepoProviderId): string | null {
  return provider === "github" ? "minddy[bot]" : null;
}

export function demoWebBase(provider: RepoProviderId): string {
  return provider === "gitlab" ? "https://gitlab.com" : "https://github.com";
}
