import { MCP_SERVER_NAME } from "@/lib/mcp-agents";
import { approvalSummary, unwrapShell } from "./approval-summary";
import type { CodeAgentCapabilities, CodeAgentPermissionMode } from "./capabilities";
import { codeCommand, codeCommandList } from "./commands";
import { ContextReadings } from "./context-reading";
import type { CodeEventInput, CodeTool } from "./events";
import { asImageDataUrl, imageDataUrl, imageNameOf, type CodeFoundImage } from "./images";
import { cutTestReport } from "./test-runs";
import { codeTodoList } from "./todos";

/**
 * Translates what `codex app-server` reports (codex-cli 0.178, JSON-RPC
 * notifications and server requests) into the code agent's events
 * (MIN-1132). Pure: `codex-protocol.ts` feeds it the messages in order.
 *
 * One connection drives one thread. Sub-agents (multi-agent v2) report on the
 * same connection under their own thread id: their events carry that id as
 * `parent`, and their turns open no top-level turn.
 *
 * The desktop shell bundles this file: type imports only from `./events`.
 */

/** `CODE_TOOL_OUTPUT_MAX_CHARS` and `CODE_TEXT_MAX_CHARS` of `./events`, copied: its runtime pulls zod. */
const OUTPUT_MAX = 16_000;
const TEXT_MAX = 200_000;

type Json = Record<string, unknown>;

export const obj = (value: unknown): Json =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {};
export const str = (value: unknown): string | undefined =>
  typeof value === "string" && value ? value : undefined;
const list = (value: unknown): Json[] => (Array.isArray(value) ? value.map(obj) : []);

function cut(text: string, max: number): { output: string; truncated?: true } {
  return text.length > max ? { output: text.slice(0, max), truncated: true } : { output: text };
}

/** The approval policy as a label (`never`, `on-request`, or a granular policy's name). */
function policyLabel(policy: unknown): string | null {
  if (typeof policy === "string") return policy;
  return Object.keys(obj(policy))[0] ?? null;
}

/**
 * The presets minddy puts a Codex thread in, one per kind: an approval policy
 * and a sandbox, sent together with `turn/start`, which keeps them for the
 * turns after. Full access is Codex's own "dangerously bypass approvals and
 * sandbox". A preset that asks routes its requests to the person rather than
 * to Codex's automatic reviewer, so they reach the chat.
 */
export const CODEX_PERMISSION_PRESETS = {
  ask: { kind: "ask", approvalPolicy: "untrusted", sandbox: "workspaceWrite", reviewer: "user" },
  auto: { kind: "auto", approvalPolicy: "on-request", sandbox: "workspaceWrite", reviewer: "user" },
  "full-access": { kind: "full_access", approvalPolicy: "never", sandbox: "dangerFullAccess", reviewer: null },
} as const satisfies Record<string, {
  kind: CodeAgentPermissionMode["kind"]; approvalPolicy: string; sandbox: string; reviewer: "user" | null;
}>;
export type CodexPermissionPreset = keyof typeof CODEX_PERMISSION_PRESETS;

export function isCodexPermissionPreset(value: unknown): value is CodexPermissionPreset {
  return typeof value === "string" && Object.hasOwn(CODEX_PERMISSION_PRESETS, value);
}

/** The `turn/start` fields that put a thread in a preset. */
export function codexPresetParams(preset: CodexPermissionPreset): Json {
  const { approvalPolicy, sandbox, reviewer } = CODEX_PERMISSION_PRESETS[preset];
  return { approvalPolicy, sandboxPolicy: { type: sandbox }, ...(reviewer ? { approvalsReviewer: reviewer } : {}) };
}

/**
 * The approval policies Codex may report outside a preset (from the person's
 * own configuration), filed by how often they ask.
 */
const CODEX_REPORTED_POLICIES: CodeAgentPermissionMode[] = [
  { id: "untrusted", kind: "ask" },
  { id: "on-request", kind: "auto" },
  { id: "on-failure", kind: "auto" },
  { id: "granular", kind: "auto" },
  // Never asks, but stays in its sandbox.
  { id: "never", kind: "auto" },
];

/** The preset an approval policy and a sandbox make, else the policy's own label. */
export function codexPermissionMode(policy: unknown, sandbox: unknown): string | null {
  const label = policyLabel(policy);
  const type = str(obj(sandbox).type) ?? (typeof sandbox === "string" ? sandbox : undefined);
  for (const [id, preset] of Object.entries(CODEX_PERMISSION_PRESETS)) {
    if (preset.approvalPolicy === label && preset.sandbox === type) return id;
  }
  return label;
}

/** Lines a unified diff adds and removes; a whole file's content for an added or deleted file. */
function countDiff(diff: string, type: string | undefined): { additions: number; deletions: number } {
  const lines = diff.split("\n");
  if (lines.at(-1) === "") lines.pop();
  if (!lines.some((line) => line.startsWith("@@"))) {
    if (type === "add") return { additions: lines.length, deletions: 0 };
    if (type === "delete") return { additions: 0, deletions: lines.length };
  }
  let additions = 0;
  let deletions = 0;
  for (const line of lines) {
    if (line.startsWith("+") && !line.startsWith("+++")) additions++;
    else if (line.startsWith("-") && !line.startsWith("---")) deletions++;
  }
  return { additions, deletions };
}

/** A failure's machine code: sign-in and quota problems get the codes the chat knows. */
function errorCode(error: Json): string | null {
  const info = error.codexErrorInfo;
  const key = typeof info === "string" ? info : Object.keys(obj(info))[0];
  if (!key) return null;
  if (key === "unauthorized" || obj(obj(info)[key]).httpStatusCode === 401) return "not_signed_in";
  if (key === "usageLimitExceeded" || key.endsWith("SpendLimitExceeded")) return "quota";
  return key;
}

/** The method of a request an MCP server, or Codex in its name, makes to the person. */
export const MCP_ELICITATION = "mcpServer/elicitation/request";

/** A turn's error in words: the API's own message when Codex passes its JSON answer on. */
function errorMessage(error: unknown): string | undefined {
  const message = str(obj(error).message);
  if (!message?.startsWith("{")) return message;
  try {
    return str(obj(obj(JSON.parse(message)).error).message) ?? message;
  } catch {
    return message;
  }
}

interface ChildThread {
  started: boolean;
  finished: boolean;
  /** Status of the sub-agent's latest turn. */
  status?: string;
  /** Its latest message, the summary its parent receives. */
  lastText?: string;
}

interface RunningCommand {
  threadId: string;
  processId: string | null;
  /** The model took another step since: to check on the command, or to go on. */
  passed: boolean;
  /** The agent went on without waiting for it. */
  background: boolean;
  /** minddy asked Codex to end it: Codex reports that as a failure. */
  stopping: boolean;
}

export class CodexTranslator {
  /** The thread this connection drives, the CLI's own session id. */
  threadId: string | null = null;
  /** The name of minddy's MCP server in the thread, shown as `minddy` whatever it is. */
  minddyServer: string = MCP_SERVER_NAME;
  /** The top-level turn running now. */
  activeTurnId: string | null = null;
  /** The items of that turn that started and have not completed, by id, with their type. */
  private readonly openItems = new Map<string, unknown>();
  /**
   * The turn goes on in another one of Codex's (`handOver`), under the id it
   * is shown with: `from` until Codex interrupted that one, then null.
   */
  private relay: { shown: string; from: string | null } | null = null;

  private readonly roots = new Set<string>();
  private settings: { model: string | null; effort: string | null; permissionMode: string | null } =
    { model: null, effort: null, permissionMode: null };
  private usage: { inputTokens: number; outputTokens: number } | null = null;
  private readonly context = new ContextReadings();
  private lastFinishedTurnId: string | null = null;
  private readonly started = new Set<string>();
  private readonly children = new Map<string, ChildThread>();
  /** The commands still running, by item id. */
  private readonly commands = new Map<string, RunningCommand>();
  /** Files of each patch, for its approval's summary. */
  private readonly patches = new Map<string, Json[]>();

  constructor(cwd: string) {
    this.addRoot(cwd);
  }

  /** A `thread/start` or `thread/resume` result. */
  threadOpened(result: unknown): CodeEventInput[] {
    const response = obj(result);
    const thread = obj(response.thread);
    const id = str(thread.id);
    if (!id) return [];
    this.threadId = id;
    this.activeTurnId = null;
    const cwd = str(response.cwd) ?? str(thread.cwd);
    if (cwd) this.addRoot(cwd);
    this.settings = {
      model: str(response.model) ?? str(thread.model) ?? null,
      effort: str(response.reasoningEffort) ?? str(thread.reasoningEffort) ?? null,
      permissionMode: codexPermissionMode(response.approvalPolicy, response.sandbox),
    };
    return [{ type: "session", nativeSessionId: id, cliVersion: str(thread.cliVersion) ?? null }];
  }

  /** The thread's permission mode as Codex last reported it: a preset's id, else its approval policy. */
  get permissionMode(): string | null {
    return this.settings.permissionMode;
  }

  /** The model, effort and preset sent with `turn/start`; the CLI keeps them for later turns. */
  turnRequested(model: string | null, effort: string | null, permissionMode: string | null = null): void {
    if (model) this.settings.model = model;
    if (effort) this.settings.effort = effort;
    if (permissionMode) this.settings.permissionMode = permissionMode;
  }

  /** The id `turn/start` answered with, so a turn can be stopped before `turn/started` arrives. */
  turnAccepted(turnId: string | undefined): void {
    if (turnId && turnId !== this.lastFinishedTurnId) this.activeTurnId ??= turnId;
  }

  /** The process ended: a running turn ends with it, as an error unless minddy stopped it (no `message`). */
  ended(message: string | null): CodeEventInput[] {
    const turnId = this.relay?.shown ?? this.activeTurnId;
    this.activeTurnId = null;
    this.relay = null;
    if (!turnId) return [];
    return [message === null
      ? { type: "turn_finished", turnId, reason: "interrupted" }
      : { type: "turn_finished", turnId, reason: "error", error: message }];
  }

  /** Whether commands are all the turn waits for: nothing else would be lost by leaving it. */
  get waitsOnCommands(): boolean {
    return this.openItems.size > 0 && [...this.openItems.values()].every((type) => type === "commandExecution");
  }

  /**
   * minddy is about to interrupt the turn and start another one in its place,
   * for the messages waiting for the agent (MIN-1406). The conversation shows
   * one turn, whose commands run on in the background.
   */
  handOver(): CodeEventInput[] {
    if (!this.activeTurnId) return [];
    this.relay = { shown: this.relay?.shown ?? this.activeTurnId, from: this.activeTurnId };
    return [...this.commands].flatMap(([toolId, command]): CodeEventInput[] => {
      if (command.background || command.threadId !== this.threadId) return [];
      command.background = true;
      return [{ type: "background_command", toolId, state: "running" }];
    });
  }

  /** The interrupt did not end the turn: it goes on, and its own end will be the end. */
  handOverFailed(): void {
    if (this.relay) this.relay.from = "";
  }

  /** Whether the turn left by `handOver` was interrupted and nothing took its place yet. */
  get betweenTurns(): boolean {
    return this.relay !== null && this.relay.from === null && this.activeTurnId === null;
  }

  /** No turn takes the place of the one `handOver` left: it ends there. */
  relayFailed(error: string | null): CodeEventInput[] {
    const { relay } = this;
    this.relay = null;
    if (!relay) return [];
    return [{ type: "turn_finished", turnId: relay.shown,
      ...(error === null ? { reason: "interrupted" as const } : { reason: "error" as const, error: error.slice(0, 20_000) }) }];
  }

  notification(method: string, params: unknown): CodeEventInput[] {
    const p = obj(params);
    const parent = this.parentOf(p.threadId);
    const left = this.commandsLeft(method, p);
    return this.context.stamp(this.withParent([...left, ...this.translate(method, p, parent)], parent));
  }

  /** The background command a call started, to stop it; null when it no longer runs. */
  backgroundCommand(toolId: string): { threadId: string; processId: string } | null {
    const command = this.commands.get(toolId);
    return command?.background && command.processId ? { threadId: command.threadId, processId: command.processId } : null;
  }

  /** minddy is about to end a command, or with no id all those of the thread: their end is no failure. */
  stoppingCommands(toolId?: string): void {
    for (const [id, command] of this.commands) {
      if (toolId ? id === toolId : command.threadId === this.threadId) command.stopping = true;
    }
  }

  /**
   * Codex does not say that a command moved to the background. It hands any
   * long one back to the model, which may only think, talk and look at it
   * again until it ends: that one is still waited for. It is in the background
   * once the model, a step later, calls another tool, or its turn is done.
   */
  private commandsLeft(method: string, p: Json): CodeEventInput[] {
    const { type } = obj(p.item);
    const step = method === "item/started" && (type === "reasoning" || type === "agentMessage");
    const done = method === "turn/completed" && obj(p.turn).status === "completed";
    if (method !== "item/started" && !done) return [];
    const threadId = str(p.threadId) ?? this.threadId;
    return [...this.commands].flatMap(([toolId, command]): CodeEventInput[] => {
      if (command.background || command.threadId !== threadId) return [];
      if (step) command.passed = true;
      if (!done && (step || !command.passed || type === "contextCompaction")) return [];
      command.background = true;
      return [{ type: "background_command", toolId, state: "running" }];
    });
  }

  /** A permission the CLI asks before running a command, applying a patch or widening its sandbox. */
  approval(requestId: string, method: string, params: unknown): CodeEventInput[] {
    const p = obj(params);
    const toolId = str(p.itemId);
    const reason = str(p.reason);
    let tool: string;
    let details: string[];
    if (method === "item/commandExecution/requestApproval") {
      tool = "shell";
      // Never `commandActions`: a best-effort reading that leaves out pipes and redirections.
      const cwd = this.rel(str(p.cwd) ?? ".");
      const network = obj(p.networkApprovalContext);
      details = [
        unwrapShell(str(p.command) ?? ""),
        cwd !== "." ? `folder: ${cwd}` : "",
        str(network.host) ? `network: ${str(network.protocol) ?? "any"} ${str(network.host)}` : "",
        ...this.permissionLines(obj(p.additionalPermissions)),
      ];
    } else if (method === "item/fileChange/requestApproval") {
      tool = "apply_patch";
      details = (toolId ? this.patches.get(toolId) ?? [] : []).map((change) => this.rel(str(change.path) ?? ""));
      if (str(p.grantRoot)) details.push(`write: ${str(p.grantRoot)}`);
    } else if (method === MCP_ELICITATION) {
      // The request names the tool in its sentence only: `… to run tool "name"?`.
      const server = this.serverName(p.serverName) ?? "mcp";
      const called = /run tool "([^"]+)"/.exec(str(p.message) ?? "")?.[1];
      tool = (called ? `${server}: ${called}` : server).slice(0, 200);
      const args = obj(obj(p._meta).tool_params);
      details = [Object.keys(args).length ? JSON.stringify(args) : called ? "" : str(p.message) ?? ""];
    } else {
      tool = "permissions";
      details = this.permissionLines(obj(p.permissions));
    }
    // What would run comes first, then the agent's own words about it, which it may get wrong.
    const text = [...details, reason ? `reason: ${reason}` : ""].filter(Boolean).join("\n");
    return this.withParent([{ type: "approval", requestId, ...(toolId ? { toolId } : {}), tool, ...approvalSummary(text) }],
      this.parentOf(p.threadId));
  }

  private serverName(value: unknown): string | undefined {
    const name = str(value);
    return name === this.minddyServer ? MCP_SERVER_NAME : name;
  }

  /** Each permission of a profile on its own line; one of an unknown form as Codex wrote it, since it is granted whole. */
  private permissionLines(permissions: Json): string[] {
    const { network, fileSystem } = permissions;
    const { read, write, entries, ...others } = obj(fileSystem);
    const paths = (access: string, value: unknown) => Array.isArray(value) && value.length
      ? [`${access}: ${value.map((path) => this.rel(String(path))).join(", ")}`] : [];
    return [
      ...(obj(network).enabled === true ? ["network"] : []),
      ...paths("read", read), ...paths("write", write),
      ...list(entries).map((entry) => {
        const target = obj(entry.path);
        const place = str(target.path) ? this.rel(str(target.path)!) : str(target.pattern) ?? JSON.stringify(target.value ?? target);
        return `${str(entry.access) ?? "access"}: ${place}`;
      }),
      ...Object.entries(others).filter(([, value]) => value !== null).map(([key, value]) => `${key}: ${JSON.stringify(value)}`),
    ];
  }

  /**
   * A question from the CLI's `request_user_input` tool. Secret questions are
   * left out: a session persists its answers.
   */
  question(requestId: string, params: unknown): CodeEventInput[] {
    const p = obj(params);
    const questions = list(p.questions).filter((q) => q.isSecret !== true && (str(q.question) ?? str(q.header)))
      .slice(0, 4).map((q) => ({
        question: (str(q.question) ?? str(q.header) ?? "").slice(0, 4_000),
        header: (str(q.header) ?? "").slice(0, 200),
        multiSelect: false,
        options: list(q.options).filter((option) => str(option.label)).slice(0, 20).map((option) => ({
          label: (str(option.label) ?? "").slice(0, 500),
          description: (str(option.description) ?? "").slice(0, 2_000),
          recommended: false,
        })),
      }));
    return questions.length
      ? this.withParent([{ type: "question", requestId, questions }], this.parentOf(p.threadId))
      : [];
  }

  private translate(method: string, p: Json, parent: string | undefined): CodeEventInput[] {
    switch (method) {
      case "thread/settings/updated": {
        const settings = obj(p.threadSettings);
        if (parent) return [];
        this.settings = {
          model: str(settings.model) ?? this.settings.model,
          effort: str(settings.effort) ?? this.settings.effort,
          permissionMode: settings.approvalPolicy === undefined ? this.settings.permissionMode
            : codexPermissionMode(settings.approvalPolicy, settings.sandboxPolicy) ?? this.settings.permissionMode,
        };
        return [];
      }
      case "turn/started": {
        const turnId = rootTurnIdOf(obj(p.turn));
        if (!turnId) return [];
        if (parent) {
          this.child(parent).status = "inProgress";
          return [];
        }
        this.activeTurnId = turnId;
        this.openItems.clear();
        if (this.relay?.from === null) return [];
        this.usage = null;
        this.context.clear();
        return [{ type: "turn_started", turnId, ...this.settings }];
      }
      case "turn/completed": {
        const turn = obj(p.turn);
        const turnId = rootTurnIdOf(turn);
        if (!turnId) return [];
        if (parent) {
          this.child(parent).status = str(turn.status);
          return [];
        }
        if (this.activeTurnId === turnId) this.activeTurnId = null;
        this.lastFinishedTurnId = turnId;
        this.patches.clear();
        this.openItems.clear();
        const status = turn.status;
        if (this.relay?.from === turnId && status === "interrupted") {
          this.relay.from = null;
          return [];
        }
        const shown = this.relay?.shown ?? turnId;
        this.relay = null;
        const error = errorMessage(turn.error);
        return [{
          type: "turn_finished",
          turnId: shown,
          reason: status === "interrupted" ? "interrupted" : status === "failed" ? "error" : "done",
          ...(this.usage ? { usage: this.usage } : {}),
          ...(this.context.latest ? { context: this.context.latest } : {}),
          ...(status === "failed" && error ? { error: error.slice(0, 20_000) } : {}),
        }];
      }
      case "thread/tokenUsage/updated": {
        // `last` is one model call; a turn makes several.
        const last = obj(obj(p.tokenUsage).last);
        if (parent || !this.activeTurnId || p.turnId !== this.activeTurnId) return [];
        const window = obj(p.tokenUsage).modelContextWindow;
        if (typeof last.totalTokens === "number" && last.totalTokens >= 0) {
          this.context.set({ usedTokens: Math.round(last.totalTokens),
            ...(typeof window === "number" && window > 0 ? { windowTokens: Math.round(window) } : {}) });
        }
        const input = typeof last.inputTokens === "number" ? last.inputTokens : 0;
        const output = typeof last.outputTokens === "number" ? last.outputTokens : 0;
        this.usage = {
          inputTokens: (this.usage?.inputTokens ?? 0) + input,
          outputTokens: (this.usage?.outputTokens ?? 0) + output,
        };
        return [];
      }
      case "turn/plan/updated":
        // The agent's plan, whole each time (`update_plan`, which codex-protocol.ts turns on).
        return parent ? [] : [{ type: "todos", mode: "replace", todos: codeTodoList(p.plan, "step") }];
      case "item/agentMessage/delta": {
        const messageId = str(p.itemId);
        const delta = str(p.delta);
        return messageId && delta ? [{ type: "text_delta", messageId, delta: delta.slice(0, TEXT_MAX) }] : [];
      }
      case "item/started": {
        const item = obj(p.item);
        if (!parent && str(item.id) && item.type !== "userMessage") this.openItems.set(str(item.id)!, item.type);
        // Codex reports the person's message when the model gets it, a steered one included.
        if (!parent && item.type === "userMessage" && str(item.clientId)) return [{ type: "message_read", messageId: str(item.clientId)! }];
        return this.itemStarted(item, str(p.threadId) ?? this.threadId);
      }
      case "item/completed":
        if (!parent) this.openItems.delete(str(obj(p.item).id) ?? "");
        return this.itemCompleted(obj(p.item), parent);
      case "error": {
        // A failure the CLI retries is not one yet; the last attempt's comes with `willRetry: false`.
        if (p.willRetry === true) return [];
        const error = obj(p.error);
        const message = errorMessage(error);
        return message ? [{ type: "error", message: message.slice(0, 20_000), code: errorCode(error) }] : [];
      }
      default:
        return [];
    }
  }

  private itemStarted(item: Json, threadId: string | null): CodeEventInput[] {
    const id = str(item.id);
    if (!id) return [];
    if (item.type === "commandExecution" && threadId) {
      this.commands.set(id, { threadId, processId: str(item.processId) ?? null, passed: false, background: false, stopping: false });
    }
    if (item.type === "fileChange") this.patches.set(id, list(item.changes));
    // The context is being summarized (MIN-1205); the item says neither why nor how much.
    if (item.type === "contextCompaction") return [{ type: "compaction", compactionId: id, state: "started" }];
    // A web search learns its query only when it completes.
    if (item.type === "webSearch") return [];
    return this.toolStarted(item);
  }

  private itemCompleted(item: Json, parent: string | undefined): CodeEventInput[] {
    const id = str(item.id);
    if (!id) return [];
    switch (item.type) {
      case "agentMessage":
      case "plan": {
        const text = str(item.text);
        if (!text) return [];
        if (parent) this.child(parent).lastText = text;
        return [{ type: "text", messageId: id, text: text.slice(0, TEXT_MAX) }];
      }
      case "reasoning": {
        const summary = (Array.isArray(item.summary) ? item.summary : []).filter((part) => typeof part === "string");
        const text = summary.join("\n\n").trim();
        if (!text) return [];
        const durationMs = typeof item.startedAtMs === "number" && typeof item.completedAtMs === "number"
          ? Math.max(0, item.completedAtMs - item.startedAtMs) : undefined;
        return [{ type: "reasoning", messageId: id, text: text.slice(0, TEXT_MAX),
          ...(durationMs !== undefined ? { durationMs } : {}) }];
      }
      case "subAgentActivity":
        return this.subAgent(item);
      case "contextCompaction":
        return [{ type: "compaction", compactionId: id, state: "finished" }];
    }
    const command = this.commands.get(id);
    this.commands.delete(id);
    if (command?.background) {
      const { ok, output, truncated, tests } = this.toolFinished(id, item);
      return [{ type: "background_command", toolId: id, state: ok ? "done" : command.stopping ? "interrupted" : "error",
        ...(output ? { output } : {}), ...(truncated ? { truncated } : {}), ...(tests ? { tests } : {}) }];
    }
    const started = this.toolStarted(item);
    if (!started.length && !this.started.has(id)) return [];
    return [...started, this.toolFinished(id, item), ...this.fileChanges(item)];
  }

  private subAgent(item: Json): CodeEventInput[] {
    const subagentId = str(item.agentThreadId);
    if (!subagentId) return [];
    const child = this.child(subagentId);
    if (item.kind === "started") {
      if (child.started) return [];
      child.started = true;
      const path = str(item.agentPath) ?? "";
      const model = str(item.model);
      const effort = str(item.reasoningEffort);
      // Codex keeps what it asked the sub-agent to itself: there is no prompt to report.
      return [{ type: "subagent_started", subagentId, description: (path.split("/").pop() || path).slice(0, 2_000),
        agentType: null, ...(model ? { model: model.slice(0, 200) } : {}), ...(effort ? { effort: effort.slice(0, 200) } : {}) }];
    }
    if ((item.kind !== "completed" && item.kind !== "interrupted") || !child.started || child.finished) return [];
    child.finished = true;
    const status = item.kind === "interrupted" || child.status === "interrupted" ? "interrupted"
      : child.status === "failed" ? "error" : "done";
    return [{ type: "subagent_finished", subagentId, status,
      ...(child.lastText ? { summary: child.lastText.slice(0, TEXT_MAX) } : {}) }];
  }

  private toolStarted(item: Json): CodeEventInput[] {
    const id = str(item.id);
    if (!id || this.started.has(id)) return [];
    const described = this.describe(item);
    if (!described) return [];
    this.started.add(id);
    return [{ type: "tool_started", toolId: id, ...described }];
  }

  private describe(item: Json): { name: string; tool: CodeTool } | null {
    switch (item.type) {
      case "commandExecution": {
        const script = unwrapShell(str(item.command) ?? "");
        const actions = list(item.commandActions);
        // Its reading of the command counts only when it covers all of it: `cat a | sh` reads as `cat a`.
        const action = actions.length === 1 && str(actions[0].command) === script ? actions[0] : null;
        const path = str(action?.path);
        if (action?.type === "read" && path) return { name: "shell", tool: { kind: "read", path: this.rel(path) } };
        const query = str(action?.query);
        if (action?.type === "search" && query) {
          return { name: "shell", tool: { kind: "search", query: query.slice(0, 2_000),
            ...(path ? { path: this.rel(path) } : {}) } };
        }
        const cwd = this.rel(str(item.cwd) ?? ".");
        return { name: "shell", tool: { kind: "command",
          command: script.slice(0, 20_000),
          ...(cwd !== "." ? { cwd: cwd.slice(0, 2_000) } : {}) } };
      }
      case "fileChange": {
        const paths = list(item.changes).map((change) => this.rel(str(change.path) ?? ""));
        return { name: "apply_patch", tool: { kind: "edit", path: paths.join(", ").slice(0, 2_000) } };
      }
      case "mcpToolCall":
        return { name: (str(item.tool) ?? "mcp").slice(0, 200), tool: { kind: "mcp",
          server: (this.serverName(item.server) ?? "").slice(0, 200), tool: (str(item.tool) ?? "").slice(0, 200),
          arguments: item.arguments } };
      case "webSearch": {
        const action = obj(item.action);
        const query = str(item.query) ?? str(action.query);
        const url = str(action.url);
        return { name: "web_search", tool: { kind: "web", ...(query ? { query: query.slice(0, 2_000) } : {}),
          ...(url ? { url: url.slice(0, 2_000) } : {}) } };
      }
      case "dynamicToolCall":
        return { name: (str(item.tool) ?? "tool").slice(0, 200), tool: { kind: "other", input: item.arguments } };
      case "imageView":
        return { name: "view_image", tool: { kind: "read", path: this.rel(str(item.path) ?? "").slice(0, 2_000) } };
      case "imageGeneration":
        return { name: "image_generation", tool: { kind: "other" } };
      default:
        return null;
    }
  }

  private toolFinished(toolId: string, item: Json): Extract<CodeEventInput, { type: "tool_finished" }> {
    const completed = item.status === undefined || item.status === "completed";
    let ok = completed;
    let output = "";
    switch (item.type) {
      case "commandExecution":
        ok = completed && (item.exitCode == null || item.exitCode === 0);
        output = str(item.aggregatedOutput) ?? "";
        break;
      case "fileChange":
        output = list(item.changes).map((change) => `${this.rel(str(change.path) ?? "")}\n${str(change.diff) ?? ""}`)
          .join("\n");
        break;
      case "mcpToolCall": {
        const error = str(obj(item.error).message);
        ok = completed && !error;
        const result = obj(item.result);
        const content = list(result.content);
        output = error ?? (content.length && content.every((part) => part.type === "text")
          ? content.map((part) => str(part.text) ?? "").join("\n")
          : JSON.stringify(result.structuredContent ?? result.content ?? null));
        break;
      }
      case "dynamicToolCall":
        ok = completed && item.success !== false;
        output = list(item.contentItems).map((part) => str(part.text) ?? "").filter(Boolean).join("\n");
        break;
    }
    const { output: kept, truncated } = cut(output, OUTPUT_MAX);
    const foundImages = this.resultImages(item);
    return {
      type: "tool_finished", toolId, ok, ...(kept ? { output: kept } : {}), ...(truncated ? { truncated } : {}),
      ...(item.type === "commandExecution" ? cutTestReport(unwrapShell(str(item.command) ?? ""), output, truncated) : {}),
      ...(foundImages.length ? { foundImages } : {}),
    };
  }

  /**
   * The images a call read or returned: the file `view_image` looked at, the
   * `image` blocks of an MCP result, a dynamic tool's `inputImage` items.
   */
  private resultImages(item: Json): CodeFoundImage[] {
    if (item.type === "imageView") {
      const path = str(item.path);
      return path ? [{ name: this.rel(path).slice(0, 500), path }] : [];
    }
    const urls: string[] = [];
    if (item.type === "mcpToolCall") {
      for (const part of list(obj(item.result).content)) {
        const url = part.type === "image" ? imageDataUrl(part.mimeType, part.data) : null;
        if (url) urls.push(url);
      }
    } else if (item.type === "dynamicToolCall") {
      for (const part of list(item.contentItems)) {
        const url = part.type === "inputImage" ? asImageDataUrl(part.imageUrl) : null;
        if (url) urls.push(url);
      }
    }
    return urls.map((dataUrl, index) => ({
      name: imageNameOf(/^data:([^;]+);/.exec(dataUrl)?.[1] ?? "", index), dataUrl,
    }));
  }

  private fileChanges(item: Json): CodeEventInput[] {
    if (item.type !== "fileChange" || item.status !== "completed") return [];
    return list(item.changes).flatMap((change): CodeEventInput[] => {
      const kind = obj(change.kind);
      const type = str(kind.type);
      const moved = str(kind.move_path);
      const path = str(change.path);
      if (!path) return [];
      return [{
        type: "file_changed",
        path: this.rel(moved ?? path).slice(0, 2_000),
        change: type === "add" ? "added" : type === "delete" ? "deleted" : moved ? "renamed" : "modified",
        ...countDiff(str(change.diff) ?? "", type),
      }];
    });
  }

  private child(threadId: string): ChildThread {
    let child = this.children.get(threadId);
    if (!child) {
      child = { started: false, finished: false };
      this.children.set(threadId, child);
    }
    return child;
  }

  /** The sub-agent an event comes from: any thread other than this connection's own. */
  private parentOf(threadId: unknown): string | undefined {
    return typeof threadId === "string" && this.threadId && threadId !== this.threadId ? threadId : undefined;
  }

  private withParent(events: CodeEventInput[], parent: string | undefined): CodeEventInput[] {
    return parent ? events.map((event) => ({ ...event, parent })) : events;
  }

  private addRoot(path: string): void {
    const root = path.replace(/[\\/]+$/, "");
    if (!root) return;
    this.roots.add(root);
    // macOS reports `/private/var/...` and `/var/...` for the same folder.
    if (root.startsWith("/private/")) this.roots.add(root.slice("/private".length));
    else if (/^\/(var|tmp)\//.test(root)) this.roots.add(`/private${root}`);
  }

  /** A path relative to the working folder when it is inside it. */
  private rel(path: string): string {
    for (const root of this.roots) {
      if (path === root) return ".";
      if (path.startsWith(`${root}/`) || path.startsWith(`${root}\\`)) return path.slice(root.length + 1);
    }
    return path;
  }
}

/** The capabilities `model/list` declares; hidden models stay out of the list. */
/**
 * The turn a person started. A review runs in a turn of its own that
 * starts under another id and ends under the one `review/start` answered:
 * `rootTurnId` names it in both.
 */
function rootTurnIdOf(turn: Json): string | undefined {
  return str(turn.rootTurnId) ?? str(turn.id);
}

/** A skill Codex lists for the folder: the "/" menu offers it, and a turn takes it by name and path. */
export interface CodexSkill { name: string; path: string; description: string }

/** The enabled skills of a `skills/list` answer. */
export function codexSkills(response: unknown): CodexSkill[] {
  const skills: CodexSkill[] = [];
  for (const entry of list(obj(response).data)) {
    for (const skill of list(entry.skills)) {
      const name = str(skill.name);
      const path = str(skill.path);
      if (name && path && skill.enabled !== false) {
        skills.push({ name, path, description: str(skill.shortDescription) ?? str(skill.description) ?? "" });
      }
    }
  }
  return skills;
}

/**
 * The service tier a model lists as "Fast" (`priority` in Codex 0.178), sent
 * as `serviceTier` on `turn/start`; null when the model has none.
 */
export function codexFastTier(model: unknown): string | null {
  const tiers = list(obj(model).serviceTiers);
  const fast = tiers.find((tier) => str(tier.name)?.toLowerCase() === "fast") ??
    tiers.find((tier) => str(tier.id) === "priority");
  return str(fast?.id) ?? null;
}

export function codexCapabilities(models: readonly unknown[], skills: readonly CodexSkill[] = []): CodeAgentCapabilities {
  const visible = models.map(obj).filter((model) => str(model.id) && model.hidden !== true);
  return {
    models: visible.map((model) => ({
      id: str(model.id) ?? "",
      label: str(model.displayName) ?? str(model.id) ?? "",
      efforts: list(model.supportedReasoningEfforts).map((option) => str(option.reasoningEffort))
        .filter((effort): effort is string => !!effort),
      defaultEffort: str(model.defaultReasoningEffort) ?? null,
      ...(codexFastTier(model) ? { fast: true } : {}),
    })),
    defaultModel: str(visible.find((model) => model.isDefault === true)?.id) ?? null,
    permissionModes: [
      ...Object.entries(CODEX_PERMISSION_PRESETS).map(([id, preset]) => ({ id, kind: preset.kind })),
      ...CODEX_REPORTED_POLICIES,
    ],
    liveFullAccess: true,
    interrupt: true,
    stopCommand: true,
    resume: true,
    // `request_user_input` only runs in plan mode, which minddy does not start.
    questions: false,
    approvals: true,
    subagents: true,
    workflows: false,
    steer: true,
    // Its own commands, run through their requests (codex-protocol.ts). The app
    // server has no `/init`: that one is a prompt of the terminal client.
    commands: codeCommandList([
      codeCommand("compact", ""),
      codeCommand("review", ""),
      ...skills.map((skill) => codeCommand(skill.name, skill.description)),
    ]),
  };
}
