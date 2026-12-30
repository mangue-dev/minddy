import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { sendToCodeSession, type CodeFileReader } from "./drive-session";
import { CODE_QUEUE_MAX, queueCodeMessage, queuedCodeMessages } from "./message-queue";
import type { CodeCommand, CodeCommandResult } from "./remote";
import { codeActivity } from "./session-state";
import type { CodeSessionRecorders } from "./session-recorder";
import type { CodeSessionDetail } from "./sessions";

/**
 * Runs, on the computer that holds a code agent session, a command another
 * device of its owner sent (MIN-1200). The server checked who sent it and
 * that it is addressed to this installation; this side drives the CLI as the
 * chat would, with the same queue and the same turn rules:
 *
 * - a start (MIN-1212) starts the CLI of a conversation another device
 *   created for this machine and sends its first message;
 * - a message while no turn runs starts the CLI if needed and is sent;
 * - during a turn, it goes into the turn when the CLI takes that, waits for
 *   the end of the turn when asked to, and otherwise stops the turn and goes
 *   first once it ended, through the queue the keeper empties;
 * - a stop stops the running turn;
 * - an answer goes to the CLI that asked, which must still run;
 * - a permission mode (MIN-1317) goes to the CLI that runs, for its running
 *   turn; the device that picked it saves it on the session once it holds;
 * - a stop of one background command (MIN-1334) ends that command alone.
 */

export interface CodeCommandDeps {
  bridge: Pick<DesktopCodeBridge, "start" | "send" | "withoutFolder" | "sideChat" | "neverAsks" | "accounts" | "interrupt" | "respond" | "setPermissionMode" | "stopCommand" | "capabilities">;
  recorders: Pick<CodeSessionRecorders, "hold">;
  /** The session as the server holds it now. */
  read(sessionId: string): Promise<CodeSessionDetail>;
  /** Reads a message's files; the page's own reader when omitted. */
  readFiles?: CodeFileReader;
}

export async function runCodeCommand(command: CodeCommand, deps: CodeCommandDeps): Promise<CodeCommandResult> {
  if (command.kind === "interrupt") {
    // Nothing running to stop is not a failure: the turn ended meanwhile.
    await deps.bridge.interrupt(command.sessionId);
    return { status: "done" };
  }

  if (command.kind === "stop_command") {
    const stopped = await deps.bridge.stopCommand?.({ sessionId: command.sessionId, toolId: command.toolId }).catch(() => false);
    return stopped ? { status: "done" } : { status: "failed", reason: "not_running" };
  }

  const saved = await deps.read(command.sessionId);
  const { recorder, release } = deps.recorders.hold(saved);
  try {
    // Whether the CLI still runs here, and the events this app holds beyond the saved ones.
    await recorder.attach();
    const { session, events, running } = recorder.state();

    if (command.kind === "respond") {
      if (!running) return { status: "failed", reason: "not_running" };
      const accepted = await deps.bridge.respond({
        sessionId: session.id, requestId: command.requestId, answer: command.answer,
      });
      return accepted ? { status: "done" } : { status: "failed", reason: "not_running" };
    }

    if (command.kind === "permission_mode") {
      recorder.preview({ permissionMode: command.mode });
      const outcome = running
        ? await deps.bridge.setPermissionMode?.({ sessionId: session.id, mode: command.mode }) : undefined;
      if (outcome !== "refused") return { status: "done" };
      if (recorder.state().session.permissionMode === command.mode) recorder.preview({ permissionMode: session.permissionMode });
      return { status: "failed", reason: "failed" };
    }

    // The choices made on the other device are already saved on the session; the recorder shows them at once.
    const choices = {
      model: command.model, effort: command.effort, permissionMode: command.permissionMode,
      ...(command.fastMode === undefined ? {} : { fastMode: command.fastMode }),
      // No command names an account: the server decides who may use which.
      accountId: saved.session.accountId,
    };
    recorder.preview(choices);
    const attachments = command.attachments ?? [];

    if (command.kind === "start") {
      // A conversation another device created for this machine; a repeated start goes in as a message.
      const outcome = await sendToCodeSession(deps.bridge, recorder, () => deps.read(session.id), {
        text: command.text, attachments, choices, context: command.context,
        workspace: {
          branch: command.branch ?? null, fromFork: command.fromFork === true, worktree: command.worktree === true,
        },
      }, deps.readFiles);
      return outcome.ok ? { status: "done" } : { status: "failed", reason: outcome.reason };
    }

    if (running && codeActivity(events).turnActive) {
      const capabilities = await deps.bridge.capabilities(session.cli, session.projectId, session.accountId).catch(() => null);
      if ((command.afterTurn || capabilities?.steer !== true) && queuedCodeMessages(session.id).length >= CODE_QUEUE_MAX) {
        return { status: "failed", reason: "busy" };
      }
      if (command.afterTurn) {
        queueCodeMessage(session.id, command.text, { attachments });
        return { status: "done" };
      }
      if (capabilities?.steer !== true) {
        queueCodeMessage(session.id, command.text, { first: true, attachments });
        await deps.bridge.interrupt(session.id);
        return { status: "done" };
      }
    }

    const outcome = await sendToCodeSession(deps.bridge, recorder, () => deps.read(session.id), {
      text: command.text, attachments, choices,
    }, deps.readFiles);
    return outcome.ok ? { status: "done" } : { status: "failed", reason: outcome.reason };
  } catch {
    return { status: "failed", reason: "failed" };
  } finally {
    // A CLI it started keeps its recorder while it runs.
    release();
  }
}
