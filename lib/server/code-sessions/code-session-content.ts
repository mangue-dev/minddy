import "server-only";

import type { CodeReadyAccounts } from "@/lib/code-agent/accounts";
import { auditDecryption } from "@/lib/server/encryption/audit";
import { isContentEncryptionEnabled } from "@/lib/server/encryption/content-config";
import { getEncryptedStore } from "@/lib/server/encryption/registry";

/**
 * Codec of what a code agent session says in clear (MIN-1132): its title,
 * its branches and the CLI's own session id, every persisted event, and the
 * commands another device of its owner sends it (MIN-1200). It is
 * project content, sealed under the project key like comments, so every
 * member reads it and nobody outside the project does. A conversation
 * without a project (MIN-1308) is its owner's alone: it is sealed under
 * their user key.
 *
 * Each value is bound to its table, column and row: a ciphertext copied to
 * another row or column does not decrypt. The tables are new, so there is no
 * plaintext history to migrate: a value is sealed whenever the instance has a
 * key provider, and read as it is when it was written without one.
 */

export const CODE_SESSION_CONTENT_FIELDS = ["title", "branch", "native_session_id", "worked_branches"] as const;
export type CodeSessionContentField = (typeof CODE_SESSION_CONTENT_FIELDS)[number];

type CodeSessionTable = "code_sessions" | "code_session_events" | "code_session_commands";
type CodeMachineTable = "code_devices" | "code_runner_pairings" | "code_machine_requests";
type Scope = { kind: "project" | "user"; id: string };

/** Whose key seals a session's content: its project's, or its owner's when it has no project (MIN-1308). */
export function codeSessionScope(row: { project_id: string | null; user_id: string }): Scope {
  return row.project_id ? { kind: "project", id: row.project_id } : { kind: "user", id: row.user_id };
}

const PREFIX = "mdyw1";
const ENCODED = /^mdyw1:([1-9][0-9]*):([A-Za-z0-9_-]+)$/;

function binding(table: CodeSessionTable | CodeMachineTable, column: string, rowId: string, scope: Scope | string) {
  const resolved: Scope = typeof scope === "string" ? { kind: "project", id: scope } : scope;
  if (!rowId || !resolved.id) throw new Error("Code session identity is required");
  return { scope: resolved, table, column, rowId };
}

export function isEncryptedCodeSessionContent(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(`${PREFIX}:`);
}

/** Whether new session content is written sealed. */
export function shouldSealCodeSessionContent(): boolean {
  return isContentEncryptionEnabled() || !!process.env.MINDDY_DATA_ROOT_KEY;
}

async function seal(table: CodeSessionTable | CodeMachineTable, column: string, rowId: string, scope: Scope | string,
  value: string): Promise<string> {
  if (!value || isEncryptedCodeSessionContent(value)) throw new Error("Invalid code session content");
  const store = getEncryptedStore();
  const cipher = await store.encrypt(value, binding(table, column, rowId, scope));
  return `${PREFIX}:${store.versionOf(cipher)}:${Buffer.from(cipher).toString("base64url")}`;
}

async function open(table: CodeSessionTable | CodeMachineTable, column: string, rowId: string, scope: Scope | string,
  value: string | null, actorId: string | null): Promise<string | null> {
  if (!isEncryptedCodeSessionContent(value)) return value;
  const match = ENCODED.exec(value);
  if (!match) throw new Error("Invalid encrypted code session content");
  const serialized = Buffer.from(match[2], "base64url").toString("utf8");
  if (Buffer.from(serialized).toString("base64url") !== match[2]) {
    throw new Error("Invalid code session content encoding");
  }
  const context = binding(table, column, rowId, scope);
  const store = getEncryptedStore();
  const cipher = store.fromDatabase<string>(serialized);
  if (store.versionOf(cipher) !== Number(match[1])) {
    throw new Error("Code session content key version mismatch");
  }
  const plain = await store.decrypt(cipher, context);
  if (typeof plain !== "string" || !plain) throw new Error("Invalid code session content");
  auditDecryption(context, { actorId, reason: "repository_read" });
  return plain;
}

/**
 * Seals the content fields present in a session write. Fields left out of
 * `values` are not touched, so a partial update stays partial.
 */
export async function encodeCodeSessionFields<T extends Partial<Record<CodeSessionContentField, string | null>>>(
  sessionId: string, scope: Scope, values: T, sealed = shouldSealCodeSessionContent(),
): Promise<T> {
  if (!sealed) return values;
  const result: Record<string, unknown> = { ...values };
  for (const column of CODE_SESSION_CONTENT_FIELDS) {
    const value = values[column];
    if (typeof value === "string" && value) {
      result[column] = await seal("code_sessions", column, sessionId, scope, value);
    }
  }
  return result as T;
}

/** A stored session row with its content fields read back in clear. */
export async function decodeCodeSessionRow<T extends { id: string; project_id: string | null; user_id: string }>(
  row: T, actorId: string | null,
): Promise<T> {
  const result: Record<string, unknown> = { ...row };
  for (const column of CODE_SESSION_CONTENT_FIELDS) {
    if (Object.hasOwn(row, column)) {
      result[column] = await open("code_sessions", column, row.id, codeSessionScope(row),
        (row as Record<string, unknown>)[column] as string | null, actorId);
    }
  }
  return result as T;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((name): name is string => typeof name === "string") : [];
}

/** The branches a decoded session row says its agent wrote to (MIN-1307), latest last. */
export function codeWorkedBranches(row: { worked_branches?: string | null }): string[] {
  return strings(JSON.parse(row.worked_branches ?? "[]"));
}

/** The repositories the git remotes of the session's folder name (MIN-1337), kept next to its branches. */
export function codeSessionRemotes(row: { worked_branches?: string | null }): string[] {
  const parsed: unknown = JSON.parse(row.worked_branches ?? "[]");
  const entry: unknown = Array.isArray(parsed) ? parsed.find((item) => typeof item === "object" && item !== null) : null;
  return strings((entry as { remotes?: unknown } | null | undefined)?.remotes);
}

/** `worked_branches` before it is sealed: the branches, after an entry a reader of branches alone skips. */
export function codeGitWork(branches: readonly string[], remotes: readonly string[]): string {
  return JSON.stringify([...(remotes.length > 0 ? [{ remotes }] : []), ...branches]);
}

/** The stored form of an event payload: JSON, sealed when the instance has a key provider. */
export async function encodeCodeEventPayload(eventId: string, scope: Scope, payload: unknown,
  sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify(payload);
  return sealed ? seal("code_session_events", "payload", eventId, scope, json) : json;
}

export async function decodeCodeEventPayload(eventId: string, scope: Scope, stored: string,
  actorId: string | null): Promise<unknown> {
  const json = await open("code_session_events", "payload", eventId, scope, stored, actorId);
  return JSON.parse(json ?? "null");
}

/** The stored form of a command's payload (a message, an answer): JSON, sealed like the events. */
export async function encodeCodeCommandPayload(commandId: string, scope: Scope, payload: unknown,
  sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify(payload);
  return sealed ? seal("code_session_commands", "payload", commandId, scope, json) : json;
}

export async function decodeCodeCommandPayload(commandId: string, scope: Scope, stored: string,
  actorId: string | null): Promise<unknown> {
  const json = await open("code_session_commands", "payload", commandId, scope, stored, actorId);
  return JSON.parse(json ?? "null");
}

/**
 * A machine's name (MIN-1212): what the person called it, sealed under their
 * user key, since only its owner ever sees it. `rowId` is the machine's id on
 * `code_devices`, the pairing's id on `code_runner_pairings`.
 */
export async function encodeCodeMachineName(table: CodeMachineTable, rowId: string, userId: string,
  name: string | null, sealed = shouldSealCodeSessionContent()): Promise<string | null> {
  if (!name || !sealed) return name;
  return seal(table, "name", rowId, { kind: "user", id: userId }, name);
}

export async function decodeCodeMachineName(table: CodeMachineTable, rowId: string, userId: string,
  stored: string | null, actorId: string | null): Promise<string | null> {
  return open(table, "name", rowId, { kind: "user", id: userId }, stored, actorId);
}

/** A machine's repository folders by project id: their names, and where they are. */
export interface CodeRepoFolders {
  names: Record<string, string>;
  paths: Record<string, string>;
}

/** Holds the paths among the names; no project id reads like it, and a release that predates it skips it. */
const REPO_PATHS_KEY = "paths";

/**
 * A machine's repository folders, names (MIN-1212) and paths (MIN-1234):
 * sealed under its owner's user key, like the machine's name.
 */
export async function encodeCodeRepoFolders(deviceId: string, userId: string, folders: CodeRepoFolders,
  sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify({ ...folders.names, [REPO_PATHS_KEY]: folders.paths });
  return sealed ? seal("code_devices", "repo_folders", deviceId, { kind: "user", id: userId }, json) : json;
}

export async function decodeCodeRepoFolders(deviceId: string, userId: string, stored: string | null,
  actorId: string | null): Promise<CodeRepoFolders> {
  if (!stored) return { names: {}, paths: {} };
  const json = await open("code_devices", "repo_folders", deviceId, { kind: "user", id: userId }, stored, actorId);
  const parsed: unknown = JSON.parse(json ?? "null");
  const names = stringEntries(parsed);
  // Absent from what a machine that predates the paths reported.
  const paths = stringEntries((parsed as Record<string, unknown> | null)?.[REPO_PATHS_KEY]);
  return { names, paths };
}

/**
 * The accounts ready on a machine (MIN-1280), as its owner named them: sealed
 * under their user key, like the machine's name.
 */
export async function encodeCodeAccounts(deviceId: string, userId: string, accounts: CodeReadyAccounts,
  sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify(accounts);
  return sealed ? seal("code_devices", "cli_accounts", deviceId, { kind: "user", id: userId }, json) : json;
}

export async function decodeCodeAccounts(deviceId: string, userId: string, stored: string,
  actorId: string | null): Promise<CodeReadyAccounts> {
  const json = await open("code_devices", "cli_accounts", deviceId, { kind: "user", id: userId }, stored, actorId);
  // Stored from a validated heartbeat.
  return (JSON.parse(json ?? "null") as CodeReadyAccounts | null) ?? {};
}

function stringEntries(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/**
 * What a request to a runner asks and what the runner answers (MIN-1212): a
 * folder of the machine and its subfolders. Sealed under the owner's user
 * key, the only one who asks or reads them.
 */
export async function encodeCodeMachineRequestValue(column: "payload" | "result", requestId: string, userId: string,
  value: unknown, sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify(value);
  return sealed ? seal("code_machine_requests", column, requestId, { kind: "user", id: userId }, json) : json;
}

export async function decodeCodeMachineRequestValue(column: "payload" | "result", requestId: string, userId: string,
  stored: string, actorId: string | null): Promise<unknown> {
  const json = await open("code_machine_requests", column, requestId, { kind: "user", id: userId }, stored, actorId);
  return JSON.parse(json ?? "null");
}
