import { z } from "zod";

import { isSafeStoragePath } from "@/lib/storage-path";
import {
  CODE_AGENT_CLIS, CODE_PERMISSION_KINDS, type CodeAgentCapabilities, type CodeAgentCli,
} from "./capabilities";
import { CODE_MESSAGE_MAX_CHARS, type CodeStartFailure } from "./desktop";
import { CODE_ATTACHMENTS_MAX } from "./images";

/**
 * Driving a code agent conversation from another device of its owner
 * (MIN-1200). Client-safe: the routes validate with these schemas, and the
 * desktop app and the other devices are typed by them.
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

const text = (max: number) => z.string().trim().min(1).max(max);

const capabilitiesSchema = z.object({
  models: z.array(z.object({
    id: text(300),
    label: z.string().max(300),
    resolvedId: text(300).optional(),
    efforts: z.array(text(50)).max(20),
    defaultEffort: text(50).nullish(),
    provider: z.object({ id: text(200), label: text(200) }).optional(),
    fast: z.boolean().optional(),
  })).max(2_000),
  permissionModes: z.array(z.object({ id: text(50), kind: z.enum(CODE_PERMISSION_KINDS) })).max(20).optional(),
  defaultPermissionMode: text(50).nullish(),
  defaultModel: text(300).nullable(),
  interrupt: z.boolean(),
  resume: z.boolean(),
  questions: z.boolean(),
  approvals: z.boolean(),
  subagents: z.boolean(),
  workflows: z.boolean(),
  steer: z.boolean().optional(),
});

/** Characters of a heartbeat body the route reads at most. */
export const CODE_HEARTBEAT_MAX_CHARS = 450_000;

export const codeHeartbeatSchema = z.object({
  clis: z.array(z.enum(CODE_AGENT_CLIS)).max(CODE_AGENT_CLIS.length),
  /**
   * Sent when it changed; absent, the stored one stays. A CLI whose
   * declaration does not read is left out rather than the heartbeat refused:
   * the computer still shows online, without that CLI's model list.
   */
  capabilities: z.partialRecord(z.enum(CODE_AGENT_CLIS), capabilitiesSchema.optional().catch(undefined)).optional(),
}).strict();
export type CodeHeartbeat = z.infer<typeof codeHeartbeatSchema>;

/** A file sent with a remote message: already in the owner's own chat storage. */
const attachmentSchema = z.object({
  storage_path: z.string().refine((path) => path.startsWith("chat/") && isSafeStoragePath(path),
    { message: "Invalid storage path" }),
  file_name: text(255),
  mime_type: z.string().max(255),
  size_bytes: z.number().int().min(0),
});

const answerSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("question"),
    answers: z.array(z.object({ question: z.string().max(4_000), answer: z.string().max(10_000) })).max(4),
  }).strict(),
  z.object({ kind: z.literal("approval"), decision: z.enum(["allow", "deny"]) }).strict(),
]);

/** What another device asks the computer that runs a session to do. */
export const codeCommandInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("send"),
    text: z.string().max(CODE_MESSAGE_MAX_CHARS),
    attachments: z.array(attachmentSchema).max(CODE_ATTACHMENTS_MAX).optional(),
    model: text(200).nullable(),
    effort: text(50).nullable(),
    /** Absent from an older page: the session's own stays. */
    fastMode: z.boolean().optional(),
    permissionMode: text(50).nullable(),
    /** Waits for the running turn to end, rather than going into it or stopping it. */
    afterTurn: z.boolean().optional(),
  }).strict().refine((input) => input.text.trim().length > 0 || (input.attachments?.length ?? 0) > 0, {
    message: "Empty message",
  }),
  z.object({ kind: z.literal("interrupt") }).strict(),
  z.object({ kind: z.literal("respond"), requestId: text(200), answer: answerSchema }).strict(),
]);
export type CodeCommandInput = z.infer<typeof codeCommandInputSchema>;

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

/** What the computer reports once it ran a command it took. */
export const codeCommandResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("done") }).strict(),
  z.object({
    status: z.literal("failed"),
    reason: z.string().refine(isCodeCommandFailure, { message: "Unknown reason" }),
  }).strict(),
]);
export type CodeCommandResult = z.infer<typeof codeCommandResultSchema>;
