import { readFileSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { writeFileAtomic } from "./atomic-file";

/**
 * Whether a repository's own CLI settings may load (MIN-1275).
 *
 * Claude Code, Codex and OpenCode read settings kept in the repository: hooks
 * and plugins, MCP servers, permissions, the address the model is asked at.
 * They act as soon as the CLI starts, before any approval, and whoever can
 * push a branch can write them.
 *
 * On the person's own computer they load, as in a terminal: the person chose
 * the folder, and the app never asks about it (`terminalRepoTrust`, MIN-1299).
 * A runner works unattended, for people who may not have chosen what it holds:
 * the CLIs start without them (`untrusted` in adapter.ts) until its owner says
 * otherwise for the whole machine (`minddy-runner repo trust on`).
 */

const FILE = "code-trust.json";
const MAX_DEPTH = 8;

/** Files at the top of a repository that are settings by themselves. */
const TOP_FILES = [".mcp.json", "opencode.json", "opencode.jsonc"];
const SETTINGS_FOLDERS = [".claude", ".codex", ".opencode", ".agents"];
/** What the CLIs and minddy write there themselves. */
const WRITTEN_BY_CLIS = new Set([".claude/worktrees", ".opencode/node_modules", ".opencode/.gitignore",
  ".opencode/bun.lock", ".opencode/bun.lockb", ".opencode/package.json", ".opencode/package-lock.json"]);

/**
 * `none`: the repository has no such settings, and the CLI starts without them
 * all the same. A branch checked out during the conversation may bring some,
 * and a CLI loads what appears while it runs.
 */
export type CodeTrust = "trusted" | "none" | "refused";

export interface CodeRepoTrust {
  /** Whether repositories' own settings load on this machine. */
  trusted(): Promise<boolean>;
  /** The same for a conversation that starts, telling a repository whose settings stay out from one that has none. */
  ensure(repository: string, cwd: string): Promise<CodeTrust>;
}

/** The person's own computer: a repository's settings load as they would in a terminal. */
export const terminalRepoTrust: CodeRepoTrust = {
  trusted: async () => true,
  ensure: async () => "trusted",
};

/** A runner: its owner's choice for the whole machine, off at first. */
export function machineRepoTrust(folder: () => string): CodeRepoTrust {
  return {
    trusted: async () => trustsAllCodeRepos(folder()),
    async ensure(repository, cwd) {
      if (trustsAllCodeRepos(folder())) return "trusted";
      for (const place of new Set([repository, cwd])) {
        // What cannot be read is said to stay out, for it does.
        if (await holdsSettings(place).catch(() => true)) return "refused";
      }
      return "none";
    },
  };
}

/** Trusts, or stops trusting, the settings of every repository of this machine. */
export function trustAllCodeRepos(folder: string, all: boolean): void {
  writeFileAtomic(path.join(folder, FILE), `${JSON.stringify({ version: 1, all }, null, 2)}\n`);
}

export function trustsAllCodeRepos(folder: string): boolean {
  try {
    const parsed = JSON.parse(readFileSync(path.join(folder, FILE), "utf8")) as { version?: unknown; all?: unknown } | null;
    return parsed?.version === 1 && parsed.all === true;
  } catch {
    // Missing or unreadable: nothing is trusted.
    return false;
  }
}

/** Whether a folder holds settings of its own. It only decides what the conversation says: they stay out either way. */
async function holdsSettings(folder: string): Promise<boolean> {
  const within = async (relative: string, depth: number): Promise<boolean> => {
    if (WRITTEN_BY_CLIS.has(relative)) return false;
    // Links are followed, as the CLIs do.
    const target = await stat(path.join(folder, relative)).catch(absent(null));
    if (!target?.isDirectory()) return target?.isFile() === true && isSettings(relative);
    if (depth > MAX_DEPTH) return true;
    for (const name of await readdir(path.join(folder, relative))) {
      if (await within(`${relative}/${name}`, depth + 1)) return true;
    }
    return false;
  };
  for (const name of [...TOP_FILES, ...SETTINGS_FOLDERS]) {
    if (await within(name, 1)) return true;
  }
  return false;
}

/** In `.claude` and `.agents`, a skill's own scripts only run through the agent, which asks. */
function isSettings(relative: string): boolean {
  return !/^\.(?:claude|agents)\//.test(relative) || /^\.claude\/hooks\//i.test(relative) || /\.(?:jsonc?|md|ya?ml)$/i.test(relative);
}

/** A missing file is `value`; any other failure is one. */
function absent<T>(value: T): (error: NodeJS.ErrnoException) => T {
  return (error) => {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return value;
    throw error;
  };
}
