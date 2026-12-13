/**
 * Where this instance's Web Push identity comes from (MIN-856): the
 * environment file's VAPID pair, or the pair a self-hosted instance generates
 * for itself and keeps in its database.
 *
 * Pure, so the capabilities, the runtime configuration and the server agree
 * on the same reading. The server publishes the public key of the generated
 * pair in `MINDDY_INSTANCE_VAPID_PUBLIC_KEY` (`lib/server/push/instance-vapid.ts`);
 * the private key never leaves that module.
 */

export type WebPushEnvironment = Record<string, string | undefined>;

/** Published by the server when the instance holds its own pair. */
export const INSTANCE_VAPID_PUBLIC_KEY_ENV = "MINDDY_INSTANCE_VAPID_PUBLIC_KEY";

const FILE_PUBLIC_KEY = "MINDDY_PUBLIC_VAPID_PUBLIC_KEY";
const FILE_PRIVATE_KEY = "VAPID_PRIVATE_KEY";

const value = (env: WebPushEnvironment, key: string): string | null =>
  env[key]?.trim() || null;

export type WebPushKeySource =
  /** Both halves are in the environment file: they win. */
  | { source: "file"; publicKey: string }
  /** The instance generated its pair (self-hosted, nothing in the file). */
  | { source: "instance"; publicKey: string }
  /** One half only in the file: never mixed with a generated pair. */
  | { source: "partial"; missing: string[] }
  | { source: "none" };

export function resolveWebPushKeySource(env: WebPushEnvironment): WebPushKeySource {
  const filePublic = value(env, FILE_PUBLIC_KEY);
  const filePrivate = value(env, FILE_PRIVATE_KEY);
  if (filePublic && filePrivate) return { source: "file", publicKey: filePublic };
  if (filePublic || filePrivate) {
    return { source: "partial", missing: [filePublic ? FILE_PRIVATE_KEY : FILE_PUBLIC_KEY] };
  }
  const instancePublic = value(env, INSTANCE_VAPID_PUBLIC_KEY_ENV);
  return instancePublic ? { source: "instance", publicKey: instancePublic } : { source: "none" };
}

export type VapidSubject =
  | { subject: string; source: "file" | "address" }
  /** `VAPID_SUBJECT` is set to something RFC 8292 does not accept. */
  | { subject: null; reason: "invalid" }
  /** No `VAPID_SUBJECT`, and the instance's address is not HTTPS. */
  | { subject: null; reason: "needs_https" };

const acceptedSubject = (subject: string) =>
  subject.startsWith("mailto:") || subject.startsWith("https://");

/**
 * The contact the push services see: `VAPID_SUBJECT` when it is set, else
 * the instance's own HTTPS address. A wrong explicit value is reported, never
 * replaced: the operator meant something else.
 */
export function resolveVapidSubject(env: WebPushEnvironment): VapidSubject {
  const explicit = value(env, "VAPID_SUBJECT");
  if (explicit) {
    return acceptedSubject(explicit) ? { subject: explicit, source: "file" } : { subject: null, reason: "invalid" };
  }
  try {
    const url = new URL(value(env, "MINDDY_PUBLIC_APP_URL") ?? "");
    if (url.protocol === "https:") return { subject: url.origin, source: "address" };
  } catch {
    // An invalid address is refused at startup by the runtime configuration.
  }
  return { subject: null, reason: "needs_https" };
}

/** The public key browsers subscribe with, or `null` when Web Push is off. */
export function webPushPublicKey(env: WebPushEnvironment): string | null {
  const keys = resolveWebPushKeySource(env);
  if (keys.source !== "file" && keys.source !== "instance") return null;
  return resolveVapidSubject(env).subject ? keys.publicKey : null;
}
