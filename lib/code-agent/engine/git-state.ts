import { existsSync } from "node:fs";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { parseNumstat, parseUntracked, type GitFileStat } from "@/lib/code-agent/git-changes";
import { CODE_DIFF_PATCH_MAX_CHARS, diffEntries, patchOmission, type CodeDiffEntry } from "@/lib/code-agent/turn-diff";
import {
  branchCommittedAt, branchesOfReflog, CODE_REMOTE_MAX_CHARS, CODE_REMOTES_MAX, CODE_WORKED_BRANCHES_MAX, parseReflog,
  type CodeTurnClaims,
} from "@/lib/code-agent/worked-branches";
import { parseWorktreeList } from "@/lib/code-agent/worktree-git";
import { parseRepositoryReference } from "@/lib/repository-reference";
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

/** A remote on a host other than github.com and gitlab.com, such as an SSH alias of one of them. */
const OTHER_HOST_REMOTE = /^(?:(?!file:)[a-z][a-z0-9+.-]*:\/\/(?:[^@/\s]+@)?[^/:\s]+(?::\d+)?\/|(?:[^@/\s]+@)?[^/:\s]+:)([\w./-]+)$/i;

/**
 * The repositories the folder's git remotes name (MIN-1337): a project can
 * link several, and only they tell which one a branch belongs to. Never the
 * remote's address, which can hold a password: `github.com/owner/name`, or
 * `owner/name` alone behind a host that is neither forge's.
 */
export async function gitRemotes(cwd: string): Promise<string[]> {
  const listed = await runTool(["git", "remote", "-v"], { cwd, timeoutMs: GIT_TIMEOUT_MS });
  if (!listed.ok) return [];
  const names = listed.stdout.split(/\r?\n/).flatMap((line) => {
    const url = line.split(/\s+/)[1] ?? "";
    const known = parseRepositoryReference(url);
    if (known?.provider) return [`${known.provider}.com/${known.fullName}`];
    const path = OTHER_HOST_REMOTE.exec(url)?.[1].replace(/^\/+|\/+$/g, "").replace(/\.git$/i, "") ?? "";
    return path.includes("/") ? [path] : [];
  });
  return [...new Set(names)].filter((name) => name.length <= CODE_REMOTE_MAX_CHARS).slice(0, CODE_REMOTES_MAX);
}

/** Reflog entries read per ref: far more than one turn writes. */
const REFLOG_MAX = 1_000;

/**
 * The branches written to since a turn started (MIN-1307), latest first: in
 * the folders `claims` accepts, the working one and the repository's other
 * worktrees, then among the branches it accepts by name, whose worktree may be
 * gone already (MIN-1402). Written to means committed on, or pushed after HEAD
 * was on it. A branch checked out in someone else's worktree is theirs, and
 * the repository's default branch is left out: a pull request from it is
 * never the work of one conversation.
 */
export async function workedBranches(cwd: string, since: Date, claims: CodeTurnClaims): Promise<string[]> {
  const git = async (folder: string, ...args: string[]) => {
    const result = await runTool(["git", ...args], { cwd: folder, timeoutMs: GIT_TIMEOUT_MS });
    return result.ok ? result.stdout.trim() : "";
  };
  const start = Math.floor(since.getTime() / 1_000);
  const reflog = async (folder: string, ref: string) => parseReflog(await git(folder,
    "reflog", "show", `--max-count=${REFLOG_MAX}`, "--date=unix", "--format=%gd%x09%gs", ref, "--"))
    .filter((entry) => entry.at >= start);

  const [top, listing, remoteHead, refs] = await Promise.all([
    git(cwd, "rev-parse", "--show-toplevel"),
    git(cwd, "worktree", "list", "--porcelain"),
    git(cwd, "symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"),
    git(cwd, "for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes"),
  ]);
  const defaults = remoteHead ? [remoteHead.replace(/^origin\//, "")] : ["main", "master"];
  const worktrees = parseWorktreeList(listing)
    .filter((entry) => !entry.prunable && (entry.path === top || existsSync(entry.path)));
  const folders = worktrees.filter((entry) => (entry.path === top ? claims.folder : claims.worktree(entry.path)));
  const taken = new Set(worktrees.filter((entry) => entry.path !== top && !folders.includes(entry))
    .map((entry) => entry.branch));
  // `refs/heads/feature/x` and `refs/remotes/origin/feature/x`, by `feature/x`.
  const refsOf = new Map<string, { local?: string; remotes: string[] }>();
  for (const ref of refs.split("\n")) {
    const local = ref.startsWith("refs/heads/");
    const name = ref.split("/").slice(local ? 2 : 3).join("/");
    if (!name || name === "HEAD") continue;
    const known = refsOf.get(name) ?? { remotes: [] };
    if (local) known.local = ref;
    else known.remotes.push(ref);
    refsOf.set(name, known);
  }
  const worked = new Map<string, number>();
  const add = (branch: string, at: number) => worked.set(branch, Math.max(worked.get(branch) ?? 0, at));
  const addPushed = async (branch: string) => {
    for (const ref of refsOf.get(branch)?.remotes ?? []) {
      const pushed = (await reflog(cwd, ref)).find((entry) => entry.message.startsWith("update by push"));
      if (pushed) add(branch, pushed.at);
    }
  };
  await Promise.all(folders.map(async (folder) => {
    const entries = await reflog(folder.path, "HEAD");
    const found = branchesOfReflog(entries, folder.branch);
    // Latest first within a folder; between folders, by the time of their last entry.
    const last = entries[0]?.at ?? 0;
    found.worked.forEach((branch, index) => add(branch, last - index / 1_000));
    await Promise.all(found.visited.slice(0, CODE_WORKED_BRANCHES_MAX).map(addPushed));
  }));
  const named = [...refsOf].filter(([branch]) =>
    !worked.has(branch) && !taken.has(branch) && !defaults.includes(branch) && claims.branch(branch));
  await Promise.all(named.slice(0, CODE_WORKED_BRANCHES_MAX).map(async ([branch, { local }]) => {
    const committed = local ? branchCommittedAt(await reflog(cwd, local)) : null;
    if (committed !== null) add(branch, committed);
    else await addPushed(branch);
  }));
  return [...worked].filter(([branch]) => !defaults.includes(branch))
    .sort((a, b) => b[1] - a[1]).map(([branch]) => branch).slice(0, CODE_WORKED_BRANCHES_MAX);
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
