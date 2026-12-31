import { randomBytes } from "node:crypto";
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync, symlinkSync, unlinkSync,
} from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import {
  CODE_ACCOUNTS_MAX, hasCodeAccounts, parseCodeAccountId, parseCodeAccountName, type CodeAccountCli,
} from "@/lib/code-agent/accounts";
import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import { record } from "@/lib/code-agent/desktop";
import { writeFileAtomic } from "./atomic-file";
import { carryClaudeSettings } from "./claude-trust";
import { codeEngineHost } from "./host";
import { toolEnvironment } from "./tools";

/**
 * The accounts a person added to a CLI on this machine (MIN-1280), listed in
 * `code-accounts.json` under the program's data folder. Claude Code and Codex
 * keep one sign-in per configuration folder (`CLAUDE_CONFIG_DIR`,
 * `CODEX_HOME`), so each account has a folder, `code-accounts/<cli>-<id>`,
 * where the CLI itself signs in and keeps its credentials. minddy never reads
 * them.
 *
 * Only the sign-in is the account's own. The settings, instructions, skills
 * and saved sessions are links to those of the person's own CLI: the agent
 * works the same whoever pays, and a conversation is found from any account.
 */

/** The CLIs whose accounts are sign-ins. An added agent (`acp`) keeps its command in its folder instead (custom-agents.ts). */
type SignInCli = Exclude<CodeAccountCli, "acp">;

const FILE = "code-accounts.json";
const FOLDER = "code-accounts";

export interface CodeStoredAccount {
  cli: CodeAccountCli;
  id: string;
  name: string;
}

function read(data: string): CodeStoredAccount[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path.join(data, FILE), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    // Never taken for an empty list: the next write would forget every account.
    throw new Error("The list of accounts could not be read.");
  }
  const accounts = record(parsed)?.accounts;
  if (!Array.isArray(accounts)) return [];
  return accounts.flatMap((value) => {
    const entry = record(value);
    const id = parseCodeAccountId(entry?.id);
    const name = parseCodeAccountName(entry?.name);
    const cli = entry?.cli as CodeAgentCli;
    return id && name && hasCodeAccounts(cli) ? [{ cli, id, name }] : [];
  });
}

function write(data: string, accounts: readonly CodeStoredAccount[]): void {
  writeFileAtomic(path.join(data, FILE), `${JSON.stringify({ version: 1, accounts }, null, 2)}\n`);
}

/** The accounts added to a CLI, in the order they were. An unreadable list has none to offer. */
export function listCodeAccounts(data: string, cli: CodeAgentCli): CodeStoredAccount[] {
  try {
    return read(data).filter((account) => account.cli === cli);
  } catch {
    return [];
  }
}

function folderOf(data: string, cli: CodeAccountCli, id: string): string {
  return path.join(data, FOLDER, `${cli}-${id}`);
}

/** Adds an account, not signed in yet. Null when the CLI takes none, the name is no name, or there are too many. */
export function addCodeAccount(data: string, cli: CodeAgentCli, name: string): CodeStoredAccount | null {
  const parsed = parseCodeAccountName(name);
  if (!hasCodeAccounts(cli) || !parsed) return null;
  const accounts = read(data);
  if (accounts.filter((account) => account.cli === cli).length >= CODE_ACCOUNTS_MAX) return null;
  const account = { cli, id: randomBytes(6).toString("hex"), name: parsed };
  mkdirSync(folderOf(data, cli, account.id), { recursive: true, mode: 0o700 });
  write(data, [...accounts, account]);
  return account;
}

/** The folder of an account just added or listed, as it is. */
export function codeAccountPath(data: string, account: Pick<CodeStoredAccount, "cli" | "id">): string {
  return folderOf(data, account.cli, account.id);
}

export function renameCodeAccount(data: string, cli: CodeAgentCli, id: string, name: string): boolean {
  const parsed = parseCodeAccountName(name);
  const accounts = read(data);
  if (!parsed || !accounts.some((account) => account.cli === cli && account.id === id)) return false;
  write(data, accounts.map((account) => (account.cli === cli && account.id === id ? { ...account, name: parsed } : account)));
  return true;
}

/**
 * Forgets an account and deletes its folder, sign-in included. What it shares
 * with the person's own CLI are links: only they go.
 */
export function deleteCodeAccount(data: string, cli: CodeAgentCli, id: string): boolean {
  const accounts = read(data);
  const account = accounts.find((candidate) => candidate.cli === cli && candidate.id === id);
  if (!account) return false;
  // The folder first: one that stays keeps its account listed, to be removed again.
  const folder = folderOf(data, account.cli, account.id);
  if (existsSync(folder)) {
    // Its links before it: a recursive removal may enter a Windows junction and empty the person's own folder.
    for (const name of readdirSync(folder)) {
      const entry = path.join(folder, name);
      if (lstatSync(entry).isSymbolicLink()) unlinkSync(entry);
    }
    rmSync(folder, { recursive: true, force: true });
  }
  write(data, accounts.filter((candidate) => candidate !== account));
  return true;
}

/**
 * What an account takes from the person's own CLI. `made` is created there
 * when missing: the CLI writes in it, so it must be shared from the start.
 */
const SHARED: Readonly<Record<SignInCli, { made: readonly string[]; found: readonly string[] }>> = {
  claude: {
    // `projects` holds the transcripts, by which a conversation resumes from any account.
    made: ["projects", "file-history", "plans", "plugins"],
    found: ["settings.json", "CLAUDE.md", "rules", "skills", "commands", "agents", "output-styles", "workflows", "hooks", "keybindings.json"],
  },
  codex: {
    made: ["sessions", "archived_sessions", "skills"],
    // `.credentials.json` holds the sign-ins to the MCP servers of `config.toml`; the account's own is `auth.json`.
    found: ["config.toml", "AGENTS.md", "AGENTS.override.md", "prompts", "rules", "agents", "plugins", "memories", "hooks", "hooks.json", ".credentials.json"],
  },
};

/** The folder of the person's own CLI. */
export function mainCodeFolder(cli: SignInCli, env: NodeJS.ProcessEnv): string {
  return cli === "claude" ? env.CLAUDE_CONFIG_DIR || path.join(homedir(), ".claude")
    : env.CODEX_HOME || path.join(homedir(), ".codex");
}

/** Claude Code keeps its state beside its default folder, and inside one it is given. */
function claudeStateFile(env: NodeJS.ProcessEnv): string {
  return path.join(env.CLAUDE_CONFIG_DIR || homedir(), ".claude.json");
}

/** Links one entry of the person's folder in the account's. What the account made its own there stays. */
function share(source: string, target: string): void {
  const from = statSync(source, { throwIfNoEntry: false });
  const held = lstatSync(target, { throwIfNoEntry: false });
  if (held?.isSymbolicLink()) {
    if (from && path.resolve(path.dirname(target), readlinkSync(target)) === path.resolve(source)) return;
    unlinkSync(target);
  } else if (held && !(process.platform === "win32" && held.isFile() && from?.isFile())) {
    return;
  }
  if (!from) return;
  try {
    if (held?.isFile()) throw Object.assign(new Error("A copy"), { code: "EPERM" });
    symlinkSync(path.resolve(source), target, from.isDirectory() ? "junction" : "file");
  } catch (error) {
    // Windows links a file for administrators only: it gets a copy, made again on each start.
    if (process.platform !== "win32" || !from.isFile() || (error as NodeJS.ErrnoException).code !== "EPERM") throw error;
    copyFileSync(source, target);
  }
}

/**
 * An account's folder, its links up to date with the person's own CLI, or
 * null when this machine has no such account.
 */
export async function codeAccountFolder(data: string, cli: CodeAgentCli, id: string, env: NodeJS.ProcessEnv): Promise<string | null> {
  if (!hasCodeAccounts(cli) || !listCodeAccounts(data, cli).some((account) => account.id === id)) return null;
  const folder = folderOf(data, cli, id);
  if (cli === "acp") return folder;
  const main = mainCodeFolder(cli, env);
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  for (const name of SHARED[cli].made) mkdirSync(path.join(main, name), { recursive: true, mode: 0o700 });
  for (const name of [...SHARED[cli].made, ...SHARED[cli].found]) share(path.join(main, name), path.join(folder, name));
  if (cli === "claude") await carryClaudeSettings(claudeStateFile(env), path.join(folder, ".claude.json"));
  return folder;
}

/**
 * The folder a CLI runs with for an account of this program: null for the main
 * one, which is the CLI's own. Null as a whole when the account is not here
 * any more: nothing may then run with another one in its place.
 */
export async function openCodeAccount(cli: CodeAgentCli, id: string | null | undefined): Promise<{ folder: string | null } | null> {
  if (!id) return { folder: null };
  const data = codeEngineHost().dataFolder();
  const folder = data ? await codeAccountFolder(data, cli, id, await toolEnvironment()) : null;
  return folder ? { folder } : null;
}

/**
 * Variables that would pay with something else than the account's own sign-in:
 * Claude Code takes an API key, a token or a cloud provider before it.
 */
const OTHER_SIGN_INS: Readonly<Record<SignInCli, readonly string[]>> = {
  claude: [
    "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN", "CLAUDE_CODE_OAUTH_REFRESH_TOKEN",
    "CLAUDE_SECURESTORAGE_CONFIG_DIR", "CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_USE_VERTEX", "CLAUDE_CODE_USE_FOUNDRY",
  ],
  codex: ["CODEX_API_KEY", "CODEX_ACCESS_TOKEN"],
};

/** What a CLI is started with to use an account; undefined removes a variable. Nothing for the main one. */
export function codeAccountEnv(cli: CodeAgentCli, folder: string | null | undefined,
  env: NodeJS.ProcessEnv = process.env): Record<string, string | undefined> {
  if (!folder || !hasCodeAccounts(cli) || cli === "acp") return {};
  const others = Object.fromEntries(OTHER_SIGN_INS[cli].map((name) => [name, undefined]));
  return cli === "claude" ? { ...others, CLAUDE_CONFIG_DIR: folder }
    // Its index of the shared sessions stays one, so each is listed and deleted once.
    : { ...others, CODEX_HOME: folder, CODEX_SQLITE_HOME: env.CODEX_SQLITE_HOME || mainCodeFolder("codex", env) };
}
