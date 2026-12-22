// Pure derivation without database or server-only imports, testable in Node/Vitest.

import { isLivePr, type LinkedIssuePr } from "@/lib/issue-pr";
import type { PullRequestState } from "@/lib/pull-request-contract";

/**
 * Builds the issue → pull request map used by the project and global board
 * endpoints. Pull requests come from their own rows, in every state.
 */

/** A pull request attached to an issue, sorted by `updated_at` descending. */
export interface IssuePrRow {
  id: string;
  issue_id: string | null;
  number: number;
  state: string;
  updated_at: string;
}

export interface ScopedIssuePrRow extends IssuePrRow {
  provider: string;
  repo_full_name: string;
  issue: { project_id: string } | { project_id: string }[] | null;
}

export interface ProjectRepoBindingRow {
  project_id: string;
  provider: string;
  repo_full_name: string | null;
}

/**
 * A repository-level PR is visible only when its attached issue belongs to the
 * same project↔repository pair that authorizes the poll. Repository-only RLS is
 * insufficient when two projects link the same forge repository.
 */
export function issuePullRequestsForBindings(
  rows: ScopedIssuePrRow[],
  bindings: ProjectRepoBindingRow[],
): IssuePrRow[] {
  const allowed = new Set(
    bindings.flatMap((binding) =>
      binding.repo_full_name
        ? [`${binding.project_id}\0${binding.provider}\0${binding.repo_full_name}`]
        : [],
    ),
  );
  return rows.filter((row) => {
    const issue = Array.isArray(row.issue) ? row.issue[0] : row.issue;
    return Boolean(
      issue?.project_id &&
      allowed.has(`${issue.project_id}\0${row.provider}\0${row.repo_full_name}`),
    );
  });
}

/** The pull request reference returned to the client. */
export interface IssuePrRef {
  /** Minddy ID used by the `?pr=` deep link regardless of PR state. */
  prId: string;
  prNumber: number;
  state: PullRequestState;
}

/**
 * Every pull request of an issue, live ones first, each group keeping the
 * order of the rows (most recently updated first). `titles` comes from the
 * decoded rows: the RLS read these rows come from never selects it.
 */
export function listIssuePullRequestItems(
  rows: IssuePrRow[],
  titles: ReadonlyMap<string, string | null>,
): LinkedIssuePr[] {
  const items = rows.map((row) => ({
    prId: row.id,
    prNumber: row.number,
    state: prState(row.state),
    title: titles.get(row.id) ?? null,
  }));
  return [
    ...items.filter(isLivePr),
    ...items.filter((item) => !isLivePr(item)),
  ];
}

const LIVE_STATES = new Set(["draft", "open"]);

function prState(raw: string): IssuePrRef["state"] {
  return raw === "draft" || raw === "merged" || raw === "closed" ? raw : "open";
}

/**
 * Every pull request linked to each issue, in any state — what "unlink from
 * all pull requests" has to remove, where the board chip shows only one.
 */
export function issuePullRequestIds(rows: IssuePrRow[]): Record<string, string[]> {
  const linked: Record<string, string[]> = {};
  for (const row of rows) {
    if (!row.issue_id) continue;
    const ids = linked[row.issue_id] ??= [];
    if (!ids.includes(row.id)) ids.push(row.id);
  }
  return linked;
}

/**
 * Selects a live PR over terminal PRs, then keeps the most recently updated row.
 */
export function pickIssuePullRequests(rows: IssuePrRow[]): Record<string, IssuePrRef> {
  const picked: Record<string, IssuePrRef> = {};
  const pickedLive = new Set<string>();
  // Rows are sorted by updated_at descending; only a live PR can replace the first row.
  for (const row of rows) {
    if (!row.issue_id) continue;
    const live = LIVE_STATES.has(row.state);
    if (picked[row.issue_id] && (pickedLive.has(row.issue_id) || !live)) continue;
    picked[row.issue_id] = {
      prId: row.id,
      prNumber: row.number,
      state: prState(row.state),
    };
    if (live) pickedLive.add(row.issue_id);
  }
  return picked;
}
