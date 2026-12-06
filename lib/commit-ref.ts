import type { RepoProviderId } from "./repo-providers";

/**
 * A commit as a person designates it (MIN-1069): a SHA, full or abbreviated
 * as a forge shows it, or the commit's page on the forge, pasted from the
 * browser. Pure, so the link dialog and the server read it the same way.
 */
export interface CommitRef {
  /** Lowercase hexadecimal, 7 to 64 characters: the forge expands a short one. */
  sha: string;
  /** Forge the URL points to, or null for a bare SHA. */
  provider: RepoProviderId | null;
  /** `owner/name` the URL points to, or null for a bare SHA. */
  repoFullName: string | null;
}

/** Git shows seven characters at least; SHA-256 repositories use 64. */
const SHA = /^[0-9a-f]{7,64}$/i;

const HOST_PROVIDERS: Record<string, RepoProviderId> = {
  "github.com": "github",
  "www.github.com": "github",
  "gitlab.com": "gitlab",
  "www.gitlab.com": "gitlab",
};

/**
 * Reads a commit reference, or null when the text names no commit.
 *
 * Accepted URLs: `github.com/o/r/commit/<sha>`, the same commit seen inside
 * a pull request (`/pull/12/commits/<sha>`), and GitLab's
 * `gitlab.com/group/sub/project/-/commit/<sha>`.
 */
export function parseCommitRef(ref: unknown): CommitRef | null {
  if (typeof ref !== "string") return null;
  const text = ref.trim();
  if (!text) return null;
  if (SHA.test(text)) return { sha: text.toLowerCase(), provider: null, repoFullName: null };
  if (!/^https?:\/\//i.test(text)) return null;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const provider = HOST_PROVIDERS[url.hostname.toLowerCase()];
  if (!provider) return null;
  const segments = url.pathname.split("/").filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  if (provider === "gitlab") {
    // `group/sub/project/-/commit/<sha>`: everything before `-` is the project.
    const dash = segments.indexOf("-");
    if (dash < 2 || segments[dash + 1] !== "commit") return null;
    const sha = segments[dash + 2];
    if (!sha || !SHA.test(sha)) return null;
    return { sha: sha.toLowerCase(), provider, repoFullName: segments.slice(0, dash).join("/") };
  }

  const [owner, repo, kind, ...rest] = segments;
  if (!owner || !repo) return null;
  const sha = kind === "commit"
    ? rest[0]
    : kind === "pull" && rest[1] === "commits" ? rest[2] : undefined;
  if (!sha || !SHA.test(sha)) return null;
  return { sha: sha.toLowerCase(), provider, repoFullName: `${owner}/${repo}` };
}

/** Whether a stored full SHA is the one a reference names, short or full. */
export function commitShaMatches(fullSha: string, refSha: string): boolean {
  return fullSha.toLowerCase().startsWith(refSha.toLowerCase());
}
