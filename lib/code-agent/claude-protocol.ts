import { claudeCapabilities, record, type ClaudeStreamParser, type ClaudeTurnSettings } from "./claude-parser";
import type { CodeAgentCapabilities } from "./capabilities";
import type { CodeAnswer } from "./desktop";
import type { CodeEventInput } from "./events";
import { base64Of, isInlineImage, type CodeCliFile } from "./images";
import { claudeMcpServers, mcpUnavailable, type CodeMcpServer } from "./mcp-server";

/**
 * Claude Code's stream-json control protocol (MIN-1132), spoken directly
 * rather than through the Agent SDK. minddy writes user turns and
 * `control_request`s on stdin; the CLI answers with `control_response`s and
 * asks its own `control_request`s (`can_use_tool`) on stdout, between the
 * stream messages the parser translates.
 *
 * Pure: the adapter hands it a line writer and feeds it stdout lines.
 */

type Json = Record<string, unknown>;

/**
 * Arguments after the executable. Model and effort only when the person chose
 * them. `--allow-dangerously-skip-permissions` only makes `bypassPermissions`
 * one of the modes `set_permission_mode` takes: the session starts in the
 * person's own mode.
 */
export function claudeArgs(options: {
  resumeId?: string | null;
  /** Continues in a copy of this session, under an id of its own. */
  forkId?: string | null;
  model?: string | null; effort?: string | null;
  /** Starts in fast mode, which an SDK client must ask for in its settings. */
  fast?: boolean;
  /** The folder of the files the person sends, readable without asking. */
  filesDir?: string | null;
  /** Added to the end of Claude Code's system prompt (agent-context.ts). */
  instructions?: string | null;
  /** Loads none of the person's MCP servers: minddy's, added at run time, is the only one (MIN-1215). */
  mcpAlone?: boolean;
  /** Runs none of the person's hooks: a session opened only to read something from the CLI. */
  noHooks?: boolean;
}): string[] {
  return [
    "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
    "--include-partial-messages", "--permission-prompt-tool", "stdio", "--forward-subagent-text",
    "--allow-dangerously-skip-permissions",
    // In one argument: whatever the id holds, it is never read as another option.
    ...(options.resumeId ? [`--resume=${options.resumeId}`] : options.forkId ? [`--resume=${options.forkId}`, "--fork-session"] : []),
    ...(options.model ? ["--model", options.model] : []),
    ...(options.effort ? ["--effort", options.effort] : []),
    ...(options.fast || options.mcpAlone || options.noHooks ? ["--settings", JSON.stringify({
      ...(options.fast ? { fastMode: true } : {}), ...(options.mcpAlone ? ALONE_SETTINGS : {}),
      ...(options.noHooks ? { disableAllHooks: true } : {}) })] : []),
    ...(options.filesDir ? ["--add-dir", options.filesDir] : []),
    ...(options.instructions ? ["--append-system-prompt", options.instructions] : []),
    ...(options.mcpAlone ? ["--strict-mcp-config", "--mcp-config", JSON.stringify({ mcpServers: {} })] : []),
  ];
}

/**
 * Honest client identification; `CLAUDE_CODE_ENTRYPOINT` is never set. The
 * task tools (`TaskCreate`, `TaskUpdate`), off in `-p`, give the agent the
 * task list the chat pins (todos.ts).
 */
export const CLAUDE_ENV = { CLAUDE_AGENT_SDK_CLIENT_APP: "minddy", CLAUDE_CODE_ENABLE_TODO_TOOLS: "1" } as const;

/** With `mcpAlone`: the claude.ai connectors of the account signed in on the machine stay out too. */
const NO_CONNECTORS = { ENABLE_CLAUDEAI_MCP_SERVERS: "false" } as const;
export const CLAUDE_ALONE_ENV = { ...CLAUDE_ENV, ...NO_CONNECTORS } as const;
/** Said as settings as well: the `env` of a repository's settings wins over the process's, not over these (MIN-1345). */
const ALONE_SETTINGS = { env: NO_CONNECTORS, disableClaudeAiConnectors: true } as const;

const CONTROL_TIMEOUT_MS = 60_000;

interface PendingRequest {
  resolve(response: Json): void;
  reject(error: Error): void;
  timer: ReturnType<typeof setTimeout>;
}

interface PermissionRequest {
  tool: string;
  input: Json;
}

export interface ClaudeProtocolOptions {
  /** Writes one line to the CLI's stdin. */
  write(line: string): unknown;
  parser: ClaudeStreamParser;
  emit(event: CodeEventInput): void;
  timeoutMs?: number;
}

function label(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

export class ClaudeProtocol {
  private nextId = 0;
  private closed = false;
  private readonly pending = new Map<string, PendingRequest>();
  private readonly permissions = new Map<string, PermissionRequest>();
  /** The model and effort last asked for; null is the CLI's default. */
  private requested: ClaudeTurnSettings = { model: null, effort: null };
  /** The mode picked, else the one it started in: the agent entering plan mode by itself leaves it. */
  permissionMode: string | null = null;
  /** The last permission mode change, which the next one waits for. */
  private switching: Promise<unknown> = Promise.resolve();
  /** Fast mode as last asked: at start (`claudeArgs`), then on a turn. */
  private fast = false;

  constructor(private readonly options: ClaudeProtocolOptions) {}

  /** One line of the CLI's stdout. */
  receive(line: string): void {
    if (!line.trim()) return;
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    const msg = record(message);
    if (!msg) return;
    if (msg.type === "control_response") {
      this.settle(record(msg.response));
    } else if (msg.type === "control_request") {
      this.incoming(msg);
    } else if (msg.type === "control_cancel_request") {
      const id = label(msg.request_id);
      if (id) this.permissions.delete(id);
    } else {
      const { parser } = this.options;
      const wasActive = parser.turnActive;
      for (const event of parser.push(msg)) this.options.emit(event);
      if (!wasActive && parser.turnActive) void this.readContextUsage();
    }
  }

  /** Asked once a turn has started: before the first one, Claude Code still answers with the model's own window. */
  private async readContextUsage(): Promise<void> {
    const answer = await this.request({ subtype: "get_context_usage" }).catch(() => null);
    if (answer) this.options.parser.setContextUsage(answer);
  }

  /** `initialize`, then the settings the CLI applied. Returns its capabilities. */
  async initialize(requested: ClaudeTurnSettings = { model: null, effort: null }, fast = false): Promise<{
    capabilities: CodeAgentCapabilities; version: string | null;
  }> {
    this.requested = requested;
    this.fast = fast;
    const init = await this.request({ subtype: "initialize" });
    const version = label(init.claude_code_version);
    this.options.parser.setCliVersion(version);
    this.permissionMode = label(init.current_permission_mode);
    this.options.parser.setPermissionMode(this.permissionMode);
    await this.readSettings();
    return { capabilities: claudeCapabilities(init), version };
  }

  /**
   * How much of the person's plan is used (`get_usage`): what Claude Code's own
   * `/usage` shows, without its analysis of the transcripts on the computer,
   * which takes seconds of processor time (MIN-1401).
   */
  usage(): Promise<Json> {
    return this.request({ subtype: "get_usage", skip_behaviors: true });
  }

  /**
   * Adds minddy's MCP server to this session. It comes on top of the
   * person's own servers, and travels on stdin only.
   */
  async connectMinddy(server: CodeMcpServer): Promise<void> {
    let failure: string | null = null;
    try {
      const response = await this.request({ subtype: "mcp_set_servers", servers: claudeMcpServers(server) });
      failure = Object.values(record(response.errors) ?? {}).map(String)[0] ?? null;
    } catch (error) {
      if (this.closed) throw error;
      failure = error instanceof Error ? error.message : String(error);
    }
    if (failure) this.options.emit(mcpUnavailable("claude", failure));
  }

  /**
   * A user turn, after switching model and effort when they differ from the
   * last turn's, and the permission mode when it differs from the CLI's.
   * Claude Code reports what becomes of a message that has an id.
   */
  async send(text: string, settings: ClaudeTurnSettings & { permissionMode?: string | null; fast?: boolean },
    files: readonly CodeCliFile[] = [], messageId?: string): Promise<void> {
    // Never in another mode than the one chosen: it might ask for less (MIN-1275).
    if (settings.permissionMode && !(await this.setPermissionMode(settings.permissionMode))) {
      if (messageId) this.options.emit({ type: "message_failed", messageId });
      return;
    }
    if (settings.fast !== undefined && settings.fast !== this.fast) {
      this.fast = settings.fast;
      // Session settings, as `--settings` gives them: the person's own file is left alone.
      await this.request({ subtype: "apply_flag_settings", settings: { fastMode: settings.fast } }).catch(() => null);
    }
    const modelChanged = settings.model !== this.requested.model;
    const effortChanged = settings.effort !== this.requested.effort;
    if (modelChanged || effortChanged) {
      this.requested = { model: settings.model, effort: settings.effort };
      // A failed switch still sends the turn; `turn_started` reports what the CLI applied.
      if (modelChanged) {
        await this.request(settings.model ? { subtype: "set_model", model: settings.model } : { subtype: "set_model" })
          .catch(() => null);
      }
      if (effortChanged) {
        await this.request({ subtype: "apply_flag_settings", settings: { effortLevel: settings.effort } })
          .catch(() => null);
      }
      await this.readSettings();
    }
    // An image travels as a block of the message; any other file by the path `text` lists.
    const images = files.filter(isInlineImage).map((file) => ({
      type: "image", source: { type: "base64", media_type: file.mime, data: base64Of(file.data) },
    }));
    const content = images.length ? [{ type: "text", text }, ...images] : text;
    this.write({ type: "user", message: { role: "user", content }, parent_tool_use_id: null, session_id: "",
      ...(messageId ? { uuid: messageId } : {}) });
  }

  /**
   * Switches the session's permission mode, a running turn included: Claude
   * Code reads it again before each tool. A request already waiting still
   * waits for its answer. A refusal (a mode the CLI does not offer this
   * session) is shown in the CLI's words, and false.
   */
  setPermissionMode(mode: string): Promise<boolean> {
    // One at a time: each compares with the mode the one before it left.
    const switched = this.switching.then(() => this.applyPermissionMode(mode));
    this.switching = switched;
    return switched;
  }

  private async applyPermissionMode(mode: string): Promise<boolean> {
    try {
      if (mode !== this.options.parser.currentPermissionMode) {
        const response = await this.request({ subtype: "set_permission_mode", mode });
        this.options.parser.setPermissionMode(label(response.mode) ?? mode);
      }
      this.permissionMode = this.options.parser.currentPermissionMode;
      return true;
    } catch (error) {
      if (!this.closed) this.options.emit({ type: "error", message: error instanceof Error ? error.message : String(error) });
      return false;
    }
  }

  /** Stops the running turn; the CLI answers with an `error_during_execution` result and stays alive. */
  async interrupt(): Promise<void> {
    this.options.parser.markInterrupted();
    await this.request({ subtype: "interrupt" });
  }

  /** Stops the command a call left in the background; the CLI reports its end and tells the agent. False when it no longer runs. */
  async stopCommand(toolId: string): Promise<boolean> {
    const task = this.options.parser.commandTask(toolId);
    if (!task) return false;
    await this.request({ subtype: "stop_task", task_id: task });
    return true;
  }

  /**
   * Moves running commands and sub-agents to the background, as Ctrl+B does in
   * Claude Code (MIN-1406). It answers `backgrounded: false` during a command's
   * first seconds. Each by its call: without one, it would also move the
   * commands the sub-agents wait for.
   */
  async backgroundCalls(toolIds: readonly string[]): Promise<boolean> {
    const answers = await Promise.all(toolIds.map((toolId) => this.request({ subtype: "background_tasks", tool_use_id: toolId })));
    return answers.some((answer) => answer.backgrounded === true);
  }

  /** The person's answer to a `can_use_tool` request. Unknown or settled requests are ignored. */
  respond(requestId: string, answer: CodeAnswer): void {
    const request = this.permissions.get(requestId);
    if (!request) return;
    this.permissions.delete(requestId);
    let response: Json;
    if (answer.kind === "question" && request.tool === "AskUserQuestion") {
      response = { behavior: "allow", updatedInput: { ...request.input, answers: questionAnswers(request.input, answer) } };
    } else if (answer.kind === "approval" && answer.decision === "allow") {
      response = { behavior: "allow", updatedInput: request.input };
    } else {
      response = { behavior: "deny", message: "The user denied this action." };
    }
    this.write({ type: "control_response", response: { subtype: "success", request_id: requestId, response } });
  }

  /** The process ended: pending requests fail. */
  close(): void {
    this.closed = true;
    for (const [id, pending] of this.pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error("Claude Code stopped."));
      this.pending.delete(id);
    }
    this.permissions.clear();
  }

  /** Reads only `applied` from `get_settings`: the rest holds the person's settings, secrets included. */
  private async readSettings(): Promise<void> {
    const response = await this.request({ subtype: "get_settings" }).catch(() => null);
    const applied = record(response?.applied);
    this.options.parser.setTurnSettings(applied
      ? { model: label(applied.model), effort: label(applied.effort) }
      : this.requested);
  }

  private incoming(msg: Json): void {
    const id = label(msg.request_id);
    const request = record(msg.request);
    if (!id || !request) return;
    if (request.subtype === "can_use_tool") {
      const tool = label(request.tool_name) ?? "tool";
      this.permissions.set(id, { tool, input: record(request.input) ?? {} });
      for (const event of this.options.parser.permissionRequest(id, request)) this.options.emit(event);
      return;
    }
    // Nothing else is expected with `--permission-prompt-tool stdio`; answering keeps the CLI from waiting.
    this.write({ type: "control_response", response: { subtype: "error", request_id: id, error: "Unsupported request" } });
  }

  private request(request: Json): Promise<Json> {
    if (this.closed) return Promise.reject(new Error("Claude Code stopped."));
    const id = `minddy-${++this.nextId}`;
    return new Promise<Json>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Claude Code did not answer ${String(request.subtype)}.`));
      }, this.options.timeoutMs ?? CONTROL_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer });
      this.write({ type: "control_request", request_id: id, request });
    });
  }

  private settle(response: Json | null): void {
    const id = label(response?.request_id);
    const pending = id ? this.pending.get(id) : undefined;
    if (!response || !id || !pending) return;
    this.pending.delete(id);
    clearTimeout(pending.timer);
    if (response.subtype === "success") pending.resolve(record(response.response) ?? {});
    else pending.reject(new Error(typeof response.error === "string" ? response.error.slice(0, 500) : "Request failed"));
  }

  private write(message: Json): void {
    this.options.write(JSON.stringify(message));
  }
}

/** `{[question]: answer}` keyed by the CLI's own question text; a multi-select answer arrives comma-joined. */
function questionAnswers(input: Json, answer: Extract<CodeAnswer, { kind: "question" }>): Record<string, string> {
  const answers: Record<string, string> = {};
  const questions = Array.isArray(input.questions) ? input.questions : [];
  questions.forEach((raw, index) => {
    const question = record(raw)?.question;
    if (typeof question !== "string") return;
    const match = answer.answers.find((entry) => entry.question.trim() === question.trim()) ?? answer.answers[index];
    if (match) answers[question] = match.answer;
  });
  return answers;
}
