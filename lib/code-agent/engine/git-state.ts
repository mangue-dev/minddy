import { existsSync } from "node:fs";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { parseNumstat, parseUntracked, type GitFileStat } from "@/lib/code-agent/git-changes";
import { CODE_DIFF_PATCH_MAX_CHARS, diffEntries, patchOmission, type CodeDiffEntry } from "@/lib/code-agent/turn-diff";
import { runTool } from "./tools";

/**
 * The working folder's git state at the end of a turn (MIN-1132): its
 * current branch, which the CLI may have changed, and its uncommitted files,
 * the fallback when the CLI reported no file change.
 *
 * No command looks inside a submodule (MIN-1275): git would run another git
 * there, under that folder's own configuration, which can name programs to
 * run and which an agent can write.
 */

const GIT_TIMEOUT_MS = 10_000;

/** Time a worktree's git command gets; a fetch over a slow network is the longest. */
const WORKTREE_GIT_TIMEOUT_MS = 120_000;

/** Runs one git command for the worktrees, without a shell. */
export async function runGit(args: string[], cwd: string): Promise<{ ok: boolean; stdout: string; output: string }> {
  const result = await runTool(["git", ...args], { cwd, timeoutMs: WORKTREE_GIT_TIMEOUT_MS });
  return { ok: result.ok, stdout: result.stdout, output: result.output };
}

/**
 * Whether a working folder is a git repository or a worktree of one: both
 * hold `.git`. A project's folder may be neither (MIN-1291). Read each time,
 * for the person or the agent may run `git init` there later.
 */
export function isGitFolder(folder: string): boolean {
  return existsSync(path.join(folder, ".git"));
}

/** Where a folder's HEAD is: enough to tell whether a turn committed or pushed on its branch. */
export interface CodeGitHead {
  /** Null on a detached HEAD, which has no branch to follow. */
  branch: string | null;
  /** Null in a repository without a commit yet. */
  commit: string | null;
  /** A remote has this branch at this commit. */
  pushed: boolean;
}

export async function gitHead(cwd: string): Promise<CodeGitHead> {
  const git = async (...args: string[]) => {
    const result = await runTool(["git", ...args], { cwd, timeoutMs: GIT_TIMEOUT_MS });
    return result.ok ? result.stdout.trim() : "";
  };
  const [name, commit, remote] = await Promise.all([
    git("rev-parse", "--abbrev-ref", "HEAD"),
    git("rev-parse", "--verify", "HEAD"),
    // `refs/remotes/origin/feature/x` read as `feature/x`.
    git("for-each-ref", "--points-at", "HEAD", "--format=%(refname:lstrip=3)", "refs/remotes"),
  ]);
  const branch = name && name !== "HEAD" ? name : null;
  return { branch, commit: commit || null, pushed: branch !== null && remote.split("\n").includes(branch) };
}

export async function uncommittedFiles(cwd: string): Promise<GitFileStat[]> {
  // Git otherwise prints an accented path in quotes, with octal escapes.
  const git = ["git", "-c", "core.quotepath=false"];
  const [diff, untracked] = await Promise.all([
    runTool([...git, "diff", "--numstat", "--ignore-submodules=dirty", "HEAD"], { cwd, timeoutMs: GIT_TIMEOUT_MS }),
    runTool([...git, "ls-files", "--others", "--exclude-standard"], { cwd, timeoutMs: GIT_TIMEOUT_MS }),
  ]);
  return [
    ...(diff.ok ? parseNumstat(diff.stdout) : []),
    ...(untracked.ok ? parseUntracked(untracked.stdout) : []),
  ];
}

/** Time a snapshot gets: past it, the turn shows the files the CLI reported, without their diff. */
const SNAPSHOT_TIMEOUT_MS = 30_000;

/**
 * The working folder as a git tree (MIN-1205): what `git add -A` would stage,
 * written into a temporary copy of the index so the person's own staging is
 * left as it is. Ignored files stay out, and a submodule keeps the commit the
 * index has. Null when git cannot read the folder.
 */
export async function snapshotTree(cwd: string): Promise<string | null> {
  const git = (args: string[], env?: Record<string, string>) =>
    runTool(["git", ...args], { cwd, timeoutMs: SNAPSHOT_TIMEOUT_MS, ...(env ? { env } : {}) });
  const located = await git(["rev-parse", "--git-path", "index"]);
  if (!located.ok) return null;
  const folder = await mkdtemp(path.join(os.tmpdir(), "minddy-snapshot-"));
  try {
    const index = path.join(folder, "index");
    // A repository without an index yet starts from an empty one.
    await copyFile(path.resolve(cwd, located.stdout.trim()), index).catch(() => {});
    const env = { GIT_INDEX_FILE: index };
    const staged = await git(["ls-files", "--stage", "-z"], env);
    if (!staged.ok) return null;
    // `git add` has no option to leave a submodule alone: each is named.
    const submodules = staged.stdout.split("\0").filter((entry) => entry.startsWith("160000 "))
      .map((entry) => `:(exclude,literal)${entry.slice(entry.indexOf("\t") + 1)}`);
    if (!(await git(["add", "--all", "--", ".", ...submodules], env)).ok) return null;
    const tree = await git(["write-tree"], env);
    const id = tree.ok ? tree.stdout.trim() : "";
    return /^[0-9a-f]{40,64}$/.test(id) ? id : null;
  } finally {
    await rm(folder, { recursive: true, force: true }).catch(() => {});
  }
}

export interface CodeTreeDiffFile extends CodeDiffEntry {
  patch?: string;
  omitted?: "binary" | "too_large";
}

/**
 * The files that differ between two trees of the working folder, paths
 * relative to it, with each file's patch when it is text and not too long.
 */
export async function treeDiff(cwd: string, from: string, to: string,
  keep: (entries: CodeDiffEntry[]) => CodeDiffEntry[] = (entries) => entries): Promise<CodeTreeDiffFile[]> {
  const base = ["git", "-c", "core.quotepath=false", "diff", "--no-renames", "--no-ext-diff", "--no-textconv",
    "--submodule=short", "--relative"];
  const run = (args: string[]) => runTool([...base, ...args], { cwd, timeoutMs: SNAPSHOT_TIMEOUT_MS });
  const [names, counts] = await Promise.all([
    run(["--name-status", "-z", from, to]),
    run(["--numstat", "-z", from, to]),
  ]);
  if (!names.ok || !counts.ok) return [];
  const files: CodeTreeDiffFile[] = [];
  let saved = 0;
  for (const entry of keep(diffEntries(names.stdout, counts.stdout))) {
    const omitted = patchOmission(entry, saved);
    if (omitted) {
      files.push({ ...entry, omitted });
      continue;
    }
    const patch = await run(["--no-color", "--unified=3", from, to, "--", `:(literal)${entry.path}`]);
    const text = patch.ok ? patch.stdout.replace(/\n+$/, "") : "";
    // git could not read it this time: the file keeps its counts, with nothing to unfold.
    if (!text) {
      files.push(entry);
      continue;
    }
    if (text.length > CODE_DIFF_PATCH_MAX_CHARS) {
      files.push({ ...entry, omitted: "too_large" });
      continue;
    }
    saved += text.length;
    files.push({ ...entry, patch: text });
  }
  return files;
}
