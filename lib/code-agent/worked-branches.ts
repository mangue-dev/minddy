/**
 * The branches a turn wrote to (MIN-1307), so a conversation finds the pull
 * request of each one and not only of the branch its folder ends on.
 *
 * No CLI tells: Claude Code says nothing of branches, Codex the one a thread
 * starts on, and OpenCode the one the folder is on now. git does: the reflog
 * of HEAD, one per worktree, says where each commit was made. The shell runs
 * the commands and these functions read them. Bundled into the desktop shell
 * and the runner: no dependency.
 */

/** Branches one turn reports at most, and one conversation keeps. */
export const CODE_WORKED_BRANCHES_MAX = 50;

/** Repositories a folder's git remotes name, at most, and the length of each. */
export const CODE_REMOTES_MAX = 10;
export const CODE_REMOTE_MAX_CHARS = 300;

export interface HeadReflogEntry {
  /** When it was written, in seconds. */
  at: number;
  message: string;
}

/** Reads `git reflog show --date=unix --format=%gd%x09%gs`, newest first. */
export function parseReflog(output: string): HeadReflogEntry[] {
  return output.split(/\r?\n/).flatMap((line) => {
    const match = /@\{(\d+)\}\t(.*)$/.exec(line);
    return match ? [{ at: Number(match[1]), message: match[2] }] : [];
  });
}

const CHECKOUT = /^checkout: moving from (\S+) to (\S+)$/;
const RENAME = /^Branch: renamed refs\/heads\/(\S+) to refs\/heads\/(\S+)$/;
/** `rebase (finish): returning to refs/heads/x`, or `pull --rebase (finish): …`. */
const REBASE_END = /^(?:rebase|pull\b.*) \((finish|abort)\): returning to refs\/heads\/(\S+)$/;
const REBASE_START = /^(?:rebase|pull\b.*) \(start\): /;
const REBASE_STEP = /^(?:rebase|pull\b.*) \([a-z -]+\): /;
/** What makes a commit. Bringing a branch up to date (`Fast-forward`) makes none. */
const COMMIT = /^(?:commit(?: \([a-z-]+\))?|cherry-pick|revert|am): |^(?:merge|pull)\b.*: Merge made by /;
const COMMIT_ID = /^[0-9a-f]{40,64}$/;

/**
 * The branches a folder's HEAD committed on, latest first, and those it was
 * merely on. `entries` are the reflog's of the turn, newest first, and
 * `branch` the one HEAD is on after them, null when detached. A branch renamed
 * since goes by its new name.
 */
export function branchesOfReflog(entries: readonly HeadReflogEntry[], branch: string | null):
  { worked: string[]; visited: string[] } {
  const worked = new Set<string>();
  const visited = new Set<string>();
  const renamed = new Map<string, string>();
  const named = (name: string) => (COMMIT_ID.test(name) || name === "HEAD" ? null : renamed.get(name) ?? name);
  let current = branch;
  // The branch a rebase moves, while HEAD is detached.
  let rebased: string | null = null;
  const visit = () => { if (current) visited.add(current); };
  visit();
  for (const { message } of entries) {
    const checkout = CHECKOUT.exec(message);
    const rename = RENAME.exec(message);
    const end = REBASE_END.exec(message);
    if (checkout) {
      current = named(checkout[1]);
      visit();
    } else if (rename) {
      renamed.set(rename[1], renamed.get(rename[2]) ?? rename[2]);
      if (current === rename[1]) current = named(rename[1]);
    } else if (end) {
      current = null;
      rebased = end[1] === "finish" ? named(end[2]) : null;
      if (end[1] === "abort") current = named(end[2]);
      if (rebased) visited.add(rebased);
    } else if (REBASE_START.test(message)) {
      if (rebased) current = rebased;
      rebased = null;
    } else if (REBASE_STEP.test(message)) {
      if (rebased) worked.add(rebased);
    } else if (COMMIT.test(message)) {
      const target = rebased ?? current;
      if (target) worked.add(target);
    }
  }
  // One started before the turn, which only finished it.
  if (rebased) worked.add(rebased);
  return { worked: [...worked], visited: [...visited].filter((name) => !worked.has(name)) };
}

/**
 * When a branch last got a commit of its own, from its own reflog
 * (`refs/heads/x`), newest first; null when it got none. That reflog is the
 * repository's: it stays when the worktree the commit was made in is removed.
 */
export function branchCommittedAt(entries: readonly HeadReflogEntry[]): number | null {
  return entries.find(({ message }) => COMMIT.test(message))?.at ?? null;
}

/** What one turn may call its own of what was written in the repository while it ran. */
export interface CodeTurnClaims {
  /** Its working folder: false when another conversation worked there meanwhile. */
  folder: boolean;
  worktree(path: string): boolean;
  branch(name: string): boolean;
}

/** Characters of a turn's commands and edited paths kept to recognize the worktrees it worked in. */
const TRACES_MAX_CHARS = 1_000_000;

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A worktree minddy made, which belongs to the conversations it was made for. */
const MINDDY_WORKTREE = /\/\.minddy\/worktrees\/[^/]+$/;

/**
 * What a turn's tools named, to recognize the other worktrees and the branches
 * its agent worked in: another conversation's, or the person's, are not its own.
 */
export class CodeWorktreeTraces {
  private readonly texts: string[] = [];
  private size = 0;

  /** `made` and `started`: the worktrees and branches the agent made, its own for the whole conversation. */
  constructor(private readonly made: Set<string> = new Set(), private readonly started: Set<string> = new Set()) {}

  /** The traces of the next turn. */
  next(): CodeWorktreeTraces {
    return new CodeWorktreeTraces(this.made, this.started);
  }

  add(...texts: ReadonlyArray<string | undefined>): void {
    for (const text of texts) {
      if (!text || this.size + text.length > TRACES_MAX_CHARS) continue;
      this.texts.push(text.replaceAll("\\", "/"));
      this.size += text.length;
    }
  }

  names(branch: string): boolean {
    // Every branch of the repository may be asked for: most are nowhere in the commands.
    if (!this.texts.some((text) => text.includes(branch))) return false;
    // The branch itself, rather than a path that ends like it.
    return this.match(`(?:^|[\\s"'=:(]|origin/|refs/heads/)${escaped(branch)}(?:$|[\\s"';:&|)])`);
  }

  /** Whether the agent made this branch: `git switch -c`, `git checkout -b` or `git worktree add -b`. */
  private starts(branch: string): boolean {
    if (this.started.has(branch)) return true;
    if (!this.names(branch) ||
      !this.match(`\\b(?:switch|checkout|worktree\\s+add)\\b[^\\n;&|]*\\s(?:-[bBcC]|--(?:force-)?create|--orphan)[\\s=]+["']?${escaped(branch)}(?:$|[\\s"';&|)])`)) {
      return false;
    }
    this.started.add(branch);
    return true;
  }

  /**
   * Whether a branch is this turn's rather than that of one of `others`, the
   * turns that ran meanwhile: its agent made it, or is the only one to name it.
   */
  claimsBranch(branch: string, others: Iterable<CodeWorktreeTraces>): boolean {
    if (this.starts(branch)) return true;
    return this.names(branch) && ![...others].some((other) => other.starts(branch) || other.names(branch));
  }

  /** The same for a worktree. */
  claimsWorktree(folder: string, others: Iterable<CodeWorktreeTraces>): boolean {
    if (!this.holds(folder)) return false;
    return this.made.has(folder) || ![...others].some((other) => other.holds(folder));
  }

  private match(pattern: string): boolean {
    const whole = new RegExp(pattern, "m");
    return this.texts.some((text) => whole.test(text));
  }

  /** Whether the agent made this worktree, or named its folder during the turn. */
  holds(folder: string): boolean {
    if (this.made.has(folder)) return true;
    const path = folder.replaceAll("\\", "/");
    const name = escaped(path.slice(path.lastIndexOf("/") + 1));
    if (this.match(`\\bworktree\\s+add\\b[^\\n]*[\\s/"'=]${name}(?:$|[\\s/"';&|)])`)) {
      this.made.add(folder);
      return true;
    }
    return !MINDDY_WORKTREE.test(path) && this.match(`${escaped(path)}(?:$|[^\\w.-])`);
  }
}
