import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { app, Notification, safeStorage } from "electron";

import { LOCAL_INSTANCE_ORIGIN, parseEnvFile } from "@/lib/desktop/local-account";
import {
  CRON_SECRET_KEY,
  ENCRYPTION_MAINTENANCE_PATH,
  ENCRYPTION_ROOT_KEY,
  readMaintenancePass,
  runEncryptionCatchUp,
  withCronSecret,
  withLocalEncryption,
  type CatchUpOutcome,
  type LocalEncryptionUpdate,
} from "@/lib/desktop/local-encryption";
import { MANAGED_INSTALL_MARKER } from "@/lib/desktop/local-installer";

/** The catch-up state of the local instance, kept with the app's settings. */
const STATE_FILE = "local-encryption.json";
/** A keychain-sealed copy of the root key, outside the installation folder. */
const ROOT_KEY_FILE = "local-root-key.json";

interface CatchUpState {
  root: string;
  /** Set when the app switched encryption on; cleared once the content is encrypted. */
  pending: boolean;
  last?: CatchUpOutcome & { finishedAt: string };
}

let running: AbortController | null = null;

function stateFile(): string {
  return path.join(app.getPath("userData"), STATE_FILE);
}

function readState(root: string): CatchUpState {
  try {
    const raw = JSON.parse(readFileSync(stateFile(), "utf8")) as Partial<CatchUpState>;
    if (raw.root === root && typeof raw.pending === "boolean") return raw as CatchUpState;
  } catch {
    // No state yet.
  }
  return { root, pending: false };
}

function writeState(state: CatchUpState): void {
  try {
    writeFileSync(stateFile(), `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  } catch {
    console.warn("[local-encryption] the catch-up state could not be saved.");
  }
}

const generateKey = () => randomBytes(32).toString("hex");

function rootKeyFile(): string {
  return path.join(app.getPath("userData"), ROOT_KEY_FILE);
}

/**
 * The root key the app last saw in the instance it manages. The Supabase
 * volumes outlive the installation folder, so a reinstall into a new folder
 * finds the same database: it must reuse this key, or the content it
 * encrypted becomes unreadable. Null without a system keychain.
 */
async function rememberedRootKey(): Promise<string | null> {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return null;
    const stored = JSON.parse(readFileSync(rootKeyFile(), "utf8")) as { key?: unknown };
    if (typeof stored.key !== "string") return null;
    const decrypted = await safeStorage.decryptStringAsync(Buffer.from(stored.key, "base64"));
    const key = decrypted.result;
    if (!/^[a-fA-F0-9]{64}$/.test(key)) return null;
    // The keychain rotated its key: seal the copy again under the current one.
    if (decrypted.shouldReEncrypt) await rememberRootKey(key);
    return key;
  } catch {
    return null;
  }
}

async function rememberRootKey(key: string): Promise<void> {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return;
    const sealed = (await safeStorage.encryptStringAsync(key)).toString("base64");
    writeFileSync(rootKeyFile(), `${JSON.stringify({ key: sealed }, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  } catch {
    console.warn("[local-encryption] the root key copy could not be saved in the system keychain.");
  }
}

/**
 * Writes the installation's encryption choice into its `.env.local`. When an
 * installed instance is switched on, the next catch-up reports its progress.
 * The root key is kept in the system keychain as well, and reused when a
 * reinstall starts from an empty file.
 */
export async function writeLocalEncryption(root: string): Promise<LocalEncryptionUpdate> {
  const envFile = path.join(root, ".env.local");
  const before = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
  const remembered = await rememberedRootKey();
  const update = withLocalEncryption(before, () => remembered ?? generateKey());
  if (update.problem) {
    console.warn(`[local-encryption] .env.local left unchanged: ${update.problem}.`);
    return update;
  }
  if (update.text !== before) writeFileSync(envFile, update.text, { encoding: "utf8", mode: 0o600 });
  if (update.change === "enabled") {
    console.info("[local-encryption] content encryption switched on for the local instance.");
    writeState({ ...readState(root), root, pending: true });
  }
  const key = parseEnvFile(update.text)[ENCRYPTION_ROOT_KEY];
  if (key && key !== remembered) await rememberRootKey(key);
  return update;
}

/**
 * Before an instance the app installed starts: encryption on, and the secret
 * the app sends to its maintenance route. A folder the person installed
 * themselves keeps the choice they made. Returns the secret when the app
 * should drive the maintenance passes.
 */
export async function prepareLocalEncryption(root: string): Promise<string | null> {
  if (!existsSync(path.join(root, MANAGED_INSTALL_MARKER))) return null;
  const envFile = path.join(root, ".env.local");
  // The installer writes the file first: without it, this folder was never set up.
  if (!existsSync(envFile)) return null;
  if ((await writeLocalEncryption(root)).problem) return null;
  const text = readFileSync(envFile, "utf8");
  const withSecret = withCronSecret(text, generateKey);
  if (withSecret !== text) writeFileSync(envFile, withSecret, { encoding: "utf8", mode: 0o600 });
  return parseEnvFile(withSecret)[CRON_SECRET_KEY] ?? null;
}

function notify(title: string, body: string): void {
  if (Notification.isSupported()) new Notification({ title, body }).show();
}

async function maintenancePass(secret: string, signal: AbortSignal) {
  const response = await fetch(`${LOCAL_INSTANCE_ORIGIN}${ENCRYPTION_MAINTENANCE_PATH}`, {
    headers: { authorization: `Bearer ${secret}` },
    // The route stops itself after about 50 seconds.
    signal: AbortSignal.any([signal, AbortSignal.timeout(90_000)]),
  });
  const body: unknown = await response.json().catch(() => null);
  return readMaintenancePass(response.status, body);
}

/**
 * Encrypts what the instance still holds in clear, in the background: the
 * window is already usable. It also runs the key rotation and cleanup of the
 * hourly job: the local scheduler (MIN-865) calls that job too, once an hour
 * while minddy runs, but this loop goes on until nothing is left.
 */
export function startEncryptionCatchUp(root: string, secret: string): void {
  stopEncryptionCatchUp();
  const controller = new AbortController();
  running = controller;
  const pending = readState(root).pending;
  if (pending) {
    notify("Encrypting your local content", "minddy is encrypting what this computer already holds. You can keep working.");
  }
  void runEncryptionCatchUp({
    signal: controller.signal,
    pass: (signal) => maintenancePass(secret, signal),
    pause: (signal) => delay(1_000, undefined, { signal }),
  }).then((outcome) => {
    if (running === controller) running = null;
    if (outcome.result === "stopped") return;
    const done = outcome.result === "complete" || outcome.result === "incomplete";
    console.info(`[local-encryption] ${outcome.result} after ${outcome.passes} passes (${outcome.progress} items)${
      outcome.failedDomains.length > 0 ? `; still failing: ${outcome.failedDomains.join(", ")}` : ""}.`);
    writeState({ root, pending: pending && !done, last: { ...outcome, finishedAt: new Date().toISOString() } });
    if (!pending) return;
    if (outcome.result === "complete") {
      notify("Your local content is encrypted", "minddy finished encrypting the content on this computer.");
    } else if (done) {
      notify("Encryption finished with errors", "Some items could not be encrypted. minddy tries again each time the local instance starts.");
    } else {
      notify("Encryption is not finished", "minddy will continue the next time the local instance starts.");
    }
  });
}

export function stopEncryptionCatchUp(): void {
  running?.abort();
  running = null;
}
