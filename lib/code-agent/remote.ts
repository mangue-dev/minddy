import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";
import type { CodeStartFailure } from "./desktop";
import type { CodeCommandInput } from "./remote-schemas";

/**
 * Driving a code agent conversation from another device of its owner
 * (MIN-1200). Client-safe and free of zod: the app shell loads it on every
 * page. The routes validate with ./remote-schemas, whose types it re-exports.
 *
 * The CLI runs on the computer that started the session. That computer's
 * desktop app tells the server it is online (a heartbeat) and what its CLIs
 * declare; another device of the same account sends it commands through the
 * server, which the desktop app claims, runs and reports.
 */

/** How often the desktop app says it is online. */
export const CODE_DEVICE_HEARTBEAT_MS = 60_000;
/** A device silent for longer is offline: two heartbeats and a half. */
export const CODE_DEVICE_FRESH_MS = 150_000;
/** A command no computer took in this time expires: the sender is told, never surprised hours later. */
export const CODE_COMMAND_TTL_MS = 60_000;

/** A desktop installation of the caller's account that is online now. */
export interface CodeDevice {
  id: string;
  /** The CLIs installed and not signed out. */
  clis: CodeAgentCli[];
  /** What each of them declares, for a model picker on a device that does not have them. */
  capabilities: Partial<Record<CodeAgentCli, CodeAgentCapabilities>>;
  seenAt: string;
}

export function isCodeDeviceOnline(device: Pick<CodeDevice, "seenAt">, now = Date.now()): boolean {
  const seen = Date.parse(device.seenAt);
  return Number.isFinite(seen) && now - seen < CODE_DEVICE_FRESH_MS;
}

/**
 * A machine that can run a code agent: a computer of the account online now,
 * its desktop app open, with at least one CLI ready. What decides whether the
 * code views show, and whether a conversation of that computer can be driven
 * from elsewhere.
 */
export function isCodeMachineAvailable(device: Pick<CodeDevice, "seenAt" | "clis">, now = Date.now()): boolean {
  return device.clis.length > 0 && isCodeDeviceOnline(device, now);
}

export type { CodeCommandInput, CodeCommandResult, CodeHeartbeat } from "./remote-schemas";

/** A command as the computer that runs the session receives it. */
export type CodeCommand = CodeCommandInput & { id: string; sessionId: string; createdAt: string };

export const CODE_COMMAND_STATUSES = ["pending", "taken", "done", "failed"] as const;
export type CodeCommandStatus = (typeof CODE_COMMAND_STATUSES)[number];

/**
 * Why a command failed, as its sender shows it: the computer went offline or
 * never took it, the CLI could not start (the start failures), or the CLI was
 * no longer there to take an answer.
 */
export type CodeCommandFailure = "device_offline" | "not_running" | CodeStartFailure;

const FAILURES: readonly CodeCommandFailure[] = [
  "device_offline", "not_running", "no_repo", "cli_missing", "unsupported", "invalid_model", "failed",
  "worktree_failed", "fork",
];

export function isCodeCommandFailure(value: unknown): value is CodeCommandFailure {
  return typeof value === "string" && (FAILURES as readonly string[]).includes(value);
}

/** Where a command stands, for its sender. A pending command past its time reads as failed. */
export interface CodeCommandState {
  id: string;
  status: CodeCommandStatus;
  reason: CodeCommandFailure | null;
}
