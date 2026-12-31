import { MCP_SERVER_NAME } from "@/lib/mcp-agents";
import { approvalSummary } from "./approval-summary";
import { obj, str } from "./codex-parser";
import { codeCommand, codeCommandList, type CodeAgentCommand } from "./commands";
import { ContextReadings } from "./context-reading";
import type { CodeAnswer } from "./desktop";
import type { CodeEventInput, CodeTool } from "./events";
import { imageDataUrl, imageNameOf, type CodeFoundImage } from "./images";
import { cutTestReport } from "./test-runs";
import { codeTodoList } from "./todos";

/**
 * Translates what an agent says over the Agent Client Protocol (v1) into the
 * code agent's events (MIN-1281). Pure: `acp-protocol.ts` feeds it the
 * messages in order.
 *
 * The protocol leaves agents room, and each uses it: this reads the standard
 * fields first, then the few forms observed with Antigravity 1.6, GitHub
 * Copilot 1.0 and Kimi Code 2.12 (`fixtures/acp/`), which other agents
 * share. It never depends on which agent speaks.
 *
 * The desktop shell bundles this file: type imports only from `./events`.
 */

/** `CODE_TOOL_OUTPUT_MAX_CHARS` and `CODE_TEXT_MAX_CHARS` of `./events`, copied: its runtime pulls zod. */
const OUTPUT_MAX = 16_000;
const TEXT_MAX = 200_000;
const LABEL_MAX = 200;
const SHORT_MAX = 2_000;
/** How long a command left running keeps its conversation open when its agent never tells its end. */
const LEFT_COMMAND_MS = 4 * 60 * 60_000;
/** Kimi Code drops a recurring job after a week. */
const RECURRING_JOB_MS = 7 * 24 * 60 * 60_000;
/** A job set for a time starts its turn a moment later. */
const JOB_GRACE_MS = 60_000;

type Json = Record<string, unknown>;
type CodeQuestions = Extract<CodeEventInput, { type: "question" }>["questions"];

const list = (value: unknown): Json[] => (Array.isArray(value) ? value.map(obj) : []);
const first = (source: Json, ...keys: string[]): string | undefined => {
  for (const key of keys) if (str(source[key])) return str(source[key]);
  return undefined;
};

/** Tools whose work the chat shows in its own way: the question card and the task list. */
const QUESTION_TOOL = /^ask_?user(_?question)?$|^ask_?question$/i;

/**
 * Commands an agent runs that have no place in the composer: what minddy
 * already shows or sets (model, mode, permissions, usage), what would move the
 * session away from the conversation, and terminal chores.
 */
const LEFT_OUT_COMMANDS = new Set([
  "add-dir", "after", "agents", "allow-all", "always-approve", "approval-mode", "auth", "autopilot", "blame", "bug", "cd", "chat", "chronicle", "clear",
  "config", "context", "copy", "cwd", "doctor", "editor", "effort", "env", "escalate", "every", "exit", "extensions", "feedback", "help", "ide",
  "index", "list-dirs", "login", "logout", "mcp", "mcp-config", "memory", "mode", "model", "new", "permissions", "plan", "plugin", "plugins", "privacy", "quit",
  "remote", "remove-dir", "rename", "reset-allowed-tools", "restore", "resume", "rewind", "sandbox", "schedule", "session", "session-info", "sessions",
  "settings", "setup-github", "share", "skills", "stats", "status", "statusline", "subconscious", "tasks", "terminal-setup", "theme", "tools", "undo",
  "update", "update-config", "upgrade", "usage", "version", "vim",
]);

/** The commands worth offering, from an `available_commands_update`. */
export function acpCommands(value: unknown): CodeAgentCommand[] {
  return codeCommandList(list(value).map((command) => (LEFT_OUT_COMMANDS.has(String(command.name)) ? null
    : codeCommand(command.name, command.description, obj(command.input).hint))));
}

/** One text or thought being written. */
interface Segment {
  key: string;
  thought: boolean;
  id: string;
  text: string;
  since: number;
}

/** A tool call, whose fields the agent sends over several updates. */
interface Call {
  id: string;
  name: string | undefined;
  title: string;
  kind: string;
  input: Json;
  inputKnown: boolean;
  output: unknown;
  content: Json[];
  paths: string[];
  parent: string | undefined;
  started: boolean;
  finished: boolean;
  /** Shown another way: a question, the task list. */
  hidden: boolean;
  subagent: boolean;
  /** The person refused it: an agent may never say how it ended. */
  refused: boolean;
  /** The command runs on after the turn that started it. */
  behind: boolean;
  /** The sub-agent works in the background: nothing may say when it ends. */
  apart: boolean;
}

/** A field of a form the agent asks to fill, as its answer goes back. */
interface FormField {
  key: string;
  question: string;
  multiple: boolean;
  options: Array<{ label: string; value: string }>;
  /** The field for an answer of the person's own. */
  other: string | null;
}

export interface AcpTranslatorOptions {
  /** The folder the agent works in. */
  cwd: string;
  /** The name minddy's MCP server has in the session. */
  minddyServer?: string;
  /** The agent names its own messages: one without an id is a notice of its CLI, not the model's words. */
  namesMessages?: boolean;
  newId?(): string;
  now?(): number;
}

export class AcpTranslator {
  turnId: string | null = null;
  private readonly calls = new Map<string, Call>();
  private readonly segments = new Map<string, Segment>();
  /** The sub-agent each of the agent's own ids stands for. */
  private readonly children = new Map<string, string>();
  private readonly context = new ContextReadings();
  /** Messages added to the running turn, until the model takes them. */
  private steered: Array<{ messageId: string; after: string | null }> = [];
  private lastMessage: string | null = null;
  private lastTodos = "";
  private count = 0;
  /** What stopped the turn in the words of a CLI that ends it as if all went well. */
  private failed: string | null = null;
  /** Until when each command left running, by its call, and each job set for later, by its id, may still have work to do. */
  private readonly left = new Map<string, number>();
  private readonly options: AcpTranslatorOptions;

  constructor(options: AcpTranslatorOptions) {
    this.options = options;
  }

  turnStarted(settings: { model: string | null; effort: string | null; permissionMode: string | null }): CodeEventInput[] {
    this.turnId = this.options.newId?.() ?? globalThis.crypto.randomUUID();
    for (const [id, call] of this.calls) if (!isLeftOpen(call)) this.calls.delete(id);
    this.segments.clear();
    this.children.clear();
    this.context.clear();
    this.steered = [];
    this.lastMessage = null;
    this.failed = null;
    return [{ type: "turn_started", turnId: this.turnId, ...settings }];
  }

  /** The person's message joined the running turn: its model reads it at its next step. */
  messageSteered(messageId: string): void {
    this.steered.push({ messageId, after: this.lastMessage });
  }

  /** A joined message its agent refused. */
  messageRefused(messageId: string): CodeEventInput[] {
    const waits = this.steered.some((message) => message.messageId === messageId);
    this.steered = this.steered.filter((message) => message.messageId !== messageId);
    return waits ? [{ type: "message_failed", messageId }] : [];
  }

  /** The person refused the call an approval was about. */
  refused(toolId: string): void {
    const call = this.calls.get(toolId);
    if (call) call.refused = true;
  }

  get failure(): string | null {
    return this.failed;
  }

  /** A call of the running turn has not ended, and is expected to say so. */
  get working(): boolean {
    return [...this.calls.values()].some((call) => call.started && !call.finished && !call.hidden && !call.behind && !call.refused && !call.apart);
  }

  /** `closed`: the process is over, and what it ran in the background with it. */
  turnFinished(reason: "done" | "interrupted" | "error", { usage, error, closed = false }: {
    usage?: { inputTokens?: number; outputTokens?: number }; error?: string; closed?: boolean;
  } = {}): CodeEventInput[] {
    const turnId = this.turnId;
    if (!turnId) return closed ? this.endLeftOpen() : [];
    const events = this.flushAll();
    for (const call of this.calls.values()) {
      if (!call.started || call.finished || call.behind) continue;
      // Kimi ends its turn on what it runs in the background, tells its end later, then takes a turn of its own.
      if (!closed && !call.refused && call.input.run_in_background === true && (call.subagent ? reason === "done" : call.kind === "execute")) {
        call.behind = true;
        if (!call.subagent) events.push({ type: "background_command", toolId: call.id, state: "running", ...(call.parent ? { parent: call.parent } : {}) });
      } else events.push(...this.finish(call, reason === "done" && !call.refused, reason !== "done"));
    }
    if (closed) events.push(...this.endLeftOpen());
    events.push(...this.steered.map(({ messageId }): CodeEventInput =>
      ({ type: reason === "done" ? "message_read" : "message_failed", messageId })));
    this.steered = [];
    this.turnId = null;
    events.push({ type: "turn_finished", turnId, reason, ...(usage ? { usage } : {}),
      ...(this.context.latest ? { context: this.context.latest } : {}), ...(error ? { error: error.slice(0, 20_000) } : {}) });
    return events;
  }

  /** The running turn's context is known: an agent may say it only after the turn's own end. */
  get contextRead(): boolean {
    return this.context.latest !== null;
  }

  /** Sub-agents left open end with their process; the manager ends the commands. */
  private endLeftOpen(): CodeEventInput[] {
    return [...this.calls.values()].filter((call) => isLeftOpen(call) && call.subagent).flatMap((call) => this.finish(call, false, true));
  }

  /**
   * One `session/update`. Outside a turn it only repeats the past (a loaded
   * session) or comes too late, but for the end of what a turn left running.
   */
  update(update: Json): CodeEventInput[] {
    this.settled(update);
    if (!this.turnId) {
      const call = update.sessionUpdate === "tool_call_update" ? this.calls.get(str(update.toolCallId) ?? "") : undefined;
      return call && isLeftOpen(call) ? this.toolCall(update) : [];
    }
    return this.context.stamp(this.translate(update));
  }

  /** Whether an update that comes outside a turn is new work, which an agent does by itself once what it waited for has ended. */
  startsWork(update: Json): boolean {
    if (this.agentOf(update)) return false;
    switch (update.sessionUpdate) {
      case "agent_message_chunk":
        return !!str(obj(update.content).text)?.trim() && (!this.options.namesMessages || !!str(update.messageId));
      case "agent_thought_chunk":
        return true;
      case "tool_call":
        return !this.calls.has(str(update.toolCallId) ?? "");
      default:
        return false;
    }
  }

  private translate(update: Json): CodeEventInput[] {
    switch (update.sessionUpdate) {
      case "agent_message_chunk":
      case "agent_thought_chunk":
        return this.chunk(update, update.sessionUpdate === "agent_thought_chunk");
      case "tool_call":
      case "tool_call_update":
        return this.toolCall(update);
      case "plan":
        return this.todos(list(update.entries), "content");
      case "usage_update": {
        // A sub-agent's own context is reported the same way, without saying whose it is.
        if ([...this.calls.values()].some((call) => call.subagent && !call.finished)) return [];
        const { used, size } = update;
        if (typeof used === "number" && used > 0) {
          this.context.set({ usedTokens: Math.round(used), ...(typeof size === "number" && size > 0 ? { windowTokens: Math.round(size) } : {}) });
        }
        return [];
      }
      default:
        return [];
    }
  }

  private chunk(update: Json, thought: boolean): CodeEventInput[] {
    const content = obj(update.content);
    const text = content.type === "text" && typeof content.text === "string" ? content.text : "";
    const message = str(update.messageId) ?? null;
    if (!text) return [];
    const parent = this.parentOf(update);
    // The words of a sub-agent nothing is known of are not the agent's.
    if (!parent && this.agentOf(update)) return [];
    if (!parent && !thought && this.options.namesMessages) {
      if (!message && /^info:/i.test(text)) return [];
      const error = message ? null : /^error:\s*(.+)/is.exec(text)?.[1]?.trim() ?? null;
      // It went on after an error: that one did not stop it.
      this.failed = error;
      if (error) return [];
    }
    const slot = parent ?? "";
    const key = `${thought}:${message ?? ""}`;
    const events: CodeEventInput[] = [];
    let segment = this.segments.get(slot);
    if (segment && (segment.key !== key || segment.text.length + text.length > TEXT_MAX)) {
      events.push(...this.flush(slot));
      segment = undefined;
    }
    if (!parent && message) events.push(...this.messageBegan(message));
    if (!segment) {
      segment = { key, thought, id: `${this.turnId}:${++this.count}`, text: "", since: this.now() };
      this.segments.set(slot, segment);
    }
    // A second message may open with the blank lines that part it from the first.
    const delta = segment.text ? text : text.trimStart();
    if (!delta) return events;
    segment.text += delta;
    if (!thought) events.push({ type: "text_delta", messageId: segment.id, delta: delta.slice(0, TEXT_MAX), ...(parent ? { parent } : {}) });
    return events;
  }

  /** A new message of the model comes from a call made with everything said before it. */
  private messageBegan(message: string): CodeEventInput[] {
    if (message === this.lastMessage) return [];
    this.lastMessage = message;
    const read = this.steered.filter(({ after }) => after !== message);
    this.steered = this.steered.filter(({ after }) => after === message);
    return read.map(({ messageId }) => ({ type: "message_read", messageId }));
  }

  private flush(slot: string): CodeEventInput[] {
    const segment = this.segments.get(slot);
    this.segments.delete(slot);
    const text = segment?.text.trimEnd();
    if (!segment || !text) return [];
    const parent = slot ? { parent: slot } : {};
    return [segment.thought
      ? { type: "reasoning", messageId: segment.id, text: text.slice(0, TEXT_MAX), durationMs: Math.max(0, this.now() - segment.since), ...parent }
      : { type: "text", messageId: segment.id, text: text.slice(0, TEXT_MAX), ...parent }];
  }

  private flushAll(): CodeEventInput[] {
    return [...this.segments.keys()].flatMap((slot) => this.flush(slot));
  }

  private agentOf(update: Json): string | undefined {
    return str(obj(obj(update._meta)["github.com/copilot"]).agentId);
  }

  /** The sub-agent an update comes from. Copilot marks them with an id it never ties to the call that started it. */
  private parentOf(update: Json): string | undefined {
    const agent = this.agentOf(update);
    if (!agent) return undefined;
    const known = this.children.get(agent);
    if (known) return known;
    const taken = new Set(this.children.values());
    const call = [...this.calls.values()].find((candidate) => candidate.subagent && !candidate.finished && !taken.has(candidate.id));
    if (call) this.children.set(agent, call.id);
    return call?.id;
  }

  private toolCall(update: Json): CodeEventInput[] {
    const id = str(update.toolCallId)?.slice(0, LABEL_MAX);
    if (!id) return [];
    const events: CodeEventInput[] = [];
    let call = this.calls.get(id);
    if (!call) {
      const parent = this.parentOf(update);
      if (!parent && this.agentOf(update)) return [];
      events.push(...this.flush(parent ?? ""));
      call = { id, name: undefined, title: "", kind: "other", input: {}, inputKnown: false, output: undefined, content: [], paths: [], parent,
        started: false, finished: false, hidden: false, subagent: false, refused: false, behind: false, apart: false };
      this.calls.set(id, call);
    }
    if (call.finished) return events;
    this.merge(call, update);
    const { status } = update;
    const over = status === "completed" || status === "failed";
    // Some agents announce a call before they say what it is given; a command is then only a tool's name.
    const running = status === "in_progress" && !(call.kind === "execute" && toolName(call.title));
    if (call.inputKnown || over || running) events.push(...this.start(call));
    // Copilot says it is done with a sub-agent once it started in the background. Its turn lasts until that one ends.
    if (over && status === "completed" && call.subagent && call.input.mode === "background") {
      call.output = undefined;
      call.content = [];
      call.apart = true;
      return events;
    }
    if (over) events.push(...this.finish(call, status === "completed"));
    return events;
  }

  private merge(call: Call, update: Json): void {
    // The first title is the tool's own name with some agents; later ones describe the call.
    call.name ??= declaredName(update) ?? (call.title ? undefined : toolName(update.title));
    call.title = str(update.title) ?? call.title;
    call.kind = str(update.kind) ?? call.kind;
    if (update.rawInput !== undefined && update.rawInput !== null) {
      call.input = obj(update.rawInput);
      // Qwen Code announces a call with an empty input, and gives the real one just after.
      call.inputKnown ||= update.status !== "pending" || Object.keys(call.input).length > 0;
    }
    if (update.rawOutput !== undefined) call.output = update.rawOutput;
    if (Array.isArray(update.content)) call.content = list(update.content);
    const paths = [...list(update.locations), ...list(update.content).filter((part) => part.type === "diff")]
      .flatMap((item) => str(item.path) ?? []);
    if (paths.length) call.paths = [...new Set(paths)];
  }

  private start(call: Call): CodeEventInput[] {
    if (call.started) return [];
    call.started = true;
    const name = call.name ?? "";
    if (QUESTION_TOOL.test(name)) {
      call.hidden = true;
      return [];
    }
    const todos = todosOf(call.input);
    if (todos && /todo|step|plan/i.test(name)) {
      call.hidden = true;
      return this.todos(todos.items, todos.key);
    }
    const prompt = str(call.input.prompt);
    const agentType = first(call.input, "agent_type", "subagent_type");
    call.subagent = prompt !== undefined && (agentType !== undefined || /^(agent|task)$/i.test(name));
    const parent = call.parent ? { parent: call.parent } : {};
    const tool = this.describe(call);
    const events: CodeEventInput[] = [{ type: "tool_started", toolId: call.id, ...tool, ...parent }];
    if (call.subagent) {
      events.push({ type: "subagent_started", subagentId: call.id, toolId: call.id,
        description: (first(call.input, "description", "name") ?? call.title).slice(0, SHORT_MAX),
        agentType: agentType?.slice(0, LABEL_MAX) ?? null, prompt: prompt?.slice(0, TEXT_MAX), ...parent });
    }
    return events;
  }

  private finish(call: Call, completed: boolean, cut = false): CodeEventInput[] {
    call.finished = true;
    if (completed && !cut) this.leave(call);
    if (call.hidden) return [];
    const events: CodeEventInput[] = [];
    const parent = call.parent ? { parent: call.parent } : {};
    const { output: full, ok, foundImages } = this.result(call, completed);
    const output = full.slice(0, OUTPUT_MAX);
    const truncated = full.length > OUTPUT_MAX;
    if (call.subagent) {
      events.push(...this.flush(call.id), { type: "subagent_finished", subagentId: call.id,
        status: ok ? "done" : cut ? "interrupted" : "error", ...(full ? { summary: summaryOf(full).slice(0, TEXT_MAX) } : {}), ...parent });
    }
    if (call.behind && !call.subagent) {
      return [{ type: "background_command", toolId: call.id, state: ok ? "done" : "error", ...(output ? { output } : {}), ...(truncated ? { truncated } : {}),
        ...cutTestReport(commandOf(call.input), full, truncated), ...parent }];
    }
    events.push({ type: "tool_finished", toolId: call.id, ok, ...(output ? { output } : {}), ...(truncated ? { truncated } : {}),
      ...cutTestReport(commandOf(call.input), full, truncated), ...(foundImages.length ? { foundImages } : {}), ...parent });
    if (ok && !cut) events.push(...this.fileChanges(call).map((event) => ({ ...event, ...parent })));
    return events;
  }

  /** Notes what a call leaves at work, which no event of ours tells the end of. */
  private leave(call: Call): void {
    // Qwen Code says a command is done once it runs in the background, then tells its real end apart (`settled`).
    if (call.input.is_background === true) this.left.set(call.id, this.now() + LEFT_COMMAND_MS);
    if (call.name === "CronDelete") this.left.delete(str(call.input.id) ?? "");
    if (call.name !== "CronCreate") return;
    // A job Kimi sets for later starts a turn then.
    const { output } = this.result(call, true);
    const next = Date.parse(/^nextFireAt: (\S+)/m.exec(output)?.[1] ?? "");
    this.left.set(/^id: (\S+)/m.exec(output)?.[1] ?? call.id,
      call.input.recurring === false && next ? next + JOB_GRACE_MS : this.now() + RECURRING_JOB_MS);
  }

  /** The end of a command left running, as Qwen Code tells it. */
  private settled(update: Json): void {
    const task = obj(obj(update._meta).backgroundTask);
    if (str(task.status) && task.status !== "running") this.left.delete(str(task.toolUseId) ?? "");
  }

  /** The agent left a command running, or a job set for later. */
  get leftRunning(): boolean {
    return Math.max(0, ...this.left.values()) > this.now();
  }

  private result(call: Call, completed: boolean): { output: string; ok: boolean; foundImages: CodeFoundImage[] } {
    const blocks = call.content.filter((part) => part.type === "content").map((part) => obj(part.content));
    const raw = obj(call.output);
    let output = blocks.filter((block) => block.type === "text").map((block) => str(block.text) ?? "").filter(Boolean).join("\n")
      || str(call.output) || first(raw, "output", "content", "text", "message") || "";
    const exit = [raw, ...list(raw.contents)].map((part) => part.exit_code ?? part.exitCode).find((code) => typeof code === "number");
    if (call.kind === "execute") output = commandOutput(output);
    const urls = blocks.flatMap((block) => (block.type === "image" ? imageDataUrl(block.mimeType, block.data) ?? [] : []));
    return { output, ok: completed && (exit === undefined || exit === 0),
      foundImages: urls.map((dataUrl, index) => ({ name: imageNameOf(/^data:([^;]+);/.exec(dataUrl)?.[1] ?? "", index), dataUrl })) };
  }

  private fileChanges(call: Call): CodeEventInput[] {
    if (call.kind === "delete") {
      return call.paths.map((path) => ({ type: "file_changed", path: this.relative(path), change: "deleted" }));
    }
    return call.content.filter((part) => part.type === "diff").flatMap((part): CodeEventInput[] => {
      const path = str(part.path);
      if (!path) return [];
      const before = typeof part.oldText === "string" ? part.oldText : null;
      return [{ type: "file_changed", path: this.relative(path), change: before === null ? "added" : "modified",
        ...countLines(before ?? "", typeof part.newText === "string" ? part.newText : "") }];
    });
  }

  private todos(items: readonly Json[], key: string): CodeEventInput[] {
    const todos = codeTodoList(items.map((item) => ({ ...item, status: todoStatus(item.status) })), key);
    // An agent may say its list twice: in the call that writes it, then as the plan.
    const said = JSON.stringify(todos);
    if (said === this.lastTodos) return [];
    this.lastTodos = said;
    return [{ type: "todos", mode: "replace", todos }];
  }

  private describe(call: Call): { name: string; tool: CodeTool } {
    const { input, kind, title } = call;
    const name = (call.name ?? (title || kind)).slice(0, LABEL_MAX);
    const mcp = this.mcpTool(call);
    if (mcp) return { name: mcp.tool.slice(0, LABEL_MAX) || name, tool: { kind: "mcp", ...mcp } };
    const path = call.paths[0] ?? first(input, "path", "Path", "file_path", "filePath", "AbsolutePath", "fileName");
    const query = first(input, "query", "Query", "pattern", "Pattern", "regex");
    switch (kind) {
      case "execute": {
        const cwd = this.relative(first(input, ...FOLDER_KEYS) ?? ".");
        return { name, tool: { kind: "command", command: (commandOf(input) ?? title).slice(0, 20_000), ...(cwd !== "." ? { cwd } : {}) } };
      }
      case "edit":
      case "delete":
      case "move": {
        const paths = call.paths.length ? call.paths : path ? [path] : [];
        return { name, tool: { kind: "edit", path: (paths.map((item) => this.relative(item)).join(", ") || title).slice(0, SHORT_MAX) } };
      }
      case "read":
        if (path) return { name, tool: { kind: "read", path: this.relative(path) } };
        break;
      case "search":
        return { name, tool: { kind: "search", query: (query ?? title).slice(0, SHORT_MAX), ...(path ? { path: this.relative(path) } : {}) } };
      case "fetch": {
        const url = first(input, "url", "Url", "URL");
        return { name, tool: { kind: "web", ...(url ? { url: url.slice(0, SHORT_MAX) } : { query: (query ?? title).slice(0, SHORT_MAX) }) } };
      }
    }
    return { name, tool: { kind: "other", ...(call.inputKnown ? { input } : {}) } };
  }

  /** An MCP tool, which each agent names its own way: the protocol has no field for it. */
  private mcpTool(call: Pick<Call, "name" | "title" | "input">): { server: string; tool: string; arguments?: unknown } | null {
    const found = this.namedMcpTool(call);
    return found && found.server === this.options.minddyServer ? { ...found, server: MCP_SERVER_NAME } : found;
  }

  private namedMcpTool(call: Pick<Call, "name" | "title" | "input">): { server: string; tool: string; arguments?: unknown } | null {
    const { name = "", title, input } = call;
    if (name === "call_mcp_tool") {
      const { ServerName, ToolName, Arguments, ...rest } = input;
      const server = str(ServerName);
      const tool = str(ToolName);
      // What it does not name, or gives besides, shows as it came.
      return server && tool ? { server: server.slice(0, LABEL_MAX), tool: tool.slice(0, LABEL_MAX), arguments: Object.keys(rest).length ? input : Arguments } : null;
    }
    // The model writes the title of some calls: it only names the tool when nothing else does.
    const labels = name ? [name] : [title];
    for (const label of labels) {
      const parts = /^mcp__(.+?)__(.+)$/.exec(label);
      if (parts) return { server: parts[1].slice(0, LABEL_MAX), tool: parts[2].slice(0, LABEL_MAX), arguments: input };
    }
    const server = this.options.minddyServer;
    const own = server ? labels.find((label) => label.startsWith(`${server}-`) || label.startsWith(`${server}_`)) : undefined;
    return server && own && !/\s/.test(own) ? { server, tool: own.slice(server.length + 1).slice(0, LABEL_MAX), arguments: input } : null;
  }

  /**
   * A `session/request_permission`. The card says what the request itself
   * carries, which is what the person allows; the call announced earlier only
   * fills what it leaves out.
   */
  approval(requestId: string, params: Json): CodeEventInput[] {
    const asked = obj(params.toolCall);
    const toolId = str(asked.toolCallId)?.slice(0, LABEL_MAX);
    const events: CodeEventInput[] = [];
    const known = toolId ? this.calls.get(toolId) : undefined;
    const announced = known?.title ?? "";
    // Kimi asks before it says what the call is given.
    if (toolId && !known?.started && asked.rawInput !== undefined) {
      events.push(...this.toolCall({ ...asked, sessionUpdate: "tool_call_update", content: undefined, status: undefined }));
    }
    const call = toolId ? this.calls.get(toolId) : undefined;
    const input = asked.rawInput === undefined ? call?.input ?? {} : obj(asked.rawInput);
    const title = str(asked.title) ?? call?.title ?? "";
    const kind = str(asked.kind) ?? call?.kind ?? "other";
    const name = declaredName(asked) ?? call?.name;
    const mcp = this.mcpTool({ name, title, input });
    const paths = [...new Set([...list(asked.locations), ...list(asked.content).filter((part) => part.type === "diff")]
      .flatMap((item) => str(item.path) ?? []))];
    const command = commandOf(input);
    const cwd = this.relative(first(input, ...FOLDER_KEYS) ?? ".");
    // Without what the call is given, the agent's words are all that says what it does: they show whole.
    const given = Object.keys(obj(asked.rawInput)).length > 0;
    // Kimi repeats the request, and the folder even when it is the conversation's.
    const said = list(asked.content).map((part) => str(obj(part.content).text) ?? "")
      .filter((text) => text && !(given && (text.startsWith("Requesting approval to ") || text === `Working directory\n${this.options.cwd}`)));
    const json = Object.keys(input).length ? JSON.stringify(input, null, 2) : "";
    let details: string[];
    if (mcp) details = [mcp.arguments === undefined ? "" : JSON.stringify(mcp.arguments)];
    // Only a command reads as one: another tool gives these names its own meaning, so all it receives is shown.
    else if (command && kind === "execute") {
      const rest = besidesCommand(input);
      details = [command, cwd !== "." ? `folder: ${cwd}` : "", rest ? JSON.stringify(rest, null, 2) : ""];
    }
    else if (/^(edit|delete|move)$/.test(kind) && paths.length) details = [title, ...new Set([...paths, ...pathsOf(input)].map((path) => this.relative(path)))];
    // The request may describe the call in other words than its announcement, which alone named the tool.
    else details = [announced === name || announced === title ? "" : announced, title, json];
    // What the agent says of it, a warning for instance.
    const shown = details.join("\n");
    for (const text of said) {
      if (!shown.includes(text)) details.push(given && shown.trim() && text.length > SHORT_MAX ? `${text.slice(0, SHORT_MAX)}…` : text);
    }
    return [...events, { type: "approval", requestId, ...(call?.started && !call.hidden ? { toolId: call.id } : {}),
      tool: (mcp ? `${mcp.server}: ${mcp.tool}` : name ?? kind).slice(0, LABEL_MAX),
      ...approvalSummary(details.filter(Boolean).join("\n")), ...(call?.parent ? { parent: call.parent } : {}) }];
  }

  /** A path relative to the working folder when it is inside it. */
  private relative(path: string): string {
    const { cwd } = this.options;
    if (path === cwd) return ".";
    const inside = path.startsWith(`${cwd}/`) || path.startsWith(`${cwd}\\`);
    return (inside ? path.slice(cwd.length + 1) : path).slice(0, SHORT_MAX);
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }
}

/** What runs on after its turn. */
function isLeftOpen(call: Call): boolean {
  return call.behind && !call.finished;
}

/** The name an agent gives a call's tool. The protocol has no field for it: Qwen Code and Gemini CLI use their own. */
function declaredName(call: Json): string | undefined {
  const meta = obj(call._meta);
  const mcp = obj(obj(meta["gemini-cli"]).mcp);
  const server = str(mcp.server_name);
  const tool = str(mcp.tool_name);
  return str(call.name) ?? str(meta.toolName) ?? (server && tool ? `mcp__${server}__${tool}` : undefined);
}

/** A title that is a tool's name rather than a sentence. */
function toolName(title: unknown): string | undefined {
  const text = str(title);
  return text && /^[\w.:-]{1,100}$/.test(text) ? text : undefined;
}

const COMMAND_KEYS = ["command", "CommandLine", "cmd"] as const;
const FOLDER_KEYS = ["cwd", "Cwd", "workdir", "directory"] as const;
/** What comes with a command and changes nothing of what it does: words about it, how long the agent waits for it. */
const COMMAND_NOTES = new Set(["commands", "description", "toolSummary", "risk", "timeout", "initial_wait", "WaitMsBeforeAsync",
  "NotificationTimeoutSeconds", "is_background", "run_in_background", "IsDaemon"]);

/** The files a change is given, by the names of its fields: an agent may list only the first as its location. */
function pathsOf(input: Json): string[] {
  return Object.entries(input).flatMap(([name, value]) => /path|file|folder|directory|source|src|dest|target|^from$|^to$/i.test(name)
    ? (Array.isArray(value) ? value : [value]).flatMap((item) => str(item) ?? []).filter((item) => item && !item.includes("\n")) : []);
}

/** The command a call runs. An argument list reads as one line. */
function commandOf(input: Json): string | undefined {
  const key = COMMAND_KEYS.find((name) => input[name] !== undefined && input[name] !== null);
  const command = key && input[key];
  if (Array.isArray(command)) return command.every((part) => typeof part === "string") ? command.join(" ") || undefined : undefined;
  return str(command);
}

/** What a call that runs a command is given besides it and its folder, for the person who allows it; null when that says nothing more. */
function besidesCommand(input: Json): Json | null {
  const shown = [COMMAND_KEYS.find((name) => input[name] !== undefined && input[name] !== null), FOLDER_KEYS.find((name) => str(input[name]))];
  const rest = Object.entries(input).filter(([name]) => !shown.some((key) => key === name) && !COMMAND_NOTES.has(name));
  return rest.length ? Object.fromEntries(rest) : null;
}

/** What the command printed, without the lines its CLI adds around it for the model. */
function commandOutput(output: string): string {
  return output.replace(/\r\n/g, "\n")
    .replace(/^(?:Duration: [^\n]*\n)?Command exited with code -?\d+\.\n\nCommand output:\n/, "")
    .replace(/\n?<shellId: \w+ completed with exit code -?\d+>\s*$/, "")
    .trimEnd();
}

/** A sub-agent's report, without the notes Kimi adds around it for the model. */
function summaryOf(output: string): string {
  return /(?:^|\n)\[summary\]\n([\s\S]+?)(?:\n\nresume_hint: [^\n]*)?$/.exec(output)?.[1] ?? output;
}

function todosOf(input: Json): { items: Json[]; key: string } | null {
  const items = [input.todos, input.steps, input.plan, input.items].find(Array.isArray);
  if (!items) return null;
  const rows = list(items);
  const key = ["title", "content", "text", "step", "description"].find((name) => rows.some((row) => str(row[name])));
  return key ? { items: rows, key } : null;
}

/** The status words agents use beside the protocol's own. */
function todoStatus(status: unknown): unknown {
  if (status === "done") return "completed";
  return status === "skipped" || status === "failed" ? "cancelled" : status;
}

/** Lines a change adds and removes, once the ones both ends share are set aside. */
function countLines(before: string, after: string): { additions: number; deletions: number } {
  const lines = (text: string) => (text ? text.replace(/\n$/, "").split("\n") : []);
  const [old, next] = [lines(before), lines(after)];
  let start = 0;
  while (start < old.length && start < next.length && old[start] === next[start]) start += 1;
  let end = 0;
  while (end < old.length - start && end < next.length - start && old[old.length - 1 - end] === next[next.length - 1 - end]) end += 1;
  return { additions: next.length - start - end, deletions: old.length - start - end };
}

/** A form's questions, and the fields its answer fills; null for one the chat cannot show whole. */
export function acpForm(params: Json): { fields: FormField[]; questions: CodeQuestions } | null {
  if ((params.mode ?? "form") !== "form") return null;
  const properties = Object.entries(obj(obj(params.requestedSchema).properties)).map(([key, value]) => ({ key, schema: obj(value) }));
  const keys = new Set(properties.map(({ key }) => key));
  const own = properties.filter(({ key }) => !(key.endsWith("_other") && keys.has(key.slice(0, -"_other".length))));
  if (!own.length || own.length > 4) return null;
  // Agents put the questions in the message, one per line, with short titles on the fields, or the other way round.
  const message = str(params.message)?.trim() ?? "";
  const lines = message.split("\n").filter(Boolean);
  const generic = !message || /^the agent has (?:a|\d+) questions?\.?$/i.test(message);
  const fields: FormField[] = [];
  const questions: CodeQuestions = [];
  for (const [index, { key, schema }] of own.entries()) {
    const title = (str(schema.title) ?? "").trim();
    const asked = !generic && lines.length === own.length ? lines[index] : "";
    const question = (asked || (generic || index > 0 ? "" : `${message}\n\n`) + (title || str(schema.description) || key)).slice(0, 4_000);
    const multiple = schema.type === "array";
    const source = multiple ? obj(schema.items) : schema;
    const choices = [...list(source.oneOf ?? source.anyOf), ...(Array.isArray(source.enum) ? source.enum.map((value) => ({ const: value })) : []),
      ...(schema.type === "boolean" ? [{ const: "true", title: "Yes" }, { const: "false", title: "No" }] : [])] as Json[];
    if (choices.length > 20) return null;
    const options = choices.flatMap((choice) => {
      const value = str(choice.const);
      if (!value) return [];
      const label = str(choice.title) ?? value;
      const recommended = /^\(recommended\)\s*|\s*\(recommended\)$/i;
      return [{ value, label: (label.replace(recommended, "") || label).slice(0, 500),
        description: (str(choice.description) ?? "").slice(0, SHORT_MAX), recommended: recommended.test(label) }];
    });
    const other = keys.has(`${key}_other`) ? `${key}_other` : null;
    fields.push({ key, question, multiple, other, options: options.map(({ label, value }) => ({ label, value })) });
    questions.push({ question, header: asked ? title.slice(0, LABEL_MAX) : "", multiSelect: multiple,
      options: options.map(({ label, description, recommended }) => ({ label, description, recommended })) });
  }
  return { fields, questions };
}

/** The person's answers as the form takes them: an option's value where one matches, their own words otherwise. */
export function acpFormAnswer(fields: readonly FormField[], schema: unknown, answer: CodeAnswer): Json {
  const content: Json = {};
  if (answer.kind !== "question") return content;
  const types = obj(obj(schema).properties);
  fields.forEach((field, index) => {
    const text = (answer.answers.find((entry) => entry.question === field.question) ?? answer.answers[index])?.answer.trim();
    if (!text) return;
    const valueOf = (label: string) => field.options.find((option) => option.label === label)?.value;
    const whole = valueOf(text);
    const parts = field.multiple && whole === undefined ? choicesIn(text, field.options.map(({ label }) => label)) : [text];
    const picked = parts.flatMap((part) => valueOf(part) ?? []);
    const rest = parts.filter((part) => valueOf(part) === undefined).join(", ");
    if (rest && field.other) content[field.other] = rest;
    if (field.multiple) {
      if (picked.length || !field.other) content[field.key] = picked.length ? picked : [rest];
    } else if (whole !== undefined || !field.other) {
      const value = typed(whole ?? text, str(obj(types[field.key]).type));
      if (value !== undefined) content[field.key] = value;
    }
  });
  return content;
}

/** The question card joins several choices with ", ", which a choice may hold too, and adds the person's own words at the end. */
function choicesIn(text: string, labels: readonly string[]): string[] {
  const parts: string[] = [];
  for (let rest = text.trim(); rest;) {
    const label = labels.filter((candidate) => rest === candidate || rest.startsWith(`${candidate}, `)).sort((a, b) => b.length - a.length)[0];
    const part = label ?? rest.split(", ")[0]!;
    if (part.trim()) parts.push(part.trim());
    rest = rest.slice(part.length + 2).trimStart();
  }
  return parts;
}

/** Undefined for words that answer neither yes nor no: the agent is not told one of them. */
function typed(text: string, type: string | undefined): unknown {
  if (type === "boolean") return /^(true|false)$/i.test(text) ? text.toLowerCase() === "true" : undefined;
  if ((type === "number" || type === "integer") && Number.isFinite(Number(text))) return Number(text);
  return text;
}
