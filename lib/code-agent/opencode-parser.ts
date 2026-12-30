import { approvalSummary } from "./approval-summary";
import type { CodeAgentCapabilities, CodeAgentModel } from "./capabilities";
import { codeCommand, codeCommandList, type CodeAgentCommand } from "./commands";
import { ContextReadings } from "./context-reading";
import type { CodeEventInput, CodeTool } from "./events";
import { asImageDataUrl, imageNameOf, type CodeFoundImage } from "./images";
import { cutTestReport } from "./test-runs";
import { codeTodoList } from "./todos";

/**
 * Translates OpenCode's server events (`GET /event`, OpenCode 1.18) into the
 * code agent's event format (MIN-1132). Pure and stateful: it remembers the
 * session and its sub-agent sessions, message roles, parts and tool calls.
 * The recorded protocol is in `lib/code-agent/fixtures/opencode/`.
 *
 * Ids: a text, a reasoning trace and a tool call are OpenCode parts, and part
 * ids (`prt_…`) are unique across sessions, unlike provider call ids. They
 * become `messageId` and `toolId`; a sub-agent is its child session id.
 *
 * Only type imports from `./events`: the desktop shell bundles this file.
 */

/** Same value as `CODE_TOOL_OUTPUT_MAX_CHARS` in `./events`, copied to keep zod out of the shell bundle. */
export const TOOL_OUTPUT_MAX_CHARS = 16_000;
/** Same value as `CODE_TEXT_MAX_CHARS` in `./events`. */
export const TEXT_MAX_CHARS = 200_000;
const SHORT_MAX_CHARS = 2_000;
/** A wait this long before the next attempt is worth telling the person. */
export const RETRY_SAID_MS = 30_000;

type Json = Record<string, unknown>;

export function asRecord(value: unknown): Json {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : {};
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** OpenCode's placeholder until its titler ran: "New session - <ISO time>" ("Child session - " for a sub-agent). */
const DEFAULT_TITLE = /^(New|Child) session - \d{4}-\d{2}-\d{2}T/;

/**
 * The title OpenCode gave a conversation, or null while it holds its
 * placeholder (MIN-1197). Cut to what a session stores.
 */
export function openCodeTitle(value: unknown): string | null {
  const title = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!title || DEFAULT_TITLE.test(title)) return null;
  return title.length > 200 ? `${title.slice(0, 199)}…` : title;
}

export function count(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined;
}

export const short = (text: string) => text.slice(0, SHORT_MAX_CHARS);

/** A question OpenCode asked, kept to turn the person's answers back into option labels. */
export interface OpenCodeAskedQuestion {
  question: string;
  labels: string[];
  multiple: boolean;
}

interface TextPart {
  type: "text" | "reasoning";
  sessionId: string;
  text: string;
  start?: number;
  done: boolean;
  streamed: boolean;
}

interface ToolCall {
  sessionId: string;
  started: boolean;
  finished: boolean;
}

interface Child {
  parent: string;
  title?: string;
  agent?: string;
  description?: string;
  /** What it was asked, the model it runs on (`provider/model`) and its variant. */
  prompt?: string;
  model?: string;
  effort?: string;
  toolId?: string;
  started: boolean;
  finished: boolean;
}

interface Turn {
  id: string;
  busy: boolean;
  aborting: boolean;
  usage: { inputTokens: number; outputTokens: number; costUsd: number } | null;
  /** Reasons already given for a long wait. */
  retries: Set<string>;
}

/** Tools whose completion reports changed files. */
export const EDIT_TOOLS = new Set(["edit", "write", "multiedit", "apply_patch", "patch"]);

export class OpenCodeTranslator {
  private root: string | null = null;
  /** The conversation's title last reported, so an unchanged one is not sent again. */
  private title: string | null = null;
  private mcpServers: string[] = [];
  private readonly roles = new Map<string, unknown>();
  /** The person's messages not read yet, in order, and the id OpenCode gave each once it is known (MIN-1406). */
  private readonly sent: { messageId: string; text: string; nativeId: string | null }[] = [];
  /** The user messages already matched to one sent: two may say the same thing. */
  private readonly matched = new Set<string>();
  private readonly texts = new Map<string, TextPart>();
  private readonly tools = new Map<string, ToolCall>();
  /** Part id of a tool call, by `sessionId` and provider call id, for approvals. */
  private readonly calls = new Map<string, string>();
  /** Task tool parts not yet linked to a sub-agent, in order, by session. */
  private readonly unlinkedTasks = new Map<string, string[]>();
  private readonly children = new Map<string, Child>();
  private readonly questions = new Map<string, OpenCodeAskedQuestion[]>();
  private turn: Turn | null = null;
  private readonly context = new ContextReadings();
  /** The model of the conversation's last step (`provider/model`): a turn on OpenCode's default does not name it. */
  private stepModel: string | null = null;
  /** Assistant messages that write a compaction's summary: kept out of the thread. */
  private readonly summaries = new Set<string>();
  /** The compaction under way in each session, by its part id (MIN-1205). */
  private readonly compactions = new Map<string, string>();
  private lastError: string | null = null;
  private out: CodeEventInput[] = [];
  /** The working folder as minddy names it, then as OpenCode resolved it (`/var` → `/private/var`). */
  private readonly roots: string[];

  constructor(cwd: string, private readonly now: () => number = Date.now) {
    this.roots = [];
    this.addRoot(cwd);
  }

  /** Another spelling of the working folder, from OpenCode's own session or message info. */
  addRoot(directory: unknown): void {
    const root = typeof directory === "string" ? directory.replace(/[\\/]+$/, "") : "";
    if (root && !this.roots.includes(root)) this.roots.push(root);
  }

  setRoot(sessionId: string): void {
    this.root = sessionId;
  }

  /** MCP server names (`GET /mcp`), to split `<server>_<tool>` tool names. */
  setMcpServers(names: readonly string[]): void {
    this.mcpServers = [...names].sort((a, b) => b.length - a.length);
  }

  get turnActive(): boolean {
    return this.turn !== null;
  }

  /** The questions of a pending `question.asked`, or null when unknown. */
  askedQuestions(requestId: string): OpenCodeAskedQuestion[] | null {
    return this.questions.get(requestId) ?? null;
  }

  startTurn(turnId: string, model: string | null, effort: string | null): CodeEventInput[] {
    this.context.clear();
    this.turn = { id: turnId, busy: false, aborting: false, usage: null, retries: new Set() };
    return [{ type: "turn_started", turnId, model, effort }];
  }

  /**
   * A message of the person is on its way. OpenCode 1 answers without naming
   * it, and takes no id but one that sorts after its own: its text finds it.
   */
  messageSent(messageId: string, text: string): void {
    this.sent.push({ messageId, text, nativeId: null });
  }

  /** An answer to a message: the model has read it, and those before it. */
  private onAnswerTo(nativeId: string | undefined): void {
    const index = nativeId ? this.sent.findIndex((message) => message.nativeId === nativeId) : -1;
    for (const { messageId } of this.sent.splice(0, index + 1)) this.out.push({ type: "message_read", messageId });
  }

  /** An interrupt was asked: sub-agents ending now were interrupted, not failed. */
  markAborting(): void {
    if (this.turn) this.turn.aborting = true;
  }

  /** The prompt could not be sent: the turn ends with the error. */
  failTurn(message: string): CodeEventInput[] {
    if (!this.turn) return [{ type: "error", message }];
    this.out.push({ type: "error", message });
    this.lastError = message;
    this.finish("error", message);
    return this.flush();
  }

  handle(raw: unknown): CodeEventInput[] {
    const event = asRecord(raw);
    const props = asRecord(event.properties);
    switch (event.type) {
      case "session.created":
      case "session.updated":
        this.onSession(asRecord(props.info));
        break;
      case "session.status": {
        const status = asString(asRecord(props.status).type);
        if (status === "retry") this.onRetry(asString(props.sessionID), asRecord(props.status));
        if (props.sessionID !== this.root || !this.turn) break;
        if (status === "busy") this.turn.busy = true;
        else if (status === "idle" && this.turn.busy) this.finish("done");
        break;
      }
      case "session.idle":
        if (props.sessionID === this.root && this.turn?.busy) this.finish("done");
        break;
      case "session.error":
        this.onError(asString(props.sessionID), asRecord(props.error));
        break;
      case "session.compacted":
        this.endCompaction(asString(props.sessionID), "finished");
        break;
      case "message.updated": {
        const info = asRecord(props.info);
        if (typeof info.id === "string") this.roles.set(info.id, info.role);
        if (typeof info.id === "string" && (info.summary === true || info.mode === "compaction")) {
          this.summaries.add(info.id);
        }
        if (info.sessionID === this.root) {
          this.addRoot(asRecord(info.path).cwd);
          // Its `id` is the message's own: only its model fields are read.
          const { model } = openCodeModelOf({ providerID: info.providerID, modelID: info.modelID });
          if (info.role === "assistant" && model) this.stepModel = model;
          if (info.role === "assistant") this.onAnswerTo(asString(info.parentID));
        }
        break;
      }
      case "message.part.updated":
        this.onPart(asRecord(props.part));
        break;
      case "message.part.delta":
        this.onDelta(props);
        break;
      case "permission.asked":
        this.onPermission(props);
        break;
      case "question.asked":
        this.onQuestion(props);
        break;
      case "todo.updated":
        // The agent's task list, whole each time; a sub-agent's stays its own.
        if (props.sessionID === this.root) {
          this.out.push({ type: "todos", mode: "replace", todos: codeTodoList(props.todos, "content") });
        }
        break;
    }
    return this.flush();
  }

  private flush(): CodeEventInput[] {
    const events = this.out;
    this.out = [];
    return this.context.stamp(events);
  }

  private inFamily(sessionId: unknown): sessionId is string {
    return typeof sessionId === "string" && (sessionId === this.root || this.children.has(sessionId));
  }

  /** Queues an event of a session: a sub-agent's events carry its id in `parent`. */
  private emit(sessionId: string, event: CodeEventInput): void {
    if (sessionId === this.root) {
      this.out.push(event);
      return;
    }
    this.ensureSubagent(sessionId);
    this.out.push({ ...event, parent: sessionId });
  }

  private ensureSubagent(childId: string): void {
    const child = this.children.get(childId);
    if (!child || child.started) return;
    child.started = true;
    if (!child.toolId) {
      child.toolId = this.unlinkedTasks.get(child.parent)?.shift();
    } else {
      const pending = this.unlinkedTasks.get(child.parent);
      if (pending?.includes(child.toolId)) pending.splice(pending.indexOf(child.toolId), 1);
    }
    this.emit(child.parent, {
      type: "subagent_started",
      subagentId: childId,
      ...(child.toolId ? { toolId: child.toolId } : {}),
      description: short(child.description || child.title || child.agent || "Sub-agent"),
      agentType: child.agent ? short(child.agent) : null,
      ...(child.prompt ? { prompt: child.prompt.slice(0, TEXT_MAX_CHARS) } : {}),
      ...(child.model ? { model: child.model.slice(0, 200) } : {}),
      ...(child.effort ? { effort: child.effort.slice(0, 200) } : {}),
    });
  }

  private onSession(info: Json): void {
    const id = asString(info.id);
    const parent = asString(info.parentID);
    if (id && id === this.root) {
      this.addRoot(info.directory);
      this.onTitle(info.title);
    }
    if (!id || !parent || id === this.root || !this.inFamily(parent)) return;
    const child = this.children.get(id);
    if (child) {
      child.title ??= asString(info.title);
      child.agent ??= asString(info.agent);
      const known = child.effort;
      Object.assign(child, openCodeModelOf(info.model));
      // OpenCode names the variant once the sub-agent's session is under way.
      if (child.started && child.effort && child.effort !== known) {
        this.emit(id, { type: "turn_started", turnId: id, model: child.model ?? null, effort: child.effort });
      }
      return;
    }
    this.children.set(id, { parent, title: asString(info.title), agent: asString(info.agent),
      ...openCodeModelOf(info.model), started: false, finished: false });
  }

  /** OpenCode names the conversation after its first message: that name becomes the session's title. */
  private onTitle(value: unknown): void {
    const title = openCodeTitle(value);
    if (!title || title === this.title) return;
    this.title = title;
    this.out.push({ type: "title", title });
  }

  private onError(sessionId: string | undefined, error: Json): void {
    const name = asString(error.name) ?? "Error";
    const raw = asString(asRecord(error.data).message) ?? asString(error.message) ?? name;
    // Some errors arrive twice, the second time with a stack trace.
    const message = raw.split("\n").filter((line) => !/^\s+at /.test(line)).join("\n").trim().slice(0, 20_000) || name;
    const aborted = name === "MessageAbortedError";
    const child = sessionId ? this.children.get(sessionId) : undefined;
    if (child) {
      if (child.started && !child.finished) {
        child.finished = true;
        this.emit(child.parent, { type: "subagent_finished", subagentId: sessionId!,
          status: aborted || this.turn?.aborting ? "interrupted" : "error", ...(aborted ? {} : { summary: message }) });
      }
      return;
    }
    if (sessionId && sessionId !== this.root) return;
    if (aborted) {
      if (this.turn) this.finish("interrupted");
      return;
    }
    if (!this.turn && this.lastError && (message.includes(this.lastError) || this.lastError.includes(message))) return;
    this.lastError = message;
    this.out.push({ type: "error", message, code: short(name) });
    if (this.turn) this.finish("error", message);
  }

  private onPart(part: Json): void {
    const sessionId = part.sessionID;
    const id = asString(part.id);
    if (!id || !this.inFamily(sessionId)) return;
    // A compaction starts as a part of the user message OpenCode adds to ask for it.
    if (part.type === "compaction") {
      this.startCompaction(id, sessionId, part.auto === true ? "auto" : part.auto === false ? "manual" : undefined);
      return;
    }
    const messageId = asString(part.messageID) ?? "";
    if (part.type === "text" && sessionId === this.root && this.roles.get(messageId) === "user" && !this.matched.has(messageId)) {
      const sent = this.sent.find((message) => message.nativeId === null && message.text === part.text);
      if (sent) {
        sent.nativeId = messageId;
        this.matched.add(messageId);
      }
    }
    // The summary is what the CLI now knows, not something it said to the person.
    if (this.roles.get(messageId) === "user" || this.summaries.has(messageId)) return;
    switch (part.type) {
      case "text":
      case "reasoning":
        if (part.synthetic === true || part.ignored === true) return;
        this.onText(id, sessionId, part);
        break;
      case "tool":
        this.onTool(id, sessionId, part);
        break;
      case "step-finish":
        if (sessionId === this.root && this.turn) this.addUsage(part);
        break;
    }
  }

  private onText(id: string, sessionId: string, part: Json): void {
    const time = asRecord(part.time);
    let text = this.texts.get(id);
    if (!text) {
      text = { type: part.type as TextPart["type"], sessionId, text: "", done: false, streamed: false };
      this.texts.set(id, text);
    }
    if (typeof part.text === "string") text.text = part.text;
    text.start ??= count(time.start);
    if (count(time.end) !== undefined && !text.done) this.closeText(id, text, count(time.end));
  }

  private closeText(id: string, text: TextPart, end?: number): void {
    text.done = true;
    if (!text.text.trim() && !text.streamed) return;
    const body = text.text.slice(0, TEXT_MAX_CHARS);
    if (text.type === "text") {
      this.emit(text.sessionId, { type: "text", messageId: id, text: body });
    } else if (body.trim()) {
      const durationMs = end !== undefined && text.start !== undefined ? Math.max(0, end - text.start) : undefined;
      this.emit(text.sessionId, { type: "reasoning", messageId: id, text: body,
        ...(durationMs !== undefined ? { durationMs } : {}) });
    }
  }

  private startCompaction(id: string, sessionId: string, trigger: "auto" | "manual" | undefined): void {
    if (this.compactions.has(sessionId)) return;
    this.compactions.set(sessionId, id);
    this.emit(sessionId, { type: "compaction", compactionId: id, state: "started", ...(trigger ? { trigger } : {}) });
  }

  private endCompaction(sessionId: string | undefined, state: "finished" | "failed"): void {
    const id = sessionId ? this.compactions.get(sessionId) : undefined;
    if (!sessionId || !id || !this.inFamily(sessionId)) return;
    this.compactions.delete(sessionId);
    this.emit(sessionId, { type: "compaction", compactionId: id, state });
  }

  private onDelta(props: Json): void {
    const id = asString(props.partID);
    const text = id ? this.texts.get(id) : undefined;
    const delta = asString(props.delta);
    if (!id || !text || text.done || props.field !== "text" || !delta) return;
    text.text += delta;
    if (text.type !== "text") return;
    text.streamed = true;
    this.emit(text.sessionId, { type: "text_delta", messageId: id, delta });
  }

  private onTool(id: string, sessionId: string, part: Json): void {
    const name = asString(part.tool) || "tool";
    // The question tool shows as the question itself (`question.asked`), the task list's as the pinned list.
    if (name === "question" || name === "todowrite" || name === "todoread") return;
    const state = asRecord(part.state);
    const input = asRecord(state.input);
    const metadata = asRecord(state.metadata);
    const status = state.status;
    let call = this.tools.get(id);
    if (!call) {
      call = { sessionId, started: false, finished: false };
      this.tools.set(id, call);
      if (typeof part.callID === "string") this.calls.set(`${sessionId}\n${part.callID}`, id);
      if (name === "task") this.unlinkedTasks.set(sessionId, [...(this.unlinkedTasks.get(sessionId) ?? []), id]);
    }

    let childId: string | undefined;
    if (name === "task") {
      childId = asString(metadata.sessionId);
      if (childId && childId !== this.root) {
        const child = this.children.get(childId) ?? { parent: sessionId, started: false, finished: false };
        this.children.set(childId, child);
        if (!child.started) child.toolId = id;
        child.description ??= asString(input.description);
        child.prompt ??= asString(input.prompt);
        if (!child.model) Object.assign(child, openCodeModelOf(metadata.model));
        child.agent = asString(input.subagent_type) ?? child.agent;
      }
    }

    if (status === "pending" || (status !== "running" && status !== "completed" && status !== "error")) return;
    if (!call.started) {
      call.started = true;
      this.emit(sessionId, { type: "tool_started", toolId: id, name: short(name), tool: this.describeTool(name, input) });
    }
    if (childId) this.ensureSubagent(childId);
    if (status === "running" || call.finished) return;

    call.finished = true;
    const completed = status === "completed";
    const exit = metadata.exit;
    const output = (completed ? asString(state.output) : asString(state.error)) ?? "";
    const truncated = output.length > TOOL_OUTPUT_MAX_CHARS;
    // `read` on an image returns it as a file part with a data URL.
    const read = asString(input.filePath);
    const foundImages: CodeFoundImage[] = [];
    for (const part of Array.isArray(state.attachments) ? state.attachments.map(asRecord) : []) {
      const dataUrl = part.type === "file" ? asImageDataUrl(part.url) : null;
      if (!dataUrl) continue;
      const name = read && foundImages.length === 0 ? this.relative(read)
        : asString(part.filename) ?? imageNameOf(asString(part.mime) ?? "", foundImages.length);
      foundImages.push({ name: name.slice(0, 500), dataUrl });
    }
    this.emit(sessionId, {
      type: "tool_finished",
      toolId: id,
      ok: completed && (typeof exit !== "number" || exit === 0),
      output: output.slice(0, TOOL_OUTPUT_MAX_CHARS),
      ...(truncated ? { truncated } : {}),
      ...cutTestReport(asString(input.command), output, truncated),
      ...(foundImages.length ? { foundImages } : {}),
    });
    if (completed && EDIT_TOOLS.has(name)) this.fileChanges(sessionId, input, metadata);

    const child = childId ? this.children.get(childId) : undefined;
    if (childId && child && !child.finished) {
      child.finished = true;
      const result = /<task_result>\n?([\s\S]*?)\n?<\/task_result>/.exec(output)?.[1] ?? output;
      this.emit(sessionId, {
        type: "subagent_finished",
        subagentId: childId,
        status: completed ? "done" : this.turn?.aborting ? "interrupted" : "error",
        ...(result.trim() ? { summary: result.trim().slice(0, TEXT_MAX_CHARS) } : {}),
      });
    }
  }

  private fileChanges(sessionId: string, input: Json, metadata: Json): void {
    const changes: Array<Omit<Extract<CodeEventInput, { type: "file_changed" }>, "type">> = [];
    const files = Array.isArray(metadata.files) ? metadata.files.map(asRecord) : [];
    for (const file of files) {
      const path = asString(file.movePath) ?? asString(file.filePath) ?? asString(file.relativePath);
      if (!path) continue;
      const kind = file.type;
      changes.push({
        path: this.relative(path),
        change: kind === "add" ? "added" : kind === "delete" ? "deleted" : kind === "move" ? "renamed" : "modified",
        ...lineCounts(file),
      });
    }
    if (!files.length) {
      const diff = asRecord(metadata.filediff);
      const path = asString(diff.file) ?? asString(metadata.filepath) ?? asString(input.filePath);
      if (path) {
        changes.push({ path: this.relative(path), change: metadata.exists === false ? "added" : "modified",
          ...lineCounts(diff) });
      }
    }
    for (const change of changes) this.emit(sessionId, { type: "file_changed", ...change });
  }

  /**
   * OpenCode waits before it calls the model again. A short wait is its own
   * business; a long one (a used up quota can take an hour) would leave the
   * turn running without a word, so its reason is said once.
   */
  private onRetry(sessionId: string | undefined, status: Json): void {
    const message = asString(status.message)?.trim();
    const wait = typeof status.next === "number" ? status.next - this.now() : 0;
    if (!this.turn || !message || wait < RETRY_SAID_MS || this.turn.retries.has(message) || !this.inFamily(sessionId)) return;
    this.turn.retries.add(message);
    this.emit(sessionId, { type: "error", code: "retrying", message: message.slice(0, 20_000) });
  }

  private onPermission(props: Json): void {
    const sessionId = props.sessionID;
    const requestId = asString(props.id);
    if (!requestId || !this.inFamily(sessionId)) return;
    const metadata = asRecord(props.metadata);
    const callId = asString(asRecord(props.tool).callID);
    const toolId = callId ? this.calls.get(`${sessionId}\n${callId}`) : undefined;
    const filepath = asString(metadata.filepath);
    const patterns = Array.isArray(props.patterns) ? props.patterns.filter((p) => typeof p === "string") : [];
    const permission = asString(props.permission) ?? "tool";
    const mcp = this.mcpName(permission);
    const summary = asString(metadata.command) ?? (filepath ? this.relative(filepath) : patterns.join(", "));
    this.emit(sessionId, {
      type: "approval",
      requestId,
      ...(toolId ? { toolId } : {}),
      tool: short(mcp ? `${mcp.server}: ${mcp.tool}` : permission),
      ...approvalSummary(summary),
    });
  }

  private onQuestion(props: Json): void {
    const sessionId = props.sessionID;
    const requestId = asString(props.id);
    if (!requestId || !this.inFamily(sessionId) || !Array.isArray(props.questions)) return;
    const asked: OpenCodeAskedQuestion[] = [];
    const questions: Extract<CodeEventInput, { type: "question" }>["questions"] = [];
    for (const item of props.questions.map(asRecord)) {
      const question = asString(item.question)?.trim();
      if (!question) continue;
      const options = (Array.isArray(item.options) ? item.options.map(asRecord) : [])
        .map((option) => ({ label: asString(option.label)?.trim() ?? "", description: asString(option.description) ?? "" }))
        .filter((option) => option.label)
        .slice(0, 20);
      asked.push({ question, labels: options.map((option) => option.label), multiple: item.multiple === true });
      questions.push({
        question: question.slice(0, 4_000),
        header: (asString(item.header) ?? "").slice(0, 200),
        multiSelect: item.multiple === true,
        options: options.map((option) => ({ label: option.label.slice(0, 500),
          description: short(option.description), recommended: false })),
      });
    }
    if (!questions.length) return;
    this.questions.set(requestId, asked);
    this.emit(sessionId, { type: "question", requestId, questions: questions.slice(0, 4) });
  }

  private addUsage(part: Json): void {
    const tokens = asRecord(part.tokens);
    const cache = asRecord(tokens.cache);
    const usage = this.turn!.usage ??= { inputTokens: 0, outputTokens: 0, costUsd: 0 };
    usage.inputTokens += (count(tokens.input) ?? 0) + (count(cache.read) ?? 0) + (count(cache.write) ?? 0);
    usage.outputTokens += (count(tokens.output) ?? 0) + (count(tokens.reasoning) ?? 0);
    usage.costUsd += typeof part.cost === "number" && part.cost > 0 ? part.cost : 0;
    this.context.set({ usedTokens: stepContext(tokens), ...(this.stepModel ? { model: this.stepModel.slice(0, 200) } : {}) });
  }

  private finish(reason: "done" | "interrupted" | "error", error?: string): void {
    const turn = this.turn;
    if (!turn) return;
    this.turn = null;
    for (const [id, text] of this.texts) {
      if (!text.done && this.inFamily(text.sessionId)) this.closeText(id, text);
    }
    // A compaction OpenCode never reported done did not finish.
    for (const sessionId of this.compactions.keys()) this.endCompaction(sessionId, "failed");
    if (reason !== "done") {
      for (const [id, child] of this.children) {
        if (!child.started || child.finished) continue;
        child.finished = true;
        this.emit(child.parent, { type: "subagent_finished", subagentId: id,
          status: reason === "interrupted" || turn.aborting ? "interrupted" : "error" });
      }
    }
    this.out.push({
      type: "turn_finished",
      turnId: turn.id,
      reason,
      ...(turn.usage ? { usage: turn.usage } : {}),
      ...(this.context.latest ? { context: this.context.latest } : {}),
      ...(error ? { error } : {}),
    });
  }

  /** A path relative to the working folder when it is inside it. */
  private relative(path: string): string {
    for (const root of this.roots) {
      if (path === root) return ".";
      if (path.startsWith(`${root}/`) || path.startsWith(`${root}\\`)) return short(path.slice(root.length + 1));
    }
    return short(path);
  }

  private describeTool(name: string, input: Json): CodeTool {
    const path = (value: unknown) => this.relative(asString(value) ?? "");
    switch (name) {
      case "bash": {
        const workdir = asString(input.workdir);
        const cwd = workdir ? this.relative(workdir) : ".";
        return { kind: "command", command: (asString(input.command) ?? "").slice(0, 20_000),
          ...(cwd !== "." ? { cwd } : {}) };
      }
      case "read":
        return { kind: "read", path: path(input.filePath) };
      case "edit":
      case "write":
      case "multiedit":
        return { kind: "edit", path: path(input.filePath) };
      case "apply_patch":
      case "patch": {
        const file = /\*\*\* (?:Add|Update|Delete) File: (.+)/.exec(asString(input.patchText) ?? "")?.[1];
        return { kind: "edit", path: path(file?.trim()) };
      }
      case "grep":
      case "glob":
        return { kind: "search", query: short(asString(input.pattern) ?? ""),
          ...(typeof input.path === "string" ? { path: path(input.path) } : {}) };
      case "list":
        return { kind: "search", query: typeof input.path === "string" ? path(input.path) : "." };
      case "codesearch":
        return { kind: "search", query: short(asString(input.query) ?? "") };
      case "webfetch":
        return { kind: "web", url: short(asString(input.url) ?? "") };
      case "websearch":
        return { kind: "web", query: short(asString(input.query) ?? "") };
    }
    const mcp = this.mcpName(name);
    return mcp ? { kind: "mcp", ...mcp, arguments: input } : { kind: "other", input };
  }

  /** OpenCode names an MCP tool `<server>_<tool>`, both sanitized. */
  private mcpName(name: string): { server: string; tool: string } | null {
    for (const server of this.mcpServers) {
      const prefix = `${server.replace(/[^a-zA-Z0-9_-]/g, "_")}_`;
      if (name.startsWith(prefix) && name.length > prefix.length) {
        return { server: server.slice(0, 200), tool: name.slice(prefix.length, prefix.length + 200) };
      }
    }
    return null;
  }
}

function lineCounts(source: Json): { additions?: number; deletions?: number } {
  const additions = count(source.additions);
  const deletions = count(source.deletions);
  return { ...(additions !== undefined ? { additions } : {}), ...(deletions !== undefined ? { deletions } : {}) };
}

/** What one step read and wrote: the context the step left, cache included. */
export function stepContext(tokens: Json): number {
  const cache = asRecord(tokens.cache);
  return [tokens.input, tokens.output, tokens.reasoning, cache.read, cache.write]
    .reduce<number>((sum, value) => sum + (count(value) ?? 0), 0);
}

/** A model's window as OpenCode's model lists give it (`limit.context`). */
export function contextWindowOf(model: Json): { contextWindow?: number } {
  const window = asRecord(model.limit).context;
  return typeof window === "number" && window > 0 ? { contextWindow: Math.round(window) } : {};
}

/** A session's model as minddy names it, with its variant: "default" is the model's own, not a level. */
export function openCodeModelOf(value: unknown): { model?: string; effort?: string } {
  const model = asRecord(value);
  const provider = asString(model.providerID);
  const id = asString(model.id) ?? asString(model.modelID);
  const variant = asString(model.variant);
  return {
    ...(provider && id ? { model: `${provider}/${id}` } : {}),
    ...(variant && variant !== "default" ? { effort: variant } : {}),
  };
}

/** The `providerID/modelID` minddy stores, split on the first slash (model ids may contain one). */
export function splitOpenCodeModel(model: string | null): { providerID: string; modelID: string } | null {
  const slash = model ? model.indexOf("/") : -1;
  if (!model || slash <= 0 || slash === model.length - 1) return null;
  return { providerID: model.slice(0, slash), modelID: model.slice(slash + 1) };
}

/**
 * Capabilities from `GET /config/providers`: every provider and model the
 * person's OpenCode declares. The response also holds provider API keys; only
 * ids, names and variant names are read from it.
 */
/**
 * The "/" commands: OpenCode's `/compact`, then what its lists hold (its
 * `init` and `review`, the person's commands, skills and MCP prompts). A
 * list is a bare array (OpenCode 1) or under `data` (OpenCode 2).
 */
export function opencodeCommands(...bodies: unknown[]): CodeAgentCommand[] {
  const listed = bodies.flatMap((body) => {
    const items = Array.isArray(body) ? body : asRecord(body).data;
    return Array.isArray(items) ? items.map(asRecord) : [];
  });
  return codeCommandList([codeCommand("compact", ""),
    // A skill of OpenCode 2 is typed by its id (`report`), its name being a label (`Report`).
    ...listed.map((item) => codeCommand(asString(item.id) ?? item.name, item.description))]);
}

export function opencodeCapabilities(providersBody: unknown, configModel?: string | null,
  commandsBody?: unknown): CodeAgentCapabilities {
  const body = asRecord(providersBody);
  const models: CodeAgentModel[] = [];
  for (const provider of Array.isArray(body.providers) ? body.providers.map(asRecord) : []) {
    const providerId = asString(provider.id);
    if (!providerId) continue;
    const group = { id: providerId, label: asString(provider.name) || providerId };
    for (const [key, value] of Object.entries(asRecord(provider.models))) {
      const model = asRecord(value);
      const modelId = asString(model.id) || key;
      const efforts = Object.entries(asRecord(model.variants))
        .filter(([, variant]) => asRecord(variant).disabled !== true)
        .map(([name]) => name);
      models.push({ id: `${providerId}/${modelId}`, label: asString(model.name) || modelId, efforts,
        ...contextWindowOf(model), provider: group });
    }
  }
  const ids = new Set(models.map((model) => model.id));
  return {
    models,
    // OpenCode picks its own default from recent use when the config names
    // none, and the API does not say which: no guess, the CLI decides.
    defaultModel: configModel && ids.has(configModel) ? configModel : null,
    interrupt: true,
    resume: true,
    questions: true,
    approvals: true,
    subagents: true,
    workflows: false,
    steer: true,
    commands: opencodeCommands(commandsBody),
  };
}
