/**
 * Content encryption of a local instance the desktop app installed (MIN-1141).
 *
 * The installer writes `.env.local` before the first bootstrap. Releases whose
 * bootstrap took any existing file for an earlier installation left those
 * instances with `MINDDY_CONTENT_ENCRYPTION_ENABLED=false`, against what the
 * guide promises. The app therefore writes the choice itself: a new
 * installation starts encrypted, and an instance it installed earlier is
 * switched on at its next start. The application's own maintenance route then
 * encrypts the rows written in clear, in bounded passes the app drives, since
 * a local instance has no scheduler.
 *
 * Everything here is pure; `desktop/src/local-encryption.ts` runs it.
 */

import { parseEnvFile } from "./local-account";
import { withEnvValue } from "./local-installer";

export const ENCRYPTION_FLAG = "MINDDY_CONTENT_ENCRYPTION_ENABLED";
export const ENCRYPTION_ROOT_KEY = "MINDDY_DATA_ROOT_KEY";
export const CRON_SECRET_KEY = "CRON_SECRET";

/** The application route that runs one bounded encryption pass. */
export const ENCRYPTION_MAINTENANCE_PATH = "/api/cron/encryption-maintenance";

/** Keys only a completed bootstrap writes: an instance that already holds data. */
const INSTALLED_KEYS = ["MINDDY_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];

export type LocalEncryptionChange =
  /** Nothing to write: encryption is on, or the file cannot be changed safely. */
  | "none"
  /** A new installation: encryption on before any content exists. */
  | "added"
  /** An installed instance switched on: content written in clear needs a pass. */
  | "enabled";

export interface LocalEncryptionUpdate {
  text: string;
  change: LocalEncryptionChange;
  /** Why the file was left as it is; the bootstrap reports the same problem. */
  problem?: "missing_root" | "invalid_root" | "invalid_flag";
}

/**
 * Turns encryption on in an instance's `.env.local`, keeping every other line.
 *
 * A saved root key is never replaced: with the flag off, saved provider
 * credentials are still sealed under it. A missing root is generated only when
 * no flag was ever written, so nothing can have been sealed yet.
 */
export function withLocalEncryption(envText: string, generateKey: () => string): LocalEncryptionUpdate {
  const env = parseEnvFile(envText);
  const flag = env[ENCRYPTION_FLAG] || undefined;
  const root = env[ENCRYPTION_ROOT_KEY] || undefined;
  if (root && !/^[a-fA-F0-9]{64}$/.test(root)) return { text: envText, change: "none", problem: "invalid_root" };
  if (flag !== undefined && flag !== "true" && flag !== "false") {
    return { text: envText, change: "none", problem: "invalid_flag" };
  }
  if (flag !== undefined && !root) return { text: envText, change: "none", problem: "missing_root" };
  if (flag === "true") return { text: envText, change: "none" };

  let text = root ? envText : withEnvValue(envText, ENCRYPTION_ROOT_KEY, generateKey());
  text = withEnvValue(text, ENCRYPTION_FLAG, "true");
  const installed = INSTALLED_KEYS.some((key) => Boolean(env[key]));
  return { text, change: flag === "false" || installed ? "enabled" : "added" };
}

/** The secret the app sends to the maintenance route; an existing one is kept. */
export function withCronSecret(envText: string, generateKey: () => string): string {
  return parseEnvFile(envText)[CRON_SECRET_KEY] ? envText : withEnvValue(envText, CRON_SECRET_KEY, generateKey());
}

/**
 * Counters that mean a pass changed something, so another may find more.
 * `verified` is not one: the project icon pass checks every icon again on each
 * run, so an instance with one icon would never reach a pass with no progress.
 */
const PROGRESS_COUNTERS = ["migrated", "encrypted", "scrubbed", "rotated", "marked", "advanced", "purged"];

export type MaintenancePass =
  | { kind: "disabled" }
  | { kind: "unauthorized" }
  | { kind: "error" }
  | { kind: "pass"; progress: number; unfinished: boolean; failedDomains: string[] };

/**
 * Reads one answer of the maintenance route. Only its fixed keys and counters
 * are read, never row content (the route returns none).
 */
export function readMaintenancePass(status: number, body: unknown): MaintenancePass {
  if (status === 401) return { kind: "unauthorized" };
  if (!body || typeof body !== "object" || Array.isArray(body)) return { kind: "error" };
  const result = body as Record<string, unknown>;
  if (result.skipped === true) return { kind: "disabled" };
  if (typeof result.error === "string") return { kind: "error" };
  if (status !== 200 && status !== 503) return { kind: "error" };
  let progress = 0;
  let unfinished = false;
  const failedDomains: string[] = [];
  for (const [domain, value] of Object.entries(result)) {
    if (domain === "invitation_failed" && value === true) failedDomains.push("invitations");
    // A domain the pass had no time to start is settled as null.
    if (value === null) unfinished = true;
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const batch = value as Record<string, unknown>;
    if (batch.interrupted === true) unfinished = true;
    if (batch.failed === true || (typeof batch.failed === "number" && batch.failed > 0)) failedDomains.push(domain);
    for (const counter of PROGRESS_COUNTERS) {
      const count = batch[counter];
      if (typeof count === "number" && Number.isSafeInteger(count) && count > 0) progress += count;
    }
  }
  return { kind: "pass", progress, unfinished, failedDomains };
}

export type CatchUpResult =
  /** No pass has anything left to encrypt. */
  | "complete"
  /** Nothing left to try, but some domains still fail. */
  | "incomplete"
  /** The running instance does not have encryption on yet (started before the switch). */
  | "disabled"
  /** The route refused the app, or kept failing. */
  | "failed"
  /** The pass limit was reached while passes still made progress. */
  | "unfinished"
  /** The instance stopped first. */
  | "stopped";

export interface CatchUpOutcome {
  result: CatchUpResult;
  passes: number;
  /** Rows and objects the passes encrypted, rotated or cleaned. */
  progress: number;
  failedDomains: string[];
}

export interface CatchUpOptions {
  pass: (signal: AbortSignal) => Promise<MaintenancePass>;
  signal: AbortSignal;
  /** Called after each pass that changed something. */
  onProgress?: (progress: number) => void;
  pause?: (signal: AbortSignal) => Promise<void>;
  maxPasses?: number;
  maxErrors?: number;
}

/**
 * Runs maintenance passes until one finds nothing left to do. The instance
 * stays usable: each pass is bounded by the route and runs one after another.
 */
export async function runEncryptionCatchUp(options: CatchUpOptions): Promise<CatchUpOutcome> {
  const maxPasses = options.maxPasses ?? 1_000;
  const maxErrors = options.maxErrors ?? 3;
  let passes = 0;
  let progress = 0;
  let errors = 0;
  let failedDomains: string[] = [];
  const outcome = (result: CatchUpResult): CatchUpOutcome => ({ result, passes, progress, failedDomains });

  while (passes < maxPasses) {
    if (options.signal.aborted) return outcome("stopped");
    let pass: MaintenancePass;
    try {
      pass = await options.pass(options.signal);
    } catch {
      if (options.signal.aborted) return outcome("stopped");
      pass = { kind: "error" };
    }
    passes++;
    if (pass.kind === "disabled") return outcome("disabled");
    if (pass.kind === "unauthorized") return outcome("failed");
    if (pass.kind === "error") {
      errors++;
      if (errors >= maxErrors) return outcome("failed");
    } else {
      errors = 0;
      failedDomains = pass.failedDomains;
      progress += pass.progress;
      if (pass.progress > 0) options.onProgress?.(progress);
      if (pass.progress === 0 && !pass.unfinished) {
        return outcome(pass.failedDomains.length > 0 ? "incomplete" : "complete");
      }
    }
    try {
      await options.pause?.(options.signal);
    } catch {
      return outcome("stopped");
    }
  }
  return outcome("unfinished");
}
