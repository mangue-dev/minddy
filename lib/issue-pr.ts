import type { PullRequestState } from "@/lib/pull-request-contract";

/**
 * The pull request for a ticket, as the cards and sign read it.
 *
 * It was read on Numo's runs — which made it invisible as soon as
 * no one had launched an agent (human PR, or PR attached to the hand), and as soon
 * that it was CLOSED. It now comes from `pull_requests`, all states
 * confused: “See the pull request” should lead to a closed PR as well as to a
 * other. The chip is silent on `closed` — the only state that calls for nothing
 * more.
 */
export interface IssuePr {
  /** Id minddy — `?pr=` opens the PR whatever its state (the page pins it). */
  prId: string;
  prNumber: number;
  state: PullRequestState;
}

/** One pull request in the list of an issue's properties (MIN-1227). */
export interface LinkedIssuePr extends IssuePr {
  title: string | null;
}

/** Under way: a draft or an open PR, which holds the status of its issue. */
export function isLivePr(pr: Pick<IssuePr, "state">): boolean {
  return pr.state === "draft" || pr.state === "open";
}

/** A PR still alive or delivered: everything but refused. */
export function isPrWorthShowing(pr: IssuePr | null): boolean {
  return !!pr && pr.state !== "closed";
}
