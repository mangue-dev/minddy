import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import type { CodeRepoChoice, CodeRepoState } from "@/lib/code-agent/desktop";
import { writeFileAtomic } from "./atomic-file";
import { runTool } from "./tools";
import type { SessionWorktree, WorktreeRecord, WorktreeStore } from "./worktree";

/**
 * The repository folder of each project on this computer (MIN-1132), in
 * `code-repos.json` under the program's data folder. In the desktop app a
 * path enters only through the native folder dialog; on a runner (MIN-1212)
 * through `minddy-runner repo add` or the clone the runner made itself.
 * Either way it is checked to be inside a git repository and never leaves
 * the machine: the pages see the folder's name. The same file keeps the
 * worktrees minddy made and the one each session uses.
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
  projects: Record<string, { path: string }>;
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
  return stored ? { folderName: path.basename(stored), path: stored } : null;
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
  return { status: "chosen", folderName: path.basename(top), path: top };
}

/** The projects with a repository folder linked on this computer. */
export function codeRepoProjects(userData: string): string[] {
  return Object.keys(read(userData).projects);
}

export function forgetCodeRepo(userData: string, projectId: string): void {
  const file = read(userData);
  if (!file.projects[projectId]) return;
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
