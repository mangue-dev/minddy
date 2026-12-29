import "server-only";

import { generateVAPIDKeys } from "web-push";

import { getDeploymentEdition } from "@/lib/env";
import {
  getAppConfigValue,
  insertAppConfigValueIfAbsent,
  setAppConfigValue,
} from "@/lib/server/app-config";
import { INSTANCE_VAPID_PUBLIC_KEY_ENV } from "@/lib/web-push-config";

/**
 * The VAPID pair a self-hosted instance generates for itself (MIN-856), so
 * browsers receive its notifications straight from its own server, with no
 * environment variable and no relay.
 *
 * The pair is one `app_config` row: only `service_role` can read it (RLS on,
 * no policy) and the system-scope codec encrypts it whenever content
 * encryption is on. It is created the first time a self-hosted instance
 * starts without a pair in its environment file, then read into each server
 * process at startup and every minute, like the instance AI's providers.
 *
 * The file's pair always wins: while `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` or
 * `VAPID_PRIVATE_KEY` is set, nothing is generated or read here. minddy Cloud
 * never generates one.
 *
 * Only the public key is published to the environment-based readers
 * (`MINDDY_INSTANCE_VAPID_PUBLIC_KEY`, read by the capabilities and the
 * runtime configuration); the private key stays in this module.
 */

const ROW_KEY = "web_push_vapid";
const REFRESH_MS = 60_000;

export interface InstanceVapidPair {
  publicKey: string;
  privateKey: string;
  createdAt: string;
  /** The administrator who regenerated it; `null` when the instance created it. */
  createdBy: string | null;
}

interface ProcessState {
  pair: InstanceVapidPair | null;
  /** One read (and generation) at a time in this process. */
  inflight: Promise<void> | null;
  timer?: ReturnType<typeof setInterval>;
}
const STATE_KEY = Symbol.for("minddy.instanceVapid");

function processState(): ProcessState {
  const holder = globalThis as unknown as Record<symbol, ProcessState | undefined>;
  let state = holder[STATE_KEY];
  if (!state) {
    state = { pair: null, inflight: null };
    holder[STATE_KEY] = state;
  }
  return state;
}

/** Whether the environment file supplies (even half of) its own pair. */
function fileHasVapidKeys(): boolean {
  return Boolean(
    process.env.MINDDY_PUBLIC_VAPID_PUBLIC_KEY?.trim() || process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}

/** Whether this instance generates and uses its own pair. */
export function usesInstanceVapid(): boolean {
  return getDeploymentEdition() !== "cloud" && !fileHasVapidKeys();
}

function publish(pair: InstanceVapidPair | null): void {
  processState().pair = pair;
  if (pair) process.env[INSTANCE_VAPID_PUBLIC_KEY_ENV] = pair.publicKey;
  else delete process.env[INSTANCE_VAPID_PUBLIC_KEY_ENV];
}

function parseRow(raw: string | null): InstanceVapidPair | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (typeof value.public_key !== "string" || typeof value.private_key !== "string") return null;
    if (!value.public_key.trim() || !value.private_key.trim()) return null;
    return {
      publicKey: value.public_key.trim(),
      privateKey: value.private_key.trim(),
      createdAt: typeof value.created_at === "string" ? value.created_at : new Date(0).toISOString(),
      createdBy: typeof value.created_by === "string" ? value.created_by : null,
    };
  } catch {
    return null;
  }
}

function newRow(createdBy: string | null): string {
  const keys = generateVAPIDKeys();
  return JSON.stringify({
    public_key: keys.publicKey,
    private_key: keys.privateKey,
    created_at: new Date().toISOString(),
    created_by: createdBy,
  });
}

async function readOrCreate(): Promise<void> {
  if (!usesInstanceVapid()) {
    publish(null);
    return;
  }
  try {
    let pair = parseRow(await getAppConfigValue(ROW_KEY));
    if (!pair) {
      // Two processes may start together: the first row written wins and
      // both read it back, so the instance only ever signs with one pair.
      await insertAppConfigValueIfAbsent(ROW_KEY, newRow(null));
      pair = parseRow(await getAppConfigValue(ROW_KEY));
    }
    if (pair) publish(pair);
    else console.error("[push] instance_vapid_unreadable");
  } catch (error) {
    // An unreachable database keeps the pair in place and never stops the app.
    console.error("[push] instance_vapid_unavailable:", (error as Error).message);
  }
}

/**
 * Reads the instance's pair into this process, creating it the first time.
 * Concurrent calls in one process share the same read.
 */
export function hydrateInstanceVapid(): Promise<void> {
  const state = processState();
  if (!state.inflight) {
    state.inflight = readOrCreate().finally(() => {
      state.inflight = null;
    });
  }
  return state.inflight;
}

/** Called once by `instrumentation.ts`: read now, then every minute. */
export async function startInstanceVapid(): Promise<void> {
  await hydrateInstanceVapid();
  const state = processState();
  if (state.timer || getDeploymentEdition() === "cloud") return;
  state.timer = setInterval(() => void hydrateInstanceVapid(), REFRESH_MS);
  state.timer.unref?.();
}

/** The pair this process signs with when the file has none. */
export function instanceVapidPair(): InstanceVapidPair | null {
  return usesInstanceVapid() ? processState().pair : null;
}

/**
 * Replaces the pair. Every browser subscribed with the former public key is
 * refused by its push service until it subscribes again, which the app does
 * on its own the next time it opens. Other server processes switch at their
 * next read, within two minutes (the read and the `app_config` cache each
 * last a minute).
 */
export async function regenerateInstanceVapid(actorId: string): Promise<void> {
  if (!usesInstanceVapid()) throw new Error("The instance does not use its own VAPID pair");
  // A read already under way would publish the former pair after this one.
  await processState().inflight;
  const row = newRow(actorId);
  await setAppConfigValue(ROW_KEY, row);
  publish(parseRow(row));
}
