import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readlinkSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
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
  for (const name of left) rmSync(path.join(folder, name), { recursive: true, force: true });
  // Nor a link to what the owner removed since.
  for (const name of readdirSync(folder)) {
    const target = path.join(folder, name);
    if (isLink(target) && !existsSync(target)) unlinkSync(target);
  }
  for (const name of new Set([...readdirSync(own), ...inside.keys()])) {
    if (left.has(name)) continue;
    const source = path.join(own, name);
    const target = path.join(folder, name);
    const nested = inside.get(name);
    if (nested) {
      mkdirSync(source, { recursive: true, mode: 0o700 });
      mirror(source, target, nested);
    } else link(source, target);
  }
}

function link(source: string, target: string): void {
  const held = lstatSync(target, { throwIfNoEntry: false });
  if (held?.isSymbolicLink() && readlinkSync(target) === source) return;
  // A folder the agent made here before the owner had one holds conversations.
  if (held?.isDirectory()) return;
  if (held?.isFile() && SIGN_IN.test(path.basename(source)) && held.mtimeMs > (statSync(source, { throwIfNoEntry: false })?.mtimeMs ?? Infinity)) {
    // A sign-in renewed by a new file in place of the link: the one it replaces may no longer work.
    const renewed = `${source}.minddy-${process.pid}`;
    copyFileSync(target, renewed);
    renameSync(renewed, source);
  }
  // Any other file saved so: the owner's is the one that counts.
  if (held) unlinkSync(target);
  symlinkSync(source, target, statSync(source, { throwIfNoEntry: false })?.isDirectory() ? "dir" : "file");
}

function isLink(file: string): boolean {
  return lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink() === true;
}
