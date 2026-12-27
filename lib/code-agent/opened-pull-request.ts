import type { RepoProviderId } from "@/lib/repo-providers";

/**
 * The pull requests an agent opened, read from the commands it ran and what
 * they printed (MIN-1363). `gh pr create` and `glab mr create` print the
 * address of the one they made: the only proof of which conversation opened
 * it when several work in one folder.
 *
 * What a command printed is not to be trusted alone: the server also checks
 * the repository, and when the pull request was opened.
 */

export interface OpenedPullRequest {
  provider: RepoProviderId;
  repoFullName: string;
  number: number;
}

const CREATES =
  /(?<![\w-])(?:gh(?:\.exe)?\s+pr|glab(?:\.exe)?\s+mr)\s+(?:(?:-R|--repo)[ =]\S+\s+)?(?:create|new)(?![\w-])/g;
/** The address of a pull request itself, not of its files or of a comment on it. */
const ADDRESS =
  /https:\/\/(?:(github)\.com\/([\w.-]+\/[\w.-]+)\/pull|(gitlab)\.com\/([\w.-]+(?:\/[\w.-]+)+?)(?:\/-)?\/merge_requests)\/(\d{1,9})(?=$|[\s"'`),.;\]}>])/g;
// eslint-disable-next-line no-control-regex -- terminal colors are escape sequences
const COLORS = /\u001B\[[\d;]*m/g;

/** Whether an output holds the address of a pull request, before anything looks for the command. */
export function namesPullRequest(output: string): boolean {
  return output.search(ADDRESS) !== -1;
}

/**
 * The pull requests `command` created, as many at most as the times it asks
 * for one. An address alone on its line is the tool's own answer and comes
 * before the others. `truncated`: the output was cut, maybe in the middle of
 * a number.
 */
export function openedPullRequests(command: string, output: string, truncated = false): OpenedPullRequest[] {
  const asked = command.match(CREATES)?.length ?? 0;
  if (asked === 0) return [];
  const alone = new Map<string, OpenedPullRequest>();
  const quoted = new Map<string, OpenedPullRequest>();
  const refused = new Set<string>();
  const lines = output.replace(COLORS, "").split(/\r?\n/);
  let previous = "";
  for (const [index, line] of lines.entries()) {
    const text = line.trim();
    if (!text) continue;
    // What `git push` says of a merge request the branch already has.
    if (!text.startsWith("remote:")) {
      for (const match of text.matchAll(ADDRESS)) {
        const address = match[0];
        if (truncated && index === lines.length - 1 && line.endsWith(address)) continue;
        const found: OpenedPullRequest = {
          provider: match[1] ? "github" : "gitlab", repoFullName: match[2] ?? match[4], number: Number(match[5]),
        };
        // `gh` names the one that is in the way on the line after it says so.
        if (/already exists/i.test(text) || /already exists:?$/i.test(previous)) refused.add(address);
        else (text === address ? alone : quoted).set(address, found);
      }
    }
    previous = text;
  }
  return [...new Map([...alone, ...quoted])].filter(([address]) => !refused.has(address))
    .map(([, found]) => found).slice(0, asked);
}
