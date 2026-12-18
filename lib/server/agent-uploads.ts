import "server-only";

import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_UPLOAD_PARTS, UPLOAD_PART_BYTES } from "@/lib/attachment-upload-limits";
import { downloadAttachment, removeStorageObjects } from "@/lib/server/attachments";
import { attachmentObjectScope } from "@/lib/server/encryption/attachment-object-content";
import { getContentKeys } from "@/lib/server/encryption/registry";
import { listStoragePrefix } from "@/lib/server/project-storage";
import { stagedPartPath } from "@/lib/server/staged-uploads";
import { SITE_URL } from "@/lib/site";

/**
 * Files an agent sends without copying their bytes into a tool call
 * (MIN-1209).
 *
 * An MCP agent that holds a file on disk had one way to give it to minddy:
 * base64 inside the call, which the model retypes byte by byte. Retyped bytes
 * arrive truncated without anyone noticing. This module gives the agent a
 * short-lived address instead, which its shell sends the file to with curl;
 * the tool call then names the upload rather than carrying it.
 *
 * The address is a capability: it names the user, the upload and a deadline,
 * signed with a key of the user's own scope, so it lets its holder store parts
 * under that user's staging prefix (`chat/<user>/uploads/<id>/<n>`, the same
 * parts the browser sends, lib/server/staged-uploads.ts) and nothing else. It
 * cannot read anything, and only the same user, through an authenticated tool
 * call, can turn the parts into a file. Abandoned parts are swept nightly.
 *
 * Each part is one request below the hosting platform's body limit, so a file
 * larger than one part is sent in several, numbered from 0.
 */

/** How long an upload address accepts parts, in seconds. */
export const AGENT_UPLOAD_TTL_SECONDS = 15 * 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uploadScopePath(userId: string, uploadId: string): string {
  return `chat/${userId.toLowerCase()}/uploads/${uploadId.toLowerCase()}`;
}

function signature(key: Buffer, userId: string, uploadId: string, expires: number): string {
  const signingKey = Buffer.from(hkdfSync("sha256", key,
    Buffer.from("minddy-agent-upload-salt-v1"),
    Buffer.from("minddy-agent-upload-signing-v1"), 32));
  try {
    return createHmac("sha256", signingKey)
      .update(JSON.stringify(["minddy-agent-upload-v1", userId.toLowerCase(), uploadId.toLowerCase(), expires]))
      .digest("base64url");
  } finally { signingKey.fill(0); }
}

export interface AgentUploadAddress {
  upload_id: string;
  /** PUT one part here, its index in `part`. */
  url: string;
  expires_at: string;
  part_bytes: number;
}

/** A fresh upload address for `userId`, valid {@link AGENT_UPLOAD_TTL_SECONDS}. */
export async function createAgentUpload(userId: string): Promise<AgentUploadAddress> {
  const uploadId = crypto.randomUUID();
  const key = await getContentKeys().current(attachmentObjectScope(uploadScopePath(userId, uploadId)));
  try {
    const expires = Math.floor(Date.now() / 1000) + AGENT_UPLOAD_TTL_SECONDS;
    const url = new URL("/api/uploads/agent", SITE_URL);
    url.searchParams.set("user", userId.toLowerCase());
    url.searchParams.set("upload", uploadId);
    url.searchParams.set("expires", String(expires));
    url.searchParams.set("version", String(key.version));
    url.searchParams.set("sig", signature(key.bytes, userId, uploadId, expires));
    return {
      upload_id: uploadId,
      url: url.toString(),
      expires_at: new Date(expires * 1000).toISOString(),
      part_bytes: UPLOAD_PART_BYTES,
    };
  } finally { key.bytes.fill(0); }
}

/** Whether an upload address is genuine and still open. */
export async function verifyAgentUpload(params: URLSearchParams): Promise<
  { userId: string; uploadId: string } | null
> {
  const userId = params.get("user") ?? "";
  const uploadId = params.get("upload") ?? "";
  const deadline = Number(params.get("expires"));
  const version = Number(params.get("version"));
  const sig = params.get("sig") ?? "";
  if (!UUID.test(userId) || !UUID.test(uploadId) ||
      !Number.isSafeInteger(deadline) || deadline < Math.floor(Date.now() / 1000) ||
      !Number.isSafeInteger(version) || version < 1 ||
      !/^[A-Za-z0-9_-]{43}$/.test(sig)) return null;
  try {
    const key = await getContentKeys().byVersion(
      attachmentObjectScope(uploadScopePath(userId, uploadId)), version);
    if (!key) return null;
    try {
      const expected = signature(key.bytes, userId, uploadId, deadline);
      if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    } finally { key.bytes.fill(0); }
  } catch { return null; }
  return { userId: userId.toLowerCase(), uploadId: uploadId.toLowerCase() };
}

export type AgentUploadRead =
  | { ok: true; data: Buffer }
  | { ok: false; code: "not_found" | "invalid"; message: string };

/**
 * The file an agent sent to an upload address, reassembled from its parts.
 * Parts are read from 0 until the first missing one; every part but the last
 * must be full, so a lost middle part refuses the file rather than gluing
 * the rest together.
 */
export async function readAgentUpload(
  service: SupabaseClient,
  userId: string,
  uploadId: string,
  maxBytes: number,
): Promise<AgentUploadRead> {
  if (!UUID.test(uploadId)) {
    return { ok: false, code: "invalid", message: "upload_id is not an upload this tool created." };
  }
  // One part more than the cap allows, to see a file that went over it.
  const maxParts = Math.ceil(maxBytes / UPLOAD_PART_BYTES) + 1;
  // The listing decides which parts exist: Storage can still serve a part's
  // bytes for a while after it was removed, so a download alone would let a
  // refused or already used upload_id be read again.
  const listed = new Set(await listStoragePrefix(service, "attachments",
    stagedPartPath(userId, uploadId, 0).replace(/\/0$/, "")));
  const parts = await Promise.all(Array.from({ length: maxParts }, async (_, index) => {
    const path = stagedPartPath(userId, uploadId, index);
    if (!listed.has(path)) return null;
    try {
      return await downloadAttachment(service, path);
    } catch {
      return null;
    }
  }));
  const count = parts.findIndex((part) => !part);
  const received = (count === -1 ? parts : parts.slice(0, count)) as Buffer[];
  if (received.length === 0) {
    return {
      ok: false, code: "not_found",
      message: "No part of this upload arrived: PUT the file to the upload url first (part=0).",
    };
  }
  if (parts.slice(received.length).some(Boolean)) {
    return { ok: false, code: "invalid", message: `Part ${received.length} is missing: send it again.` };
  }
  const short = received.findIndex((part, index) =>
    index < received.length - 1 && part.byteLength !== UPLOAD_PART_BYTES);
  if (short !== -1) {
    return {
      ok: false, code: "invalid",
      message: `Part ${short} has ${received[short].byteLength} bytes; every part but the last must have ${UPLOAD_PART_BYTES}.`,
    };
  }
  const data = Buffer.concat(received);
  if (data.byteLength > maxBytes) {
    return { ok: false, code: "invalid", message: `The file exceeds the ${Math.floor(maxBytes / (1024 * 1024))} MB cap.` };
  }
  return { ok: true, data };
}

/** Remove the parts of an upload; best effort. */
export async function discardAgentUpload(service: SupabaseClient, userId: string, uploadId: string): Promise<void> {
  if (!UUID.test(uploadId)) return;
  try {
    await removeStorageObjects(service, Array.from({ length: MAX_UPLOAD_PARTS },
      (_, index) => stagedPartPath(userId, uploadId, index)));
  } catch {
    console.error("[uploads] agent_upload_cleanup_failed");
  }
}
