import { approvalSummary } from "./approval-summary";
import type { CodeAgentCapabilities, CodeAgentModel, CodeAgentPermissionMode } from "./capabilities";
import { CODE_KEPT_BUILTINS, codeCommand, codeCommandList, type CodeAgentCommand } from "./commands";
import { ContextReadings } from "./context-reading";
import type { CodeEventInput, CodeTool } from "./events";
import { imageDataUrl, imageNameOf, type CodeFoundImage } from "./images";
import { cutTestReport } from "./test-runs";
import { CODE_TODO_TEXT_MAX, codeTodoList, codeTodoStatus } from "./todos";

/**
 * Translates Claude Code's stream-json output (`claude -p --output-format
 * stream-json --include-partial-messages --forward-subagent-text`) into the
 * code agent's events (MIN-1132). Pure: the protocol client feeds it every
 * message the CLI writes and emits what it returns.
 *
 * Claude Code writes one `assistant` message per content block, all sharing
 * the API message id; partial `stream_event` deltas come first for the
 * top-level agent only. A sub-agent's messages carry `parent_tool_use_id`, the
 * id of the `Agent` call that launched it, which is also its `subagentId`.
 * Every turn opens with a `system/init` message, including the turns the CLI
 * starts by itself when a background sub-agent finishes.
 *
 * Imports no zod (no value from `./events`): the desktop shell bundles this file.
 */

/** `CODE_TOOL_OUTPUT_MAX_CHARS`, copied: importing it from `./events` would bundle zod. */
const OUTPUT_MAX = 16_000;
/** `CODE_TEXT_MAX_CHARS`, copied for the same reason. */
const TEXT_MAX = 200_000;
/** Characters of a tool input kept as JSON before it is cut to a string. */
const INPUT_MAX = 20_000;

type Json = Record<string, unknown>;
type ClaudeQuestion = Extract<CodeEventInput, { type: "question" }>["questions"][number];

export interface ClaudeTurnSettings {
  model: string | null;
  effort: string | null;
}

export interface ClaudeParserOptions {
  /** The folder the CLI works in: paths inside it are reported relative to it. */
  cwd: string;
  cliVersion?: string | null;
  /** New turn ids; unique within the session, so random by default. */
  turnId?: () => string;
}

interface ToolInfo {
  name: string;
  input: Json;
  parent?: string;
}

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const AGENT_TOOLS = new Set(["Agent", "Task"]);
const QUESTION_TOOL = "AskUserQuestion";
/** The task list's tools (todos.ts): the pinned list shows them, not a tool line. */
const TODO_TOOLS = new Set(["TaskCreate", "TaskUpdate", "TodoWrite"]);
/** The tools that make Claude Code start a turn by itself later; what they set lasts as long as its process. */
const SCHEDULE_TOOLS = new Set(["CronCreate", "CronDelete", "ScheduleWakeup"]);
/** Time a scheduled turn gets to start once it is due. */
const SCHEDULE_GRACE_MS = 60_000;
const RECOMMENDED = /\s*\(\s*recommended\s*\)\s*$/i;

export function record(value: unknown): Json | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : null;
}

function str(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function clip(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) : text;
}

/** A tool input as the event keeps it: as is when small, else cut JSON text. */
function compactInput(input: unknown): unknown {
  const json = JSON.stringify(input ?? null);
  return json.length > INPUT_MAX ? json.slice(0, INPUT_MAX) : input;
}

function countLines(text: string): number {
  if (!text) return 0;
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

/** A tool result's content as text: Claude Code sends a string or content blocks. */
function resultText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((block) => {
    const item = record(block);
    if (item?.type === "text") return str(item.text) ?? "";
    return item?.type === "image" ? "[image]" : "";
  }).filter(Boolean).join("\n");
}

/** `mcp__<server>__<tool>`, or null for a built-in tool. */
function mcpName(name: string): { server: string; tool: string } | null {
  if (!name.startsWith("mcp__")) return null;
  const rest = name.slice(5);
  const split = rest.indexOf("__");
  return split > 0 ? { server: rest.slice(0, split), tool: rest.slice(split + 2) } : null;
}

function subagentStatus(status: unknown): "done" | "error" | "interrupted" | null {
  switch (status) {
    case "completed":
      return "done";
    case "failed":
    case "error":
      return "error";
    case "killed":
    case "stopped":
    case "cancelled":
    case "interrupted":
      return "interrupted";
    default:
      return null;
  }
}

export class ClaudeStreamParser {
  private readonly roots: string[];
  private readonly nextTurnId: () => string;
  private cliVersion: string | null;
  private sessionSent = false;
  private turn: string | null = null;
  private interrupting = false;
  private settings: ClaudeTurnSettings = { model: null, effort: null };
  private permissionMode: string | null = null;
  private readonly tools = new Map<string, ToolInfo>();
  /** Text block ids opened by stream deltas, per API message, until the final block arrives. */
  private readonly openText = new Map<string, string[]>();
  private readonly blockCount = new Map<string, number>();
  private readonly streamMessage = new Map<string, string>();
  private readonly subagents = new Set<string>();
  /** Sub-agents whose model was reported, from their first message. */
  private readonly subagentModels = new Set<string>();
  private readonly finished = new Set<string>();
  private readonly taskTools = new Map<string, string>();
  /** The shell commands still running, by task id; `background` once the agent went on without waiting for them. */
  private readonly commands = new Map<string, { toolId: string; background: boolean }>();
  /** When each scheduled job last fires, by id: never for a recurring one. */
  private readonly jobs = new Map<string, number>();
  /** When the wake-up the agent asked for is due; 0 without one. */
  private wakeupAt = 0;
  /** The compaction under way, until its boundary (or the turn's end) closes it. */
  private compaction: { id: string; done: boolean } | null = null;
  private compactions = 0;
  /** The model `system/init` named. */
  private initModel: string | null = null;
  private readonly context = new ContextReadings();
  /** The window Claude Code works in, from `get_context_usage`; kept from a turn to the next on the same model. */
  private contextWindow: number | null = null;

  constructor(options: ClaudeParserOptions) {
    this.roots = [options.cwd];
    this.cliVersion = options.cliVersion ?? null;
    this.nextTurnId = options.turnId ?? (() => crypto.randomUUID());
  }

  /** The model and effort the CLI applied, from `get_settings`; used by the next `turn_started`. */
  setTurnSettings(settings: ClaudeTurnSettings): void {
    if (settings.model !== this.settings.model) this.contextWindow = null;
    this.settings = settings;
  }

  /**
   * The answer to `get_context_usage`. Its window is the one Claude Code
   * compacts within, which can be smaller than the model's own: a model of
   * 1M tokens may run in 400K (MIN-1327).
   */
  setContextUsage(answer: Json): void {
    const window = answer.maxTokens;
    if (typeof window !== "number" || window <= 0) return;
    this.contextWindow = Math.round(window);
    if (this.context.latest) this.contextRead(this.context.latest.usedTokens);
  }

  private contextRead(usedTokens: number | null): void {
    // An error Claude Code writes itself counts no token: the context is as it was.
    if (!usedTokens) return;
    this.context.set({ usedTokens, ...(this.contextWindow ? { windowTokens: this.contextWindow } : {}) });
  }

  setCliVersion(version: string | null): void {
    this.cliVersion = version ?? this.cliVersion;
  }

  setPermissionMode(mode: string | null): void {
    if (mode) this.permissionMode = mode;
  }

  /** The mode the CLI last reported; the next `turn_started` carries it. */
  get currentPermissionMode(): string | null {
    return this.permissionMode;
  }

  get turnActive(): boolean {
    return this.turn !== null;
  }

  /** The agent scheduled a turn that has not started yet. */
  get scheduled(): boolean {
    return Math.max(this.wakeupAt, ...this.jobs.values()) + SCHEDULE_GRACE_MS > Date.now();
  }

  /** An interrupt was sent: the running turn's `result` ends it as interrupted. */
  markInterrupted(): void {
    if (this.turn) this.interrupting = true;
  }

  /** A path relative to the working folder when it is inside it. */
  relative(path: string): string {
    for (const root of this.roots) {
      const base = root.replace(/[\\/]+$/, "");
      if (path === base) return ".";
      if (path.startsWith(base) && (path[base.length] === "/" || path[base.length] === "\\")) {
        return path.slice(base.length + 1);
      }
    }
    return path;
  }

  /** Events for one message of the CLI's stdout. Control messages belong to the protocol client. */
  push(message: unknown): CodeEventInput[] {
    const msg = record(message);
    if (!msg) return [];
    const out: CodeEventInput[] = [];
    const parent = str(msg.parent_tool_use_id) || undefined;
    switch (msg.type) {
      case "system":
        this.system(msg, out);
        break;
      case "stream_event":
        this.streamEvent(msg, parent, out);
        break;
      case "assistant":
        this.assistant(msg, parent, out);
        break;
      case "user":
        this.user(msg, parent, out);
        break;
      case "result":
        this.result(msg, out);
        break;
      case "command_lifecycle":
        // What became of a message sent with an id: `queued`, then `started` once it goes to the model (MIN-1406).
        if (msg.state === "started" && str(msg.command_uuid)) out.push({ type: "message_read", messageId: str(msg.command_uuid)! });
        break;
    }
    return this.context.stamp(out);
  }

  /** Events for a `can_use_tool` request: a question for `AskUserQuestion`, else an approval. */
  permissionRequest(requestId: string, request: Json): CodeEventInput[] {
    const tool = str(request.tool_name) ?? "tool";
    const input = record(request.input) ?? {};
    const parent = this.tools.get(str(request.tool_use_id) ?? "")?.parent;
    const withParent = (event: CodeEventInput): CodeEventInput => (parent ? { ...event, parent } : event);
    if (tool === QUESTION_TOOL) {
      const questions = normalizeQuestions(input.questions);
      if (questions.length) return [withParent({ type: "question", requestId, questions })];
    }
    const toolId = str(request.tool_use_id);
    const mcp = mcpName(tool);
    return [withParent({
      type: "approval", requestId, ...(toolId ? { toolId } : {}),
      tool: clip(mcp ? `${mcp.server}: ${mcp.tool}` : tool, 200),
      ...approvalSummary(this.summary(tool, input)),
    })];
  }

  /** The process ended: closes a turn still running. */
  end(error: string | null): CodeEventInput[] {
    if (!this.turn) return [];
    const out: CodeEventInput[] = [];
    this.closeCompaction(out);
    const event: CodeEventInput = this.interrupting
      ? { type: "turn_finished", turnId: this.turn, reason: "interrupted" }
      : { type: "turn_finished", turnId: this.turn, reason: "error", error: clip(error || "Claude Code stopped.", 20_000) };
    this.turn = null;
    this.interrupting = false;
    return [...out, event];
  }

  private session(sessionId: unknown, out: CodeEventInput[]): void {
    if (this.sessionSent || typeof sessionId !== "string" || !sessionId) return;
    this.sessionSent = true;
    out.push({ type: "session", nativeSessionId: sessionId, cliVersion: this.cliVersion });
  }

  private startTurn(out: CodeEventInput[], model?: string | null): void {
    if (this.turn) return;
    this.turn = this.nextTurnId();
    this.interrupting = false;
    this.context.clear();
    out.push({
      type: "turn_started", turnId: this.turn, model: this.settings.model ?? model ?? null,
      effort: this.settings.effort, permissionMode: this.permissionMode,
    });
  }

  private system(msg: Json, out: CodeEventInput[]): void {
    switch (msg.subtype) {
      case "init": {
        const cwd = str(msg.cwd);
        if (cwd && !this.roots.includes(cwd)) this.roots.push(cwd);
        this.setCliVersion(str(msg.claude_code_version) ?? null);
        this.setPermissionMode(str(msg.permissionMode) ?? null);
        this.session(msg.session_id, out);
        this.initModel = str(msg.model) ?? this.initModel;
        this.startTurn(out, str(msg.model));
        break;
      }
      case "status":
        this.setPermissionMode(str(msg.permissionMode) ?? null);
        this.compactionStatus(msg, out);
        break;
      case "compact_boundary":
        this.compactBoundary(record(msg.compact_metadata), out);
        break;
      case "task_started": {
        const toolId = str(msg.tool_use_id);
        const taskId = str(msg.task_id);
        const tool = toolId ? this.tools.get(toolId) : undefined;
        if (toolId && taskId && tool && msg.task_type === "local_bash") {
          // A long command the agent waits for is a task too, until it moves to the background.
          this.commands.set(taskId, { toolId, background: false });
          if (msg.is_backgrounded === true) this.commandBackgrounded(taskId, out);
          break;
        }
        if (!toolId || !(tool && AGENT_TOOLS.has(tool.name)) && msg.task_type !== "local_agent") break;
        if (taskId) this.taskTools.set(taskId, toolId);
        this.subagentStarted(toolId, { ...tool?.input, description: msg.description, subagent_type: msg.subagent_type,
          prompt: msg.prompt ?? tool?.input.prompt }, tool?.parent, out);
        break;
      }
      case "task_updated": {
        const toolId = this.taskTools.get(str(msg.task_id) ?? "");
        const status = subagentStatus(record(msg.patch)?.status);
        // `task_notification` follows a completion with its summary; a failure may have none.
        if (toolId && status && status !== "done") this.subagentFinished(toolId, status, undefined, out);
        if (status) this.commandEnded(str(msg.task_id), status, out);
        break;
      }
      case "background_tasks_changed": {
        // The whole list: it says that a command moved to the background, and catches an end nothing else reported.
        if (!Array.isArray(msg.tasks)) break;
        const listed = new Set(msg.tasks.map((task) => str(record(task)?.task_id)));
        for (const [taskId, command] of this.commands) {
          if (listed.has(taskId)) this.commandBackgrounded(taskId, out);
          else if (command.background) this.commandEnded(taskId, "done", out);
        }
        break;
      }
      case "task_notification": {
        this.commandEnded(str(msg.task_id), subagentStatus(msg.status), out);
        const toolId = str(msg.tool_use_id) ?? this.taskTools.get(str(msg.task_id) ?? "");
        const status = subagentStatus(msg.status);
        if (toolId && status && this.subagents.has(toolId)) {
          this.subagentFinished(toolId, status, str(msg.summary), out);
        }
        break;
      }
    }
  }

  /**
   * `status: "compacting"` opens a compaction, a turn's work even when `/compact`
   * runs it alone; `compact_result` reports how it ended. A success waits for
   * the `compact_boundary` that follows, which carries the trigger and sizes.
   */
  private compactionStatus(msg: Json, out: CodeEventInput[]): void {
    if (msg.status === "compacting" && !this.compaction) {
      this.startTurn(out);
      this.compaction = { id: `compaction-${++this.compactions}`, done: false };
      out.push({ type: "compaction", compactionId: this.compaction.id, state: "started" });
      return;
    }
    const result = str(msg.compact_result);
    if (!result || !this.compaction) return;
    if (result === "success") {
      this.compaction.done = true;
      return;
    }
    out.push({ type: "compaction", compactionId: this.compaction.id, state: "failed" });
    this.compaction = null;
  }

  private compactBoundary(meta: Json | null, out: CodeEventInput[]): void {
    const count = (value: unknown) => (typeof value === "number" && value >= 0 ? Math.round(value) : undefined);
    const trigger = meta?.trigger === "auto" || meta?.trigger === "manual" ? meta.trigger : undefined;
    const tokensBefore = count(meta?.pre_tokens);
    const tokensAfter = count(meta?.post_tokens);
    // A boundary with no status before it still marks a compaction.
    const id = this.compaction?.id ?? `compaction-${++this.compactions}`;
    this.compaction = null;
    // The last call's reading is the context before it was summarized.
    this.context.clear();
    out.push({
      type: "compaction", compactionId: id, state: "finished",
      ...(trigger ? { trigger } : {}),
      ...(tokensBefore !== undefined ? { tokensBefore } : {}),
      ...(tokensAfter !== undefined ? { tokensAfter } : {}),
    });
  }

  /** The turn ends with a compaction still open: it ended as its last status said. */
  private closeCompaction(out: CodeEventInput[]): void {
    if (!this.compaction) return;
    out.push({ type: "compaction", compactionId: this.compaction.id, state: this.compaction.done ? "finished" : "failed" });
    this.compaction = null;
  }

  /** The task running the background command a call started, to stop it; null when it no longer runs. */
  commandTask(toolId: string): string | null {
    for (const [taskId, command] of this.commands) if (command.toolId === toolId && command.background) return taskId;
    return null;
  }

  private commandBackgrounded(taskId: string, out: CodeEventInput[]): void {
    const command = this.commands.get(taskId);
    if (!command || command.background) return;
    command.background = true;
    this.commandState(command.toolId, "running", out);
  }

  private commandEnded(taskId: string | undefined, status: "done" | "error" | "interrupted" | null, out: CodeEventInput[]): void {
    const command = taskId ? this.commands.get(taskId) : undefined;
    if (!taskId || !command || !status) return;
    this.commands.delete(taskId);
    if (command.background) this.commandState(command.toolId, status, out);
  }

  private commandState(toolId: string, state: "running" | "done" | "error" | "interrupted", out: CodeEventInput[]): void {
    const parent = this.tools.get(toolId)?.parent;
    out.push({ type: "background_command", toolId, state, ...(parent ? { parent } : {}) });
  }

  /** `input`: what the `Agent` call was given. */
  private subagentStarted(toolId: string, input: Json, parent: string | undefined, out: CodeEventInput[]): void {
    if (this.subagents.has(toolId)) return;
    this.subagents.add(toolId);
    const agentType = str(input.subagent_type);
    const prompt = str(input.prompt);
    // The alias the agent chose; the sub-agent's first message names the model it runs on.
    const model = input.model === "inherit" ? undefined : str(input.model);
    out.push({
      type: "subagent_started", subagentId: toolId, toolId, description: clip(str(input.description) ?? "", 2_000),
      agentType: agentType ? clip(agentType, 200) : null, ...(prompt ? { prompt: clip(prompt, TEXT_MAX) } : {}),
      ...(model ? { model: clip(model, 200) } : {}), ...(parent ? { parent } : {}),
    });
  }

  private subagentFinished(toolId: string, status: "done" | "error" | "interrupted", summary: string | undefined,
    out: CodeEventInput[]): void {
    if (this.finished.has(toolId)) return;
    this.finished.add(toolId);
    const parent = this.tools.get(toolId)?.parent;
    out.push({
      type: "subagent_finished", subagentId: toolId, status,
      ...(summary ? { summary: clip(summary, TEXT_MAX) } : {}), ...(parent ? { parent } : {}),
    });
  }

  private streamEvent(msg: Json, parent: string | undefined, out: CodeEventInput[]): void {
    const event = record(msg.event);
    if (!event) return;
    const scope = parent ?? "";
    if (event.type === "message_start") {
      const id = str(record(event.message)?.id);
      if (id) this.streamMessage.set(scope, id);
      if (!parent) this.startTurn(out);
      return;
    }
    // The call's final count: its messages were written before their output was counted.
    if (event.type === "message_delta" && !parent) this.contextRead(contextTokens(record(event.usage)));
    const messageId = str(msg.api_message_id) ?? this.streamMessage.get(scope);
    if (!messageId) return;
    if (event.type === "content_block_start" && record(event.content_block)?.type === "text") {
      const ids = this.openText.get(messageId) ?? [];
      ids.push(`${messageId}:${String(event.index)}`);
      this.openText.set(messageId, ids);
    } else if (event.type === "content_block_delta") {
      const delta = record(event.delta);
      const text = str(delta?.text);
      if (delta?.type === "text_delta" && text) {
        out.push({
          type: "text_delta", messageId: `${messageId}:${String(event.index)}`, delta: clip(text, TEXT_MAX),
          ...(parent ? { parent } : {}),
        });
      }
    }
  }

  /** An id for a final block: the one its deltas used, else a new one within the message. */
  private blockId(messageId: string, kind: "text" | "reasoning"): string {
    if (kind === "text") {
      const open = this.openText.get(messageId)?.shift();
      if (open) return open;
    }
    const count = (this.blockCount.get(messageId) ?? 0) + 1;
    this.blockCount.set(messageId, count);
    return `${messageId}:${kind === "text" ? "t" : "r"}${count}`;
  }

  private assistant(msg: Json, parent: string | undefined, out: CodeEventInput[]): void {
    const message = record(msg.message);
    if (!message) return;
    if (!parent) this.startTurn(out);
    const messageId = str(message.id) ?? str(msg.uuid) ?? "message";
    const content = Array.isArray(message.content) ? message.content : [];
    if (!parent) this.contextRead(contextTokens(record(message.usage)));
    const withParent = <E extends CodeEventInput>(event: E): E => (parent ? { ...event, parent } : event);

    // A synthetic message reports an API failure (expired sign-in, quota): show it as an error.
    if (msg.error || msg.is_api_error_message === true) {
      const text = content.map((block) => str(record(block)?.text) ?? "").join("\n").trim();
      out.push(withParent({
        type: "error", message: clip(text || "Claude Code reported an error.", 20_000),
        code: clip(str(msg.error) ?? "api_error", 200),
      }));
      return;
    }

    const model = str(message.model);
    if (parent && model && this.subagents.has(parent) && !this.subagentModels.has(parent)) {
      this.subagentModels.add(parent);
      out.push({ type: "turn_started", turnId: parent, model: clip(model, 200), parent });
    }

    for (const raw of content) {
      const block = record(raw);
      if (!block) continue;
      if (block.type === "text") {
        const text = str(block.text) ?? "";
        const id = this.blockId(messageId, "text");
        if (text) out.push(withParent({ type: "text", messageId: id, text: clip(text, TEXT_MAX) }));
      } else if (block.type === "thinking") {
        const text = str(block.thinking) ?? "";
        if (text.trim()) {
          out.push(withParent({ type: "reasoning", messageId: this.blockId(messageId, "reasoning"),
            text: clip(text, TEXT_MAX) }));
        }
      } else if (block.type === "tool_use") {
        this.toolUse(block, parent, out);
      }
    }
  }

  private toolUse(block: Json, parent: string | undefined, out: CodeEventInput[]): void {
    const id = str(block.id);
    const name = str(block.name) || "tool";
    if (!id || this.tools.has(id)) return;
    const input = record(block.input) ?? {};
    this.tools.set(id, { name, input, ...(parent ? { parent } : {}) });
    // The question card shows `AskUserQuestion`, the pinned list the task tools; a tool line would repeat them.
    if (name === QUESTION_TOOL || TODO_TOOLS.has(name)) return;
    out.push({ type: "tool_started", toolId: id, name: clip(name, 200), tool: this.toolOf(name, input),
      ...(parent ? { parent } : {}) });
    if (AGENT_TOOLS.has(name)) {
      this.subagentStarted(id, input, parent, out);
    }
  }

  private toolOf(name: string, input: Json): CodeTool {
    const path = (key: string) => clip(this.relative(str(input[key]) ?? ""), 2_000);
    const mcp = mcpName(name);
    if (mcp) {
      return { kind: "mcp", server: clip(mcp.server, 200), tool: clip(mcp.tool, 200), arguments: compactInput(input) };
    }
    switch (name) {
      case "Bash":
        return { kind: "command", command: clip(str(input.command) ?? "", 20_000) };
      case "Read":
        return { kind: "read", path: path("file_path") };
      case "Edit":
      case "Write":
      case "MultiEdit":
        return { kind: "edit", path: path("file_path") };
      case "NotebookEdit":
        return { kind: "edit", path: path("notebook_path") };
      case "Grep":
      case "Glob":
        return { kind: "search", query: clip(str(input.pattern) ?? "", 2_000),
          ...(str(input.path) ? { path: path("path") } : {}) };
      case "WebFetch":
        return { kind: "web", url: clip(str(input.url) ?? "", 2_000) };
      case "WebSearch":
        return { kind: "web", query: clip(str(input.query) ?? "", 2_000) };
      default:
        return { kind: "other", input: compactInput(input) };
    }
  }

  private user(msg: Json, parent: string | undefined, out: CodeEventInput[]): void {
    const content = record(msg.message)?.content;
    // A string is a local command's output (`set_model`) or a sub-agent's prompt.
    if (!Array.isArray(content)) return;
    for (const raw of content) {
      const block = record(raw);
      if (!block) continue;
      if (block.type === "text" && !parent && str(block.text)?.startsWith("[Request interrupted by user")) {
        this.markInterrupted();
      }
      if (block.type !== "tool_result") continue;
      const toolId = str(block.tool_use_id);
      const tool = toolId ? this.tools.get(toolId) : undefined;
      if (!toolId || !tool || tool.name === QUESTION_TOOL) continue;
      const ok = block.is_error !== true;
      if (TODO_TOOLS.has(tool.name)) {
        if (ok && !tool.parent) this.todosChanged(tool, record(msg.tool_use_result), out);
        continue;
      }
      const text = resultText(block.content);
      const truncated = text.length > OUTPUT_MAX;
      const foundImages = this.resultImages(block.content, tool);
      out.push({
        type: "tool_finished", toolId, ok, output: truncated ? text.slice(0, OUTPUT_MAX) : text,
        ...(truncated ? { truncated } : {}), ...cutTestReport(str(tool.input.command), text, truncated),
        ...(foundImages.length ? { foundImages } : {}),
        ...(tool.parent ? { parent: tool.parent } : {}),
      });
      const meta = record(msg.tool_use_result);
      if (AGENT_TOOLS.has(tool.name) && !(meta?.isAsync === true || meta?.status === "async_launched")) {
        this.subagentFinished(toolId, ok ? "done" : "error", text, out);
      }
      if (ok && EDIT_TOOLS.has(tool.name)) this.fileChanged(tool, meta, out);
      if (ok && meta && SCHEDULE_TOOLS.has(tool.name)) this.scheduleChanged(tool.name, meta);
    }
  }

  private scheduleChanged(tool: string, meta: Json): void {
    if (tool === "ScheduleWakeup") {
      this.wakeupAt = typeof meta.scheduledFor === "number" ? meta.scheduledFor : 0;
      return;
    }
    const id = str(meta.id);
    if (!id) return;
    if (tool === "CronDelete") this.jobs.delete(id);
    else if (meta.recurring === false && typeof meta.nextFireAt === "number") this.jobs.set(id, meta.nextFireAt);
    else this.jobs.set(id, Number.POSITIVE_INFINITY);
  }

  /**
   * A task tool that succeeded. `TaskCreate` learns its task's id from the
   * result; `TaskUpdate` names it; `TodoWrite` sends the whole list.
   */
  private todosChanged(tool: ToolInfo, meta: Json | null, out: CodeEventInput[]): void {
    const input = tool.input;
    if (tool.name === "TodoWrite") {
      out.push({ type: "todos", mode: "replace", todos: codeTodoList(input.todos, "content") });
      return;
    }
    const task = record(meta?.task);
    const id = tool.name === "TaskCreate" ? str(task?.id) : str(input.taskId);
    if (!id) return;
    const text = (str(input.subject) ?? str(task?.subject) ?? "").trim().slice(0, CODE_TODO_TEXT_MAX);
    if (tool.name === "TaskCreate") {
      if (text) out.push({ type: "todos", mode: "update", todos: [{ id: clip(id, 200), text, status: "pending" }] });
      return;
    }
    const status = codeTodoStatus(input.status);
    const removed = input.status === "deleted";
    if (!status && !removed && !text) return;
    out.push({ type: "todos", mode: "update", todos: [{
      id: clip(id, 200), ...(removed ? { removed: true as const } : {}),
      ...(status ? { status } : {}), ...(text ? { text } : {}),
    }] });
  }

  /**
   * The images a result returned: `Read` on an image file, a screenshot an
   * MCP tool took. Claude Code sends each as a base64 `image` block.
   */
  private resultImages(content: unknown, tool: ToolInfo): CodeFoundImage[] {
    if (!Array.isArray(content)) return [];
    const file = str(tool.input.file_path);
    const images: CodeFoundImage[] = [];
    for (const raw of content) {
      const block = record(raw);
      const source = record(block?.source);
      if (block?.type !== "image" || source?.type !== "base64") continue;
      const dataUrl = imageDataUrl(source.media_type, source.data);
      if (!dataUrl) continue;
      const name = file && images.length === 0 ? this.relative(file) : imageNameOf(str(source.media_type) ?? "", images.length);
      images.push({ name, dataUrl });
    }
    return images;
  }

  private fileChanged(tool: ToolInfo, meta: Json | null, out: CodeEventInput[]): void {
    const file = str(tool.input.file_path) ?? str(tool.input.notebook_path) ?? str(meta?.filePath);
    if (!file) return;
    const created = meta?.type === "create";
    let counts: { additions: number; deletions: number } | null = null;
    const patch = meta?.structuredPatch;
    if (Array.isArray(patch) && patch.length) {
      counts = { additions: 0, deletions: 0 };
      for (const hunk of patch) {
        for (const line of (record(hunk)?.lines as unknown[] | undefined) ?? []) {
          if (typeof line !== "string") continue;
          if (line.startsWith("+")) counts.additions++;
          else if (line.startsWith("-")) counts.deletions++;
        }
      }
    } else if (created && typeof tool.input.content === "string") {
      counts = { additions: countLines(tool.input.content), deletions: 0 };
    }
    out.push({
      type: "file_changed", path: clip(this.relative(file), 2_000), change: created ? "added" : "modified",
      ...counts, ...(tool.parent ? { parent: tool.parent } : {}),
    });
  }

  private result(msg: Json, out: CodeEventInput[]): void {
    this.session(msg.session_id, out);
    this.startTurn(out);
    this.closeCompaction(out);
    const turnId = this.turn as string;
    const usage = record(msg.usage);
    const num = (value: unknown) => (typeof value === "number" && value >= 0 ? Math.round(value) : 0);
    const cost = msg.total_cost_usd;
    const summary = usage ? {
      inputTokens: num(usage.input_tokens) + num(usage.cache_creation_input_tokens) + num(usage.cache_read_input_tokens),
      outputTokens: num(usage.output_tokens),
      ...(typeof cost === "number" && cost >= 0 ? { costUsd: cost } : {}),
    } : undefined;
    // `modelUsage` gives the model's own window: only for a Claude Code that does not say the one it works in.
    const window = this.contextWindow ?? contextWindowOf(record(msg.modelUsage), [this.initModel, this.settings.model]);
    const context = this.context.latest ? { ...this.context.latest, ...(window ? { windowTokens: window } : {}) } : undefined;
    const extra = { ...(summary ? { usage: summary } : {}), ...(context ? { context } : {}) };
    const interrupted = this.interrupting || str(msg.terminal_reason)?.startsWith("aborted") === true;
    if (interrupted) {
      out.push({ type: "turn_finished", turnId, reason: "interrupted", ...extra });
    } else if (msg.is_error === true || (str(msg.subtype) ?? "success") !== "success") {
      const errors = Array.isArray(msg.errors)
        ? msg.errors.filter((item): item is string => typeof item === "string" && !item.startsWith("[")) : [];
      const error = str(msg.result) || errors.join("\n") || str(msg.subtype) || "error";
      out.push({ type: "turn_finished", turnId, reason: "error", ...extra, error: clip(error, 20_000) });
    } else {
      out.push({ type: "turn_finished", turnId, reason: "done", ...extra });
    }
    this.turn = null;
    this.interrupting = false;
  }

  private summary(tool: string, input: Json): string {
    // An MCP tool gives these names its own meaning: all it receives is shown.
    if (mcpName(tool)) return JSON.stringify(input);
    // A command that asks to leave the sandbox shows all it asks.
    if (tool === "Bash" && str(input.command) && !input.dangerouslyDisableSandbox) return str(input.command) as string;
    const file = str(input.file_path) ?? str(input.notebook_path);
    if (file) return this.relative(file);
    if (str(input.url)) return str(input.url) as string;
    if (str(input.query)) return str(input.query) as string;
    return JSON.stringify(input);
  }
}

/** What one model call read and wrote: its whole context, cache included. */
function contextTokens(usage: Json | null): number | null {
  if (!usage) return null;
  const parts = [usage.input_tokens, usage.cache_creation_input_tokens, usage.cache_read_input_tokens, usage.output_tokens];
  if (!parts.some((value) => typeof value === "number")) return null;
  return parts.reduce<number>((sum, value) => sum + (typeof value === "number" && value > 0 ? Math.round(value) : 0), 0);
}

/**
 * The window of the turn's model, from the result's `modelUsage`: the entry
 * of that model (`claude-opus-5-5` for `claude-opus-5-5[1m]`), else the only one.
 */
function contextWindowOf(modelUsage: Json | null, models: (string | null)[]): number | null {
  if (!modelUsage) return null;
  const entries = Object.entries(modelUsage);
  const names = models.flatMap((model) => (model ? [model, model.replace(/\[.*\]$/, "")] : []));
  const entry = entries.find(([id]) => names.includes(id)) ?? (entries.length === 1 ? entries[0] : undefined);
  const window = record(entry?.[1])?.contextWindow;
  return typeof window === "number" && window > 0 ? Math.round(window) : null;
}

/** `AskUserQuestion` input in the Numo question card's shape. */
export function normalizeQuestions(value: unknown): ClaudeQuestion[] {
  if (!Array.isArray(value)) return [];
  const questions: ClaudeQuestion[] = [];
  for (const raw of value) {
    const item = record(raw);
    const question = str(item?.question)?.trim();
    if (!item || !question) continue;
    const options: ClaudeQuestion["options"] = [];
    for (const rawOption of Array.isArray(item.options) ? item.options : []) {
      const option = record(rawOption);
      let label = str(option?.label) ?? "";
      const recommended = RECOMMENDED.test(label);
      label = label.replace(RECOMMENDED, "").trim();
      if (!label) continue;
      options.push({ label: clip(label, 500), description: clip(str(option?.description)?.trim() ?? "", 2_000),
        recommended });
    }
    questions.push({ question: clip(question, 4_000), header: clip(str(item.header)?.trim() ?? "", 200),
      multiSelect: item.multiSelect === true, options: options.slice(0, 20) });
  }
  return questions.slice(0, 4);
}

/** The capabilities Claude Code declares in its `initialize` response. */
/**
 * The modes `set_permission_mode` takes, filed under the three kinds; the
 * first of each kind is the one minddy switches to. Full access is Claude
 * Code's "dangerously skip permissions" (`bypassPermissions`), which needs the
 * process started with `--allow-dangerously-skip-permissions`, as `claudeArgs`
 * does. The other modes are only shown, when the person started in one.
 */
export const CLAUDE_PERMISSION_MODES: CodeAgentPermissionMode[] = [
  { id: "default", kind: "ask" },
  { id: "auto", kind: "auto" },
  { id: "bypassPermissions", kind: "full_access" },
  { id: "plan", kind: "ask" },
  { id: "dontAsk", kind: "ask" },
  { id: "acceptEdits", kind: "auto" },
];

/**
 * Fast mode the person can turn on: off with no reason, or off only because
 * an SDK client must ask for it (`--settings {"fastMode":true}`). Any other
 * reason (an organization's policy, a provider without it) leaves it off.
 */
const CLAUDE_FAST_OPT_IN_REASONS: ReadonlySet<unknown> = new Set([undefined, null, "sdk_opt_in_required"]);

export function claudeCapabilities(initialize: unknown): CodeAgentCapabilities {
  const raw = record(initialize)?.models;
  const fastAvailable = CLAUDE_FAST_OPT_IN_REASONS.has(record(initialize)?.fast_mode_disabled_reason);
  const models: CodeAgentModel[] = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    const model = record(item);
    const id = str(model?.value);
    if (!model || !id || models.some((known) => known.id === id)) continue;
    const efforts = Array.isArray(model.supportedEffortLevels)
      ? model.supportedEffortLevels.filter((level): level is string => typeof level === "string") : [];
    const resolvedId = str(model.resolvedModel);
    models.push({ id, label: str(model.displayName) || id, efforts,
      ...(resolvedId && resolvedId !== id ? { resolvedId } : {}),
      ...(fastAvailable && model.supportsFastMode === true ? { fast: true } : {}) });
  }
  return {
    models,
    permissionModes: CLAUDE_PERMISSION_MODES,
    livePermissionMode: true,
    defaultPermissionMode: str(record(initialize)?.current_permission_mode) ?? null,
    defaultModel: models.some((model) => model.id === "default") ? "default" : null,
    interrupt: true, stopCommand: true, resume: true, switchAccount: true, questions: true, approvals: true, subagents: true, workflows: false, steer: true,
    commands: claudeCommands(record(initialize)?.commands),
  };
}

/**
 * The commands `initialize` lists, run as typed: the kept built-ins, and
 * every command, skill or prompt the person or a plugin added.
 */
function claudeCommands(raw: unknown): CodeAgentCommand[] {
  return codeCommandList((Array.isArray(raw) ? raw : []).map((item) => {
    const command = record(item);
    if (!command || (command.builtin === true && !CODE_KEPT_BUILTINS.has(String(command.name)))) return null;
    return codeCommand(command.name, command.description, command.argumentHint);
  }));
}
