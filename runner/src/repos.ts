import { existsSync, mkdirSync, realpathSync, rmSync } from "node:fs";
import path from "node:path";

import { shortCode } from "@/lib/app-urls";
import { codeRepoPath, gitTopLevel, linkCodeRepo } from "@/lib/code-agent/engine/repo-store";
import { runTool } from "@/lib/code-agent/engine/tools";
import type { RunnerRepository } from "./api";

/**
 * A project's repository on the runner's machine (MIN-1212): the folder its
 * owner linked with `minddy-runner repo add`, else a clone the runner makes
 * the first time a conversation needs it, in `~/minddy/<project short code>`.
 * The clone uses the machine's own git credentials (an SSH key, `gh`, a
 * credential helper): HTTPS first, then SSH, neither allowed to prompt.
 */

export type RepositoryOutcome =
  | { ok: true; folder: string }
  | { ok: false; reason: "no_repo" | "clone_failed"; message?: string };

export interface RepositoryDeps {
  /** The runner's config folder, where the links are kept. */
  config: string;
  /** Where clones go. */
  repositories: string;
  repository(projectId: string): Promise<RunnerRepository | null>;
  run?: typeof runTool;
}

/** The clone attempts, in order: HTTPS through the machine's credential helper, then SSH with its key. */
export function cloneAttempts(repository: RunnerRepository, target: string): { argv: string[]; env: Record<string, string> }[] {
  return [
    { argv: ["git", "clone", "--", repository.https, target], env: { GIT_TERMINAL_PROMPT: "0" } },
    {
      argv: ["git", "clone", "--", repository.ssh, target],
      env: { GIT_TERMINAL_PROMPT: "0", GIT_SSH_COMMAND: "ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new" },
    },
  ];
}

const inFlight = new Map<string, Promise<RepositoryOutcome>>();

/** The project's repository folder, cloned first when there is none. One clone at a time per project. */
export function ensureRepository(projectId: string, deps: RepositoryDeps): Promise<RepositoryOutcome> {
  const linked = codeRepoPath(deps.config, projectId);
  if (linked) return Promise.resolve({ ok: true, folder: linked });
  const running = inFlight.get(projectId);
  if (running) return running;
  const attempt = clone(projectId, deps).finally(() => inFlight.delete(projectId));
  inFlight.set(projectId, attempt);
  return attempt;
}

function same(a: string, b: string): boolean {
  try {
    return realpathSync(a) === realpathSync(b);
  } catch {
    return false;
  }
}

async function clone(projectId: string, deps: RepositoryDeps): Promise<RepositoryOutcome> {
  const run = deps.run ?? runTool;
  const target = path.join(deps.repositories, shortCode(projectId));
  if (existsSync(target)) {
    // A clone a past run finished, or one its owner made there by hand. Anything else stays untouched.
    const top = await gitTopLevel(target);
    if (top && same(top, target)) {
      const linked = await linkCodeRepo(deps.config, projectId, target);
      if (linked.status === "chosen") return { ok: true, folder: codeRepoPath(deps.config, projectId) ?? target };
    }
    return { ok: false, reason: "clone_failed", message: `${target} already exists and is not this project's clone.` };
  }
  const repository = await deps.repository(projectId);
  if (!repository) return { ok: false, reason: "no_repo" };
  // Closed to the machine's other accounts when the runner makes it; a folder already there keeps its owner's choice.
  mkdirSync(deps.repositories, { recursive: true, mode: 0o700 });
  let message = "";
  for (const { argv, env } of cloneAttempts(repository, target)) {
    const result = await run(argv, { env, timeoutMs: 30 * 60_000 });
    if (result.ok) {
      const linked = await linkCodeRepo(deps.config, projectId, target);
      if (linked.status === "chosen") return { ok: true, folder: codeRepoPath(deps.config, projectId) ?? target };
    }
    message = result.output.trim().split("\n").slice(-6).join("\n");
    // Only what this attempt made goes: the folder did not exist before it.
    rmSync(target, { recursive: true, force: true });
  }
  return { ok: false, reason: "clone_failed", message: message.slice(0, 2_000) };
}

/** The forge and `owner/name` of a git remote on github.com or gitlab.com, in HTTPS or SSH form. */
export function parseRemote(remote: string): { provider: "github" | "gitlab"; fullName: string } | null {
  const trimmed = remote.trim();
  const match = /^(?:https:\/\/(?:[^@/]+@)?|ssh:\/\/git@|git@)(github\.com|gitlab\.com)[:/](.+?)(?:\.git)?\/?$/.exec(trimmed);
  if (!match) return null;
  const fullName = match[2]!;
  if (!/^[\w.-]+(?:\/[\w.-]+)+$/.test(fullName)) return null;
  return { provider: match[1] === "github.com" ? "github" : "gitlab", fullName };
}
