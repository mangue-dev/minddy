import { z } from "zod";

import { isSafeStoragePath } from "@/lib/storage-path";
import { CODE_ACCOUNT_CLIS, CODE_SHARED_ON_REQUEST_CLIS, CODE_ACCOUNT_ID, CODE_ACCOUNT_NAME_MAX, CODE_ACCOUNTS_MAX } from "./accounts";
import { CODE_AGENT_CLIS, CODE_PERMISSION_KINDS } from "./capabilities";
import { CODE_FOLDER_PATH_MAX, CODE_MESSAGE_MAX_CHARS } from "./desktop";
import { codePageContextSchema } from "./events";
import { CODE_ATTACHMENTS_MAX } from "./images";
import {
  CODE_FOLDER_LISTING_MAX, CODE_MACHINE_ICONS, CODE_MACHINE_NAME_MAX, CODE_MACHINE_PLATFORMS,
  CODE_MACHINE_REQUEST_FAILURES, CODE_REPO_FOLDER_NAME_MAX, CODE_REPO_PATHS_MAX_CHARS,
  isCodeCommandFailure,
} from "./remote";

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
    contextWindow: z.number().int().positive().optional(),
    provider: z.object({ id: text(200), label: text(200) }).optional(),
    fast: z.boolean().optional(),
  })).max(2_000),
  permissionModes: z.array(z.object({ id: text(50), kind: z.enum(CODE_PERMISSION_KINDS) })).max(20).optional(),
  livePermissionMode: z.boolean().optional(),
  liveFullAccess: z.boolean().optional(),
  stopCommand: z.boolean().optional(),
  defaultPermissionMode: text(50).nullish(),
  defaultModel: text(300).nullable(),
  interrupt: z.boolean(),
  resume: z.boolean(),
  questions: z.boolean(),
  approvals: z.boolean(),
  subagents: z.boolean(),
  workflows: z.boolean(),
  steer: z.boolean().optional(),
  switchAccount: z.boolean().optional(),
});

/** Characters of a heartbeat body the route reads at most. */
export const CODE_HEARTBEAT_MAX_CHARS = 450_000;

/** A version as the desktop app and the runner write theirs: `0.51.0`, `0.51.0-beta.1`. */
export const codeMachineVersionSchema = z.string().regex(/^\d{1,4}\.\d{1,4}\.\d{1,6}(?:-[0-9A-Za-z.-]{1,30})?$/);

export const codeHeartbeatSchema = z.object({
  clis: z.array(z.enum(CODE_AGENT_CLIS)).max(CODE_AGENT_CLIS.length),
  /** Absent from an app that predates MIN-1212: the stored ones stay. */
  platform: z.enum(CODE_MACHINE_PLATFORMS).optional(),
  version: codeMachineVersionSchema.optional(),
  /** The plan usage an older machine still sends: accepted, never read. */
  usage: z.unknown().optional(),
  /** The projects whose repository is ready on the machine. */
  repoProjects: z.array(z.uuid()).max(500).optional(),
  /** The name of each of those projects' folders: its last segment. */
  repoFolders: z.record(z.uuid(), z.string().min(1).max(CODE_REPO_FOLDER_NAME_MAX))
    .refine((folders) => Object.keys(folders).length <= 500).optional(),
  /** Where each of those folders is (MIN-1234); absent from an older machine. */
  repoPaths: z.record(z.uuid(), z.string().min(1).max(CODE_FOLDER_PATH_MAX))
    .refine((paths) => Object.values(paths).reduce((sum, path) => sum + path.length, 0) <= CODE_REPO_PATHS_MAX_CHARS)
    .optional(),
  clones: z.boolean().optional(),
  /** The accounts ready for each CLI that has several (MIN-1280), or that is shared; absent from a machine that takes one. */
  accounts: z.partialRecord(z.enum([...CODE_ACCOUNT_CLIS, ...CODE_SHARED_ON_REQUEST_CLIS]), z.array(z.object({
    id: z.string().regex(CODE_ACCOUNT_ID).nullable(), name: z.string().min(1).max(CODE_ACCOUNT_NAME_MAX).nullable(),
    /** An agent its owner lets the members run (MIN-1281). */
    shared: z.boolean().optional(),
  })).max(CODE_ACCOUNTS_MAX + 1)).optional(),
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

const messageFields = {
  text: z.string().max(CODE_MESSAGE_MAX_CHARS),
  attachments: z.array(attachmentSchema).max(CODE_ATTACHMENTS_MAX).optional(),
  model: text(200).nullable(),
  effort: text(50).nullable(),
  /** Absent from an older page: the session's own stays. */
  fastMode: z.boolean().optional(),
  permissionMode: text(50).nullable(),
};

const notEmpty = (input: { text: string; attachments?: unknown[] }) =>
  input.text.trim().length > 0 || (input.attachments?.length ?? 0) > 0;

/** What another device asks the machine that runs a session to do. */
export const codeCommandInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("send"),
    ...messageFields,
    /** Waits for the running turn to end, rather than going into it or stopping it. */
    afterTurn: z.boolean().optional(),
  }).strict().refine(notEmpty, { message: "Empty message" }),
  /**
   * Starts a conversation another device created for this machine
   * (MIN-1212): its CLI, with its first message, in a worktree when
   * `worktree` asks for one (MIN-1233). `branch` and `fromFork` are what the
   * entry point knows to make it, as for a conversation started here.
   */
  z.object({
    kind: z.literal("start"),
    ...messageFields,
    branch: text(250).nullable().optional(),
    fromFork: z.boolean().optional(),
    worktree: z.boolean().optional(),
    /** What minddy attached to the first message (MIN-1290). */
    context: codePageContextSchema.optional(),
  }).strict().refine(notEmpty, { message: "Empty message" }),
  z.object({ kind: z.literal("interrupt") }).strict(),
  z.object({ kind: z.literal("respond"), requestId: text(200), answer: answerSchema }).strict(),
  /** Changes the permission mode of the running turn (MIN-1317), on a machine whose CLI declares `livePermissionMode` or `liveFullAccess`. */
  z.object({ kind: z.literal("permission_mode"), mode: text(50) }).strict(),
  /** Stops one command the agent left in the background (MIN-1334), on a machine whose CLI declares `stopCommand`. */
  z.object({ kind: z.literal("stop_command"), toolId: text(200) }).strict(),
]);
export type CodeCommandInput = z.infer<typeof codeCommandInputSchema>;

/** What the computer reports once it ran a command it took. */
export const codeCommandResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("done") }).strict(),
  z.object({
    status: z.literal("failed"),
    reason: z.string().refine(isCodeCommandFailure, { message: "Unknown reason" }),
    /**
     * Git's words, which a runner that predates MIN-1344 still sends:
     * accepted, never read. Refusing them lost the failure they came with.
     */
    message: z.unknown().optional(),
  }).strict(),
]);
export type CodeCommandResult = z.infer<typeof codeCommandResultSchema>;

/** What a runner says of a command it took and has not run yet: it clones the repository, or is done cloning (MIN-1344). */
export const codeCommandProgressSchema = z.object({ status: z.literal("taken"), cloning: z.boolean() }).strict();

/** A machine's name and icon, as its owner changes them (MIN-1212). */
export const codeMachinePatchSchema = z.object({
  name: z.string().trim().min(1).max(CODE_MACHINE_NAME_MAX).nullable().optional(),
  icon: z.enum(CODE_MACHINE_ICONS).nullable().optional(),
}).strict().refine((patch) => patch.name !== undefined || patch.icon !== undefined, { message: "Empty change" });
export type CodeMachinePatch = z.infer<typeof codeMachinePatchSchema>;

const folderPath = z.string().min(1).max(4_000).refine((value) => !value.includes("\0"), { message: "Invalid path" });

/** A request to a runner (MIN-1212): browse its folders, or link one to a project. */
export const codeMachineRequestInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("browse"), path: folderPath.nullable() }).strict(),
  z.object({ kind: z.literal("link_repo"), projectId: z.uuid(), path: folderPath }).strict(),
]);

/** A request as the machine takes it: one of its owner's, or the server's for the plans (MIN-1431). */
export const codeMachineStoredRequestSchema = z.union([
  codeMachineRequestInputSchema,
  z.object({ kind: z.literal("usage") }).strict(),
]);

/** Bytes of a machine's reading: its column takes 20,000, spaces included. */
export const CODE_USAGE_MAX_BYTES = 15_000;

/** How much of each plan a machine's CLIs have used, by `codePlanKey` (MIN-1431). */
export const codeMachineUsageSchema = z.object({
  plans: z.record(
    z.string().regex(new RegExp(`^(?:${CODE_AGENT_CLIS.join("|")})(?::[0-9a-f]{12})?$`)),
    z.object({
      cli: z.enum(CODE_AGENT_CLIS),
      windows: z.array(z.object({
        period: z.enum(["session", "week", "month", "other"]),
        model: z.string().max(100).nullable(),
        percent: z.number().min(0).max(100),
        resetsAt: z.number().nonnegative().max(8.64e15).nullable(),
      })).max(20),
    }),
  ).refine((plans) => Object.entries(plans).every(([key, plan]) => key.split(":")[0] === plan.cli), { message: "Another CLI's plan" }),
}).strict().refine((usage) => new TextEncoder().encode(JSON.stringify(usage)).length <= CODE_USAGE_MAX_BYTES, { message: "Too large" });

const folderListingSchema = z.object({
  path: folderPath,
  parent: folderPath.nullable(),
  repo: z.boolean(),
  folders: z.array(z.object({ name: z.string().min(1).max(1_000), path: folderPath, repo: z.boolean() }).strict())
    .max(CODE_FOLDER_LISTING_MAX),
  truncated: z.boolean(),
  places: z.array(z.object({
    kind: z.enum(["home", "drive"]), label: z.string().min(1).max(100), path: folderPath,
  }).strict()).max(30),
}).strict();

/** What the runner answers once it ran a request. */
export const codeMachineRequestAnswerSchema = z.union([
  z.object({ status: z.literal("done"), listing: folderListingSchema }).strict(),
  z.object({ status: z.literal("done"), folderName: z.string().min(1).max(1_000) }).strict(),
  z.object({ status: z.literal("failed"), reason: z.enum(CODE_MACHINE_REQUEST_FAILURES) }).strict(),
]);
