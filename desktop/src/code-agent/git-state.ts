import { parseNumstat, parseUntracked, type GitFileStat } from "@/lib/code-agent/git-changes";
import { runTool } from "../local-toolchain";

/**
 * The working folder's git state at the end of a turn (MIN-1132): its
 * current branch, which the CLI may have changed, and its uncommitted files,
 * the fallback when the CLI reported no file change.
 */

const GIT_TIMEOUT_MS = 10_000;

/** Time a worktree's git command gets; a fetch over a slow network is the longest. */
const WORKTREE_GIT_TIMEOUT_MS = 120_000;

/** Runs one git command for the worktrees, without a shell. */
export async function runGit(args: string[], cwd: string): Promise<{ ok: boolean; stdout: string; output: string }> {
  const result = await runTool(["git", ...args], { cwd, timeoutMs: WORKTREE_GIT_TIMEOUT_MS });
  return { ok: result.ok, stdout: result.stdout, output: result.output };
}

export async function currentBranch(cwd: string): Promise<string | null> {
  const result = await runTool(["git", "rev-parse", "--abbrev-ref", "HEAD"], { cwd, timeoutMs: GIT_TIMEOUT_MS });
  const branch = result.ok ? result.stdout.trim() : "";
  // A detached HEAD has no branch to follow.
  return branch && branch !== "HEAD" ? branch : null;
}

export async function uncommittedFiles(cwd: string): Promise<GitFileStat[]> {
  // Git otherwise prints an accented path in quotes, with octal escapes.
  const git = ["git", "-c", "core.quotepath=false"];
  const [diff, untracked] = await Promise.all([
    runTool([...git, "diff", "--numstat", "HEAD"], { cwd, timeoutMs: GIT_TIMEOUT_MS }),
    runTool([...git, "ls-files", "--others", "--exclude-standard"], { cwd, timeoutMs: GIT_TIMEOUT_MS }),
  ]);
  return [
    ...(diff.ok ? parseNumstat(diff.stdout) : []),
    ...(untracked.ok ? parseUntracked(untracked.stdout) : []),
  ];
}
