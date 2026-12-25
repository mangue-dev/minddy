import "server-only";

import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import type { CodeEvent, CodeEventType, CodeTool } from "@/lib/code-agent/events";
import { codeContextLines } from "@/lib/code-agent/page-context";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import type { CodeSession } from "@/lib/code-agent/sessions";
import {
  authorizeCodeSession, codeSessionView, listCodeSessions, ownOrSharedCodeSessions, readCodeEventsBackward,
} from "./repository";

/**
 * Agent conversations as a model reads them (MIN-1253): Numo's tools and the
 * MCP server share this module, so both see the same conversations in the
 * same shape: the caller's own, and those shared with their project, on an
 * issue or a pull request linked to one. A conversation another member
 * started outside an issue is personal, and reads here as missing.
 *
 * A conversation can hold thousands of events. A read returns one bounded
 * page, the latest first, and leaves out what the agent did between its
 * messages unless it is asked for.
 */

export const AGENT_CONVERSATION_LIST_DEFAULT = 20;
export const AGENT_CONVERSATION_LIST_MAX = 50;

/** Characters one page of a transcript holds at most, as JSON. */
export const AGENT_CONVERSATION_PAGE_CHARS = 24_000;
/** Characters of one message kept in a page. */
const MESSAGE_CHARS = 12_000;
/** Characters of a tool's input or output kept in a page. */
const TOOL_CHARS = 1_500;
/** Characters of a question, and of its answer, kept in a page: an event holds up to four of each. */
const QUESTION_CHARS = 1_000;
const ANSWER_CHARS = 4_000;
/** Characters of a proposed answer kept in a page. */
const OPTION_CHARS = 200;

export interface AgentConversationSummary {
  id: string;
  /** Null for a conversation without a project, its owner's alone (MIN-1308). */
  project_id: string | null;
  title: string | null;
  agent: string;
  model: string | null;
  effort: string | null;
  status: CodeSession["status"];
  /** What its latest turn was asked to do. */
  task: CodeSession["turnKind"];
  branch: string | null;
  owner: { user_id: string; name: string };
  issue: { id: string; identifier: string | null } | null;
  /** The pull request it leads with, the first still open. */
  pull_request: { id: string; reference: string | null; state: CodeSession["pullRequestState"] } | null;
  /** Every pull request of its work, that one first (MIN-1307). */
  pull_requests: Array<{ id: string; reference: string; state: CodeSession["pullRequestState"]; branch: string | null }>;
  created_at: string;
  updated_at: string;
}

export type AgentConversationEntry = { seq: number; at: string } & (
  | { type: "user_message"; text: string; truncated?: true; attachments?: string[];
    /** What minddy attached to it: what the person had open, with ids. */
    context?: string[] }
  | { type: "agent_message"; text: string; truncated?: true }
  | { type: "question"; questions: Array<{ question: string; options: string[] }> }
  | { type: "question_answered"; answers: Array<{ question: string; answer: string }> }
  | { type: "turn_ended"; reason: "interrupted" | "error"; error?: string }
  | { type: "error"; message: string }
  | { type: "tool_call"; tool_id: string; tool: string; kind: CodeTool["kind"]; input?: string }
  | { type: "tool_result"; tool_id: string; ok: boolean; output?: string; truncated?: true }
  | { type: "subagent_started"; description: string }
  | { type: "subagent_finished"; status: "done" | "error" | "interrupted"; summary?: string; truncated?: true }
  | { type: "file_changed"; path: string; change: string; additions?: number; deletions?: number }
);

/** What the people and the agent said to each other, and how turns failed. */
const MESSAGE_KINDS = [
  "user_message", "text", "question", "question_answered", "turn_finished", "error",
] as const satisfies readonly CodeEventType[];

/** What the agent did in between. Its reasoning is never returned. */
const WORK_KINDS = [
  "tool_started", "tool_finished", "background_command", "subagent_started", "subagent_finished", "file_changed", "file_diff",
] as const satisfies readonly CodeEventType[];

function summary(session: CodeSession, now: number): AgentConversationSummary {
  return {
    id: session.id,
    project_id: session.projectId,
    title: session.title,
    agent: CODE_AGENT_CLI_LABELS[session.cli],
    model: session.model,
    effort: session.effort,
    status: shownCodeStatus(session, now),
    task: session.turnKind,
    branch: session.branch,
    owner: { user_id: session.owner.id, name: session.owner.name },
    issue: session.issueId ? { id: session.issueId, identifier: session.issueRef } : null,
    pull_request: session.pullRequestId
      ? { id: session.pullRequestId, reference: session.pullRequestRef, state: session.pullRequestState }
      : null,
    pull_requests: session.pullRequests.map(({ id, ref, state, branch }) => ({ id, reference: ref, state, branch })),
    created_at: session.createdAt,
    updated_at: session.updatedAt,
  };
}

/**
 * The agent conversations of a project that a model may read for the caller,
 * most recently active first. With an issue, those started from it and those
 * on the pull requests linked to it. `sharedOnly` leaves out the caller's own
 * personal ones. The caller checks that the issue belongs to the project.
 */
export async function listAgentConversations(actorId: string, query: {
  projectId: string;
  issueId?: string | null;
  mine?: boolean;
  sharedOnly?: boolean;
  limit?: number;
}): Promise<{ conversations: AgentConversationSummary[]; has_more: boolean }> {
  const asked = Number.isFinite(query.limit) ? Math.trunc(query.limit!) : AGENT_CONVERSATION_LIST_DEFAULT;
  const limit = Math.min(Math.max(asked, 1), AGENT_CONVERSATION_LIST_MAX);
  // One more than asked says whether the list goes on.
  const sessions = query.issueId
    ? (await listCodeSessions(actorId, { issueId: query.issueId }))
      .filter((session) => session.projectId === query.projectId && (!query.mine || session.owner.id === actorId))
    : await listCodeSessions(actorId, {
      projectId: query.projectId, limit: limit + 1, mine: query.mine, sharedOnly: query.sharedOnly,
    });
  const now = Date.now();
  return {
    conversations: sessions.slice(0, limit).map((session) => summary(session, now)),
    has_more: sessions.length > limit,
  };
}

function cut(text: string, max: number): { text: string; truncated?: true } {
  return text.length > max ? { text: text.slice(0, max), truncated: true } : { text };
}

function toolInput(tool: CodeTool): string | undefined {
  switch (tool.kind) {
    case "command": return tool.command;
    case "mcp": return `${tool.server}.${tool.tool} ${JSON.stringify(tool.arguments ?? {})}`;
    case "edit":
    case "read": return tool.path;
    case "search": return tool.path ? `${tool.query} in ${tool.path}` : tool.query;
    case "web": return tool.url ?? tool.query;
    case "other": return tool.input === undefined ? undefined : JSON.stringify(tool.input);
  }
}

/** An event as a transcript entry; null when the transcript leaves it out. */
function toEntry(event: CodeEvent): AgentConversationEntry | null {
  // A sub-agent's own steps: its summary says what it found.
  if (event.parent) return null;
  const at = { seq: event.seq, at: event.at };
  switch (event.type) {
    case "user_message":
      return { ...at, type: "user_message", ...cut(event.text, MESSAGE_CHARS),
        ...(event.context && Object.keys(event.context).length > 0 ? { context: codeContextLines(event.context) } : {}),
        ...(event.attachments?.length ? { attachments: event.attachments.map((file) => file.file_name) } : {}) };
    case "text":
      return event.text.trim() ? { ...at, type: "agent_message", ...cut(event.text, MESSAGE_CHARS) } : null;
    case "question":
      return { ...at, type: "question", questions: event.questions.map((item) => ({
        question: cut(item.question, QUESTION_CHARS).text,
        options: item.options.map((option) => cut(option.label, OPTION_CHARS).text),
      })) };
    case "question_answered":
      return { ...at, type: "question_answered", answers: event.answers.map((item) => ({
        question: cut(item.question, QUESTION_CHARS).text, answer: cut(item.answer, ANSWER_CHARS).text,
      })) };
    case "turn_finished":
      return event.reason === "done" ? null : { ...at, type: "turn_ended", reason: event.reason,
        ...(event.error ? { error: cut(event.error, TOOL_CHARS).text } : {}) };
    case "error":
      return { ...at, type: "error", message: cut(event.message, TOOL_CHARS).text };
    case "tool_started": {
      const input = toolInput(event.tool);
      return { ...at, type: "tool_call", tool_id: event.toolId, tool: event.name, kind: event.tool.kind,
        ...(input ? { input: cut(input, TOOL_CHARS).text } : {}) };
    }
    case "tool_finished": {
      const output = event.output ? cut(event.output, TOOL_CHARS) : null;
      return { ...at, type: "tool_result", tool_id: event.toolId, ok: event.ok,
        ...(output ? { output: output.text } : {}),
        ...(output?.truncated || event.truncated ? { truncated: true as const } : {}) };
    }
    case "background_command": {
      // The CLI that reports a background command's output at its end gave the call no other result.
      const output = event.output ? cut(event.output, TOOL_CHARS) : null;
      return output ? { ...at, type: "tool_result", tool_id: event.toolId, ok: event.state === "done", output: output.text,
        ...(output.truncated || event.truncated ? { truncated: true as const } : {}) } : null;
    }
    case "subagent_started":
      return { ...at, type: "subagent_started", description: event.description };
    case "subagent_finished": {
      const text = event.summary ? cut(event.summary, TOOL_CHARS) : null;
      return { ...at, type: "subagent_finished", status: event.status,
        ...(text ? { summary: text.text } : {}), ...(text?.truncated ? { truncated: true as const } : {}) };
    }
    case "file_changed":
    case "file_diff":
      return { ...at, type: "file_changed", path: event.path, change: event.change,
        ...(event.additions === undefined ? {} : { additions: event.additions }),
        ...(event.deletions === undefined ? {} : { deletions: event.deletions }) };
    default:
      return null;
  }
}

export interface AgentConversationPage {
  conversation: AgentConversationSummary;
  /** In the order they happened. */
  entries: AgentConversationEntry[];
  /** Pass it as `before` to read what came earlier; null at the start. */
  next_before: number | null;
}

/**
 * One page of a conversation a model may read for the caller: its last
 * entries, or those before the `before` cursor. Null when there is no such
 * conversation for them, when it is outside `projectId` (null for those
 * without a project, MIN-1308), or with `sharedOnly` when it is personal, even
 * theirs.
 */
export async function readAgentConversation(actorId: string, query: {
  conversationId: string;
  projectId?: string | null;
  sharedOnly?: boolean;
  before?: number | null;
  includeWork?: boolean;
}): Promise<AgentConversationPage | null> {
  const access = await authorizeCodeSession(actorId, query.conversationId, "read");
  if (!access.ok || (query.projectId !== undefined && access.row.project_id !== query.projectId)) return null;
  const { row } = access;
  if (query.sharedOnly && (await ownOrSharedCodeSessions(actorId, [row], true)).length === 0) return null;

  const entries: AgentConversationEntry[] = [];
  let size = 0;
  const nextBefore = await readCodeEventsBackward(row, actorId, {
    beforeSeq: query.before ?? null,
    kinds: query.includeWork ? [...MESSAGE_KINDS, ...WORK_KINDS] : MESSAGE_KINDS,
    take: (event) => {
      const entry = toEntry(event);
      if (!entry) return true;
      const length = JSON.stringify(entry).length;
      // The first entry always fits, or a page could never move on.
      if (entries.length > 0 && size + length > AGENT_CONVERSATION_PAGE_CHARS) return false;
      size += length;
      entries.push(entry);
      return true;
    },
  });
  return {
    conversation: summary(await codeSessionView(row, actorId), Date.now()),
    entries: entries.toReversed(),
    next_before: nextBefore,
  };
}
