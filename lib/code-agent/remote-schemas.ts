import { z } from "zod";

import { isSafeStoragePath } from "@/lib/storage-path";
import { CODE_AGENT_CLIS, CODE_PERMISSION_KINDS } from "./capabilities";
import { CODE_MESSAGE_MAX_CHARS } from "./desktop";
import { CODE_ATTACHMENTS_MAX } from "./images";
import { isCodeCommandFailure } from "./remote";

/**
 * What the remote-driving routes validate (MIN-1200): a computer's heartbeat,
 * a command another device sends, and the result the computer reports. Apart
 * from ./remote so that zod stays out of the app shell, which loads that one.
 */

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

/** What the computer reports once it ran a command it took. */
export const codeCommandResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("done") }).strict(),
  z.object({
    status: z.literal("failed"),
    reason: z.string().refine(isCodeCommandFailure, { message: "Unknown reason" }),
  }).strict(),
]);
export type CodeCommandResult = z.infer<typeof codeCommandResultSchema>;
