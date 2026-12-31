import { copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { ACP_PROFILES, type AcpAloneHome, type AcpCli } from "@/lib/code-agent/acp-profiles";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { record } from "@/lib/code-agent/desktop";
import { codeEngineHost } from "./host";
import { runTool } from "./tools";

/**
 * How an ACP agent starts for a teammate on a shared machine (MIN-1281): with
 * the machine's sign-in, and none of the MCP servers or plugins its owner set
 * up. The protocol only adds servers, so each agent is kept from its owner's
 * in its own way (`alone` in its profile): turned off by name, or left out of
 * a folder that stands for its settings, where all the rest is a link.
 */

const LIST_TIMEOUT_MS = 30_000;
const FOLDER = "code-guests";
/** Files that hold a sign-in, by their names. */
const SIGN_IN = /auth|cred|token/i;
/** SQLite keeps what it writes beside the name it was opened by: one database under two names gets damaged. */
const DATABASE = /\.(db|sqlite3?)(-\w+)?$/i;
/** In a stand-in folder, the names of the files that are the owner's without being links (`link`). */
const HELD = ".minddy-held";

export interface AloneLaunch {
  args: string[];
  env: Record<string, string>;
}

/** Throws when the agent cannot be kept from its owner's servers: it must not start then. */
export async function aloneLaunch(cli: AcpCli, executable: string, cwd: string): Promise<AloneLaunch> {
  const { alone } = ACP_PROFILES[cli];
  const refused = new Error(`${CODE_AGENT_CLI_LABELS[cli]} can't run another member's conversation on this computer.`);
  if (!alone) throw refused;
  if ("list" in alone) {
    const result = await runTool([executable, ...alone.list], { cwd, timeoutMs: LIST_TIMEOUT_MS });
    const names = result.ok ? serverNames(result.stdout) : null;
    if (!names) throw refused;
    return { args: [...alone.args, ...names.map(alone.off)], env: {} };
  }
  const data = codeEngineHost().dataFolder();
  if (!data) throw refused;
  const folder = path.join(data, FOLDER, cli);
  const own = (alone.env && process.env[alone.env]) || path.join(os.homedir(), alone.home);
  standInFolder(own, folder, alone);
  return { args: alone.arg ? [`${alone.arg}=${folder}`] : [], env: alone.env ? { [alone.env]: folder } : {} };
}

function serverNames(output: string): string[] | null {
  try {
    const servers = record(record(JSON.parse(output))?.mcpServers);
    return servers && Object.keys(servers);
  } catch {
    return null;
  }
}

/**
 * Makes `folder` the same as `own`, by links, but for what `without` names.
 * It is kept from one start to the next: the agent may note where its
 * conversations are, and other conversations may be using it.
 */
export function standInFolder(own: string, folder: string, { without, empty = {}, conversations = [] }: Pick<AcpAloneHome, "without" | "empty" | "conversations">): void {
  mkdirSync(own, { recursive: true, mode: 0o700 });
  for (const name of conversations) {
    const kept = path.join(own, name);
    mkdirSync(name.endsWith("/") ? kept : path.dirname(kept), { recursive: true, mode: 0o700 });
    if (!name.endsWith("/") && !existsSync(kept)) writeFileSync(kept, "", { mode: 0o600, flag: "wx" });
  }
  mirror(own, folder, without.map((name) => name.split("/")));
  for (const [name, content] of Object.entries(empty)) writeFileSync(path.join(folder, name), content, { mode: 0o600 });
}

function mirror(own: string, folder: string, without: readonly string[][]): void {
  // A link here would have all that follows happen in the owner's own folder.
  if (isLink(folder)) unlinkSync(folder);
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const left = new Set(without.flatMap((parts) => parts.length === 1 ? [parts[0]!] : []));
  const inside = new Map<string, string[][]>();
  for (const [name, ...rest] of without) if (rest.length > 0) inside.set(name!, [...inside.get(name!) ?? [], rest]);
  // What a conversation wrote under these names is not carried to the next one.
  for (const name of left) {
    const target = path.join(folder, name);
    // A recursive removal may enter a Windows junction.
    if (isLink(target)) unlinkSync(target);
    else rmSync(target, { recursive: true, force: true });
  }
  // Nor a link to what the owner removed since, or what stands for one: a sign-in they ended, for instance.
  const held = new Set(heldNames(folder));
  for (const name of readdirSync(folder)) {
    const target = path.join(folder, name);
    if (isLink(target) ? !existsSync(target) : held.has(name) && !existsSync(path.join(own, name))) rmSync(target, { recursive: true, force: true });
  }
  const unlinked: string[] = [];
  for (const name of new Set([...readdirSync(own), ...inside.keys()])) {
    if (left.has(name)) continue;
    const source = path.join(own, name);
    const target = path.join(folder, name);
    const nested = inside.get(name);
    if (nested) {
      mkdirSync(source, { recursive: true, mode: 0o700 });
      mirror(source, target, nested);
    } else if (!link(source, target)) unlinked.push(name);
  }
  if (unlinked.length > 0) writeFileSync(path.join(folder, HELD), JSON.stringify(unlinked), { mode: 0o600 });
  else rmSync(path.join(folder, HELD), { force: true });
}

function heldNames(folder: string): unknown[] {
  try {
    const names: unknown = JSON.parse(readFileSync(path.join(folder, HELD), "utf8"));
    return Array.isArray(names) ? names : [];
  } catch {
    return [];
  }
}

/** False when the owner's file had to come another way than by a link that names it. */
function link(source: string, target: string): boolean {
  const held = lstatSync(target, { throwIfNoEntry: false });
  if (held?.isSymbolicLink() && path.resolve(readlinkSync(target)) === path.resolve(source)) return true;
  // A folder the agent made here before the owner had one holds conversations.
  if (held?.isDirectory()) return true;
  if (held?.isFile() && isSameFile(source, target)) return false;
  if (held?.isFile() && SIGN_IN.test(path.basename(source)) && held.mtimeMs > (statSync(source, { throwIfNoEntry: false })?.mtimeMs ?? Infinity)) {
    // A sign-in renewed by a new file in place of the link: the one it replaces may no longer work.
    const renewed = `${source}.minddy-${process.pid}`;
    copyFileSync(target, renewed);
    renameSync(renewed, source);
  }
  const folder = statSync(source, { throwIfNoEntry: false })?.isDirectory() === true;
  const made = `${target}.minddy-${process.pid}`;
  try {
    // Windows takes a junction from anyone, and a link to a file from administrators only.
    symlinkSync(path.resolve(source), made, folder ? "junction" : "file");
    // Any other file saved so: the owner's is the one that counts.
    if (held) unlinkSync(target);
    renameSync(made, target);
    return true;
  } catch (error) {
    if (folder || (error as NodeJS.ErrnoException).code !== "EPERM") throw error;
  }
  // The agent makes its own here, and keeps it.
  if (DATABASE.test(target) || !existsSync(source)) return true;
  if (held) unlinkSync(target);
  try {
    // The same file under two names: what is written to one is in the other.
    linkSync(source, target);
  } catch {
    // On another disk.
    copyFileSync(source, target);
  }
  return false;
}

function isSameFile(one: string, other: string): boolean {
  const [a, b] = [one, other].map((file) => statSync(file, { bigint: true, throwIfNoEntry: false }));
  return !!a && !!b && a.ino === b.ino && a.dev === b.dev;
}

function isLink(file: string): boolean {
  return lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink() === true;
}
