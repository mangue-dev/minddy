import { approvalSummary } from "./approval-summary";
import type { CodeAgentCapabilities, CodeAgentModel, CodeAgentPermissionMode } from "./capabilities";
import { ContextReadings } from "./context-reading";
import type { CodeEventInput, CodeTool } from "./events";
import { asImageDataUrl, fileNameOf, imageNameOf, type CodeFoundImage } from "./images";
import {
  asRecord, asString, contextWindowOf, count, EDIT_TOOLS, openCodeModelOf, openCodeTitle, opencodeCommands, RETRY_SAID_MS, short, stepContext,
  TEXT_MAX_CHARS, TOOL_OUTPUT_MAX_CHARS,
} from "./opencode-parser";
import { cutTestReport } from "./test-runs";
import { codeTodoList } from "./todos";

/**
 * Translates the events of OpenCode 2's server (`GET /api/event`, the "v2
 * API" OpenCode 2.6 serves) into the code agent's event format (MIN-1132).
 * OpenCode 1 has its own translator in `./opencode-parser`. Pure and
 * stateful: it remembers the session, its sub-agent sessions and the open
 * texts and tool calls. The recorded protocol is in
 * `lib/code-agent/fixtures/opencode-v2/`.
 *
 * The v2 stream is flat: a text or a reasoning trace is an ordinal of an
 * assistant message (`msg_…`), a tool call carries the provider's call id,
 * and a turn ends with `session.execution.succeeded|failed|interrupted` on the
 * root session. A sub-agent runs in the background: the root's execution
 * ends while it works, and OpenCode starts it again with the sub-agent's
 * reply, so the turn stays open until the root ends with no sub-agent left.
 * The agent can give a finished sub-agent more work (the `subagent` tool with
 * its `sessionID`): the same session runs again, and is at work again.
 *
 * Only type imports from `./events`: the desktop shell bundles this file.
 */

type Json = Record<string, unknown>;

/** A field of a form OpenCode opened, kept to turn the person's answers back into its values. */
export interface OpenCodeV2FormField {
  key: string;
  question: string;
  multiple: boolean;
  options: Array<{ label: string; value: string }>;
}

interface OpenText {
  type: "text" | "reasoning";
  sessionId: string;
  messageId: string;
  text: string;
  start?: number;
  streamed: boolean;
}

/** The minddy tool whose arguments the conversation draws as a card (components/workflows/result-of-call.ts). */
const RESULT_TOOL = "minddy_publish_result";

interface ToolCall {
  sessionId: string;
  name: string;
  input: Json;
  started: boolean;
  finished: boolean;
  /** The assistant message the call belongs to, to report its changed files once. */
  step: string | null;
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
  lastText?: string;
  started: boolean;
  finished: boolean;
}

interface Turn {
  id: string;
  aborting: boolean;
  usage: { inputTokens: number; outputTokens: number; costUsd: number } | null;
  /** Reasons already given for a long wait. */
  retries: Set<string>;
}

export class OpenCodeV2Translator {
  private root: string | null = null;
  /** The conversation's title last reported, so an unchanged one is not sent again. */
  private title: string | null = null;
  private permissionMode: string | null = null;
  private mcpServers: string[] = [];
  private readonly texts = new Map<string, OpenText>();
  private readonly tools = new Map<string, ToolCall>();
  /** Sub-agent tool calls not yet linked to their session, in order, by session. */
  private readonly unlinkedTasks = new Map<string, string[]>();
  private readonly children = new Map<string, Child>();
  /** The background commands still running, by the id of their shell. */
  private readonly shells = new Map<string, { toolId: string; sessionId: string }>();
  /** The person's messages waiting in OpenCode's inbox, by the id it gave each (MIN-1406). */
  private readonly inbox = new Map<string, string>();
  /** What left the inbox before the answer that names it came: the stream and the call race. */
  private readonly delivered = new Set<string>();
  private readonly forms = new Map<string, OpenCodeV2FormField[]>();
  /** The session that asked each permission or question: a sub-agent's own, for its requests. */
  private readonly askers = new Map<string, string>();
  /** Files already reported for an assistant message, by its id. */
  private readonly reported = new Map<string, Set<string>>();
  private turn: Turn | null = null;
  private readonly context = new ContextReadings();
  /** The model of the conversation's last step (`provider/model`): a turn on OpenCode's default does not name it. */
  private stepModel: string | null = null;
  /** The compaction under way in each session (MIN-1205). */
  private readonly compactions = new Map<string, string>();
  private lastError: string | null = null;
  private out: CodeEventInput[] = [];
  /** The working folder as minddy names it, then as OpenCode resolved it (`/var` → `/private/var`). */
  private readonly roots: string[] = [];

  constructor(cwd: string, private readonly options: { now?: () => number; newId?: () => string } = {}) {
    this.addRoot(cwd);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  /** Another spelling of the working folder, from OpenCode's own session info. */
  addRoot(directory: unknown): void {
    const root = typeof directory === "string" ? directory.replace(/[\\/]+$/, "") : "";
    if (root && !this.roots.includes(root)) this.roots.push(root);
  }

  setRoot(sessionId: string): void {
    this.root = sessionId;
  }

  /** MCP server names (`GET /api/mcp`), to split `<server>_<tool>` names when code mode is off. */
  setMcpServers(names: readonly string[]): void {
    this.mcpServers = [...names].sort((a, b) => b.length - a.length);
  }

  get turnActive(): boolean {
    return this.turn !== null;
  }

  /** The session's permission mode, which each `turn_started` from now on carries. */
  setPermissionMode(mode: string | null): void {
    this.permissionMode = mode;
  }

  get currentPermissionMode(): string | null {
    return this.permissionMode;
  }

  /** Every sub-agent session seen, finished or not. */
  subagents(): string[] {
    return [...this.children.keys()];
  }

  /** Sub-agent sessions still at work, to stop them with the turn. */
  runningSubagents(): string[] {
    return [...this.children.entries()].flatMap(([id, child]) => (child.finished ? [] : [id]));
  }

  /** The fields of an open form, or null when unknown. */
  formFields(formId: string): OpenCodeV2FormField[] | null {
    return this.forms.get(formId) ?? null;
  }

  /** The session to answer a request in; null when unknown. */
  askerOf(requestId: string): string | null {
    return this.askers.get(requestId) ?? null;
  }

  startTurn(turnId: string, model: string | null, effort: string | null): CodeEventInput[] {
    this.context.clear();
    this.delivered.clear();
    this.turn = { id: turnId, aborting: false, usage: null, retries: new Set() };
    const permissionMode = this.permissionMode;
    return [{ type: "turn_started", turnId, model, effort, ...(permissionMode ? { permissionMode } : {}) }];
  }

  /** OpenCode took a message of the person, under an id of its own. */
  messageTaken(inboxId: string, messageId: string): CodeEventInput[] {
    if (this.delivered.delete(inboxId)) return [{ type: "message_read", messageId }];
    this.inbox.set(inboxId, messageId);
    return [];
  }

  /** `session.inbox.delivered`: the model gets it with its next call. */
  private onInboxDelivered(inboxId: string | undefined): void {
    if (!inboxId) return;
    const messageId = this.inbox.get(inboxId);
    this.inbox.delete(inboxId);
    if (messageId) this.out.push({ type: "message_read", messageId });
    else this.delivered.add(inboxId);
  }

  /** An interrupt was asked: sub-agents ending now were interrupted, not failed. */
  markAborting(): void {
    if (this.turn) this.turn.aborting = true;
  }

  /** The turn ends without OpenCode saying so: an interrupt found nothing running. */
  endTurn(reason: "interrupted" | "done"): CodeEventInput[] {
    this.finish(reason);
    return this.flush();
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
    const data = asRecord(event.data);
    const at = count(event.created);
    switch (event.type) {
      case "session.created":
        this.onSession(data);
        break;
      case "session.renamed":
        if (data.sessionID === this.root) this.onTitle(data.title);
        break;
      case "session.inbox.delivered":
        if (data.sessionID === this.root) this.onInboxDelivered(asString(data.inboxID));
        break;
      case "session.execution.started":
        this.onExecutionStarted(asString(data.sessionID));
        break;
      case "session.execution.succeeded":
        this.onExecutionEnded(asString(data.sessionID), "done");
        break;
      case "session.execution.interrupted":
        this.onExecutionEnded(asString(data.sessionID), "interrupted");
        break;
      case "session.execution.failed":
        this.onExecutionFailed(asString(data.sessionID), asRecord(data.error));
        break;
      case "session.text.started":
      case "session.reasoning.started":
        this.openText(data, event.type === "session.text.started" ? "text" : "reasoning", at);
        break;
      case "session.text.delta":
      case "session.reasoning.delta":
        this.onDelta(data, event.type === "session.text.delta" ? "text" : "reasoning");
        break;
      case "session.text.ended":
      case "session.reasoning.ended":
        this.closeText(data, event.type === "session.text.ended" ? "text" : "reasoning", at);
        break;
      case "session.tool.input.started":
        this.toolCall(data, asString(data.name));
        break;
      case "session.tool.called":
        this.onToolCalled(data);
        break;
      case "session.tool.progress":
        this.onToolProgress(data);
        break;
      case "session.tool.success":
      case "session.tool.failed":
        this.onToolEnded(data, event.type === "session.tool.success");
        break;
      case "shell.exited":
        this.shellEnded(data.id, data.status === "killed" ? "interrupted" : data.status === "exited" && !data.exit ? "done" : "error");
        break;
      case "shell.deleted":
        // Its exit comes first, unless it was removed while it ran.
        this.shellEnded(data.id, "interrupted");
        break;
      case "session.step.ended":
      case "session.step.failed":
        this.onStepEnded(data);
        break;
      case "session.step.started":
        if (data.sessionID === this.root) this.stepModel = openCodeModelOf(data.model).model ?? this.stepModel;
        break;
      case "session.retry.scheduled":
        this.onRetry(data);
        break;
      case "session.compaction.started":
        this.onCompaction(data, "started", asString(event.id));
        break;
      case "session.compaction.ended":
        this.onCompaction(data, "finished");
        break;
      case "session.compaction.failed":
        this.onCompaction(data, "failed");
        break;
      case "permission.asked":
        this.onPermission(data);
        break;
      case "form.created":
        this.onForm(asRecord(data.form));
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
    const pending = this.unlinkedTasks.get(child.parent);
    if (!child.toolId) child.toolId = pending?.shift();
    else if (pending?.includes(child.toolId)) pending.splice(pending.indexOf(child.toolId), 1);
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
    const id = asString(info.sessionID);
    const parent = asString(info.parentID);
    if (id && id === this.root) {
      this.addRoot(asRecord(info.location).directory);
      this.onTitle(info.title);
    }
    if (!id || !parent || id === this.root || !this.inFamily(parent)) return;
    if (this.children.has(id)) return;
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

  private onExecutionStarted(sessionId: string | undefined): void {
    if (sessionId !== this.root) {
      const child = sessionId ? this.children.get(sessionId) : undefined;
      if (!sessionId || !child) return;
      if (child.finished) {
        // Given more work: it holds the turn open and stops with it, like the first time (MIN-1320).
        child.finished = false;
        child.started = false;
        child.lastText = undefined;
      }
      this.ensureSubagent(sessionId);
      return;
    }
    // The root wakes up on a sub-agent's result, inside the same turn.
    if (this.turn) return;
    // A run nobody started from here, such as a result arriving after an interrupt.
    const newId = this.options.newId ?? (() => globalThis.crypto.randomUUID());
    this.out.push(...this.startTurn(newId(), null, null));
  }

  private onExecutionEnded(sessionId: string | undefined, reason: "done" | "interrupted"): void {
    const child = sessionId ? this.children.get(sessionId) : undefined;
    if (child) {
      this.finishChild(sessionId!, child, reason === "done" ? "done" : "interrupted");
      return;
    }
    if (sessionId !== this.root || !this.turn) return;
    if (reason === "interrupted") {
      this.finish("interrupted");
      return;
    }
    // A sub-agent still at work wakes the root up again when it is done.
    if (!this.runningChildren()) this.finish("done");
  }

  private onExecutionFailed(sessionId: string | undefined, error: Json): void {
    const message = errorMessage(error);
    const child = sessionId ? this.children.get(sessionId) : undefined;
    if (child) {
      this.finishChild(sessionId!, child, "error", message);
      return;
    }
    if (sessionId !== this.root) return;
    if (!this.turn && this.lastError && (message.includes(this.lastError) || this.lastError.includes(message))) return;
    this.lastError = message;
    this.out.push({ type: "error", message, code: short(asString(error.type) ?? "error") });
    if (this.turn) this.finish("error", message);
  }

  private runningChildren(): boolean {
    for (const child of this.children.values()) if (!child.finished) return true;
    return false;
  }

  /**
   * OpenCode summarizes the session's history (`session.compaction.*`). The
   * summary it streams is what the agent now knows, not a message: only the
   * line shows. Its token counts are the summary call's, not the context's.
   */
  private onCompaction(data: Json, state: "started" | "finished" | "failed", eventId?: string): void {
    const sessionId = asString(data.sessionID);
    if (!this.inFamily(sessionId)) return;
    const trigger = data.reason === "auto" || data.reason === "manual" ? data.reason : undefined;
    let id = this.compactions.get(sessionId);
    if (state === "started") {
      if (id) return;
      id = asString(data.inputID) ?? eventId ?? `compaction:${sessionId}`;
      this.compactions.set(sessionId, id);
    } else {
      if (!id) return;
      this.compactions.delete(sessionId);
    }
    this.emit(sessionId, { type: "compaction", compactionId: id, state, ...(trigger ? { trigger } : {}) });
  }

  private finishChild(id: string, child: Child, status: "done" | "interrupted" | "error", error?: string): void {
    if (child.finished) return;
    child.finished = true;
    if (child.started) {
      const summary = status === "done" ? child.lastText?.trim() : error;
      this.emit(child.parent, {
        type: "subagent_finished",
        subagentId: id,
        status: status === "error" && this.turn?.aborting ? "interrupted" : status,
        ...(summary ? { summary: summary.slice(0, TEXT_MAX_CHARS) } : {}),
      });
    }
    // The root wakes up on this result (OpenCode sends it the sub-agent's reply): the turn goes on there.
  }

  private textKey(data: Json, type: OpenText["type"]): string | null {
    const sessionId = asString(data.sessionID);
    const message = asString(data.assistantMessageID);
    const ordinal = count(data.ordinal);
    if (!sessionId || !message || ordinal === undefined) return null;
    return `${message}.${type === "text" ? "t" : "r"}${ordinal}`;
  }

  private openText(data: Json, type: OpenText["type"], at: number | undefined): OpenText | null {
    const sessionId = data.sessionID;
    const key = this.textKey(data, type);
    if (!key || !this.inFamily(sessionId)) return null;
    let text = this.texts.get(key);
    if (!text) {
      text = { type, sessionId, messageId: key, text: "", start: at, streamed: false };
      this.texts.set(key, text);
    }
    return text;
  }

  private onDelta(data: Json, type: OpenText["type"]): void {
    const delta = asString(data.delta);
    const text = delta ? this.openText(data, type, undefined) : null;
    if (!text || !delta) return;
    text.text += delta;
    if (type !== "text") return;
    text.streamed = true;
    this.emit(text.sessionId, { type: "text_delta", messageId: text.messageId, delta });
  }

  private closeText(data: Json, type: OpenText["type"], at: number | undefined): void {
    const text = this.openText(data, type, undefined);
    if (!text) return;
    if (typeof data.text === "string") text.text = data.text;
    this.texts.delete(text.messageId);
    this.emitText(text, at);
  }

  private emitText(text: OpenText, end?: number): void {
    if (!text.text.trim() && !text.streamed) return;
    const body = text.text.slice(0, TEXT_MAX_CHARS);
    if (text.type === "text") {
      this.emit(text.sessionId, { type: "text", messageId: text.messageId, text: body });
      const child = this.children.get(text.sessionId);
      if (child && body.trim()) child.lastText = body;
    } else if (body.trim()) {
      const durationMs = end !== undefined && text.start !== undefined ? Math.max(0, end - text.start) : undefined;
      this.emit(text.sessionId, { type: "reasoning", messageId: text.messageId, text: body,
        ...(durationMs !== undefined ? { durationMs } : {}) });
    }
  }

  private toolCall(data: Json, name?: string): ToolCall | null {
    const sessionId = data.sessionID;
    const id = asString(data.id);
    if (!id || !this.inFamily(sessionId)) return null;
    let call = this.tools.get(id);
    if (!call) {
      call = { sessionId, name: name || "tool", input: {}, started: false, finished: false,
        step: asString(data.assistantMessageID) ?? null };
      this.tools.set(id, call);
      if (call.name === "subagent") this.unlinkedTasks.set(sessionId, [...(this.unlinkedTasks.get(sessionId) ?? []), id]);
    } else if (name && call.name === "tool") {
      call.name = name;
    }
    return call;
  }

  private onToolCalled(data: Json): void {
    const call = this.toolCall(data);
    if (!call || call.started) return;
    call.input = asRecord(data.input);
    // The question tool shows as the question itself (`form.created`).
    if (call.name === "question") return;
    // The task list's tool, whole each time, shows as the pinned list; a sub-agent's stays its own.
    if (call.name === "todowrite") {
      if (call.sessionId === this.root) this.out.push({ type: "todos", mode: "replace", todos: codeTodoList(call.input.todos, "content") });
      return;
    }
    // More work for a finished sub-agent: what it is asked this time, before its session starts again.
    const again = call.name === "subagent" ? this.children.get(asString(call.input.sessionID) ?? "") : undefined;
    if (again?.finished) again.prompt = asString(call.input.prompt);
    call.started = true;
    const id = asString(data.id)!;
    this.emit(call.sessionId, { type: "tool_started", toolId: id, name: short(call.name), tool: this.describeTool(call.name, call.input) });
  }

  private onToolProgress(data: Json): void {
    const id = asString(data.id);
    const call = id ? this.tools.get(id) : undefined;
    const childId = asString(asRecord(data.metadata).sessionID);
    if (!id || !call || call.name !== "subagent" || !childId || childId === this.root) return;
    const child = this.children.get(childId) ?? { parent: call.sessionId, started: false, finished: false };
    this.children.set(childId, child);
    if (child.started) {
      // More work for a sub-agent already shown: it stays linked to the call that first started it.
      const pending = this.unlinkedTasks.get(call.sessionId);
      if (pending?.includes(id)) pending.splice(pending.indexOf(id), 1);
      // Its session starting says it works again, not this event, which could come late.
      if (child.finished) child.description = asString(call.input.description) ?? child.description;
      return;
    }
    child.toolId = id;
    child.description ??= asString(call.input.description);
    child.prompt ??= asString(call.input.prompt);
    child.agent ??= asString(call.input.agent);
    this.ensureSubagent(childId);
  }

  private onToolEnded(data: Json, ok: boolean): void {
    const id = asString(data.id);
    const call = id ? this.tools.get(id) : undefined;
    if (!id || !call || call.finished) return;
    call.finished = true;
    if (!call.started) return;
    const metadata = asRecord(data.metadata);
    const exit = metadata.exit;
    const content = toolText(data.content);
    const output = ok ? content : [asString(asRecord(data.error).message), content].filter(Boolean).join("\n\n");
    const truncated = output.length > TOOL_OUTPUT_MAX_CHARS;
    const foundImages = this.resultImages(data.content);
    this.emit(call.sessionId, {
      type: "tool_finished",
      toolId: id,
      ok: ok && (typeof exit !== "number" || exit === 0),
      output: output.slice(0, TOOL_OUTPUT_MAX_CHARS),
      ...(truncated ? { truncated } : {}),
      ...cutTestReport(asString(call.input.command), output, truncated),
      ...(foundImages.length ? { foundImages } : {}),
    });
    if (ok && call.name === "execute") this.publishedResults(id, call, metadata, output);
    if (ok && EDIT_TOOLS.has(call.name)) this.fileChanges(call, metadata);
    // A command in the background is answered at once, while its shell runs on.
    const shell = asString(metadata.shellID);
    if (ok && shell && metadata.status === "running") {
      this.shells.set(shell, { toolId: id, sessionId: call.sessionId });
      this.emit(call.sessionId, { type: "background_command", toolId: id, state: "running" });
    }
  }

  /**
   * The result card a code-mode script published (MIN-1284), as a call of its
   * own: the script holds its arguments as source, OpenCode reports their values.
   */
  private publishedResults(id: string, call: ToolCall, metadata: Json, output: string): void {
    const calls = Array.isArray(metadata.toolCalls) ? metadata.toolCalls.map(asRecord) : [];
    calls.forEach((made, index) => {
      const name = asString(made.tool) ?? "";
      const dot = name.indexOf(".");
      if (dot < 1 || name.slice(dot + 1) !== RESULT_TOOL || made.status !== "completed") return;
      const toolId = `${id}:${index}`;
      this.emit(call.sessionId, { type: "tool_started", toolId, name: short(name),
        tool: { kind: "mcp", server: name.slice(0, dot).slice(0, 200), tool: RESULT_TOOL, arguments: asRecord(made.input) } });
      this.emit(call.sessionId, { type: "tool_finished", toolId, ok: true, output: output.slice(0, TOOL_OUTPUT_MAX_CHARS) });
    });
  }

  /** The shell running the background command a call started, to stop it; null when it no longer runs. */
  backgroundShell(toolId: string): string | null {
    for (const [shell, command] of this.shells) if (command.toolId === toolId) return shell;
    return null;
  }

  /** The shells of every background command still running. */
  backgroundShells(): string[] {
    return [...this.shells.keys()];
  }

  private shellEnded(id: unknown, state: "done" | "error" | "interrupted"): void {
    const command = typeof id === "string" ? this.shells.get(id) : undefined;
    if (typeof id !== "string" || !command) return;
    this.shells.delete(id);
    this.emit(command.sessionId, { type: "background_command", toolId: command.toolId, state });
  }

  /** The images a result carries: `read` on an image file returns it as a `file` part with a data URL. */
  private resultImages(content: unknown): CodeFoundImage[] {
    if (!Array.isArray(content)) return [];
    const images: CodeFoundImage[] = [];
    for (const part of content.map(asRecord)) {
      const dataUrl = part.type === "file" ? asImageDataUrl(part.uri) : null;
      if (!dataUrl) continue;
      const name = asString(part.name);
      images.push({
        name: name ? this.relative(name).slice(0, 500) || fileNameOf(name)
          : imageNameOf(asString(part.mime) ?? "", images.length),
        dataUrl,
      });
    }
    return images;
  }

  /** Changed files an edit reports with their line counts; `write` reports none, the step's list covers it. */
  private fileChanges(call: ToolCall, metadata: Json): void {
    const files = Array.isArray(metadata.files) ? metadata.files.map(asRecord) : [];
    for (const file of files) {
      const path = asString(file.movePath) ?? asString(file.file) ?? asString(file.filePath);
      if (!path) continue;
      const status = asString(file.status) ?? asString(file.type);
      this.reportFile(call.sessionId, call.step, path,
        status === "added" || status === "add" ? "added"
          : status === "deleted" || status === "delete" ? "deleted"
          : status === "renamed" || status === "move" ? "renamed" : "modified",
        { additions: count(file.additions), deletions: count(file.deletions) });
    }
  }

  private reportFile(sessionId: string, step: string | null, path: string,
    change: "added" | "modified" | "deleted" | "renamed", lines: { additions?: number; deletions?: number } = {}): void {
    const relative = this.relative(path);
    if (step) {
      const done = this.reported.get(step) ?? new Set<string>();
      if (done.has(relative)) return;
      done.add(relative);
      this.reported.set(step, done);
    }
    this.emit(sessionId, {
      type: "file_changed",
      path: relative,
      change,
      ...(lines.additions !== undefined ? { additions: lines.additions } : {}),
      ...(lines.deletions !== undefined ? { deletions: lines.deletions } : {}),
    });
  }

  private onStepEnded(data: Json): void {
    const sessionId = data.sessionID;
    if (!this.inFamily(sessionId)) return;
    const step = asString(data.assistantMessageID) ?? null;
    // Files the step changed that no edit reported (a `write`, a shell command).
    for (const file of Array.isArray(data.files) ? data.files : []) {
      if (typeof file === "string" && file) this.reportFile(sessionId, step, file, "modified");
    }
    if (step) this.reported.delete(step);
    if (sessionId !== this.root || !this.turn || data.tokens === undefined) return;
    const tokens = asRecord(data.tokens);
    const cache = asRecord(tokens.cache);
    const usage = this.turn.usage ??= { inputTokens: 0, outputTokens: 0, costUsd: 0 };
    usage.inputTokens += (count(tokens.input) ?? 0) + (count(cache.read) ?? 0) + (count(cache.write) ?? 0);
    usage.outputTokens += (count(tokens.output) ?? 0) + (count(tokens.reasoning) ?? 0);
    usage.costUsd += typeof data.cost === "number" && data.cost > 0 ? data.cost : 0;
    this.context.set({ usedTokens: stepContext(tokens), ...(this.stepModel ? { model: this.stepModel.slice(0, 200) } : {}) });
  }

  /**
   * OpenCode waits before it calls the model again. A short wait is its own
   * business; a long one (a used up quota can take an hour) would leave the
   * turn running without a word, so its reason is said once.
   */
  private onRetry(data: Json): void {
    const sessionId = data.sessionID;
    const message = asString(asRecord(data.error).message)?.trim();
    const wait = typeof data.at === "number" ? data.at - this.now() : 0;
    if (!this.turn || !message || wait < RETRY_SAID_MS || this.turn.retries.has(message) || !this.inFamily(sessionId)) return;
    this.turn.retries.add(message);
    this.emit(sessionId, { type: "error", code: "retrying", message: message.slice(0, 20_000) });
  }

  private onPermission(data: Json): void {
    const sessionId = data.sessionID;
    const requestId = asString(data.id);
    if (!requestId || !this.inFamily(sessionId)) return;
    if (typeof sessionId === "string") this.askers.set(requestId, sessionId);
    const source = asRecord(data.source);
    const toolId = source.type === "tool" ? asString(source.id) : undefined;
    const known = toolId ? this.tools.get(toolId) : undefined;
    const action = asString(data.action) ?? known?.name ?? "tool";
    const mcp = this.mcpName(action);
    const resources = Array.isArray(data.resources) ? data.resources.filter((item) => typeof item === "string") : [];
    const metadata = asRecord(data.metadata);
    const summary = asString(metadata.command)
      ?? [asString(data.message), resources.map((resource) => this.relative(resource)).join(", ")].filter(Boolean).join("\n");
    this.emit(sessionId, {
      type: "approval",
      requestId,
      ...(known ? { toolId } : {}),
      tool: short(mcp ? `${mcp.server}: ${mcp.tool}` : action),
      ...approvalSummary(summary),
    });
  }

  private onForm(form: Json): void {
    const sessionId = form.sessionID;
    const formId = asString(form.id);
    if (!formId || !this.inFamily(sessionId) || !Array.isArray(form.fields)) return;
    const fields: OpenCodeV2FormField[] = [];
    const questions: Extract<CodeEventInput, { type: "question" }>["questions"] = [];
    for (const item of form.fields.map(asRecord)) {
      const key = asString(item.key);
      const type = asString(item.type);
      if (!key || item.hidden === true || (type !== "string" && type !== "multiselect")) continue;
      const title = asString(item.title)?.trim() ?? "";
      const question = asString(item.description)?.trim() || title;
      if (!question) continue;
      const options = (Array.isArray(item.options) ? item.options.map(asRecord) : [])
        .map((option) => ({ label: asString(option.label)?.trim() ?? "", value: asString(option.value) ?? "",
          description: asString(option.description) ?? "" }))
        .filter((option) => option.label && option.value)
        .slice(0, 20);
      const multiple = type === "multiselect";
      fields.push({ key, question, multiple, options: options.map(({ label, value }) => ({ label, value })) });
      questions.push({
        question: question.slice(0, 4_000),
        header: (question === title ? "" : title).slice(0, 200),
        multiSelect: multiple,
        // OpenCode repeats the label as its description when the model gave none.
        options: options.map((option) => ({ label: option.label.slice(0, 500),
          description: option.description === option.label ? "" : short(option.description), recommended: false })),
      });
    }
    if (!questions.length) return;
    this.forms.set(formId, fields);
    if (typeof sessionId === "string") this.askers.set(formId, sessionId);
    this.emit(sessionId, { type: "question", requestId: formId, questions: questions.slice(0, 4) });
  }

  private finish(reason: "done" | "interrupted" | "error", error?: string): void {
    const turn = this.turn;
    if (!turn) return;
    this.turn = null;
    for (const text of this.texts.values()) if (this.inFamily(text.sessionId)) this.emitText(text);
    this.texts.clear();
    // A compaction OpenCode never reported done did not finish.
    for (const [sessionId, id] of this.compactions) {
      if (this.inFamily(sessionId)) this.emit(sessionId, { type: "compaction", compactionId: id, state: "failed" });
    }
    this.compactions.clear();
    for (const [id, child] of this.children) {
      if (!child.started || child.finished) continue;
      child.finished = true;
      this.emit(child.parent, { type: "subagent_finished", subagentId: id,
        status: reason === "interrupted" || turn.aborting ? "interrupted" : reason === "error" ? "error" : "done" });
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
    const file = input.path ?? input.filePath;
    switch (name) {
      case "shell":
      case "bash": {
        const workdir = asString(input.workdir) ?? asString(input.cwd);
        const cwd = workdir ? this.relative(workdir) : ".";
        return { kind: "command", command: (asString(input.command) ?? "").slice(0, 20_000),
          ...(cwd !== "." ? { cwd } : {}) };
      }
      case "read":
        return { kind: "read", path: path(file) };
      case "edit":
      case "write":
      case "multiedit":
        return { kind: "edit", path: path(file) };
      case "apply_patch":
      case "patch": {
        const target = /\*\*\* (?:Add|Update|Delete) File: (.+)/.exec(asString(input.patchText) ?? asString(input.patch) ?? "")?.[1];
        return { kind: "edit", path: path(target?.trim() ?? file) };
      }
      case "grep":
      case "glob":
      case "find":
        return { kind: "search", query: short(asString(input.pattern) ?? asString(input.query) ?? ""),
          ...(typeof input.path === "string" ? { path: path(input.path) } : {}) };
      case "list":
      case "ls":
        return { kind: "search", query: typeof input.path === "string" ? path(input.path) : "." };
      case "webfetch":
        return { kind: "web", url: short(asString(input.url) ?? "") };
      case "websearch":
        return { kind: "web", query: short(asString(input.query) ?? "") };
      case "execute": {
        // Code mode: MCP tools are called from a script, `tools.<server>.<tool>(…)`.
        const calls = [...(asString(input.code) ?? "").matchAll(/\btools\.([\w-]+)\.([\w-]+)\s*\(/g)];
        if (calls.length === 1) return { kind: "mcp", server: calls[0][1].slice(0, 200), tool: calls[0][2].slice(0, 200), arguments: input };
        break;
      }
    }
    const mcp = this.mcpName(name);
    return mcp ? { kind: "mcp", ...mcp, arguments: input } : { kind: "other", input };
  }

  /** An MCP tool outside code mode: `<server>_<tool>` or `<server>.<tool>`, both sanitized. */
  private mcpName(name: string): { server: string; tool: string } | null {
    for (const server of this.mcpServers) {
      const base = server.replace(/[^a-zA-Z0-9_-]/g, "_");
      for (const prefix of [`${base}_`, `${server}.`]) {
        if (name.startsWith(prefix) && name.length > prefix.length) {
          return { server: server.slice(0, 200), tool: name.slice(prefix.length, prefix.length + 200) };
        }
      }
    }
    return null;
  }
}

function errorMessage(error: Json): string {
  const raw = asString(error.message) ?? asString(error.type) ?? "Error";
  return raw.split("\n").filter((line) => !/^\s+at /.test(line)).join("\n").trim().slice(0, 20_000) || "Error";
}

/** The text parts of a tool result, joined. */
function toolText(content: unknown): string {
  if (!Array.isArray(content)) return "";
  return content.map(asRecord).flatMap((part) => (part.type === "text" && typeof part.text === "string" ? [part.text] : []))
    .join("\n");
}

/**
 * Capabilities from `GET /api/provider`, `/api/model` and `/api/model/default`.
 * Models carry the headers and body OpenCode sends with them, which can hold
 * keys: only ids, names and variant ids are read.
 */
/**
 * The permission modes minddy offers on OpenCode 2: rules set on the session
 * (`PATCH /api/session/{id}`, `permissions`), over those of its agent and the
 * person's configuration. `auto` sets none, so those apply alone: OpenCode's
 * own defaults run routine actions and ask about the risky ones.
 */
export const OPENCODE_V2_PERMISSION_MODES = {
  ask: { kind: "ask", rules: [{ action: "*", resource: "*", effect: "ask" }] },
  auto: { kind: "auto", rules: [] },
  "full-access": { kind: "full_access", rules: [{ action: "*", resource: "*", effect: "allow" }] },
} as const satisfies Record<string, {
  kind: CodeAgentPermissionMode["kind"];
  rules: ReadonlyArray<{ action: string; resource: string; effect: "allow" | "ask" | "deny" }>;
}>;
export type OpenCodeV2PermissionMode = keyof typeof OPENCODE_V2_PERMISSION_MODES;

export function isOpenCodeV2PermissionMode(value: unknown): value is OpenCodeV2PermissionMode {
  return typeof value === "string" && Object.hasOwn(OPENCODE_V2_PERMISSION_MODES, value);
}

/** The mode a session's rules make; null for rules set elsewhere, which match none. */
export function opencodeV2PermissionModeOf(rules: unknown): OpenCodeV2PermissionMode | null {
  const list = Array.isArray(rules) ? rules.map(asRecord) : [];
  for (const [id, mode] of Object.entries(OPENCODE_V2_PERMISSION_MODES)) {
    if (mode.rules.length === list.length && mode.rules.every((rule, index) => rule.action === list[index].action &&
      rule.resource === list[index].resource && rule.effect === list[index].effect)) {
      return id as OpenCodeV2PermissionMode;
    }
  }
  return null;
}

export function opencodeV2Capabilities(providersBody: unknown, modelsBody: unknown, defaultBody?: unknown,
  commandBodies: readonly unknown[] = []): CodeAgentCapabilities {
  const labels = new Map<string, string>();
  for (const provider of listOf(providersBody)) {
    const id = asString(provider.id);
    if (id) labels.set(id, asString(provider.name) || id);
  }
  const models: CodeAgentModel[] = [];
  for (const model of listOf(modelsBody)) {
    const providerId = asString(model.providerID);
    const modelId = asString(model.id);
    if (!providerId || !modelId || model.enabled === false || (model.type !== undefined && model.type !== "chat")) continue;
    const efforts = (Array.isArray(model.variants) ? model.variants.map(asRecord) : [])
      .flatMap((variant) => (typeof variant.id === "string" ? [variant.id] : []));
    const defaultVariant = asString(asRecord(model.experimental).defaultVariant);
    models.push({
      id: `${providerId}/${modelId}`,
      label: asString(model.name) || modelId,
      efforts,
      ...(defaultVariant && efforts.includes(defaultVariant) ? { defaultEffort: defaultVariant } : {}),
      ...contextWindowOf(model),
      provider: { id: providerId, label: labels.get(providerId) ?? providerId },
    });
  }
  const fallback = asRecord(asRecord(defaultBody).data);
  const defaultModel = asString(fallback.providerID) && asString(fallback.id)
    ? `${asString(fallback.providerID)}/${asString(fallback.id)}` : null;
  const ids = new Set(models.map((model) => model.id));
  return {
    models,
    defaultModel: defaultModel && ids.has(defaultModel) ? defaultModel : null,
    permissionModes: Object.entries(OPENCODE_V2_PERMISSION_MODES).map(([id, mode]) => ({ id, kind: mode.kind })),
    livePermissionMode: true,
    // A new session has no rules of its own.
    defaultPermissionMode: "auto",
    interrupt: true,
    stopCommand: true,
    resume: true,
    questions: true,
    approvals: true,
    subagents: true,
    workflows: false,
    steer: true,
    commands: opencodeCommands(...commandBodies),
  };
}

function listOf(body: unknown): Json[] {
  const data = asRecord(body).data;
  return Array.isArray(data) ? data.map(asRecord) : [];
}
