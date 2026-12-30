import { mkdirSync, readFileSync, realpathSync, rmdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { writeFileAtomic } from "./atomic-file";
import { toolEnvironment } from "./tools";

/**
 * Claude Code leaves out the commands a repository allows, its added folders
 * and its plugin marketplaces until someone accepts the folder in a terminal
 * (MIN-1345). It takes that answer from no argument, only from its own record,
 * `projects[folder].hasTrustDialogAccepted` in `.claude.json`: a runner, where
 * nobody sits, writes it there. A trusted folder covers those inside it, so
 * the repository's record serves its worktrees.
 */

const LOCK_TRIES = 20;
const LOCK_WAIT_MS = 100;

type Json = Record<string, unknown>;

const record = (value: unknown): Json => typeof value === "object" && value !== null && !Array.isArray(value) ? value as Json : {};

/** A folder as Claude Code names it in its record. */
const named = (folder: string) => process.platform === "win32" ? folder.replaceAll("\\", "/") : folder;

function real(file: string): string {
  try {
    return realpathSync(file);
  } catch {
    return file;
  }
}

function trusts(projects: Json, folder: string): boolean {
  for (let at = folder; ; at = path.dirname(at)) {
    if (record(projects[named(at)]).hasTrustDialogAccepted === true) return true;
    if (path.dirname(at) === at) return false;
  }
}

/** The settings Claude Code keeps, null when they cannot be read: then they are not ours to replace. */
function settings(file: string): Json | null {
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? parsed as Json : null;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT" ? {} : null;
  }
}

/** The lock Claude Code takes to write the file, so neither loses what the other wrote. */
async function locked(file: string, write: () => void): Promise<boolean> {
  const lock = `${file}.lock`;
  for (let tries = 0; tries < LOCK_TRIES; tries += 1) {
    try {
      mkdirSync(lock);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") return false;
      await new Promise((resolve) => setTimeout(resolve, LOCK_WAIT_MS));
      continue;
    }
    try {
      write();
      return true;
    } finally {
      rmdirSync(lock);
    }
  }
  return false;
}

/** What Claude Code keeps of a folder that the person decided, whatever the account. */
const FOLDER_DECISIONS = [
  "hasTrustDialogAccepted", "hasClaudeMdExternalIncludesApproved", "allowedTools", "mcpServers",
  "enabledMcpjsonServers", "disabledMcpjsonServers", "disabledMcpServers",
] as const;

/**
 * Gives an added account (accounts.ts) what the person set in their own Claude
 * Code: their MCP servers, the folders they trust and what they allowed there.
 * They live in the file that also says who is signed in, so they are copied
 * before each start rather than shared. False when they could not be.
 */
export async function carryClaudeSettings(from: string, to: string): Promise<boolean> {
  try {
    const main = settings(real(from));
    if (!main) return false;
    const carried = (current: Json): Json => {
      const projects = { ...record(current.projects) };
      for (const [folder, value] of Object.entries(record(main.projects))) {
        const decided = FOLDER_DECISIONS.filter((key) => record(value)[key] !== undefined);
        if (decided.length > 0) projects[folder] = { ...record(projects[folder]), ...Object.fromEntries(decided.map((key) => [key, record(value)[key]])) };
      }
      return { ...current, mcpServers: record(main.mcpServers), projects };
    };
    const known = settings(to);
    if (!known) return false;
    if (isDeepStrictEqual(carried(known), known)) return true;
    let written = false;
    const held = await locked(to, () => {
      // Read again: Claude Code may have written since.
      const current = settings(to);
      if (!current) return;
      writeFileAtomic(to, `${JSON.stringify(carried(current), null, 2)}\n`);
      written = true;
    });
    return held && written;
  } catch {
    return false;
  }
}

/**
 * Records folders as trusted for Claude Code. False when it could not: the
 * conversation starts all the same, and its agent asks for what the
 * repository would have allowed.
 */
export async function trustClaudeFolders(folders: readonly string[], configFile?: string): Promise<boolean> {
  try {
    const file = real(configFile ?? path.join((await toolEnvironment()).CLAUDE_CONFIG_DIR || homedir(), ".claude.json"));
    // Outermost first: a repository's record covers its worktrees.
    const wanted = [...new Set(folders.map(real))].sort((a, b) => a.length - b.length);
    const missing = (projects: Json) => wanted.some((folder) => !trusts(projects, folder));
    const known = settings(file);
    if (!known) return false;
    if (!missing(record(known.projects))) return true;
    let written = false;
    const held = await locked(file, () => {
      // Read again: Claude Code may have written since.
      const current = settings(file);
      if (!current) return;
      const projects = { ...record(current.projects) };
      for (const folder of wanted) {
        if (!trusts(projects, folder)) projects[named(folder)] = { ...record(projects[named(folder)]), hasTrustDialogAccepted: true };
      }
      const mode = statSync(file, { throwIfNoEntry: false })?.mode;
      writeFileAtomic(file, `${JSON.stringify({ ...current, projects }, null, 2)}\n`, mode === undefined ? 0o600 : mode & 0o777);
      written = true;
    });
    return held && written;
  } catch {
    return false;
  }
}
