import {
  CodeDeviceOfflineError, createCodeSessionApi, deleteCodeSessionApi, sendCodeCommandApi, waitForCodeCommandApi,
} from "@/lib/code-sessions-api";
import type { AssistantPageContext } from "@/lib/assistant-types";
import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { openWorkflowMessage, readMinddyPrompt } from "@/lib/minddy-prompt";
import type { AttachmentInput } from "@/lib/types";
import { writeCodeCliPreference, writeCodeModelPreference } from "./cli-preference";
import type { CodeAgentCli } from "./capabilities";
import type { CodeStartFailure } from "./desktop";
import type { CodeCommandFailure } from "./remote";
import { codeSideChatStart } from "./drive-session";
import { codePendingMessage, forgetCodeStart, rememberCodeStart, type CodePendingMessage } from "./pending-message";
import { codeSendAttachments } from "./send-files";
import { CODE_TITLE_SOURCE_MAX_CHARS, type CodeSession, type CodeSessionOrigin, type CodeTurnKind } from "./sessions";
import { codeWorkspaceRequest } from "./workspace-request";

const TITLE_MAX = 200;

/**
 * A conversation's title until a better one comes: the first line of what
 * names it. On an issue, minddy's own prompt says only its identifier, so the
 * issue's title or the person's request stands for it (MIN-1409). The server
 * writes a short one from the message (MIN-1197), and OpenCode publishes its own.
 */
function titleOf(named: string, context: AssistantPageContext | undefined): string | null {
  const prompt = readMinddyPrompt(named);
  const text = (prompt?.kind === "issue" ? context?.issueTitle : prompt?.kind === "issue_request" ? prompt.request : null) ?? named;
  const line = text.trim().split("\n")[0]?.trim() ?? "";
  if (!line) return null;
  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1)}…` : line;
}

/** What a conversation is named from: with a workflow, what the person wrote, else the workflow's name (MIN-1284). */
function titleSourceOf(message: string): string {
  const { use, request } = openWorkflowMessage(message);
  return request.trim() || (use && use.kind !== "create" ? use.title : "");
}

export interface CodeSessionStart {
  /** Null for a conversation without a project, which is also `withoutFolder` (MIN-1308). */
  projectId: string | null;
  /** The agent works in a folder of its own rather than in the project's. */
  withoutFolder?: boolean;
  origin: CodeSessionOrigin;
  issueId?: string | null;
  pullRequestId?: string | null;
  /** The issue's suggested branch, or the pull request's head: the branch a worktree gets the first time. */
  branch?: string | null;
  /** The pull request's head is in a fork. */
  fromFork?: boolean;
  /** Works in a git worktree rather than in the repository folder (MIN-1233). */
  worktree?: boolean;
  cli: CodeAgentCli;
  cliVersion: string | null;
  model: string | null;
  effort: string | null;
  /** Fast mode as chosen; it applies only where the model offers it. */
  fastMode?: boolean;
  /** A mode the CLI declared; null starts in the person's own CLI settings. */
  permissionMode?: string | null;
  /** One of the accounts added to the CLI on the machine (MIN-1280); absent or null: the CLI's own. */
  accountId?: string | null;
  /** The conversation it is a side chat of (MIN-1279): the server gives it that one's project, work, CLI and machine. */
  sideChatOf?: string;
  /** What the first message asks of the agent (MIN-1216). */
  turnKind?: CodeTurnKind | null;
  message: string;
  /** ISO time the person sent it, when a composer already shows it. */
  sentAt?: string;
  /** Files sent with the first message, already in the person's storage. */
  attachments?: readonly AttachmentInput[];
  /** What minddy attaches to it, as the composer's pills showed it (MIN-1290). */
  context?: AssistantPageContext;
}

export type CodeSessionStartResult =
  | { ok: true; sessionId: string; session: CodeSession }
  /** `sessionId` is the conversation that was created for it and is gone since, when there was one. */
  | { ok: false; reason: CodeStartFailure | CodeCommandFailure; message?: string; sessionId?: string };

/** What every chat shows of the conversation until its CLI echoes the message. */
function firstMessageOf(start: CodeSessionStart): CodePendingMessage {
  return codePendingMessage(start.message, start.sentAt ? new Date(start.sentAt) : new Date(), start.attachments, start.context);
}

/**
 * Starts a code agent conversation on this computer (MIN-1132): creates the
 * session, starts its CLI and hands it the first message.
 * When the message never reached the CLI, the empty conversation goes away
 * with no trace.
 */
export async function startCodeSession(bridge: DesktopCodeBridge,
  start: CodeSessionStart): Promise<CodeSessionStartResult> {
  const { projectId, withoutFolder = false, origin, issueId = null, pullRequestId = null, cli, model, effort, fastMode = false,
    permissionMode = null, turnKind = null } = start;
  const message = start.message.trim();
  const named = titleSourceOf(message);
  let created: string | null = null;
  const fail = (reason: CodeStartFailure, detail?: string): CodeSessionStartResult => {
    if (created) {
      forgetCodeStart(created);
      void bridge.close(created).catch(() => {});
      void deleteCodeSessionApi(created).catch(() => {});
    }
    return { ok: false, reason, ...(detail ? { message: detail } : {}), ...(created ? { sessionId: created } : {}) };
  };
  // An older app would work in the project's folder all the same (MIN-1308).
  if (withoutFolder && !bridge.withoutFolder) return fail("unsupported");
  // Or start an agent that knows nothing of the main conversation (MIN-1279).
  if (start.sideChatOf && !bridge.sideChat) return fail("unsupported");
  try {
    const deviceId = await bridge.deviceId();
    if (!deviceId || (start.accountId && !bridge.accounts)) return fail("unsupported");
    const session = await createCodeSessionApi({
      projectId, withoutFolder, origin, issueId, pullRequestId, cli, deviceId,
      cliVersion: start.cliVersion, title: titleOf(named, start.context),
      firstMessage: named ? named.slice(0, CODE_TITLE_SOURCE_MAX_CHARS) : null, model, effort, fastMode, permissionMode,
      turnKind, ...(start.accountId ? { accountId: start.accountId } : {}), ...(start.sideChatOf ? { sideChatOf: start.sideChatOf } : {}),
    });
    created = session.id;
    rememberCodeStart(session.id, firstMessageOf(start));
    // The server's word: a side chat has the account of its main conversation.
    const account = session.accountId ? { accountId: session.accountId } : {};
    const result = await bridge.start({
      sessionId: session.id, projectId, ...(withoutFolder ? { withoutFolder } : {}), cli, model, effort, fast: fastMode, resumeId: null, nextSeq: 0,
      ...account,
      workspace: codeWorkspaceRequest(session, {
        branch: start.branch, fromFork: start.fromFork, worktree: start.worktree, context: start.context,
      }),
      ...codeSideChatStart(session),
    });
    if (!result.ok) return fail(result.reason, result.message);
    const attachments = await codeSendAttachments(start.attachments ?? []);
    if (!(await bridge.send({
      sessionId: session.id, text: message, model, effort, fast: fastMode, permissionMode, ...account, ...(attachments.length ? { attachments } : {}),
      ...(start.context ? { context: start.context } : {}),
    }))) return fail("failed");
    writeCodeCliPreference(cli);
    writeCodeModelPreference(cli, { model, effort, fast: fastMode });
    return { ok: true, sessionId: session.id, session };
  } catch (error) {
    return fail("failed", error instanceof Error ? error.message : String(error));
  }
}

/**
 * Starts a code agent conversation on another machine of the account
 * (MIN-1212), from any device: creates the session for that machine, then
 * asks it, by a `start` command, to start its CLI and hand it the first
 * message. Waits until the machine reports; a machine that took the
 * command but is still starting its CLI after the wait counts as started.
 * A runner that clones the project's repository first says so (MIN-1344):
 * `onCloning` hears it, and so do the chats opened on the conversation. When the machine refused or never took it, the empty conversation goes away.
 */
export async function startCodeSessionOn(deviceId: string, start: CodeSessionStart,
  onCloning?: (cloning: boolean) => void): Promise<CodeSessionStartResult> {
  const { projectId, withoutFolder = false, origin, issueId = null, pullRequestId = null, cli, model, effort, fastMode = false,
    permissionMode = null, turnKind = null } = start;
  const message = start.message.trim();
  const named = titleSourceOf(message);
  let created: string | null = null;
  const fail = (reason: CodeStartFailure | CodeCommandFailure, detail?: string): CodeSessionStartResult => {
    if (created) {
      forgetCodeStart(created);
      void deleteCodeSessionApi(created).catch(() => {});
    }
    return { ok: false, reason, ...(detail ? { message: detail } : {}), ...(created ? { sessionId: created } : {}) };
  };
  try {
    const session = await createCodeSessionApi({
      projectId, withoutFolder, origin, issueId, pullRequestId, cli, deviceId,
      cliVersion: start.cliVersion, title: titleOf(named, start.context),
      firstMessage: named ? named.slice(0, CODE_TITLE_SOURCE_MAX_CHARS) : null, model, effort, fastMode, permissionMode,
      turnKind, ...(start.accountId ? { accountId: start.accountId } : {}), ...(start.sideChatOf ? { sideChatOf: start.sideChatOf } : {}),
    });
    created = session.id;
    rememberCodeStart(session.id, firstMessageOf(start));
    const files = start.attachments ?? [];
    const sent = await sendCodeCommandApi(session.id, {
      kind: "start", text: message, model, effort, fastMode, permissionMode,
      branch: start.branch ?? null, fromFork: start.fromFork === true, worktree: start.worktree === true,
      ...(start.context ? { context: start.context } : {}),
      ...(files.length ? {
        attachments: files.map(({ storage_path, file_name, mime_type, size_bytes }) => ({
          storage_path, file_name, mime_type, size_bytes,
        })),
      } : {}),
    });
    const outcome = await waitForCodeCommandApi(sent.id, {
      onCloning: (cloning) => {
        rememberCodeStart(session.id, { ...firstMessageOf(start), cloning });
        onCloning?.(cloning);
      },
    });
    if (outcome.status === "failed") return fail(outcome.reason ?? "failed");
    writeCodeCliPreference(cli);
    writeCodeModelPreference(cli, { model, effort, fast: fastMode });
    return { ok: true, sessionId: session.id, session };
  } catch (error) {
    if (error instanceof CodeDeviceOfflineError) return fail(error.reason);
    return fail("failed", error instanceof Error ? error.message : String(error));
  }
}
