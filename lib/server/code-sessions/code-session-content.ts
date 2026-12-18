import "server-only";

import { auditDecryption } from "@/lib/server/encryption/audit";
import { isContentEncryptionEnabled } from "@/lib/server/encryption/content-config";
import { getEncryptedStore } from "@/lib/server/encryption/registry";

/**
 * Codec of what a code agent session says in clear (MIN-1132): its title,
 * branch and the CLI's own session id, every persisted event, and the
 * commands another device of its owner sends it (MIN-1200). It is
 * project content, sealed under the project key like comments, so every
 * member reads it and nobody outside the project does.
 *
 * Each value is bound to its table, column and row: a ciphertext copied to
 * another row or column does not decrypt. The tables are new, so there is no
 * plaintext history to migrate: a value is sealed whenever the instance has a
 * key provider, and read as it is when it was written without one.
 */

export const CODE_SESSION_CONTENT_FIELDS = ["title", "branch", "native_session_id"] as const;
export type CodeSessionContentField = (typeof CODE_SESSION_CONTENT_FIELDS)[number];

type CodeSessionTable = "code_sessions" | "code_session_events" | "code_session_commands";

const PREFIX = "mdyw1";
const ENCODED = /^mdyw1:([1-9][0-9]*):([A-Za-z0-9_-]+)$/;

function binding(table: CodeSessionTable, column: string, rowId: string, projectId: string) {
  if (!rowId || !projectId) throw new Error("Code session identity is required");
  return { scope: { kind: "project" as const, id: projectId }, table, column, rowId };
}

export function isEncryptedCodeSessionContent(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(`${PREFIX}:`);
}

/** Whether new session content is written sealed. */
export function shouldSealCodeSessionContent(): boolean {
  return isContentEncryptionEnabled() || !!process.env.MINDDY_DATA_ROOT_KEY;
}

async function seal(table: CodeSessionTable, column: string, rowId: string, projectId: string,
  value: string): Promise<string> {
  if (!value || isEncryptedCodeSessionContent(value)) throw new Error("Invalid code session content");
  const store = getEncryptedStore();
  const cipher = await store.encrypt(value, binding(table, column, rowId, projectId));
  return `${PREFIX}:${store.versionOf(cipher)}:${Buffer.from(cipher).toString("base64url")}`;
}

async function open(table: CodeSessionTable, column: string, rowId: string, projectId: string,
  value: string | null, actorId: string | null): Promise<string | null> {
  if (!isEncryptedCodeSessionContent(value)) return value;
  const match = ENCODED.exec(value);
  if (!match) throw new Error("Invalid encrypted code session content");
  const serialized = Buffer.from(match[2], "base64url").toString("utf8");
  if (Buffer.from(serialized).toString("base64url") !== match[2]) {
    throw new Error("Invalid code session content encoding");
  }
  const context = binding(table, column, rowId, projectId);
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
  sessionId: string, projectId: string, values: T, sealed = shouldSealCodeSessionContent(),
): Promise<T> {
  if (!sealed) return values;
  const result: Record<string, unknown> = { ...values };
  for (const column of CODE_SESSION_CONTENT_FIELDS) {
    const value = values[column];
    if (typeof value === "string" && value) {
      result[column] = await seal("code_sessions", column, sessionId, projectId, value);
    }
  }
  return result as T;
}

/** A stored session row with its content fields read back in clear. */
export async function decodeCodeSessionRow<T extends { id: string; project_id: string }>(
  row: T, actorId: string | null,
): Promise<T> {
  const result: Record<string, unknown> = { ...row };
  for (const column of CODE_SESSION_CONTENT_FIELDS) {
    if (Object.hasOwn(row, column)) {
      result[column] = await open("code_sessions", column, row.id, row.project_id,
        (row as Record<string, unknown>)[column] as string | null, actorId);
    }
  }
  return result as T;
}

/** The stored form of an event payload: JSON, sealed when the instance has a key provider. */
export async function encodeCodeEventPayload(eventId: string, projectId: string, payload: unknown,
  sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify(payload);
  return sealed ? seal("code_session_events", "payload", eventId, projectId, json) : json;
}

export async function decodeCodeEventPayload(eventId: string, projectId: string, stored: string,
  actorId: string | null): Promise<unknown> {
  const json = await open("code_session_events", "payload", eventId, projectId, stored, actorId);
  return JSON.parse(json ?? "null");
}

/** The stored form of a command's payload (a message, an answer): JSON, sealed like the events. */
export async function encodeCodeCommandPayload(commandId: string, projectId: string, payload: unknown,
  sealed = shouldSealCodeSessionContent()): Promise<string> {
  const json = JSON.stringify(payload);
  return sealed ? seal("code_session_commands", "payload", commandId, projectId, json) : json;
}

export async function decodeCodeCommandPayload(commandId: string, projectId: string, stored: string,
  actorId: string | null): Promise<unknown> {
  const json = await open("code_session_commands", "payload", commandId, projectId, stored, actorId);
  return JSON.parse(json ?? "null");
}
