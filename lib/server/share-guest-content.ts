import "server-only";

import { auditDecryption } from "@/lib/server/encryption/audit";
import { isContentEncryptionEnabled } from "@/lib/server/encryption/content-config";
import { getEncryptedStore } from "@/lib/server/encryption/registry";

/**
 * The name a share guest typed (MIN-1065), sealed in its project's scope.
 *
 * `share_guests.display_name` is the only content of the table: everything
 * else is routing, a session digest and timestamps. It is written sealed as
 * soon as content encryption is on; a clear value (encryption off, or a row
 * written before it was turned on) is read back as it is.
 */
const PREFIX = "mdyg1";
const ENCODED = /^mdyg1:([1-9][0-9]*):([A-Za-z0-9_-]+)$/;

function binding(projectId: string, guestId: string) {
  if (!projectId || !guestId) throw new Error("Invalid share guest binding");
  return { scope: { kind: "project" as const, id: projectId },
    table: "share_guests", column: "display_name", rowId: guestId };
}

export function isEncryptedGuestName(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(`${PREFIX}:`);
}

/** The stored form of a guest's name. A typed name can never pass as a sealed one. */
export async function encodeGuestName(projectId: string, guestId: string,
  name: string): Promise<string> {
  if (isEncryptedGuestName(name)) throw new Error("Invalid share guest name");
  if (!isContentEncryptionEnabled()) return name;
  const store = getEncryptedStore();
  const cipher = await store.encrypt(name, binding(projectId, guestId));
  return `${PREFIX}:${store.versionOf(cipher)}:${Buffer.from(cipher).toString("base64url")}`;
}

export async function decodeGuestName(projectId: string, guestId: string,
  value: string, actorId: string | null = null): Promise<string> {
  if (!isEncryptedGuestName(value)) return value;
  const match = ENCODED.exec(value);
  if (!match) throw new Error("Invalid share guest ciphertext");
  const serialized = Buffer.from(match[2], "base64url").toString("utf8");
  if (Buffer.from(serialized).toString("base64url") !== match[2]) {
    throw new Error("Invalid share guest encoding");
  }
  const store = getEncryptedStore();
  const cipher = store.fromDatabase<string>(serialized);
  if (store.versionOf(cipher) !== Number(match[1])) {
    throw new Error("Share guest key version mismatch");
  }
  const context = binding(projectId, guestId);
  const clear = await store.decrypt(cipher, context);
  if (typeof clear !== "string") throw new Error("Invalid share guest content");
  auditDecryption(context, { actorId, reason: "repository_read" });
  return clear;
}
