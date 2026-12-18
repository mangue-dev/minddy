import "server-only";

import { createCipheriv, hkdfSync, randomBytes } from "node:crypto";

import {
  CODE_LIVE_EVENT, CODE_LIVE_FORMAT, codeLiveAad, type CodeLiveEnvelope, type CodeLiveItem,
} from "@/lib/code-agent/live-text";
import { getContentKeys } from "@/lib/server/encryption/registry";
import type { DataKey } from "@/lib/server/encryption/store";
import { supabaseServerFetchWithTimeout } from "@/lib/server/supabase-fetch";
import { shouldSealCodeSessionContent } from "./code-session-content";

/**
 * The server half of live text (MIN-1213, `lib/code-agent/live-text.ts`).
 *
 * Each session gets its own key, derived with HKDF from its owner's content
 * key (user scope) and bound to the session and the owner. The owner's pages
 * receive that key, never the owner's key: it opens one session's live text
 * and nothing else. The running machine never holds a key; it sends the text
 * over TLS, and this module seals and broadcasts it. No application table
 * holds it.
 */

const KEY_BYTES = 32;
const IV_BYTES = 12;
const DERIVATION_SALT = Buffer.from(`minddy-code-live-key-v${CODE_LIVE_FORMAT}`, "utf8");

/** Whether this instance seals content: without a key, live text is off and pages wait for saved messages. */
export function isCodeLiveTextAvailable(): boolean {
  return shouldSealCodeSessionContent();
}

function derive(key: DataKey, ownerId: string, sessionId: string): Buffer {
  try {
    const info = Buffer.from(`${ownerId.toLowerCase()}:${sessionId.toLowerCase()}:${key.version}`, "utf8");
    return Buffer.from(hkdfSync("sha256", key.bytes, DERIVATION_SALT, info, KEY_BYTES));
  } finally {
    key.bytes.fill(0);
  }
}

/**
 * The session's live key for its owner: from the owner's current key, or from
 * `version` when a batch named an older one.
 */
export async function codeLiveKey(ownerId: string, sessionId: string,
  version?: number): Promise<{ version: number; key: Buffer }> {
  const scope = { kind: "user" as const, id: ownerId.toLowerCase() };
  const keys = getContentKeys();
  const data = version === undefined ? await keys.current(scope) : await keys.byVersion(scope, version);
  const keyVersion = data.version;
  return { version: keyVersion, key: derive(data, ownerId, sessionId) };
}

const base64url = (bytes: Buffer) => bytes.toString("base64url");

/** Seals a batch for the owner's pages. */
export async function sealCodeLiveItems(ownerId: string, sessionId: string,
  items: readonly CodeLiveItem[]): Promise<CodeLiveEnvelope> {
  const { version, key } = await codeLiveKey(ownerId, sessionId);
  const plaintext = Buffer.from(JSON.stringify({ items }), "utf8");
  try {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from(codeLiveAad(sessionId, ownerId, version), "utf8"));
    // Web Crypto reads the tag at the end of the ciphertext.
    const data = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);
    return { v: CODE_LIVE_FORMAT, sessionId: sessionId.toLowerCase(), keyVersion: version, iv: base64url(iv), data: base64url(data) };
  } finally {
    key.fill(0);
    plaintext.fill(0);
  }
}

/**
 * Broadcasts a sealed batch to the owner's private topic, through the same
 * RPC as the other private broadcasts (`broadcast_private_realtime`, which
 * resolves the topic's membership generation). Realtime keeps the sealed
 * message in its own short-lived partition like every broadcast; nothing is
 * written to an application table. Best-effort: false when it could not be
 * sent, which only delays the text to the saved message.
 */
export async function broadcastCodeLive(ownerId: string, envelope: CodeLiveEnvelope): Promise<boolean> {
  const url = process.env.MINDDY_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  try {
    const response = await supabaseServerFetchWithTimeout(`${url}/rest/v1/rpc/broadcast_private_realtime`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_topic: `user:${ownerId.toLowerCase()}`, p_event: CODE_LIVE_EVENT, p_payload: envelope }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
