import { composeAskUserReply } from "@/lib/ask-user";
import type { AssistantMessage, AssistantToolCall } from "@/lib/assistant-types";
import { toolResultMetadata } from "@/lib/numo-tool-messages";
import { codeCommandOf } from "./commands";
import { orderedCodeEvents } from "./event-order";
import type { CodeEvent, CodeEventOf, CodeImage } from "./events";
import type { CodeNotePeer } from "./side-chat";

/**
 * Turns a code agent session's events into the messages Numo's chat renders
 * (MIN-1132), so the code agent reuses `buildAssistantBlocks`, `ChatMessage`,
 * the tool lines and the ask_user card unchanged.
 *
 * The output follows Numo's stored shape: an assistant message per text,
 * consecutive tool calls in one assistant message, a hidden role "tool"
 * message per result (read back by the tool result map, from its metadata: a
 * conversation holds megabytes of outputs, too many to write as JSON and parse
 * again on each event), and the answer to a
 * question as a user message right after the `ask_user` call, which keeps it
 * inside the same turn.
 *
 * Pure and client-safe: it runs again on the whole event list whenever an
 * event arrives, and message ids are derived from the events so React keeps
 * its instances across runs. The chat then keeps the objects of the messages
 * that did not change (`lib/use-structural-sharing.ts`).
 */

/** Tool names the code agent adds beside the CLI's own tools. */
export const CODE_APPROVAL_TOOL = "code_approval";
export const CODE_SUBAGENT_TOOL = "code_subagent";
export const CODE_WORKFLOW_TOOL = "code_workflow";
/**
 * The CLI compacted its context (MIN-1205). Numo's own name for the same
 * step, so the line reads as Numo's does; its call id starts with
 * `compaction:`, which tells it from a CLI tool of the same name.
 */
export const CODE_COMPACTION_TOOL = "compact_context";

/** Whether a call is a compaction the converter drew, not a CLI tool named the same. */
export function isCodeCompactionCall(call: { id: string; name: string }): boolean {
  return call.name === CODE_COMPACTION_TOOL && call.id.startsWith("compaction:");
}

export type CodeSubagentStatus = "running" | "done" | "error" | "interrupted";

/** A sub-agent as its tool call shows it, with its own thread. */
export interface CodeSubagentView {
  id: string;
  description: string;
  agentType: string | null;
  /** The model and thinking level it runs with, when the CLI says. */
  model: string | null;
  effort: string | null;
  status: CodeSubagentStatus;
  summary?: string;
  /**
   * The sub-agent's own events, converted the same way (nested sub-agents
   * included), after what it was asked as a user message when that is known.
   */
  messages: AssistantMessage[];
}

/**
 * Metadata keys the converter sets. `subagents` is keyed by tool call id:
 * Claude Code launches several `Agent` calls in one message, and each one
 * links to its own sub-agent.
 */
export interface CodeMessageMetadata {
  /** On a user message: the `turnId` of the turn it started (see `codeTurnSummaries`). */
  codeTurnId?: string;
  /** On a user message: sent while a turn ran, it belongs to that turn's work. */
  codeSteered?: true;
  /**
   * On a user message: `delivered` once the CLI has it, `read` once its model
   * does, `failed` when it never will (MIN-1406). Absent from one recorded
   * before minddy followed it.
   */
  codeReceipt?: CodeReceipt;
  /** On a user message: the CLI's session moved on outside minddy before it. */
  codeResumedExternally?: true;
  /** On a user message: the files sent with it, in Numo's attachment shape. */
  attachments?: CodeEventOf<"user_message">["attachments"];
  /** On a text: previews of the local images it cites (MIN-1203). */
  citedImages?: CodeImage[];
  /** On a text: what it told the agent of the conversation beside this one (MIN-1279). */
  codeNotesSent?: string[];
  /**
   * What the agent of the conversation beside this one told this agent: on a
   * message of its own when it joined the running turn, else on the user
   * message that carried it.
   */
  codeNotes?: CodeReceivedNote[];
  /** On an assistant message: its content is an error the CLI reported. */
  codeError?: true;
  /** On an error: minddy's code for it, when it has words of its own. */
  codeErrorCode?: string;
  subagents?: Record<string, CodeSubagentView>;
}

export interface CodeReceivedNote {
  peer: CodeNotePeer;
  text: string;
}

/** The notes a message brought, or sent, for the chat to draw with it. */
export function codeNotesOf(message: AssistantMessage): { sent: readonly string[]; received: readonly CodeReceivedNote[] } {
  const { codeNotesSent, codeNotes } = (message.metadata ?? {}) as CodeMessageMetadata;
  return { sent: codeNotesSent ?? [], received: codeNotes ?? [] };
}

/**
 * The notes an agent received and has not read, by the same rule as the
 * thread: one is read when the agent goes on with the turn it arrived in, or
 * with the person's next message, a command aside (session-manager.ts).
 */
class NoteTray {
  private turnOpen = false;
  notes: CodeReceivedNote[] = [];

  /** The notes this event shows as read; none for most. */
  next(event: CodeEvent): CodeReceivedNote[] {
    if (event.parent) return [];
    switch (event.type) {
      case "note":
        this.notes.push({ peer: event.peer, text: event.text });
        return [];
      case "turn_started":
        this.turnOpen = true;
        return [];
      case "turn_finished":
      case "resumed":
        this.turnOpen = false;
        return [];
      case "user_message":
        return codeCommandOf(event.text) ? [] : this.take();
      case "text_delta":
      case "text":
      case "reasoning":
      case "tool_started":
        return this.turnOpen ? this.take() : [];
      default:
        return [];
    }
  }

  private take(): CodeReceivedNote[] {
    const taken = this.notes;
    this.notes = [];
    return taken;
  }
}

/** The notes that wait for the person's next message, which the chat shows over its composer. */
export function waitingCodeNotes(events: readonly CodeEvent[]): readonly CodeReceivedNote[] {
  const tray = new NoteTray();
  for (const event of orderedCodeEvents(events)) tray.next(event);
  return tray.notes;
}

/** Whether a user message joined a turn already running, rather than starting one. */
export function isSteeredCodeMessage(message: AssistantMessage): boolean {
  return message.metadata?.codeSteered === true;
}

export type CodeReceipt = "delivered" | "read" | "failed";

/** Whether the agent has read a user message; null when the conversation does not say. */
export function codeReceiptOf(message: AssistantMessage): CodeReceipt | null {
  const receipt = message.metadata?.codeReceipt;
  return receipt === "delivered" || receipt === "read" || receipt === "failed" ? receipt : null;
}

/** The sub-agent linked to one tool call of a message, if any. */
export function codeSubagentOf(message: AssistantMessage, toolCallId: string): CodeSubagentView | null {
  const subagents = message.metadata?.subagents;
  if (!subagents || typeof subagents !== "object") return null;
  return (subagents as Record<string, CodeSubagentView>)[toolCallId] ?? null;
}

export interface CodeFileChange {
  path: string;
  change: CodeEventOf<"file_changed">["change"];
  additions?: number;
  deletions?: number;
  /**
   * The file's diff, one patch per turn that changed it, when git read the
   * turn (`file_diff`). Absent for a turn the CLI alone reported.
   */
  patches?: string[];
  /** Why git kept no patch for the file. */
  omitted?: "binary" | "too_large";
}

/** What one turn ran with and what it did, for the per-turn details. */
export interface CodeTurnSummary {
  turnId: string;
  model: string | null;
  effort: string | null;
  permissionMode: string | null;
  startedAt: string;
  endedAt: string | null;
  reason: CodeEventOf<"turn_finished">["reason"] | null;
  error?: string;
  usage?: NonNullable<CodeEventOf<"turn_finished">["usage"]>;
  fileChanges: CodeFileChange[];
}

/** Thread key of the top level; sub-agent threads use their `subagentId`. */
const TOP = "";

/** The key that pairs an event closing something with the event that opened it. */
function openerKey(event: CodeEvent): string | null {
  switch (event.type) {
    case "user_message":
    case "message_read":
    case "message_failed":
      return event.messageId ? `sent:${event.messageId}` : null;
    case "tool_started":
    case "tool_finished":
      return `tool:${event.toolId}`;
    case "question":
    case "question_answered":
      return `question:${event.requestId}`;
    case "approval":
    case "approval_resolved":
      return `approval:${event.requestId}`;
    case "subagent_started":
    case "subagent_finished":
      return `subagent:${event.subagentId}`;
    case "workflow":
      return `workflow:${event.workflowId}`;
    case "compaction":
      return `compaction:${event.compactionId}`;
    default:
      return null;
  }
}

/**
 * Splits ordered events into threads: the top level and one per sub-agent.
 * An event goes to the thread of its `parent` sub-agent; a `parent` with no
 * known `subagent_started` (or one that would form a cycle) stays at the top
 * level, so nothing is dropped. An event that closes something (a tool
 * result, an answer, a sub-agent's end) joins the thread of the event that
 * opened it, so the call and its result always meet. What a sub-agent was
 * asked opens its own thread, as a message to it.
 */
function splitThreads(events: readonly CodeEvent[]): Map<string, CodeEvent[]> {
  const starts = new Map<string, CodeEventOf<"subagent_started">>();
  /** The prompt each call was given: conversations saved before MIN-1324 have it nowhere else. */
  const callPrompts = new Map<string, string>();
  for (const event of events) {
    if (event.type === "tool_started" && event.tool.kind === "other") {
      const prompt = (event.tool.input as { prompt?: unknown } | null | undefined)?.prompt;
      if (typeof prompt === "string") callPrompts.set(event.toolId, prompt);
    }
    if (event.type === "subagent_started" && !starts.has(event.subagentId)) {
      starts.set(event.subagentId, event);
    }
  }

  const subagentThread = new Map<string, string>();
  const resolving = new Set<string>();
  const threadOfSubagent = (subagentId: string): string => {
    const known = subagentThread.get(subagentId);
    if (known !== undefined) return known;
    resolving.add(subagentId);
    const parent = starts.get(subagentId)?.parent;
    let thread = TOP;
    if (parent && starts.has(parent) && !resolving.has(parent)) {
      threadOfSubagent(parent);
      thread = parent;
    }
    resolving.delete(subagentId);
    subagentThread.set(subagentId, thread);
    return thread;
  };
  for (const subagentId of starts.keys()) threadOfSubagent(subagentId);

  const openers = new Map<string, string>();
  const threads = new Map<string, CodeEvent[]>();
  const add = (thread: string, event: CodeEvent) => {
    const list = threads.get(thread);
    if (list) list.push(event);
    else threads.set(thread, [event]);
  };
  for (const event of events) {
    let thread: string;
    const key = openerKey(event);
    if (event.type === "subagent_started" && starts.get(event.subagentId) === event) {
      thread = subagentThread.get(event.subagentId) ?? TOP;
    } else if (key && openers.has(key)) {
      thread = openers.get(key) ?? TOP;
    } else {
      thread = event.parent && starts.has(event.parent) ? event.parent : TOP;
    }
    if (key && !openers.has(key)) openers.set(key, thread);
    // A sub-agent that reuses a tool call (Claude Code's `Agent`) closes in
    // the thread of that call too.
    if (event.type === "subagent_started" && event.toolId && !openers.has(`tool:${event.toolId}`)) {
      openers.set(`tool:${event.toolId}`, thread);
    }
    add(thread, event);
    if (event.type === "subagent_started") {
      const first = starts.get(event.subagentId) === event;
      const prompt = event.prompt ?? (first && event.toolId ? callPrompts.get(event.toolId) : undefined);
      if (prompt?.trim()) add(event.subagentId, { type: "user_message", text: prompt, seq: event.seq, at: event.at });
    }
  }
  return threads;
}

interface ToolCallRef {
  message: AssistantMessage;
  call: AssistantToolCall;
}

/** State shared by every thread of one conversion. */
interface Conversion {
  conversationId: string;
  threads: Map<string, CodeEvent[]>;
  /** Ids of the messages converted before these. */
  takenIds: ReadonlySet<string>;
  usedIds: Set<string>;
  calls: Map<string, ToolCallRef>;
  /** Sub-agents already drawn, so a repeated `subagent_started` adds nothing. */
  subagents: Set<string>;
  /** The last `subagent_finished` of each sub-agent not started again since, for its current status. */
  finished: Map<string, CodeEventOf<"subagent_finished">>;
}

function convertThread(conversion: Conversion, thread: string): AssistantMessage[] {
  const { conversationId, takenIds, usedIds, calls, subagents, finished } = conversion;
  const events = conversion.threads.get(thread) ?? [];
  const messages: AssistantMessage[] = [];
  const results = new Map<string, AssistantMessage>();
  /** Text being written, by `messageId`, until its final `text` replaces it. */
  const drafts = new Map<string, AssistantMessage>();
  const workflows = new Set<string>();
  /** The person's messages that say whether they were read, by `messageId`. */
  const sentMessages = new Map<string, AssistantMessage>();

  /** The tool call message that the next `tool_started` joins, if nothing came between. */
  let toolGroup: AssistantMessage | null = null;
  /** The user message waiting for the `turn_started` it caused. */
  let pendingUser: AssistantMessage | null = null;
  let resumedExternally = false;
  let outputSinceTurnStart = false;
  let turnOpen = false;

  const allocateId = (base: string, seq: number): string => {
    const candidate = takenIds.has(base) || usedIds.has(base) ? `${base}:${seq}` : base;
    usedIds.add(candidate);
    return candidate;
  };

  const push = (
    event: CodeEvent,
    base: string,
    fields: Partial<Pick<AssistantMessage, "content" | "tool_calls" | "tool_call_id" | "tool_name" | "metadata" | "context">> &
      Pick<AssistantMessage, "role">,
  ): AssistantMessage => {
    const message: AssistantMessage = {
      id: allocateId(`${conversationId}:${base}`, event.seq),
      conversation_id: conversationId,
      content: null,
      tool_calls: null,
      tool_call_id: null,
      tool_name: null,
      metadata: {},
      created_at: event.at,
      ...fields,
    };
    messages.push(message);
    toolGroup = null;
    if (message.role !== "tool") {
      if (message.role === "assistant") outputSinceTurnStart = true;
      if (message !== pendingUser) pendingUser = null;
    }
    return message;
  };

  const pushCall = (event: CodeEvent, base: string, call: AssistantToolCall, metadata: Record<string, unknown> = {}) => {
    const message = push(event, base, { role: "assistant", tool_calls: [call], metadata });
    calls.set(call.id, { message, call });
    return message;
  };

  /** One result per call: a later outcome for the same call replaces the earlier one. */
  const setResult = (event: CodeEvent, callId: string, result: unknown, success: boolean) => {
    const metadata = { ...toolResultMetadata({ success, fullResult: { value: result } }) };
    const existing = results.get(callId);
    if (existing) {
      existing.metadata = metadata;
      existing.created_at = event.at;
      return;
    }
    const message = push(event, `result:${callId}`, {
      role: "tool",
      tool_call_id: callId,
      tool_name: calls.get(callId)?.call.function.name ?? null,
      metadata,
    });
    results.set(callId, message);
  };

  const functionCall = (id: string, name: string, args: unknown): AssistantToolCall => ({
    id,
    type: "function",
    function: { name, arguments: JSON.stringify(args) },
  });

  /**
   * Questions and approvals still waiting for the person. The CLI drops them
   * when the turn ends without an answer (an interrupt): they then read as
   * expired rather than as cards that can still be answered.
   */
  const open = new Map<string, string[] | null>();
  const tray = new NoteTray();

  for (const event of events) {
    const notes = thread === TOP ? tray.next(event) : [];
    if (notes.length > 0 && event.type !== "user_message") {
      // Not the agent's words: a turn that fails right after still shows its error.
      const spoke: boolean = outputSinceTurnStart;
      push(event, `notes:${event.seq}`, { role: "assistant", metadata: { codeNotes: notes } });
      outputSinceTurnStart = spoke;
    }
    switch (event.type) {
      case "user_message": {
        const metadata: Record<string, unknown> = {};
        if (resumedExternally) metadata.codeResumedExternally = true;
        // More work for a sub-agent starts a new run of it.
        if (turnOpen && thread === TOP) metadata.codeSteered = true;
        // Numo's shape: the files row above the bubble reads them from here.
        if (event.attachments?.length) metadata.attachments = event.attachments;
        if (notes.length > 0) metadata.codeNotes = notes;
        if (event.messageId) metadata.codeReceipt = "delivered";
        resumedExternally = false;
        const message = push(event, `user:${event.seq}`, {
          role: "user", content: event.text, metadata, ...(event.context ? { context: event.context } : {}),
        });
        if (event.messageId) sentMessages.set(event.messageId, message);
        pendingUser = message;
        outputSinceTurnStart = false;
        break;
      }
      case "message_read": {
        const message = sentMessages.get(event.messageId);
        if (message) message.metadata.codeReceipt = "read";
        break;
      }
      case "message_failed": {
        const message = sentMessages.get(event.messageId);
        if (message) message.metadata.codeReceipt = "failed";
        break;
      }
      case "turn_started": {
        if (pendingUser) pendingUser.metadata.codeTurnId = event.turnId;
        pendingUser = null;
        toolGroup = null;
        outputSinceTurnStart = false;
        turnOpen = true;
        break;
      }
      case "text_delta": {
        const draft = drafts.get(event.messageId);
        if (draft) {
          draft.content = (draft.content ?? "") + event.delta;
        } else {
          drafts.set(event.messageId, push(event, `text:${event.messageId}`, {
            role: "assistant",
            content: event.delta,
          }));
        }
        break;
      }
      case "text": {
        const draft = drafts.get(event.messageId);
        const sent = event.notes?.length ? { codeNotesSent: event.notes } : {};
        if (draft) {
          // The final text takes the draft's place and id, so the message
          // being written turns into the final one without a jump.
          draft.content = event.text;
          draft.created_at = event.at;
          draft.metadata = { ...draft.metadata, citedImages: event.images ?? [], ...sent };
          drafts.delete(event.messageId);
        } else if (event.text.trim() || event.notes?.length) {
          // The images the text cites, previewed by the desktop; a local one
          // without a preview still reads as its file name, never its path.
          push(event, `text:${event.messageId}`, {
            role: "assistant",
            content: event.text,
            metadata: { citedImages: event.images ?? [], ...sent },
          });
        }
        break;
      }
      case "reasoning": {
        // A message of its own rather than metadata on the text: the thread
        // renders a message's reasoning before its content, so a separate
        // message keeps the order the CLI thought, called tools and wrote,
        // and it survives the draft text being replaced. Inside a turn it
        // reads the same as Numo's reasoning, a step of the folded work.
        if (!event.text.trim()) break;
        push(event, `reasoning:${event.messageId}`, {
          role: "assistant",
          metadata: { reasoning: { text: event.text, durationMs: event.durationMs ?? 0 } },
        });
        break;
      }
      case "tool_started": {
        if (calls.has(event.toolId)) break;
        const call = functionCall(event.toolId, event.name, event.tool);
        if (toolGroup?.tool_calls) {
          toolGroup.tool_calls.push(call);
          calls.set(call.id, { message: toolGroup, call });
        } else {
          toolGroup = pushCall(event, `tools:${event.toolId}`, call);
        }
        break;
      }
      case "tool_finished": {
        setResult(event, event.toolId, {
          ok: event.ok,
          output: event.output ?? "",
          truncated: event.truncated ?? false,
        }, event.ok);
        break;
      }
      case "question": {
        const callId = `question:${event.requestId}`;
        if (calls.has(callId)) break;
        pushCall(event, callId, functionCall(callId, "ask_user", { questions: event.questions }));
        // Numo stores this result as soon as it asks: the question line only
        // shows for a completed call, and the answer arrives as a user message.
        setResult(event, callId, {
          status: "awaiting_user_response",
          questions: event.questions.map((q) => q.question),
        }, true);
        open.set(callId, event.questions.map((q) => q.question));
        break;
      }
      case "question_answered": {
        open.delete(`question:${event.requestId}`);
        push(event, `answer:${event.requestId}`, {
          role: "user",
          content: composeAskUserReply(event.answers),
        });
        break;
      }
      case "approval": {
        const callId = `approval:${event.requestId}`;
        if (calls.has(callId)) break;
        pushCall(event, callId, functionCall(callId, CODE_APPROVAL_TOOL, {
          tool: event.tool,
          summary: event.summary,
          requestId: event.requestId,
        }));
        open.set(callId, null);
        break;
      }
      case "approval_resolved": {
        open.delete(`approval:${event.requestId}`);
        setResult(event, `approval:${event.requestId}`, { decision: event.decision }, event.decision === "allow");
        break;
      }
      case "subagent_started": {
        if (subagents.has(event.subagentId)) break;
        subagents.add(event.subagentId);
        const callId = event.toolId ?? `subagent:${event.subagentId}`;
        const last = finished.get(event.subagentId);
        // What its own turn says it runs on wins over what it was launched with.
        const ran = conversion.threads.get(event.subagentId)?.findLast((own) => own.type === "turn_started");
        const settings = ran?.type === "turn_started" ? ran : null;
        const view: CodeSubagentView = {
          id: event.subagentId,
          description: event.description,
          agentType: event.agentType ?? null,
          model: settings?.model ?? event.model ?? null,
          effort: settings?.effort ?? event.effort ?? null,
          status: last?.status ?? "running",
          ...(last?.summary !== undefined ? { summary: last.summary } : {}),
          messages: convertThread(conversion, event.subagentId),
        };
        const existing = calls.get(callId);
        // Claude Code's `Agent` tool already drew this call: the sub-agent
        // attaches to it instead of showing a second line.
        const message = existing?.message ?? pushCall(event, `subagent:${event.subagentId}`, functionCall(
          callId,
          CODE_SUBAGENT_TOOL,
          { subagentId: event.subagentId, description: event.description, agentType: event.agentType ?? null },
        ));
        const linked = (message.metadata.subagents ?? {}) as Record<string, CodeSubagentView>;
        message.metadata.subagents = { ...linked, [callId]: view };
        break;
      }
      case "subagent_finished": {
        const start = [...calls.values()].find((ref) =>
          codeSubagentOf(ref.message, ref.call.id)?.id === event.subagentId);
        const callId = start?.call.id ?? `subagent:${event.subagentId}`;
        setResult(event, callId, {
          status: event.status,
          ...(event.summary !== undefined ? { summary: event.summary } : {}),
        }, event.status === "done");
        break;
      }
      case "workflow": {
        const callId = `workflow:${event.workflowId}`;
        if (!workflows.has(event.workflowId)) {
          workflows.add(event.workflowId);
          pushCall(event, callId, functionCall(callId, CODE_WORKFLOW_TOOL, {
            workflowId: event.workflowId,
            name: event.name,
          }));
        }
        if (event.status !== "running") {
          setResult(event, callId, { name: event.name, status: event.status }, event.status === "done");
        }
        break;
      }
      case "compaction": {
        // A line of the turn's work, like a workflow: running while the CLI
        // summarizes, then what it reported once it is done.
        const callId = `compaction:${event.compactionId}`;
        if (!calls.has(callId)) {
          pushCall(event, callId, functionCall(callId, CODE_COMPACTION_TOOL,
            event.trigger ? { trigger: event.trigger } : {}));
        }
        if (event.state !== "started") {
          const call = calls.get(callId)?.call;
          // The trigger may only be known at the end (Claude Code's boundary).
          if (call && event.trigger) {
            call.function.arguments = JSON.stringify({ trigger: event.trigger });
          }
          setResult(event, callId, {
            status: event.state,
            ...(event.trigger ? { trigger: event.trigger } : {}),
            ...(event.tokensBefore !== undefined ? { tokensBefore: event.tokensBefore } : {}),
            ...(event.tokensAfter !== undefined ? { tokensAfter: event.tokensAfter } : {}),
          }, event.state === "finished");
        }
        break;
      }
      case "error": {
        // Saved by runners before MIN-1215 shipped: a teammate's conversation now reaches minddy.
        if (event.code === "mcp_withheld") break;
        push(event, `error:${event.seq}`, {
          role: "assistant",
          content: event.message,
          metadata: { codeError: true, ...(event.code ? { codeErrorCode: event.code } : {}) },
        });
        break;
      }
      case "turn_finished": {
        // A turn that failed before saying anything (an expired login) shows
        // its error instead of ending silently.
        if (event.reason === "error" && event.error?.trim() && !outputSinceTurnStart) {
          push(event, `turn-error:${event.turnId}`, {
            role: "assistant",
            content: event.error,
            metadata: { codeError: true },
          });
        }
        for (const [callId, questions] of open) {
          setResult(event, callId, questions
            ? { status: "expired", questions }
            : { decision: "expired" }, false);
        }
        open.clear();
        toolGroup = null;
        pendingUser = null;
        turnOpen = false;
        break;
      }
      case "resumed": {
        // Flagged on the next user message: a system message would be hidden
        // by the thread, and the notice belongs where the person picks up.
        if (event.external) resumedExternally = true;
        // The CLI started again: a turn it left open died with it.
        turnOpen = false;
        break;
      }
      case "session":
      case "branch":
      case "title":
      case "file_changed":
      case "file_diff":
      // Drawn once the agent reads it (`NoteTray`).
      case "note":
      // Pinned over the composer (code-todo-list.tsx), not in the thread.
      case "todos":
        break;
    }
  }
  return messages;
}

/** Messages of ordered events. `takenIds`: the ids of the messages before them. */
function convertEvents(ordered: readonly CodeEvent[], conversationId: string,
  takenIds: ReadonlySet<string> = new Set()): { messages: AssistantMessage[]; usedIds: Set<string> } {
  const finished = new Map<string, CodeEventOf<"subagent_finished">>();
  for (const event of ordered) {
    if (event.type === "subagent_finished") finished.set(event.subagentId, event);
    else if (event.type === "subagent_started") finished.delete(event.subagentId);
  }
  const usedIds = new Set<string>();
  const messages = convertThread({
    conversationId, threads: splitThreads(ordered), takenIds, usedIds, calls: new Map(), subagents: new Set(), finished,
  }, TOP);
  return { messages, usedIds };
}

/**
 * The chat messages for a session's events, in reading order. Live
 * `text_delta` events build the message the final `text` later completes.
 */
export function codeEventsToAssistantMessages(
  events: readonly CodeEvent[],
  options: { conversationId: string },
): AssistantMessage[] {
  return convertEvents(orderedCodeEvents(events), options.conversationId).messages;
}

/** What an event says of a call, a sub-agent or a text that other events also name. */
function sharedKeys(event: CodeEvent): string[] {
  const keys: string[] = [];
  const opener = openerKey(event);
  if (opener) keys.push(opener);
  if (event.parent) keys.push(`subagent:${event.parent}`);
  if (event.type === "subagent_started" && event.toolId) keys.push(`tool:${event.toolId}`);
  if (event.type === "text" || event.type === "text_delta" || event.type === "reasoning") keys.push(`message:${event.messageId}`);
  return keys;
}

/** Whether nothing at the end of these events waits for a later one to be drawn: a note to read, a resume to flag. */
function endsSettled(events: readonly CodeEvent[]): boolean {
  if (waitingCodeNotes(events).length > 0) return false;
  const last = events.findLast((event) => (event.type === "resumed" && event.external) || (event.type === "user_message" && !event.parent));
  return last?.type !== "resumed";
}

/**
 * The same messages as `codeEventsToAssistantMessages`, for one conversation
 * read again on each of its events: the turns that ended are converted once,
 * so an event costs the turn it belongs to, not the whole conversation
 * (MIN-1384). When a later event still speaks of an ended turn, such as a
 * sub-agent that finishes in the background, everything is converted again.
 */
export class CodeMessageConverter {
  private settled: {
    events: readonly CodeEvent[];
    messages: readonly AssistantMessage[];
    usedIds: ReadonlySet<string>;
    keys: ReadonlySet<string>;
  } = { events: [], messages: [], usedIds: new Set(), keys: new Set() };

  constructor(private readonly conversationId: string) {}

  convert(events: readonly CodeEvent[]): AssistantMessage[] {
    const ordered = orderedCodeEvents(events);
    if (this.settled.events.some((event, index) => event !== ordered[index])) {
      this.settled = { events: [], messages: [], usedIds: new Set(), keys: new Set() };
    }
    const end = ordered.findLastIndex((event) => event.type === "turn_finished" && !event.parent) + 1;
    if (end > this.settled.events.length) {
      const ended = ordered.slice(0, end);
      if (endsSettled(ended)) {
        this.settled = { events: ended, ...convertEvents(ended, this.conversationId), keys: new Set(ended.flatMap(sharedKeys)) };
      }
    }
    const { events: before, messages, usedIds, keys } = this.settled;
    const running = ordered.slice(before.length);
    // An end with no start of its own is read with the turn before it.
    const first = running.find((event) => !event.parent && /^(?:user_message|turn_started|turn_finished)$/.test(event.type));
    if (first?.type === "turn_finished" || running.some((event) => sharedKeys(event).some((key) => keys.has(key)))) {
      return convertEvents(ordered, this.conversationId).messages;
    }
    return [...messages, ...convertEvents(running, this.conversationId, usedIds).messages];
  }
}

/**
 * One summary per top-level turn, in order. A changed file belongs to the
 * latest turn started before it, sub-agents' changes included, so a diff the
 * adapter reads just after `turn_finished` still counts for that turn.
 */
export function codeTurnSummaries(events: readonly CodeEvent[]): CodeTurnSummary[] {
  const ordered = orderedCodeEvents(events);
  const subagents = new Set(ordered.flatMap((event) => (event.type === "subagent_started" ? [event.subagentId] : [])));
  const summaries: CodeTurnSummary[] = [];
  const byTurnId = new Map<string, CodeTurnSummary>();
  const files = new Map<CodeTurnSummary, Map<string, CodeFileChange>>();
  // What git read of each turn: it replaces what the CLI reported for that turn.
  const diffs = new Map<string, Map<string, CodeFileChange>>();
  let current: CodeTurnSummary | null = null;

  for (const event of ordered) {
    if (event.type === "file_diff") {
      const changes = diffs.get(event.turnId) ?? new Map<string, CodeFileChange>();
      changes.set(event.path, {
        path: event.path,
        change: event.change,
        ...(event.additions !== undefined ? { additions: event.additions } : {}),
        ...(event.deletions !== undefined ? { deletions: event.deletions } : {}),
        ...(event.patch !== undefined ? { patches: [event.patch] } : {}),
        ...(event.omitted ? { omitted: event.omitted } : {}),
      });
      diffs.set(event.turnId, changes);
      continue;
    }
    if (event.type === "file_changed") {
      if (!current) continue;
      const changes = files.get(current) ?? new Map<string, CodeFileChange>();
      changes.delete(event.path);
      changes.set(event.path, {
        path: event.path,
        change: event.change,
        ...(event.additions !== undefined ? { additions: event.additions } : {}),
        ...(event.deletions !== undefined ? { deletions: event.deletions } : {}),
      });
      files.set(current, changes);
      continue;
    }
    // A sub-agent's own turn; one of an unknown parent reads as the conversation's (`splitThreads`).
    if (event.parent && subagents.has(event.parent)) continue;
    if (event.type === "turn_started" && !byTurnId.has(event.turnId)) {
      current = {
        turnId: event.turnId,
        model: event.model ?? null,
        effort: event.effort ?? null,
        permissionMode: event.permissionMode ?? null,
        startedAt: event.at,
        endedAt: null,
        reason: null,
        fileChanges: [],
      };
      byTurnId.set(event.turnId, current);
      summaries.push(current);
    } else if (event.type === "turn_finished") {
      const summary = byTurnId.get(event.turnId);
      if (!summary || summary.endedAt !== null) continue;
      summary.endedAt = event.at;
      summary.reason = event.reason;
      if (event.error !== undefined) summary.error = event.error;
      if (event.usage !== undefined) summary.usage = event.usage;
    }
  }

  for (const summary of summaries) {
    summary.fileChanges = [...(diffs.get(summary.turnId) ?? files.get(summary))?.values() ?? []];
  }
  return summaries;
}
