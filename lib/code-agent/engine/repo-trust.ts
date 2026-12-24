import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { writeFileAtomic } from "./atomic-file";
import { runTool } from "./tools";

/**
 * Whether a repository's own CLI settings may load (MIN-1275).
 *
 * Claude Code, Codex and OpenCode read settings kept in the repository: hooks
 * and plugins, MCP servers, permissions, the address the model is asked at.
 * They act as soon as the CLI starts, before any approval, and whoever can
 * push a branch can write them. A CLI's own terminal asks whether the folder
 * is trusted; driven by a program, it does not. So minddy asks, once for each
 * set of settings, and starts the CLI without them until the person agrees
 * (`untrusted` in adapter.ts). A repository that has none asks nothing, and
 * starts without them too: whatever this file fails to recognize stays out.
 *
 * The answer is kept on this computer, by a digest of those settings, each
 * file whole: a branch that changes them asks again before the next turn, and
 * until then the CLI is kept from loading them (session-manager.ts). The
 * scripts a hook or a skill runs from elsewhere in the repository are not part
 * of it.
 */

const FILE = "code-trust.json";
/** Digests remembered per repository, the latest first: branches come and go. */
const REMEMBERED = 20;
const MAX_FILES = 10_000;
const MAX_FILE_BYTES = 2_000_000;
const MAX_DEPTH = 8;

/** Files at the top of a repository that are settings by themselves. */
const TOP_FILES = [".mcp.json", "opencode.json", "opencode.jsonc"];
const SETTINGS_FOLDERS = [".claude", ".codex", ".opencode", ".agents"];
/** What the CLIs and minddy write there themselves: left out unless the repository holds it. */
const WRITTEN_BY_CLIS = new Set([".claude/worktrees", ".opencode/node_modules", ".opencode/.gitignore",
  ".opencode/bun.lock", ".opencode/bun.lockb", ".opencode/package-lock.json"]);
const LOCAL_SETTINGS = ".claude/settings.local.json";
/** A version from the registry, as opposed to an address to install from. */
const PLAIN_VERSION = /^[\^~]?\d+\.\d+\.\d+[\w.-]*$/;

/**
 * `none`: the repository has no such settings, and the CLI starts without them
 * all the same. A branch checked out during the conversation may bring some,
 * and a CLI loads what appears while it runs.
 */
export type CodeTrust = "trusted" | "none" | "refused";

export interface CodeTrustQuestion {
  /** The repository folder. */
  repository: string;
  /** The settings found, relative to it. */
  files: string[];
}

export interface CodeRepoTrustDeps {
  /** The program's data folder. */
  folder(): string;
  /** Asks the person; null when nobody answered, so the next start asks again. Absent on a machine without a screen. */
  ask?(question: CodeTrustQuestion): Promise<boolean | null>;
}

interface TrustFile {
  version: 1;
  /** Every repository of this machine, chosen by its owner (`minddy-runner repo trust on`). */
  all?: boolean;
  repositories: Record<string, string[]>;
}

interface Settings {
  files: string[];
  /** Null when they could not all be read: nobody can be asked about them, and they stay out. */
  digest: string | null;
}

function readTrust(folder: string): TrustFile {
  try {
    const parsed = JSON.parse(readFileSync(path.join(folder, FILE), "utf8")) as Partial<TrustFile>;
    if (parsed.version === 1 && parsed.repositories && typeof parsed.repositories === "object") {
      return { version: 1, ...(parsed.all === true ? { all: true } : {}),
        repositories: Object.fromEntries(Object.entries(parsed.repositories).filter(([, digests]) => Array.isArray(digests))) };
    }
  } catch {
    // Missing or unreadable: nothing is trusted.
  }
  return { version: 1, repositories: {} };
}

function writeTrust(folder: string, file: TrustFile): void {
  writeFileAtomic(path.join(folder, FILE), `${JSON.stringify(file, null, 2)}\n`);
}

/** Trusts, or stops trusting, the settings of every repository of this machine. */
export function trustAllCodeRepos(folder: string, all: boolean): void {
  writeTrust(folder, { ...readTrust(folder), all });
}

export function trustsAllCodeRepos(folder: string): boolean {
  return readTrust(folder).all === true;
}

export class CodeRepoTrust {
  /** Refused since the program started: asked again the next time it opens. */
  private readonly refused = new Set<string>();
  /** One question at a time, and one for the starts that wait on the same settings. */
  private readonly asking = new Map<string, Promise<boolean>>();
  private last: Promise<unknown> = Promise.resolve();

  constructor(private readonly deps: CodeRepoTrustDeps) {}

  /** Whether the person trusted the settings of a working folder and its repository, without asking. */
  async trusted(repository: string, cwd: string): Promise<boolean> {
    return this.known(real(repository), await repositorySettings([repository, cwd]));
  }

  /** The same, asking the person when they have not answered for these settings. */
  async ensure(repository: string, cwd: string): Promise<CodeTrust> {
    const settings = await repositorySettings([repository, cwd]);
    const folder = real(repository);
    if (this.known(folder, settings)) return "trusted";
    if (settings.digest === null) return "refused";
    if (settings.files.length === 0) return "none";
    return await this.asked(folder, settings.files, settings.digest) ? "trusted" : "refused";
  }

  private async asked(folder: string, files: string[], digest: string): Promise<boolean> {
    const key = `${folder}\0${digest}`;
    if (!this.deps.ask || this.refused.has(key)) return false;
    const pending = this.asking.get(key);
    if (pending) return pending;
    const answer = this.last.then(async () => {
      const trusted = await this.deps.ask!({ repository: folder, files });
      if (trusted === false) this.refused.add(key);
      if (trusted) this.remember(folder, digest);
      return trusted === true;
    }).catch(() => false).finally(() => this.asking.delete(key));
    this.asking.set(key, answer);
    this.last = answer;
    return answer;
  }

  private known(repository: string, settings: Settings): boolean {
    const file = readTrust(this.deps.folder());
    return file.all === true || (settings.files.length > 0 && settings.digest !== null && (file.repositories[repository] ?? []).includes(settings.digest));
  }

  private remember(repository: string, digest: string): void {
    const file = readTrust(this.deps.folder());
    const others = (file.repositories[repository] ?? []).filter((known) => known !== digest);
    file.repositories[repository] = [digest, ...others].slice(0, REMEMBERED);
    writeTrust(this.deps.folder(), file);
  }
}

function real(folder: string): string {
  try {
    return realpathSync(folder);
  } catch {
    return path.resolve(folder);
  }
}

/** The settings files of some folders, and their digest; the same file with the same content counts once. */
async function repositorySettings(folders: readonly string[]): Promise<Settings> {
  const found = new Set<string>();
  const files = new Set<string>();
  let complete = true;
  let read = 0;

  const add = async (folder: string, relative: string) => {
    const content = await settingsContent(folder, relative);
    if (content === null) return;
    files.add(relative);
    found.add(`${relative}\0${createHash("sha256").update(content).digest("hex")}`);
  };
  const walk = async (folder: string, relative: string, depth: number): Promise<void> => {
    if (depth > MAX_DEPTH) throw new Error("Too deep");
    const entries = await readdir(path.join(folder, relative)).catch(absent<string[]>([]));
    for (const name of entries) {
      if (++read > MAX_FILES) throw new Error("Too many files");
      const child = `${relative}/${name}`;
      if (WRITTEN_BY_CLIS.has(child) && await isLocal(folder, child)) continue;
      // Links are followed, as the CLIs do.
      const target = await stat(path.join(folder, child)).catch(absent(null));
      if (target?.isDirectory()) await walk(folder, child, depth + 1);
      else if (target?.isFile() && isSettings(child)) await add(folder, child);
    }
  };

  for (const folder of new Set(folders.map(real))) {
    try {
      for (const file of TOP_FILES) await add(folder, file);
      for (const name of SETTINGS_FOLDERS) await walk(folder, name, 1);
    } catch {
      complete = false;
    }
  }
  return {
    files: [...files].sort(),
    digest: complete ? createHash("sha256").update([...found].sort().join("\n")).digest("hex") : null,
  };
}

/** In `.claude` and `.agents`, a skill's own scripts only run through the agent, which asks. */
function isSettings(relative: string): boolean {
  return !/^\.(?:claude|agents)\//.test(relative) || /^\.claude\/hooks\//i.test(relative) || /\.(?:jsonc?|md|ya?ml)$/i.test(relative);
}

/** What counts in a file; null when it is missing or says nothing. */
async function settingsContent(folder: string, relative: string): Promise<Buffer | string | null> {
  const file = path.join(folder, relative);
  const info = await stat(file).catch(absent(null));
  if (!info?.isFile()) return null;
  if (info.size > MAX_FILE_BYTES) throw new Error("Too large");
  const content = await readFile(file);
  // Text counts whole: its front matter grants permissions, and a command's body runs shell commands.
  if (!relative.endsWith(".json")) return content;
  let parsed: unknown;
  try {
    parsed = JSON.parse(content.toString("utf8"));
  } catch {
    return content;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return content;
  const settings = { ...parsed } as Record<string, unknown>;
  delete settings.$schema;
  // "Don't ask again" in the person's own terminal adds to it: the file counts, without asking again each time.
  if (relative === LOCAL_SETTINGS) {
    if (await isLocal(folder, relative)) delete settings.permissions;
    return JSON.stringify(settings);
  }
  // OpenCode writes this file and this dependency itself.
  if (relative === ".opencode/package.json") {
    const dependencies = { ...(settings.dependencies as Record<string, unknown> | undefined) };
    if (PLAIN_VERSION.test(String(dependencies["@opencode-ai/plugin"]))) delete dependencies["@opencode-ai/plugin"];
    if (Object.keys(dependencies).length) settings.dependencies = dependencies;
    else delete settings.dependencies;
  }
  return Object.keys(settings).length ? JSON.stringify(settings) : null;
}

/**
 * Whether a file or folder is this computer's alone: git says it holds
 * nothing there, however the name is written, and no link leads elsewhere in
 * the repository or into a submodule. Any doubt counts as committed.
 */
async function isLocal(folder: string, relative: string): Promise<boolean> {
  try {
    if (realpathSync.native(path.join(folder, relative)) !== path.join(realpathSync.native(folder), ...relative.split("/"))) return false;
  } catch {
    return false;
  }
  const git = (cwd: string, ...args: string[]) => runTool(["git", ...args], { cwd, timeoutMs: 10_000 });
  const [listed, top, parent] = await Promise.all([
    git(folder, "ls-files", "--", `:(icase)${relative}`),
    git(folder, "rev-parse", "--show-toplevel"),
    git(path.dirname(path.join(folder, relative)), "rev-parse", "--show-toplevel"),
  ]);
  return listed.ok && listed.stdout.trim() === "" && top.ok && parent.ok && top.stdout === parent.stdout;
}

/** A missing file is `value`; any other failure is one. */
function absent<T>(value: T): (error: NodeJS.ErrnoException) => T {
  return (error) => {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return value;
    throw error;
  };
}
