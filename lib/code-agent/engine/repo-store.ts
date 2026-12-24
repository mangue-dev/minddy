import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import type { CodeRepoChoice, CodeRepoState } from "@/lib/code-agent/desktop";
import { writeFileAtomic } from "./atomic-file";
import { isGitFolder } from "./git-state";
import { runTool } from "./tools";
import type { SessionWorktree, WorktreeRecord, WorktreeStore } from "./worktree";

/**
 * The folder of each project on this computer (MIN-1132), in
 * `code-repos.json` under the program's data folder: a git repository, or any
 * other folder (MIN-1291). In the desktop app a
 * path comes from the native folder dialog or from minddy's folder browser,
 * which its owner's other devices show too; on a runner (MIN-1212) from
 * `minddy-runner repo add`, that browser or the clone the runner made itself.
 * The same file keeps the worktrees minddy made and the one each session uses.
 *
 * The desktop app can change servers: it passes `origin`, and a folder linked
 * from one server's pages does not exist for another's (MIN-1275). A runner
 * serves one instance and passes none.
 */

const FILE = "code-repos.json";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RepoFile {
  version: 1;
  /**
   * This installation's id, stored on each session it starts: a session is
   * continued only where it runs. Neither a secret nor an authorization.
   */
  deviceId?: string;
  /** `origin`: the server whose page linked the folder. */
  projects: Record<string, { path: string; origin?: string }>;
  /** Per project, the worktree of each key (`issue:<id>`, `branch:<name>`, `session:<id>`). */
  worktrees?: Record<string, Record<string, WorktreeRecord>>;
  /** The worktree each session started in, so it reopens there. */
  sessions?: Record<string, SessionWorktree>;
}

function plainRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function worktreesOf(value: unknown): Record<string, Record<string, WorktreeRecord>> {
  const result: Record<string, Record<string, WorktreeRecord>> = {};
  for (const [projectId, keys] of Object.entries(plainRecord(value) ?? {})) {
    for (const [key, entry] of Object.entries(plainRecord(keys) ?? {})) {
      const record = plainRecord(entry);
      if (typeof record?.path !== "string" || typeof record.branch !== "string") continue;
      (result[projectId] ??= {})[key] = {
        path: record.path,
        branch: record.branch,
        ...(typeof record.usedAt === "string" ? { usedAt: record.usedAt } : {}),
      };
    }
  }
  return result;
}

function sessionsOf(value: unknown): Record<string, SessionWorktree> {
  const result: Record<string, SessionWorktree> = {};
  for (const [sessionId, entry] of Object.entries(plainRecord(value) ?? {})) {
    const record = plainRecord(entry);
    if (typeof record?.projectId !== "string" || typeof record.key !== "string" || typeof record.branch !== "string") continue;
    result[sessionId] = { projectId: record.projectId, key: record.key, branch: record.branch };
  }
  return result;
}

function read(userData: string): RepoFile {
  try {
    const parsed = JSON.parse(readFileSync(path.join(userData, FILE), "utf8")) as Partial<RepoFile>;
    if (parsed.version === 1 && parsed.projects && typeof parsed.projects === "object") {
      const deviceId = typeof parsed.deviceId === "string" && UUID.test(parsed.deviceId) ? parsed.deviceId : undefined;
      return {
        version: 1,
        ...(deviceId ? { deviceId } : {}),
        projects: parsed.projects,
        worktrees: worktreesOf(parsed.worktrees),
        sessions: sessionsOf(parsed.sessions),
      };
    }
  } catch {
    // Missing or unreadable: no folder is linked.
  }
  return { version: 1, projects: {} };
}

function write(userData: string, file: RepoFile): void {
  writeFileAtomic(path.join(userData, FILE), `${JSON.stringify(file, null, 2)}\n`);
}

/** This installation's id for code agent sessions, created on first use. */
export function codeDeviceId(userData: string): string {
  const file = read(userData);
  if (file.deviceId) return file.deviceId;
  file.deviceId = randomUUID();
  write(userData, file);
  return file.deviceId;
}

function linkedFrom(project: { origin?: string }, origin: string | undefined): boolean {
  return origin === undefined || project.origin === origin;
}

/** The path of the project's folder, or null when none is linked or it was moved away. */
export function codeRepoPath(userData: string, projectId: string, origin?: string): string | null {
  const project = read(userData).projects[projectId];
  const stored = project?.path;
  if (!stored || !linkedFrom(project, origin)) return null;
  try {
    return statSync(stored).isDirectory() ? stored : null;
  } catch {
    return null;
  }
}

/** The top of a drive has no name of its own: its path stands in. */
function describe(folder: string): Required<CodeRepoState> {
  return { folderName: path.basename(folder) || folder, path: folder, git: isGitFolder(folder) };
}

export function codeRepoState(userData: string, projectId: string, origin?: string): CodeRepoState | null {
  const stored = codeRepoPath(userData, projectId, origin);
  return stored ? describe(stored) : null;
}

/** The top of the git repository that holds `folder`, or null. */
export async function gitTopLevel(folder: string): Promise<string | null> {
  const result = await runTool(["git", "rev-parse", "--show-toplevel"], { cwd: folder, timeoutMs: 10_000 });
  const top = result.ok ? result.stdout.trim() : "";
  return top && existsSync(top) ? path.resolve(top) : null;
}

/**
 * Links the folder the person picked to the project. A folder inside a git
 * repository links the repository's top, where the CLI is meant to work; any
 * other folder is linked as it is (MIN-1291). One that is gone links nothing.
 */
export async function linkCodeRepo(userData: string, projectId: string,
  picked: string | null, origin?: string): Promise<CodeRepoChoice> {
  if (!picked) return { status: "cancelled" };
  const folder = path.resolve(picked);
  if (!statSync(folder, { throwIfNoEntry: false })?.isDirectory()) return { status: "cancelled" };
  const linked = await gitTopLevel(folder) ?? folder;
  const file = read(userData);
  file.projects[projectId] = { path: linked, ...(origin ? { origin } : {}) };
  write(userData, file);
  return { status: "chosen", ...describe(linked) };
}

/** The projects with a folder linked on this computer. */
export function codeRepoProjects(userData: string, origin?: string): string[] {
  return Object.entries(read(userData).projects).filter(([, project]) => linkedFrom(project, origin)).map(([id]) => id);
}

/** Folders linked before their server was kept belong to the one selected when the app is updated. */
export function assignCodeRepos(userData: string, origin: string): void {
  const file = read(userData);
  const unassigned = Object.values(file.projects).filter((project) => !project.origin);
  if (unassigned.length === 0) return;
  for (const project of unassigned) project.origin = origin;
  write(userData, file);
}

export function forgetCodeRepo(userData: string, projectId: string, origin?: string): void {
  const file = read(userData);
  if (!file.projects[projectId] || !linkedFrom(file.projects[projectId], origin)) return;
  delete file.projects[projectId];
  write(userData, file);
}

/** The worktrees of this computer, kept in the same file. */
export function codeWorktreeStore(userData: string): WorktreeStore {
  return {
    worktree: (projectId, key) => read(userData).worktrees?.[projectId]?.[key] ?? null,
    setWorktree: (projectId, key, record) => {
      const file = read(userData);
      const current = file.worktrees?.[projectId]?.[key];
      if (record && current?.path === record.path && current.branch === record.branch &&
        current.usedAt === record.usedAt) return;
      if (!record && !current) return;
      const project = { ...file.worktrees?.[projectId] };
      if (record) project[key] = record;
      else delete project[key];
      file.worktrees = { ...file.worktrees, [projectId]: project };
      write(userData, file);
    },
    sessionWorktree: (sessionId) => read(userData).sessions?.[sessionId] ?? null,
    setSessionWorktree: (sessionId, value) => {
      const file = read(userData);
      const current = file.sessions?.[sessionId];
      if (current && current.projectId === value.projectId && current.key === value.key &&
        current.branch === value.branch) return;
      file.sessions = { ...file.sessions, [sessionId]: value };
      write(userData, file);
    },
    projectWorktrees: (projectId) => ({ ...read(userData).worktrees?.[projectId] }),
    sessionsOf: (projectId, key) => Object.entries(read(userData).sessions ?? {})
      .filter(([, value]) => value.projectId === projectId && value.key === key)
      .map(([sessionId]) => sessionId),
  };
}
