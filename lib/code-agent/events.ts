import { z } from "zod";

import {
  CODE_ATTACHMENTS_MAX, CODE_IMAGE_PREVIEW_MAX_CHARS, CODE_IMAGES_MAX, CODE_SERVER_PAGE_TITLE_MAX, type CodeFoundImage,
} from "./images";
import { CODE_REPLIES_MAX, CODE_REPLY_MAX_CHARS } from "./next-replies";
import { parseCodePageContext } from "./page-context";
import { CODE_NOTE_MAX_CHARS, CODE_NOTE_PEERS, CODE_NOTES_MAX } from "./side-chat";
import { TEST_FAILURE_NAME_MAX, TEST_FAILURES_MAX, type TestReport } from "./test-runs";
import { CODE_TODO_STATUSES, CODE_TODO_TEXT_MAX, CODE_TODOS_MAX } from "./todos";
import { CODE_DIFF_PATCH_MAX_CHARS } from "./turn-diff";
import { CODE_REMOTE_MAX_CHARS, CODE_REMOTES_MAX, CODE_WORKED_BRANCHES_MAX } from "./worked-branches";

/**
 * The internal event format of the code agent (MIN-1132): what every CLI
 * adapter (Claude Code, Codex, OpenCode, ACP) translates its own stream into, what
 * the desktop sends to the chat over IPC, and what a session persists.
 *
 * Deliberately small. It names what the chat shows, not what a CLI says: an
 * adapter maps `Bash`, `exec_command` or a `bash` tool part to one `command`
 * tool, and drops what has no place on screen. The recorded protocols in
 * `lib/code-agent/fixtures/` are the reference the format was checked against.
 *
 * Client-safe: the renderer, the desktop main process and the API share it.
 */

/** Bumped when a persisted event changes shape, so readers can adapt old rows. */
export const CODE_EVENT_FORMAT_VERSION = 1;

/** Characters of a tool result kept in a persisted event; the rest is cut. */
export const CODE_TOOL_OUTPUT_MAX_CHARS = 16_000;
/** Characters of a message, reasoning trace or question kept in one event. */
export const CODE_TEXT_MAX_CHARS = 200_000;
/** Events accepted in one persistence batch. */
export const CODE_EVENT_BATCH_MAX = 200;
/** Size of one persistence batch the API accepts, as JSON text. */
export const CODE_EVENT_BATCH_MAX_CHARS = 4_000_000;
/**
 * Where the client cuts a batch. Well under the limit above: a character
 * takes up to 3 bytes, and a serverless request holds 4.5 MB.
 */
export const CODE_EVENT_BATCH_CHARS = 1_000_000;

export { CODE_ATTACHMENTS_MAX, CODE_IMAGE_PREVIEW_MAX_CHARS, CODE_IMAGES_MAX } from "./images";

const id = z.string().min(1).max(200);
const shortText = z.string().max(2_000);
const longText = z.string().max(CODE_TEXT_MAX_CHARS);
const optionalLabel = z.string().max(200).nullable().optional();

/** The image formats a preview may take: what every browser shows, and nothing that runs. */
export const CODE_IMAGE_PREVIEW_PATTERN = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/**
 * An image the agent read with a tool or named in its text, with a small copy
 * the chat shows wherever the conversation is read. `name` is a path inside
 * the worktree or a file name, never an absolute path of the computer.
 */
export const codeImageSchema = z.object({
  name: z.string().min(1).max(500),
  /** In a text: the address as the agent wrote it, which the image answers. */
  src: z.string().max(2_000).optional(),
  preview: z.string().max(CODE_IMAGE_PREVIEW_MAX_CHARS).regex(CODE_IMAGE_PREVIEW_PATTERN),
  width: z.number().int().positive().max(100_000).optional(),
  height: z.number().int().positive().max(100_000).optional(),
});

export type CodeImage = z.infer<typeof codeImageSchema>;

/** The home page of a local server the agent left running (MIN-1375): its title and a small picture of its top. */
export const codeServerPageSchema = z.object({
  title: z.string().max(CODE_SERVER_PAGE_TITLE_MAX).optional(),
  preview: z.string().max(CODE_IMAGE_PREVIEW_MAX_CHARS).regex(CODE_IMAGE_PREVIEW_PATTERN).optional(),
});

export type CodeServerPage = z.infer<typeof codeServerPageSchema>;

const count = z.number().int().nonnegative().max(1_000_000_000);

/**
 * How the tests a command ran went (MIN-1380). A result carries it only when
 * its output is cut: test runners write their totals at the end. The chat
 * reads any other from the output itself.
 */
export const codeTestReportSchema = z.object({
  passed: count, failed: count, skipped: count,
  failedFiles: count.optional(),
  durationMs: count.optional(),
  failures: z.array(z.string().max(TEST_FAILURE_NAME_MAX)).max(TEST_FAILURES_MAX).optional(),
}) satisfies z.ZodType<TestReport>;

/**
 * A file the person sent with a message, as Numo's chat stores one: the
 * object in their own `chat/{uid}` storage, which the conversation shows.
 */
export const codeAttachmentSchema = z.object({
  storage_path: z.string().min(1).max(1_000),
  file_name: z.string().min(1).max(255),
  mime_type: z.string().max(200),
  size_bytes: z.number().int().nonnegative(),
});

export type CodeAttachment = z.infer<typeof codeAttachmentSchema>;

/** The minddy context sent with a message (MIN-1290): its known fields, bounded (page-context.ts). */
export const codePageContextSchema = z.record(z.string(), z.unknown()).transform((value) => parseCodePageContext(value));

const images = z.array(codeImageSchema).max(CODE_IMAGES_MAX).optional();
const moreImages = z.number().int().positive().max(10_000).optional();

/**
 * What a tool call does, as the chat describes it. `name` on the event keeps
 * the CLI's own tool name for the label; `tool` says how to render it.
 */
export const codeToolSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("command"), command: z.string().max(20_000), cwd: shortText.optional() }),
  z.object({ kind: z.literal("mcp"), server: z.string().max(200), tool: z.string().max(200),
    arguments: z.unknown().optional() }),
  z.object({ kind: z.literal("edit"), path: shortText }),
  z.object({ kind: z.literal("read"), path: shortText }),
  z.object({ kind: z.literal("search"), query: shortText, path: shortText.optional() }),
  z.object({ kind: z.literal("web"), url: shortText.optional(), query: shortText.optional() }),
  z.object({ kind: z.literal("other"), input: z.unknown().optional() }),
]);

export type CodeTool = z.infer<typeof codeToolSchema>;
export type CodeToolKind = CodeTool["kind"];

const askUserOption = z.object({
  label: z.string().min(1).max(500),
  description: z.string().max(2_000),
  recommended: z.boolean(),
});

/** Same shape as `AskUserQuestion` in `lib/ask-user.ts`, so the Numo question card renders it. */
const askUserQuestion = z.object({
  question: z.string().min(1).max(4_000),
  header: z.string().max(200),
  multiSelect: z.boolean(),
  options: z.array(askUserOption).max(20),
});

const usage = z.object({
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  costUsd: z.number().nonnegative().optional(),
}).optional();

/**
 * How full the agent's context was after a model call (MIN-1205): what that
 * call read and wrote, and the window and the model when the CLI says them.
 */
const context = z.object({
  usedTokens: z.number().int().nonnegative(),
  windowTokens: z.number().int().positive().optional(),
  model: z.string().max(200).optional(),
}).optional();

/** Every event, without the envelope fields `seq`, `at` and `parent`. */
const codeEventBodySchema = z.discriminatedUnion("type", [
  /**
   * The CLI's own session id, kept to resume it. `worktree`: whether it works
   * in a git worktree rather than in the repository's folder, which the
   * machine alone knows; absent from one that predates it.
   */
  z.object({ type: z.literal("session"), nativeSessionId: id, cliVersion: optionalLabel, worktree: z.boolean().optional() }),
  /** The session was resumed; `external` when the CLI's session moved on outside minddy. */
  z.object({ type: z.literal("resumed"), external: z.boolean() }),
  /**
   * A message the person sent, including a prefilled one from an entry point.
   * `context`: what minddy attached to it, shown as pills; empty when the
   * person turned all of it off. `messageId`: what `message_read` names it
   * by; absent from one that predates it (MIN-1406).
   */
  z.object({ type: z.literal("user_message"), text: longText, messageId: id.optional(),
    attachments: z.array(codeAttachmentSchema).max(CODE_ATTACHMENTS_MAX).optional(),
    context: codePageContextSchema.optional() }),
  /** The CLI gave a message of the person to its model, which may be long after the message reached the CLI (MIN-1406). */
  z.object({ type: z.literal("message_read"), messageId: id }),
  /** A message of the person never reached the model: its sending failed, which an `error` explains, or the CLI is gone (MIN-1406). */
  z.object({ type: z.literal("message_failed"), messageId: id }),
  /**
   * The parameters a turn really ran with, as the CLI reports them. A turn the
   * CLI starts by itself (a background sub-agent finished) has no user message.
   */
  z.object({ type: z.literal("turn_started"), turnId: id, model: optionalLabel,
    effort: optionalLabel, permissionMode: optionalLabel }),
  /** Live text being written. Never persisted: the final `text` replaces it. */
  z.object({ type: z.literal("text_delta"), messageId: id, delta: longText }),
  /**
   * `images`: the images the text names that minddy could read, for the chat
   * to show. `suggestions`: the replies the agent offers after it
   * (next-replies.ts), a field rather than an event of its own so that an
   * instance that predates it still stores the text. `notes`: what it told
   * the agent of the other conversation, main or side chat (side-chat.ts).
   */
  z.object({ type: z.literal("text"), messageId: id, text: longText, images, moreImages,
    suggestions: z.array(z.string().min(1).max(CODE_REPLY_MAX_CHARS)).max(CODE_REPLIES_MAX).optional(),
    notes: z.array(z.string().min(1).max(CODE_NOTE_MAX_CHARS)).max(CODE_NOTES_MAX).optional() }),
  /** A note from the agent of the main conversation, or of a side chat (MIN-1279); `sessionId` is that conversation. */
  z.object({ type: z.literal("note"), peer: z.enum(CODE_NOTE_PEERS), sessionId: z.uuid(),
    text: z.string().min(1).max(CODE_NOTE_MAX_CHARS) }),
  z.object({ type: z.literal("reasoning"), messageId: id, text: longText,
    durationMs: z.number().nonnegative().optional() }),
  z.object({ type: z.literal("tool_started"), toolId: id, name: z.string().min(1).max(200), tool: codeToolSchema }),
  z.object({ type: z.literal("tool_finished"), toolId: id, ok: z.boolean(),
    output: z.string().max(CODE_TOOL_OUTPUT_MAX_CHARS).optional(), truncated: z.boolean().optional(),
    tests: codeTestReportSchema.optional(),
    /** The images the call read or returned; `moreImages` counts those past the first ones. */
    images, moreImages }),
  /**
   * A sub-agent; the events it produces carry its id in `parent`. `prompt`,
   * `model` and `effort` are there when the CLI reports them (MIN-1324); what
   * it says of them later comes in a `turn_started` with that `parent`.
   */
  z.object({ type: z.literal("subagent_started"), subagentId: id, toolId: id.optional(),
    description: shortText, agentType: optionalLabel,
    prompt: longText.optional(), model: optionalLabel, effort: optionalLabel }),
  z.object({ type: z.literal("subagent_finished"), subagentId: id,
    status: z.enum(["done", "error", "interrupted"]), summary: longText.optional() }),
  /**
   * A command the agent left running while it went on (MIN-1334): `running`
   * once it is in the background, then how it ended. `toolId` is the call that
   * started it. `output`: what it printed, when the CLI reports it at the end;
   * that call then has no `tool_finished`. `page`: the home page of a local
   * server that runs (MIN-1375), empty when it has none to show. A field of a
   * repeated `running`, so that an instance that predates it still stores it.
   */
  z.object({ type: z.literal("background_command"), toolId: id,
    state: z.enum(["running", "done", "error", "interrupted"]),
    output: z.string().max(CODE_TOOL_OUTPUT_MAX_CHARS).optional(), truncated: z.boolean().optional(),
    tests: codeTestReportSchema.optional(),
    page: codeServerPageSchema.optional() }),
  /** Claude Code workflows, when the stream lets the adapter recognize one. */
  z.object({ type: z.literal("workflow"), workflowId: id, name: shortText,
    status: z.enum(["running", "done", "error"]) }),
  /**
   * The CLI compacted its context (MIN-1205): `started` while it summarizes
   * the conversation, then `finished` or `failed` with the same id. `trigger`
   * and the context size before and after are there when the CLI reports them.
   */
  z.object({ type: z.literal("compaction"), compactionId: id, state: z.enum(["started", "finished", "failed"]),
    trigger: z.enum(["auto", "manual"]).optional(),
    tokensBefore: z.number().int().nonnegative().optional(),
    tokensAfter: z.number().int().nonnegative().optional() }),
  /**
   * The agent's task list (todos.ts). `replace` carries the whole list;
   * `update` changes the tasks it names by id: a task the list does not hold
   * joins it, `removed` takes one out.
   */
  z.object({ type: z.literal("todos"), mode: z.enum(["replace", "update"]),
    todos: z.array(z.object({ id: id.optional(), text: z.string().max(CODE_TODO_TEXT_MAX).optional(),
      status: z.enum(CODE_TODO_STATUSES).optional(), removed: z.literal(true).optional() })).max(CODE_TODOS_MAX) }),
  /** A file the turn changed, relative to the worktree. */
  z.object({ type: z.literal("file_changed"), path: shortText,
    change: z.enum(["added", "modified", "deleted", "renamed"]),
    additions: z.number().int().nonnegative().optional(),
    deletions: z.number().int().nonnegative().optional() }),
  /**
   * What a top-level turn changed in one file, read by git in the working
   * folder before and after the turn (turn-diff.ts). It replaces the CLI's
   * own `file_changed` reports for that turn. `patch` is the file's unified
   * diff; `omitted` says why there is none.
   */
  z.object({ type: z.literal("file_diff"), turnId: id, path: shortText,
    change: z.enum(["added", "modified", "deleted"]),
    additions: z.number().int().nonnegative().optional(),
    deletions: z.number().int().nonnegative().optional(),
    patch: z.string().max(CODE_DIFF_PATCH_MAX_CHARS).optional(),
    omitted: z.enum(["binary", "too_large"]).optional() }),
  /** A question the CLI asks through its own question tool. */
  z.object({ type: z.literal("question"), requestId: id, questions: z.array(askUserQuestion).min(1).max(4) }),
  z.object({ type: z.literal("question_answered"), requestId: id,
    answers: z.array(z.object({ question: z.string().max(4_000), answer: z.string().max(10_000) })).max(4) }),
  /** A permission the CLI asks before running a tool; `truncated`: too long to show whole, so it can only be denied. */
  z.object({ type: z.literal("approval"), requestId: id, toolId: id.optional(),
    tool: z.string().max(200), summary: z.string().max(20_000), truncated: z.boolean().optional() }),
  z.object({ type: z.literal("approval_resolved"), requestId: id, decision: z.enum(["allow", "deny"]) }),
  z.object({ type: z.literal("turn_finished"), turnId: id,
    reason: z.enum(["done", "interrupted", "error"]), usage, context, error: z.string().max(20_000).optional() }),
  /** The title a CLI gave the conversation itself (OpenCode), which replaces minddy's. */
  z.object({ type: z.literal("title"), title: z.string().trim().min(1).max(200) }),
  /**
   * The conversation's branch, read again at the end of a turn. `worked`: the
   * branches that turn wrote to and none before it reported, that one or
   * others (MIN-1307); the server looks for the pull request of each, among
   * those of the repositories `remotes` names when the project links several
   * (`gitRemotes`, MIN-1337).
   */
  z.object({ type: z.literal("branch"), branch: z.string().min(1).max(500),
    worked: z.array(z.string().min(1).max(500)).max(CODE_WORKED_BRANCHES_MAX).optional(),
    remotes: z.array(z.string().min(1).max(CODE_REMOTE_MAX_CHARS)).max(CODE_REMOTES_MAX).optional() }),
  z.object({ type: z.literal("error"), message: z.string().max(20_000), code: optionalLabel }),
]);

/** The largest number `code_session_events.seq`, a 32-bit column, can hold. */
export const CODE_EVENT_SEQ_MAX = 2_147_483_647;

const envelope = {
  /** Position in the session, from 0. Unique per session: appending is idempotent by it. */
  seq: z.number().int().nonnegative().max(CODE_EVENT_SEQ_MAX),
  /** ISO time the adapter received the event. */
  at: z.iso.datetime({ offset: true }),
  /** The sub-agent that produced the event, if any (`subagentId`). */
  parent: id.optional(),
  /** The agent's context as its last model call left it, on the first event after that call (MIN-1327). */
  contextUsage: context,
};

export const codeEventSchema = z.intersection(z.object(envelope), codeEventBodySchema);

export type CodeEvent = z.infer<typeof codeEventSchema>;
export type CodeEventType = CodeEvent["type"];
export type CodeEventOf<T extends CodeEventType> = Extract<CodeEvent, { type: T }>;

/**
 * An event as a CLI adapter produces it: the session manager stamps `seq`,
 * and `at` when the adapter leaves it out. A tool's result may carry the
 * images the adapter found, which the manager turns into `images` previews.
 */
export type CodeEventInput = CodeEvent extends infer E
  ? E extends unknown
    ? Omit<E, "seq" | "at"> & { at?: string } & (E extends { type: "tool_finished" } ? { foundImages?: CodeFoundImage[] } : unknown)
    : never
  : never;

/** Event types a session stores. Live deltas stay on the desktop. */
export function isPersistedCodeEvent(event: Pick<CodeEvent, "type">): boolean {
  return event.type !== "text_delta";
}

/** A batch the renderer persists: valid events, persisted types only, `seq` strictly increasing. */
export const codeEventBatchSchema = z.array(codeEventSchema).min(1).max(CODE_EVENT_BATCH_MAX)
  .superRefine((events, ctx) => {
    events.forEach((event, index) => {
      if (!isPersistedCodeEvent(event)) {
        ctx.addIssue({ code: "custom", path: [index, "type"], message: "Live events are not persisted" });
      }
      if (index > 0 && event.seq <= events[index - 1].seq) {
        ctx.addIssue({ code: "custom", path: [index, "seq"], message: "seq must increase" });
      }
    });
  });

/** Cut a tool result to what a persisted event keeps. */
export function truncateToolOutput(output: string): { output: string; truncated: boolean } {
  return output.length > CODE_TOOL_OUTPUT_MAX_CHARS
    ? { output: output.slice(0, CODE_TOOL_OUTPUT_MAX_CHARS), truncated: true }
    : { output, truncated: false };
}
