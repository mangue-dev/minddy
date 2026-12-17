import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import type { CodeRepoChoice, CodeRepoState } from "@/lib/code-agent/desktop";
import { writeFileAtomic } from "../local-instance-store";
import { runTool } from "../local-toolchain";

/**
 * The repository folder of each project on this computer (MIN-1132), in
 * `code-repos.json` under the app's data folder. A path enters only through
 * the native folder dialog, is checked to be inside a git repository, and
 * never leaves the main process: the page sees the folder's name.
 */

const FILE = "code-repos.json";

interface RepoFile {
  version: 1;
  projects: Record<string, { path: string }>;
}

function read(userData: string): RepoFile {
  try {
    const parsed = JSON.parse(readFileSync(path.join(userData, FILE), "utf8")) as Partial<RepoFile>;
    if (parsed.version === 1 && parsed.projects && typeof parsed.projects === "object") {
      return { version: 1, projects: parsed.projects };
    }
  } catch {
    // Missing or unreadable: no folder is linked.
  }
  return { version: 1, projects: {} };
}

function write(userData: string, file: RepoFile): void {
  writeFileAtomic(path.join(userData, FILE), `${JSON.stringify(file, null, 2)}\n`);
}

/** The project's repository path, or null when none is linked or it was moved away. */
export function codeRepoPath(userData: string, projectId: string): string | null {
  const stored = read(userData).projects[projectId]?.path;
  if (!stored) return null;
  try {
    return statSync(stored).isDirectory() ? stored : null;
  } catch {
    return null;
  }
}

export function codeRepoState(userData: string, projectId: string): CodeRepoState | null {
  const stored = codeRepoPath(userData, projectId);
  return stored ? { folderName: path.basename(stored) } : null;
}

/** The top of the git repository that holds `folder`, or null. */
export async function gitTopLevel(folder: string): Promise<string | null> {
  const result = await runTool(["git", "rev-parse", "--show-toplevel"], { cwd: folder, timeoutMs: 10_000 });
  const top = result.ok ? result.stdout.trim() : "";
  return top && existsSync(top) ? path.resolve(top) : null;
}

/**
 * Links the folder the person picked to the project. A folder inside a
 * repository links the repository's top, where the CLI is meant to work.
 */
export async function linkCodeRepo(userData: string, projectId: string,
  picked: string | null): Promise<CodeRepoChoice> {
  if (!picked) return { status: "cancelled" };
  const top = await gitTopLevel(picked);
  if (!top) return { status: "not_git" };
  const file = read(userData);
  file.projects[projectId] = { path: top };
  write(userData, file);
  return { status: "chosen", folderName: path.basename(top) };
}

export function forgetCodeRepo(userData: string, projectId: string): void {
  const file = read(userData);
  if (!file.projects[projectId]) return;
  delete file.projects[projectId];
  write(userData, file);
}
