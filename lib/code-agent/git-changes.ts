/**
 * What a turn changed in the working folder, read with git when the CLI did
 * not report its file changes itself (MIN-1132). Pure: the shell runs
 * `git diff --numstat HEAD` and `git ls-files --others --exclude-standard`,
 * these functions read the output and keep only what moved since the last
 * reading, so a file is not reported again every turn.
 */

export interface GitFileStat {
  path: string;
  change: "added" | "modified" | "deleted";
  additions?: number;
  deletions?: number;
}

/** One line per file: `added<TAB>deleted<TAB>path`; binary files show `-`. */
export function parseNumstat(output: string): GitFileStat[] {
  const stats: GitFileStat[] = [];
  for (const line of output.split("\n")) {
    const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line.trim());
    if (!match) continue;
    const additions = match[1] === "-" ? undefined : Number(match[1]);
    const deletions = match[2] === "-" ? undefined : Number(match[2]);
    // A rename prints `old => new` or `dir/{old => new}`: keep the new path.
    const path = match[3].replace(/\{[^{}]* => ([^{}]*)\}/, "$1").replace(/^.* => /, "").replace(/\/\//g, "/");
    stats.push({ path, change: "modified", additions, deletions });
  }
  return stats;
}

export function parseUntracked(output: string): GitFileStat[] {
  return output.split("\n").map((line) => line.trim()).filter(Boolean)
    .map((path) => ({ path, change: "added" as const }));
}

/** A stable key for a file's state, to tell a new change from one already reported. */
function stateKey(stat: GitFileStat): string {
  return `${stat.change}:${stat.additions ?? "?"}:${stat.deletions ?? "?"}`;
}

/**
 * The files whose state differs from `previous`, and the new snapshot. A file
 * reported before and now clean (committed or reverted) is not reported.
 */
export function changedSince(previous: ReadonlyMap<string, string>, current: readonly GitFileStat[]):
  { changes: GitFileStat[]; snapshot: Map<string, string> } {
  const snapshot = new Map<string, string>();
  const changes: GitFileStat[] = [];
  for (const stat of current) {
    const key = stateKey(stat);
    snapshot.set(stat.path, key);
    if (previous.get(stat.path) !== key) changes.push(stat);
  }
  return { changes, snapshot };
}
