// A link to a pull or merge request on its forge, and the pull request minddy
// holds for it. Links written in comments, descriptions, documents and Numo
// answers then open the review in the app.

import type { PullRequestState } from "./pull-request-contract";

export interface PullRequestLinkRef {
  provider: "github" | "gitlab";
  repoFullName: string;
  number: number;
}

/** The pull request minddy holds for a link, with its state when it was read. */
export interface LinkedPullRequest {
  id: string;
  state: PullRequestState;
}

export const MAX_PULL_REQUEST_LINKS = 50;

const GITHUB_PATH = /^\/([^/]+\/[^/]+)\/pull\/(\d+)\/?$/;
const GITLAB_PATH = /^\/(.+?)\/-\/merge_requests\/(\d+)\/?$/;

/**
 * The pull request a link designates, or `null`. Only its bare address
 * qualifies: an anchor (a comment) or a sub-page (one commit, a diff line)
 * points at a place the app cannot open.
 */
export function pullRequestLinkRef(href: string | null | undefined): PullRequestLinkRef | null {
  if (!href) return null;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.hash || url.search || url.port) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const provider = host === "github.com" ? "github" : host === "gitlab.com" ? "gitlab" : null;
  if (!provider) return null;
  const match = (provider === "github" ? GITHUB_PATH : GITLAB_PATH).exec(url.pathname);
  const number = match ? Number(match[2]) : 0;
  if (!match || !Number.isSafeInteger(number) || number < 1) return null;
  try {
    return { provider, repoFullName: decodeURIComponent(match[1]), number };
  } catch {
    return null;
  }
}

type Waiting = { href: string; resolve: (pullRequest: LinkedPullRequest | null) => void; reject: (error: unknown) => void };
let waiting: Waiting[] = [];

async function send(batch: Waiting[]): Promise<void> {
  try {
    const response = await fetch("/api/pull-requests/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls: batch.map((entry) => entry.href) }),
    });
    if (!response.ok) throw new Error("Pull request links could not be resolved");
    const { prIds, states } = (await response.json()) as {
      prIds: (string | null)[];
      states: (PullRequestState | null)[];
    };
    batch.forEach((entry, index) => {
      const id = prIds[index];
      const state = states[index];
      entry.resolve(id && state ? { id, state } : null);
    });
  } catch (error) {
    batch.forEach((entry) => entry.reject(error));
  }
}

/** Minddy's pull request for this link. A thread's links share one request. */
export function resolvePullRequestLink(href: string): Promise<LinkedPullRequest | null> {
  return new Promise((resolve, reject) => {
    waiting.push({ href, resolve, reject });
    if (waiting.length > 1) return;
    setTimeout(() => {
      const pending = waiting;
      waiting = [];
      for (let i = 0; i < pending.length; i += MAX_PULL_REQUEST_LINKS) {
        void send(pending.slice(i, i + MAX_PULL_REQUEST_LINKS));
      }
    }, 0);
  });
}
