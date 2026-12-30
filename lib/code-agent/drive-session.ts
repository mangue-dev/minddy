import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { AssistantPageContext } from "@/lib/assistant-types";
import type { AttachmentInput } from "@/lib/types";
import type { CodeSendAttachment, CodeStartFailure, CodeStartInput } from "./desktop";
import { codeSendAttachments } from "./send-files";
import type { CodeSessionRecorder } from "./session-recorder";
import type { CodeSession, CodeSessionDetail } from "./sessions";
import { rememberCodeCapabilities } from "./capabilities-memory";
import { codeWorkspaceRequest } from "./workspace-request";

/**
 * Starting and feeding a session's CLI on the computer that runs it
 * (MIN-1132, MIN-1200). The chat does it for a message typed here; the
 * desktop app's keeper does it for a command another device of the owner
 * sent. Both go through these steps, so both start the CLI the same way.
 */

/** What a side chat's start says of its main conversation. */
export function codeSideChatStart({ sideChatOf }: Pick<CodeSession, "sideChatOf">): Pick<CodeStartInput, "sideChat"> {
  return sideChatOf ? { sideChat: { sessionId: sideChatOf.sessionId, nativeSessionId: sideChatOf.nativeSessionId } } : {};
}

export type CodeDriveOutcome = { ok: true } | { ok: false; reason: CodeStartFailure; message?: string };

/**
 * Where a new conversation works (MIN-1212): in a worktree when the person
 * asked for one, and what the entry point knows to make it, the issue's
 * suggested branch or the pull request's head, and whether that head is in a
 * fork. A conversation that already started stays where it is.
 */
export interface CodeWorkspaceHints {
  branch?: string | null;
  fromFork?: boolean;
  worktree?: boolean;
}

type Bridge = Pick<DesktopCodeBridge, "start" | "send" | "withoutFolder" | "sideChat" | "neverAsks" | "accounts">;

/**
 * Starts the session's CLI unless it already runs, resuming the CLI's own
 * session. `read` returns the session as the server holds it now: new events
 * must not take a `seq` it already has.
 */
export async function ensureCodeSessionRunning(bridge: Bridge, recorder: CodeSessionRecorder,
  read: () => Promise<CodeSessionDetail>, workspace: CodeWorkspaceHints = {},
  context?: AssistantPageContext): Promise<CodeDriveOutcome> {
  if (recorder.state().running) return { ok: true };
  recorder.absorb(await read());
  // Nor continue a turn a past run of the app left open.
  await recorder.settle();
  const { session, events } = recorder.state();
  // An older app would start it in the project's folder (MIN-1308).
  if (session.withoutFolder && !bridge.withoutFolder) return { ok: false, reason: "unsupported" };
  // Nor would it know what a side chat starts from (MIN-1279).
  if (session.sideChatOf && !bridge.sideChat) return { ok: false, reason: "unsupported" };
  // Nor would it answer what a routine's agent asks, which nobody would see (MIN-1362).
  if (session.routineId && !bridge.neverAsks) return { ok: false, reason: "unsupported" };
  // Nor would it know the account it runs with, and use another one (MIN-1280).
  if (session.accountId && !bridge.accounts) return { ok: false, reason: "unsupported" };
  // What the person left out of the first message stays left out when the CLI starts again.
  const opening = events.find((event) => event.type === "user_message" && !event.parent);
  const shown = opening?.type === "user_message" ? opening.context : context;
  const result = await bridge.start({
    sessionId: session.id,
    projectId: session.projectId,
    ...(session.withoutFolder ? { withoutFolder: true } : {}),
    cli: session.cli,
    ...(session.accountId ? { accountId: session.accountId } : {}),
    model: session.model,
    effort: session.effort,
    fast: session.fastMode,
    resumeId: session.nativeSessionId,
    nextSeq: recorder.nextSeq,
    // The machine reopens the worktree the session started in, if any; the hints decide the first time.
    workspace: codeWorkspaceRequest(session, { ...workspace, context: shown }),
    ...codeSideChatStart(session),
    ...(session.routineId ? { neverAsks: true } : {}),
  });
  if (!result.ok) return { ok: false, reason: result.reason, ...(result.message ? { message: result.message } : {}) };
  rememberCodeCapabilities(session.cli, session.projectId, result.capabilities, session.accountId);
  recorder.started();
  return { ok: true };
}

/**
 * Reads a message's files back from the owner's storage: the page reads them
 * with its session, a runner (MIN-1212) through its own route.
 */
export type CodeFileReader = (files: readonly AttachmentInput[]) => Promise<CodeSendAttachment[]>;

/** Choices a message runs with when they differ from the session's stored ones. */
export type CodeSendChoices = Partial<Pick<CodeSession, "model" | "effort" | "fastMode" | "permissionMode" | "accountId">>;

/**
 * Sends a message, starting the CLI first when it does not run. The files are
 * already in the owner's chat storage; their bytes are read back here.
 */
export async function sendToCodeSession(bridge: Bridge, recorder: CodeSessionRecorder,
  read: () => Promise<CodeSessionDetail>, message: {
    text: string;
    attachments?: readonly AttachmentInput[];
    /** What minddy attached to it: a conversation's first message only. */
    context?: AssistantPageContext;
    choices?: CodeSendChoices;
    workspace?: CodeWorkspaceHints;
  }, readFiles: CodeFileReader = codeSendAttachments): Promise<CodeDriveOutcome> {
  const started = await ensureCodeSessionRunning(bridge, recorder, read, message.workspace, message.context);
  if (!started.ok) return started;
  const attachments = await readFiles(message.attachments ?? []);
  const { model, effort, fastMode, permissionMode, accountId } = { ...recorder.state().session, ...message.choices };
  const accepted = await bridge.send({
    sessionId: recorder.state().session.id, text: message.text, model, effort, fast: fastMode, permissionMode,
    ...(bridge.accounts ? { accountId } : {}),
    ...(attachments.length ? { attachments } : {}), ...(message.context ? { context: message.context } : {}),
  });
  return accepted ? { ok: true } : { ok: false, reason: "failed" };
}
