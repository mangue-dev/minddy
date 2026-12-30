/**
 * The words of the manual commit link (MIN-1069) for agents: the rule that
 * says when to link a commit and when a pull request, and the refusals. Kept
 * apart from `commit-link.ts` so the tool catalogs import text, not the forge.
 */

export type CommitLinkRefusal =
  /** Neither a SHA nor the URL of a commit page. */
  | "invalid_commit_ref"
  /** The project links no repository: there is no forge to read the commit from. */
  | "no_repository"
  /** The URL points to a repository the project does not link. */
  | "commit_outside_repo"
  /** No linked repository has such a commit. */
  | "commit_not_found"
  /** Several linked repositories have the commit: only a URL names one. */
  | "commit_in_several_repositories"
  /** A pull request linked to the issue carries the commit. */
  | "commit_in_pull_request";

export type CommitUnlinkRefusal =
  | "invalid_commit_ref"
  /** No commit linked to the issue matches the reference. */
  | "commit_not_linked"
  /** The short SHA matches several linked commits. */
  | "commit_ambiguous"
  /** The commit is linked from several repositories: only its URL names one. */
  | "commit_in_several_repositories"
  /** The commit is shown under its pull request: unlink the pull request. */
  | "commit_in_pull_request";

/**
 * When to link a commit and when a pull request, word for word in the tool
 * descriptions of the MCP and Numo, so an agent never links one piece of work
 * twice.
 */
export const COMMIT_OR_PULL_REQUEST_RULE =
  "Work that goes through a pull request (branch, review, merge) is linked as the PULL " +
  "REQUEST: its commits belong to it and are never linked on their own. Work pushed " +
  "straight to a branch without a pull request (often the default branch: solo projects, " +
  "pushing to main) is linked as the COMMIT. A commit that belongs to a pull request " +
  "linked to the issue is refused, and the refusal names that pull request.";

/** The refusals in words an agent acts on, shared by the MCP and Numo. */
export const COMMIT_REFUSAL_MESSAGES: Record<CommitLinkRefusal | CommitUnlinkRefusal, string> = {
  invalid_commit_ref:
    "commit must be a commit SHA (full, or the 7+ characters a forge shows) or the URL of " +
    "the commit's page on the forge.",
  no_repository: "This project has no linked repository.",
  commit_outside_repo:
    "That commit URL points to a repository this project does not link.",
  commit_not_found: "No repository linked to this project has a commit with that SHA.",
  commit_in_several_repositories:
    "Several repositories linked to this project have a commit with that SHA: give the " +
    "commit's URL.",
  commit_in_pull_request:
    "This commit belongs to a pull request linked to the issue: the pull request carries it. " +
    "Link or unlink the pull request instead.",
  commit_not_linked: "No commit with that SHA is linked to this issue.",
  commit_ambiguous:
    "Several commits linked to this issue start with that SHA: give more characters.",
};
