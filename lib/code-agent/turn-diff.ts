/**
 * What a turn changed, file by file, with the patch to show (MIN-1205).
 *
 * The desktop records the working folder as a git tree when the person sends
 * a message and again when the turn ends, both with a temporary index that
 * leaves the person's own untouched. `git diff <before> <after>` between the
 * two is the turn's work, whichever tool made it, a shell command included.
 * Each file's patch is then saved with the conversation as a `file_diff`
 * event: it reads the same later from any device, once the worktree is gone
 * and after the work is committed. Pure: the shell runs git, these functions
 * read its output.
 */

/** Characters of one file's patch kept with the conversation; a longer one is not saved. */
export const CODE_DIFF_PATCH_MAX_CHARS = 100_000;
/** Changed lines past which a patch is not read: a generated file or a lockfile. */
export const CODE_DIFF_LINES_MAX = 4_000;
/** Patch characters one turn saves in all; the files after that keep their counts only. */
export const CODE_DIFF_TURN_MAX_CHARS = 1_000_000;
/** Files of one turn reported; a turn that rewrites a whole tree keeps the first ones. */
export const CODE_DIFF_FILES_MAX = 200;

export type CodeDiffChange = "added" | "modified" | "deleted";

export interface CodeDiffEntry {
  path: string;
  change: CodeDiffChange;
  /** Unknown for a binary file. */
  additions?: number;
  deletions?: number;
  binary: boolean;
}

/** `git diff --name-status -z --no-renames`: a status letter, then the path, each ended by NUL. */
export function parseNameStatus(output: string): Map<string, CodeDiffChange> {
  const fields = output.split("\0");
  const changes = new Map<string, CodeDiffChange>();
  for (let index = 0; index + 1 < fields.length; index += 2) {
    const status = fields[index].trim();
    const path = fields[index + 1];
    if (!status || !path) continue;
    changes.set(path, status.startsWith("A") ? "added" : status.startsWith("D") ? "deleted" : "modified");
  }
  return changes;
}

/** `git diff --numstat -z --no-renames`: `added<TAB>deleted<TAB>path` ended by NUL; a binary file counts `-`. */
export function parseNumstatZ(output: string): Map<string, { additions?: number; deletions?: number; binary: boolean }> {
  const stats = new Map<string, { additions?: number; deletions?: number; binary: boolean }>();
  for (const record of output.split("\0")) {
    const match = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(record.replace(/^\n/, ""));
    if (!match) continue;
    const binary = match[1] === "-" || match[2] === "-";
    stats.set(match[3], binary ? { binary } : { additions: Number(match[1]), deletions: Number(match[2]), binary });
  }
  return stats;
}

/** The files of a tree diff, in git's order, with their counts. */
export function diffEntries(nameStatus: string, numstat: string): CodeDiffEntry[] {
  const stats = parseNumstatZ(numstat);
  return [...parseNameStatus(nameStatus)].map(([path, change]) => {
    const stat = stats.get(path);
    return {
      path, change, binary: stat?.binary ?? false,
      ...(stat?.additions !== undefined ? { additions: stat.additions } : {}),
      ...(stat?.deletions !== undefined ? { deletions: stat.deletions } : {}),
    };
  });
}

/** Why a file's patch is not saved, or null when it can be read. */
export function patchOmission(entry: CodeDiffEntry, savedChars: number): "binary" | "too_large" | null {
  if (entry.binary) return "binary";
  if ((entry.additions ?? 0) + (entry.deletions ?? 0) > CODE_DIFF_LINES_MAX) return "too_large";
  if (savedChars >= CODE_DIFF_TURN_MAX_CHARS) return "too_large";
  return null;
}

/**
 * The path a CLI reported, as git names it from the working folder: relative,
 * forward slashes, nothing outside the folder (null then).
 */
export function workingPath(cwd: string, reported: string): string | null {
  const folder = cwd.replace(/\\/g, "/").replace(/\/+$/, "");
  let path = reported.replace(/\\/g, "/");
  if (path.startsWith(`${folder}/`)) path = path.slice(folder.length + 1);
  else if (path.startsWith("/") || /^[A-Za-z]:\//.test(path)) return null;
  path = path.replace(/^\.\//, "");
  if (!path || path.split("/").includes("..")) return null;
  return path;
}

/**
 * The files to report for a turn. Alone in its folder, a turn owns every
 * change git sees. When another conversation worked in the same folder at the
 * same time, only the files this turn's CLI said it touched are its own.
 */
export function turnDiffEntries(entries: readonly CodeDiffEntry[], options: {
  shared: boolean;
  reported: ReadonlySet<string>;
}): CodeDiffEntry[] {
  const own = options.shared ? entries.filter((entry) => options.reported.has(entry.path)) : entries;
  return own.slice(0, CODE_DIFF_FILES_MAX);
}
