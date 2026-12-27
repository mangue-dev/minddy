import type { AskUserQuestion } from "@/lib/ask-user";
import { announcedServerUrls, DevServerAddresses, isDevServerCommand, mayPrintServerUrl } from "./dev-server";
import {
  CODE_EVENT_BATCH_CHARS,
  CODE_EVENT_BATCH_MAX,
  isPersistedCodeEvent,
  type CodeEvent,
  type CodeEventOf,
} from "./events";
import type { CodeSessionStatus, UpdateCodeSessionInput } from "./sessions";
import type { CodeTurnSummary } from "./to-assistant-messages";

/**
 * What the code chat reads from a session's events (MIN-1132): whether a
 * turn runs, what waits for the person, which calls are still working, and
 * what a batch persists. Pure and client-safe; `lib/use-code-session.ts`
 * runs it on every event.
 */

/** Events in `seq` order, a repeated `seq` keeping its first event. */
function ordered(events: readonly CodeEvent[]): CodeEvent[] {
  const seen = new Set<number>();
  const unique: CodeEvent[] = [];
  for (const event of events) {
    if (seen.has(event.seq)) continue;
    seen.add(event.seq);
    unique.push(event);
  }
  return unique.sort((a, b) => a.seq - b.seq);
}

/**
 * Adds events to a session's list, in `seq` order, each `seq` once. Live
 * text deltas of a message whose final text arrived are dropped: the text
 * replaces them. Returns `current` itself when nothing changed, so a React
 * state keeps its identity.
 */
export function mergeCodeEvents(current: readonly CodeEvent[], incoming: readonly CodeEvent[]): CodeEvent[] {
  const known = new Set(current.map((event) => event.seq));
  const added = incoming.filter((event) => !known.has(event.seq));
  if (added.length === 0) return current as CodeEvent[];
  const merged = ordered([...current, ...added]);
  const finished = new Set(merged.flatMap((event) => (event.type === "text" ? [event.messageId] : [])));
  return finished.size === 0
    ? merged
    : merged.filter((event) => event.type !== "text_delta" || !finished.has(event.messageId));
}

/** The highest `seq` in a list, or -1. */
export function lastCodeSeq(events: readonly CodeEvent[]): number {
  let last = -1;
  for (const event of events) if (event.seq > last) last = event.seq;
  return last;
}

export interface CodeOpenQuestion {
  requestId: string;
  questions: AskUserQuestion[];
}

export interface CodeOpenApproval {
  requestId: string;
  tool: string;
  summary: string;
  /** Too long to show whole: it can only be denied. */
  truncated: boolean;
}

export interface CodeActivity {
  /** A top-level turn started and has not finished. */
  turnActive: boolean;
  /** The question the CLI waits on; at most one is open at a time. */
  openQuestion: CodeOpenQuestion | null;
  openApprovals: CodeOpenApproval[];
  /** The last turn ended in an error, or the CLI reported one outside a turn. */
  failed: boolean;
  /** The last message sent has no turn yet: the CLI took it and is about to answer. */
  awaitingTurn: boolean;
  /** No turn runs, but a sub-agent or a workflow the last one left in the background still does. */
  backgroundWork: boolean;
}

/**
 * Where the session stands. A question or approval still open when its turn
 * ends is expired, as the chat shows it, and can no longer be answered.
 */
export function codeActivity(events: readonly CodeEvent[]): CodeActivity {
  let turnActive = false;
  let failed = false;
  let awaitingTurn = false;
  const questions = new Map<string, CodeOpenQuestion>();
  const approvals = new Map<string, CodeOpenApproval>();
  const background = new Set<string>();

  for (const event of ordered(events)) {
    switch (event.type) {
      case "user_message":
        failed = false;
        if (!event.parent && !turnActive) awaitingTurn = true;
        break;
      case "turn_started":
        if (!event.parent) {
          turnActive = true;
          failed = false;
          awaitingTurn = false;
        }
        break;
      case "turn_finished":
        if (event.parent) break;
        turnActive = false;
        awaitingTurn = false;
        failed = event.reason === "error";
        questions.clear();
        approvals.clear();
        // A turn stopped or cut short takes its background work with it.
        if (event.reason !== "done") background.clear();
        break;
      case "resumed":
        // The CLI started again: what the last one ran in the background died with it.
        background.clear();
        break;
      case "subagent_started":
        background.add(`subagent:${event.subagentId}`);
        break;
      case "subagent_finished":
        background.delete(`subagent:${event.subagentId}`);
        break;
      case "workflow":
        if (event.status === "running") background.add(`workflow:${event.workflowId}`);
        else background.delete(`workflow:${event.workflowId}`);
        break;
      case "error":
        // The conversation goes on: in a new session, or without minddy's tools. A runner once said so of the repository's settings too (MIN-1345).
        if (event.code !== "resume_failed" && event.code !== "mcp_unavailable" && event.code !== "repository_untrusted" && !turnActive) {
          failed = true;
          awaitingTurn = false;
        }
        break;
      case "question":
        questions.set(event.requestId, { requestId: event.requestId, questions: event.questions });
        break;
      case "question_answered":
        questions.delete(event.requestId);
        break;
      case "approval":
        approvals.set(event.requestId, { requestId: event.requestId, tool: event.tool, summary: event.summary,
          truncated: event.truncated === true });
        break;
      case "approval_resolved":
        approvals.delete(event.requestId);
        break;
      default:
        break;
    }
  }

  return {
    turnActive,
    openQuestion: [...questions.values()].at(-1) ?? null,
    openApprovals: [...approvals.values()],
    failed,
    awaitingTurn,
    backgroundWork: !turnActive && background.size > 0,
  };
}

/** The status a session stores, from its activity. */
export function codeSessionStatusOf(activity: CodeActivity): CodeSessionStatus {
  if (activity.openQuestion || activity.openApprovals.length > 0) return "waiting_input";
  if (activity.turnActive || activity.backgroundWork) return "running";
  return activity.failed ? "error" : "idle";
}

/**
 * What closes a turn its computer never finished: the app quit, crashed or
 * lost the page before the end was saved. Null when no turn is open. The turn
 * ends when the session was last heard from, not when this is noticed.
 */
export function interruptedCodeTurn(events: readonly CodeEvent[],
  heartbeatAt: string | null): CodeEventOf<"turn_finished"> | null {
  if (!codeActivity(events).turnActive) return null;
  const list = ordered(events);
  const opened = list.findLast((event) => event.type === "turn_started" && !event.parent);
  const last = list.at(-1);
  if (opened?.type !== "turn_started" || !last) return null;
  const heard = Math.max(Date.parse(last.at) || 0, Date.parse(heartbeatAt ?? "") || 0);
  return {
    type: "turn_finished", seq: last.seq + 1, at: new Date(heard).toISOString(),
    turnId: opened.turnId, reason: "interrupted",
  };
}

/**
 * The calls still working, by the call id the chat gives them, assuming the
 * CLI still runs: a tool started in the running turn (or by a sub-agent that
 * still works) with no result, a sub-agent that has not finished, a running
 * workflow, a compaction under way. Every other call without a result was cut short.
 */
export function codeOpenCallIds(events: readonly CodeEvent[]): Set<string> {
  const list = ordered(events);
  const finishedTools = new Set<string>();
  const finishedSubagents = new Set<string>();
  const workflows = new Map<string, CodeEventOf<"workflow">["status"]>();
  /** Each compaction's latest event, which says whether it is still under way. */
  const compactions = new Map<string, CodeEventOf<"compaction">>();
  let currentTurnStart = -1;
  /** When the background work was last cut: a turn stopped or cut short, or the CLI started again. */
  let cutAt = -1;
  const startedAt = new Map<string, number>();
  for (const event of list) {
    if (event.type === "resumed" || (event.type === "turn_finished" && !event.parent && event.reason !== "done")) cutAt = event.seq;
    if (event.type === "subagent_started") startedAt.set(event.subagentId, event.seq);
    // A command left in the background no longer holds the agent: it has a state of its own.
    if (event.type === "tool_finished" || event.type === "background_command") finishedTools.add(event.toolId);
    else if (event.type === "subagent_finished") finishedSubagents.add(event.subagentId);
    // Started again after it finished: at work again (MIN-1320).
    else if (event.type === "subagent_started") finishedSubagents.delete(event.subagentId);
    else if (event.type === "workflow") workflows.set(event.workflowId, event.status);
    else if (event.type === "compaction") compactions.set(event.compactionId, event);
    else if (event.type === "turn_started" && !event.parent) currentTurnStart = event.seq;
    else if (event.type === "turn_finished" && !event.parent) currentTurnStart = Number.POSITIVE_INFINITY;
  }

  const open = new Set<string>();
  const openSubagents = new Set<string>();
  for (const event of list) {
    if (event.type === "subagent_started" && !finishedSubagents.has(event.subagentId)
      && (startedAt.get(event.subagentId) ?? -1) > cutAt) {
      openSubagents.add(event.subagentId);
      open.add(event.toolId ?? `subagent:${event.subagentId}`);
    }
  }
  for (const event of list) {
    if (event.type !== "tool_started" || finishedTools.has(event.toolId) || open.has(event.toolId)) continue;
    const inRunningTurn = event.seq > currentTurnStart;
    const byWorkingSubagent = event.parent !== undefined && openSubagents.has(event.parent);
    if (inRunningTurn || byWorkingSubagent) open.add(event.toolId);
  }
  for (const [workflowId, status] of workflows) {
    if (status === "running") open.add(`workflow:${workflowId}`);
  }
  // Like a tool: one left open by a turn that ended was cut short.
  for (const [compactionId, last] of compactions) {
    if (last.state === "started" && last.seq > currentTurnStart) open.add(`compaction:${compactionId}`);
  }
  return open;
}

/** A command the agent left in the background, as its row shows it (MIN-1334). */
export interface CodeBackgroundCommand {
  command: string;
  state: CodeEventOf<"background_command">["state"];
  /** What it printed, once it ended, when the CLI reports it. */
  output?: string;
  truncated?: boolean;
  /** The command is a local server (MIN-1375): its address, null while unknown. */
  server?: { url: string | null };
}

/** What each result announces, read once: the commands are worked out again on every event. */
const announcedUrls = new WeakMap<CodeEvent, readonly string[]>();

function announcedBy(event: CodeEventOf<"tool_finished">): readonly string[] {
  let urls = announcedUrls.get(event);
  if (!urls) {
    urls = event.output?.includes("://") ? announcedServerUrls(event.output) : [];
    announcedUrls.set(event, urls);
  }
  return urls;
}

/**
 * The commands left in the background, by the call that started each. A
 * turn that is stopped does not end them: only their own end does, or that of
 * the CLI (`alive` is false, or it started again since).
 */
export function codeBackgroundCommands(events: readonly CodeEvent[], alive: boolean): Map<string, CodeBackgroundCommand> {
  const commands = new Map<string, CodeBackgroundCommand>();
  if (!events.some((event) => event.type === "background_command")) return commands;
  const started = new Map<string, string>();
  const printing = new Set<string>();
  const printed = new Map<string, readonly string[]>();
  const servers = new DevServerAddresses();
  const stopAll = () => {
    for (const [toolId, command] of commands) {
      if (command.state === "running") command.state = "interrupted";
      servers.ended(toolId);
    }
  };
  for (const event of ordered(events)) {
    if (event.type === "tool_started") {
      const { tool } = event;
      started.set(event.toolId, tool.kind === "command" ? tool.command
        : tool.kind === "read" ? tool.path : tool.kind === "search" ? tool.query : event.name);
      if (mayPrintServerUrl(tool)) printing.add(event.toolId);
    } else if (event.type === "tool_finished") {
      if (!printing.has(event.toolId)) continue;
      const urls = announcedBy(event);
      printed.set(event.toolId, urls);
      servers.announced(urls);
    } else if (event.type === "text") {
      servers.mentioned(event.text);
    } else if (event.type === "background_command") {
      const command = started.get(event.toolId) ?? "";
      if (event.state !== "running") servers.ended(event.toolId);
      else if (isDevServerCommand(command)) servers.started(event.toolId, command, printed.get(event.toolId));
      commands.set(event.toolId, {
        command, state: event.state,
        ...(event.output ? { output: event.output } : {}), ...(event.truncated ? { truncated: true } : {}),
      });
    } else if (event.type === "resumed") stopAll();
  }
  if (!alive) stopAll();
  for (const [toolId, url] of servers.entries()) {
    const command = commands.get(toolId);
    if (command) command.server = { url };
  }
  return commands;
}

/** Whether a command left in the background still runs, assuming the CLI does. */
export function hasBackgroundCommand(events: readonly CodeEvent[]): boolean {
  return [...codeBackgroundCommands(events, true).values()].some((command) => command.state === "running");
}

const fits = (value: string | null | undefined, max: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;

/**
 * What new events change on the stored session: the CLI's own session id
 * (saved on every `session` event, a failed resume starting a new one), its
 * version, the current branch and the permission mode a turn reports. Null
 * when they change nothing.
 */
export function codeSessionPatch(events: readonly CodeEvent[]): UpdateCodeSessionInput | null {
  const patch: UpdateCodeSessionInput = {};
  for (const event of ordered(events)) {
    if (event.type === "session") {
      if (fits(event.nativeSessionId, 200)) patch.nativeSessionId = event.nativeSessionId.trim();
      if (fits(event.cliVersion, 100)) patch.cliVersion = event.cliVersion.trim();
    } else if (event.type === "branch" && fits(event.branch, 500)) {
      patch.branch = event.branch.trim();
    } else if (event.type === "title" && !event.parent && fits(event.title, 200)) {
      patch.title = event.title.trim();
    } else if (event.type === "turn_started" && !event.parent && fits(event.permissionMode, 50)) {
      patch.permissionMode = event.permissionMode.trim();
    }
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * Batches the API accepts, in `seq` order: persisted types only, at most
 * `CODE_EVENT_BATCH_MAX` events and about `CODE_EVENT_BATCH_CHARS` of
 * JSON each.
 */
export function codeEventBatches(events: readonly CodeEvent[]): CodeEvent[][] {
  const batches: CodeEvent[][] = [];
  let batch: CodeEvent[] = [];
  let size = 0;
  for (const event of ordered(events)) {
    if (!isPersistedCodeEvent(event)) continue;
    const length = JSON.stringify(event).length + 1;
    if (batch.length > 0 && (batch.length >= CODE_EVENT_BATCH_MAX || size + length > CODE_EVENT_BATCH_CHARS)) {
      batches.push(batch);
      batch = [];
      size = 0;
    }
    batch.push(event);
    size += length;
  }
  if (batch.length > 0) batches.push(batch);
  return batches;
}

/**
 * Groups turns by the user message they follow: index `i` holds the turns
 * that started after the `i`-th message and before the next, and -1 those
 * before the first. A turn the CLI started alone (a background sub-agent
 * finished) joins the exchange it continues.
 */
export function codeTurnsByUserMessage(
  summaries: readonly CodeTurnSummary[],
  userMessageTimes: readonly string[],
): Map<number, CodeTurnSummary[]> {
  const times = userMessageTimes.map((time) => Date.parse(time));
  const groups = new Map<number, CodeTurnSummary[]>();
  for (const summary of summaries) {
    const start = Date.parse(summary.startedAt);
    let index = -1;
    for (let i = 0; i < times.length; i += 1) {
      if (times[i] <= start) index = i;
      else break;
    }
    const group = groups.get(index);
    if (group) group.push(summary);
    else groups.set(index, [summary]);
  }
  return groups;
}
