import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { RUNNER_TOKEN_PATTERN } from "@/lib/code-agent/runner-protocol";

/**
 * The runner's machine token (MIN-1212), saved once when it pairs. The file
 * is readable by the account that runs the runner only: mode 0600 on macOS
 * and Linux; on Windows, an access list that keeps the account itself and
 * SYSTEM and drops what the folder passes down. Accounts are named by SID,
 * since group names change with the language of Windows.
 */

export interface RunnerCredentials {
  /** The minddy instance, as `https://host`. */
  origin: string;
  deviceId: string;
  token: string;
  /** The minddy account it was paired with, as shown when it was. */
  account?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseCredentials(text: string): RunnerCredentials | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const { origin, deviceId, token, account } = value as Record<string, unknown>;
  if (typeof origin !== "string" || typeof deviceId !== "string" || typeof token !== "string") return null;
  if (!UUID.test(deviceId) || !RUNNER_TOKEN_PATTERN.test(token)) return null;
  try {
    const url = new URL(origin);
    if (url.origin !== origin || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  } catch {
    return null;
  }
  return { origin, deviceId, token, ...(typeof account === "string" && account ? { account } : {}) };
}

export function readCredentials(file: string): RunnerCredentials | null {
  if (!existsSync(file)) return null;
  try {
    return parseCredentials(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** The `icacls` arguments that leave `file` to the current account and SYSTEM. */
export function windowsAclArguments(file: string, userSid: string): string[] {
  return [file, "/inheritance:r", "/grant:r", `*${userSid}:F`, "*S-1-5-18:F"];
}

/** The current account's SID, from `whoami /user`. */
function currentWindowsSid(): string {
  const output = execFileSync("whoami", ["/user", "/fo", "csv", "/nh"], { encoding: "utf8", windowsHide: true });
  const sid = /"(S-1-[\d-]+)"/.exec(output)?.[1];
  if (!sid) throw new Error("Could not read the SID of the current Windows account.");
  return sid;
}

export function writeCredentials(file: string, credentials: RunnerCredentials): void {
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(credentials, null, 2)}\n`, { mode: 0o600 });
  if (process.platform === "win32") {
    execFileSync("icacls", windowsAclArguments(temporary, currentWindowsSid()), { stdio: "ignore", windowsHide: true });
  } else {
    chmodSync(temporary, 0o600);
  }
  renameSync(temporary, file);
}

export function removeCredentials(file: string): void {
  rmSync(file, { force: true });
}
