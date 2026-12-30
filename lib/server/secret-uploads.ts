import "server-only";

import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

import { getContentKeys } from "@/lib/server/encryption/registry";
import { SITE_URL } from "@/lib/site";

/**
 * The address an agent sends a secret's value to (MIN-1277).
 *
 * A tool call and its result go through the model and stay in the
 * conversation, which other people may read. The value goes around both: the
 * tool gives this address, and the agent's shell sends the file to it.
 *
 * The address is a capability signed with the project's key. It names one
 * secret, one person, the revision it writes over and a deadline, so it is
 * worth nothing once a value has arrived. It gives nothing back, and the
 * person's access is checked again when it is used.
 */

export const SECRET_UPLOAD_TTL_SECONDS = 10 * 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface SecretUpload {
  projectId: string;
  secretId: string;
  userId: string;
  /** The id of the connection that asked (not its key), for the secret's history. */
  connectionId: string | null;
  revision: number;
}

const scopeOf = (projectId: string) => ({ kind: "project" as const, id: projectId });

function signature(key: Buffer, upload: SecretUpload, expires: number): string {
  const signingKey = Buffer.from(hkdfSync("sha256", key,
    Buffer.from("minddy-secret-upload-salt-v1"), Buffer.from("minddy-secret-upload-signing-v1"), 32));
  try {
    return createHmac("sha256", signingKey).update(JSON.stringify(["minddy-secret-upload-v1",
      upload.projectId, upload.secretId, upload.userId, upload.connectionId, upload.revision, expires])).digest("base64url");
  } finally { signingKey.fill(0); }
}

export async function createSecretUpload(upload: SecretUpload): Promise<{ url: string; expiresAt: string }> {
  const key = await getContentKeys().current(scopeOf(upload.projectId));
  try {
    const expires = Math.floor(Date.now() / 1000) + SECRET_UPLOAD_TTL_SECONDS;
    const url = new URL("/api/uploads/secret", SITE_URL);
    url.searchParams.set("project", upload.projectId);
    url.searchParams.set("secret", upload.secretId);
    url.searchParams.set("user", upload.userId);
    if (upload.connectionId) url.searchParams.set("key", upload.connectionId);
    url.searchParams.set("revision", String(upload.revision));
    url.searchParams.set("expires", String(expires));
    url.searchParams.set("version", String(key.version));
    url.searchParams.set("sig", signature(key.bytes, upload, expires));
    return { url: url.toString(), expiresAt: new Date(expires * 1000).toISOString() };
  } finally { key.bytes.fill(0); }
}

/** What a genuine address, still open, lets its holder fill. */
export async function verifySecretUpload(params: URLSearchParams): Promise<SecretUpload | null> {
  const upload: SecretUpload = {
    projectId: params.get("project") ?? "",
    secretId: params.get("secret") ?? "",
    userId: params.get("user") ?? "",
    connectionId: params.get("key"),
    revision: Number(params.get("revision") ?? NaN),
  };
  const expires = Number(params.get("expires"));
  const version = Number(params.get("version"));
  const sig = params.get("sig") ?? "";
  if (![upload.projectId, upload.secretId, upload.userId].every((id) => UUID.test(id)) ||
      (upload.connectionId !== null && !UUID.test(upload.connectionId)) ||
      !Number.isSafeInteger(upload.revision) || upload.revision < 0 ||
      !Number.isSafeInteger(expires) || expires < Math.floor(Date.now() / 1000) ||
      !Number.isSafeInteger(version) || version < 1 ||
      !/^[A-Za-z0-9_-]{43}$/.test(sig)) return null;
  try {
    const key = await getContentKeys().byVersion(scopeOf(upload.projectId), version);
    try {
      return timingSafeEqual(Buffer.from(sig), Buffer.from(signature(key.bytes, upload, expires))) ? upload : null;
    } finally { key.bytes.fill(0); }
  } catch { return null; }
}
