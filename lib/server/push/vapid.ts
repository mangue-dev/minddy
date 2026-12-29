import "server-only";

import { setVapidDetails } from "web-push";

import { resolveVapidSubject, resolveWebPushKeySource } from "@/lib/web-push-config";
import { instanceVapidPair } from "./instance-vapid";

/**
 * The server's VAPID configuration — the identity that signs each Web Push
 * (MIN-183).
 *
 * Everything starts from here because everything must be able to TURN OFF
 * here: locally without keys, in preview on a branch that doesn't have any,
 * the app should continue to run and the inbox should fill.
 * `isPushConfigured()` is therefore the short circuit that the sending chain
 * consults before doing anything — not a startup `throw`, not a `!` on
 * `process.env`.
 *
 * The pair comes from the environment file, or else from the instance itself
 * on a self-hosted edition (MIN-856, `instance-vapid.ts`). The subject is
 * `VAPID_SUBJECT`, or else the instance's HTTPS address.
 *
 * `setVapidDetails` is a MODULE state in `web-push`: calling it every send
 * would be a global rewrite per request. It is called again only when the
 * pair or the subject changes — under Fluid Compute, because the instance is
 * reused, that is once for many sends.
 */

export interface VapidKeys {
  publicKey: string;
  privateKey: string;
  subject: string;
  source: "file" | "instance";
}

/** The pair and subject in use, or `null` when Web Push is off. */
export function currentVapidKeys(): VapidKeys | null {
  const subject = resolveVapidSubject(process.env);
  if (subject.subject === null) {
    // An incorrect explicit value would make ALL sendings fail: the
    // capability is turned off, and it is said without echoing the value.
    if (subject.reason === "invalid") console.error("[push] vapid_subject_invalid");
    return null;
  }
  const keys = resolveWebPushKeySource(process.env);
  if (keys.source === "file") {
    return {
      publicKey: keys.publicKey,
      privateKey: process.env.VAPID_PRIVATE_KEY!.trim(),
      subject: subject.subject,
      source: "file",
    };
  }
  // Half a pair in the file is never completed with the instance's own.
  if (keys.source === "partial") return null;
  const pair = instanceVapidPair();
  return pair
    ? { publicKey: pair.publicKey, privateKey: pair.privateKey, subject: subject.subject, source: "instance" }
    : null;
}

/** True when a pair and a subject are there. Everything else in the sending
 * chain depends on it: false → silent no-op, never an exception. */
export function isPushConfigured(): boolean {
  return currentVapidKeys() !== null;
}

/** What `setVapidDetails` was last called with; never logged. */
let armed: string | null = null;

/**
 * Arms `web-push` with the VAPID pair. Returns `false` when there is nothing
 * to arm — the caller stops there.
 */
export function configureWebPush(): boolean {
  // The keys are read again at each call: an instance whose keys disappeared
  // or were regenerated must not keep signing with the former ones.
  const keys = currentVapidKeys();
  if (!keys) return false;
  const fingerprint = `${keys.subject}\n${keys.publicKey}\n${keys.privateKey}`;
  if (armed === fingerprint) return true;
  try {
    setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
    armed = fingerprint;
    return true;
  } catch {
    // A poorly copied key (wrong length, base64url truncated) returns HERE, at
    // first arming, and not at each sending. We say it once and turn it off.
    console.error("[push] vapid_keys_refused");
    return false;
  }
}
