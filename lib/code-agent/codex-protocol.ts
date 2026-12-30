import { MCP_SERVER_NAME } from "@/lib/mcp-agents";
import type { CodeAgentCapabilities } from "./capabilities";
import {
  CodexTranslator, codexCapabilities, codexFastTier, codexPresetParams, codexSkills, isCodexPermissionPreset, MCP_ELICITATION, obj, str,
  type CodexPermissionPreset, type CodexSkill,
} from "./codex-parser";
import { codeCommandOf } from "./commands";
import type { CodeAnswer } from "./desktop";
import type { CodeEventInput } from "./events";
import { CODE_INLINE_IMAGE_MIMES, type CodeCliFile } from "./images";
import { codexMcpConfig, codexMcpName, mcpUnavailable, type CodeMcpServer } from "./mcp-server";

/**
 * The client side of `codex app-server` (MIN-1132): JSON-RPC 2.0 over JSON
 * lines, without the `jsonrpc` field. It numbers its requests, answers the
 * CLI's own requests (approvals, questions), starts each turn with the model
 * and effort chosen for it, and hands every notification to the translator.
 *
 * Transport-agnostic: the desktop writes the lines to the process and feeds
 * its stdout back through `receive`. It never calls `account/login/*`. The
 * person's Codex configuration applies until they pick a permission preset,
 * whose approval policy and sandbox go with each `turn/start` from then on.
 */

type Json = Record<string, unknown>;

const REQUEST_TIMEOUT_MS = 60_000;
/** How long Codex gets to end a turn it was asked to interrupt. */
const TURN_END_TIMEOUT_MS = 10_000;
const CODEX_FULL_ACCESS = "full-access" satisfies CodexPermissionPreset;
/** The thread setting that gives the agent Codex's plan tool. */
const CODEX_PLAN_TOOL = "tools.update_plan.enabled";

export interface CodexClientOptions {
  /** The folder the CLI works in. */
  cwd: string;
  /** Writes one line to the app-server's stdin. */
  write(line: string): unknown;
  emit(event: CodeEventInput): void;
  /** minddy's version, sent as the client's. */
  clientVersion: string;
  timeoutMs?: number;
  /** Ends the process, when the thread is not what minddy asked for. */
  stop?(): unknown;
}

export interface CodexOpenOptions {
  resumeId: string | null;
  /** The thread to copy when there is none to resume (adapter.ts). */
  forkId?: string | null;
  model: string | null;
  mcp?: CodeMcpServer | null;
  /** Joins Codex's developer instructions (agent-context.ts). */
  instructions?: string | null;
  /** No MCP server but `mcp` may start (adapter.ts). */
  mcpAlone?: boolean;
  /** The folders taken as trusted (adapter.ts), which `codexTrustArgs` gave the process: their hooks run without a review. */
  trustFolders?: readonly string[];
}

/**
 * Arguments that make Codex trust folders for this process alone, writing
 * nothing in the person's settings. Said to the process rather than to the
 * thread, so `config/read` lists the MCP servers the folder brings, which
 * `mcpAlone` turns off by name.
 */
export function codexTrustArgs(folders: readonly string[]): string[] {
  if (!folders.length) return [];
  // A JSON string is a valid TOML basic string.
  return ["-c", `projects={${folders.map((folder) => `${JSON.stringify(folder)}={trust_level="trusted"}`).join(",")}}`];
}

/** A request from the CLI waiting for the person. */
interface PendingRequest {
  id: unknown;
  method: string;
  params: Json;
}

export const CODEX_NOT_SIGNED_IN = "Codex is not signed in. Run `codex login` in a terminal, then send your message again.";

export class CodexClient {
  readonly translator: CodexTranslator;
  private nextId = 1;
  private readonly calls = new Map<number, {
    resolve(result: Json): void;
    reject(error: Error): void;
    timer: ReturnType<typeof setTimeout>;
  }>();
  private readonly requests = new Map<string, PendingRequest>();
  private signedIn = false;
  private listed: Promise<unknown[]> | null = null;
  /** Fast mode as last asked, and whether the thread's turns run in the "Fast" tier. */
  private fast = false;
  private fastApplied = false;
  private stopped = false;
  /** What each message added to the running turn says, until the model gets it (MIN-1406). */
  private readonly steered = new Map<string, Json[]>();
  /** The turn being left for the messages that wait (`backgroundCalls`): a message sent meanwhile comes after. */
  private handingOver: Promise<boolean> | null = null;
  /** Resolves once Codex ended the turn being left. */
  private turnEnded: (() => void) | null = null;
  /** The messages that went to the model with another one, whose id Codex reports. */
  private readWith: { id: string; others: string[] } | null = null;
  /** The person stopped the turn meanwhile. */
  private stopAsked = false;
  /** Full access was picked, which Codex itself only takes with the next turn. */
  private fullAccess = false;
  /** minddy's own MCP server was added to the thread, so its failure is worth saying, once. */
  private givesMinddy = false;
  /** The name minddy's server has in this thread. */
  private minddyName: string = MCP_SERVER_NAME;
  /** No other MCP server may start, and the one that did all the same. */
  private alone = false;
  private intruder: string | null = null;
  private readonly options: CodexClientOptions;

  constructor(options: CodexClientOptions) {
    this.options = options;
    this.translator = new CodexTranslator(options.cwd);
  }

  /** One line of the app-server's stdout. */
  receive(line: string): void {
    let message: Json;
    try {
      message = obj(JSON.parse(line));
    } catch {
      return;
    }
    const { id, method } = message;
    if (typeof method !== "string") {
      const call = typeof id === "number" ? this.calls.get(id) : undefined;
      if (!call) return;
      this.calls.delete(id as number);
      clearTimeout(call.timer);
      if (message.error !== undefined) call.reject(new Error(str(obj(message.error).message) ?? "Codex request failed"));
      else call.resolve(obj(message.result));
      return;
    }
    if (id !== undefined && id !== null) {
      this.serverRequest(id, method, obj(message.params));
      return;
    }
    if (method === "serverRequest/resolved") {
      const resolved = obj(message.params).requestId;
      for (const [key, request] of this.requests) if (request.id === resolved) this.requests.delete(key);
    }
    if (method === "mcpServer/startupStatus/updated") {
      const { name, status, error } = obj(message.params);
      if (this.alone && name !== this.minddyName) this.refuseServer(str(name) ?? "unknown");
      if (this.givesMinddy && name === this.minddyName && status === "failed") {
        this.givesMinddy = false;
        this.options.emit(mcpUnavailable("codex", str(error)));
      }
    }
    this.emitAll(this.translator.notification(method, message.params));
    if (method === "turn/completed" && !this.translator.activeTurnId) this.turnEnded?.();
  }

  async initialize(): Promise<void> {
    await this.request("initialize", {
      clientInfo: { name: "minddy", title: "minddy", version: this.options.clientVersion },
      capabilities: { experimentalApi: true },
    });
    this.notify("initialized");
  }

  /** The account's rate limits, as Codex's own `/status` shows them. */
  rateLimits(): Promise<unknown> {
    return this.request("account/rateLimits/read", {});
  }

  async capabilities(): Promise<CodeAgentCapabilities> {
    return codexCapabilities(await this.models(), await this.skills());
  }

  /** The models Codex lists, read once per process. */
  private models(): Promise<unknown[]> {
    this.listed ??= (async () => {
      const models: unknown[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < 10; page++) {
        const result = await this.request("model/list", { includeHidden: false, ...(cursor ? { cursor } : {}) });
        if (Array.isArray(result.data)) models.push(...result.data);
        cursor = str(result.nextCursor);
        if (!cursor) break;
      }
      return models;
    })();
    this.listed.catch(() => {
      this.listed = null;
    });
    return this.listed;
  }

  /** The "Fast" service tier of the model a turn runs on (its own, else Codex's default); null without one. */
  private async fastTier(model: string | null): Promise<string | null> {
    const models = (await this.models().catch(() => [])).map(obj);
    const used = models.find((candidate) => model ? str(candidate.id) === model : candidate.isDefault === true);
    return used ? codexFastTier(used) : null;
  }

  /** The fast mode a session starts in; it goes with its first turn. */
  startFast(fast: boolean): void {
    this.fast = fast;
  }

  /** The skills Codex finds for the folder; none when it does not answer. */
  private async skills(): Promise<CodexSkill[]> {
    return this.request("skills/list", { cwds: [this.options.cwd] }).then(codexSkills, () => []);
  }

  /**
   * `/compact` and `/review` typed at the start of a message: Codex runs
   * them through their own requests, each in a turn of its own. Returns
   * false for any other text.
   */
  private async runCommand(threadId: string, text: string, messageId?: string): Promise<boolean> {
    const command = codeCommandOf(text);
    if (command?.name !== "compact" && command?.name !== "review") return false;
    try {
      if (command.name === "compact") await this.request("thread/compact/start", { threadId });
      else {
        // Its words, when there are some, say what to review; otherwise the uncommitted changes.
        const target = command.args ? { type: "custom", instructions: command.args } : { type: "uncommittedChanges" };
        await this.request("review/start", { threadId, target });
      }
    } catch (error) {
      if (!this.stopped) this.options.emit({ type: "error", message: messageOf(error) });
      this.messagesFailed(messageId);
    }
    return true;
  }

  /**
   * Opens the conversation: resumes the CLI's thread, copies another one
   * (`forkId`), or starts a new one when there is none or it can no longer be
   * resumed.
   */
  async open({ resumeId, forkId = null, model, mcp = null, instructions = null, mcpAlone = false, trustFolders = [] }: CodexOpenOptions): Promise<void> {
    const { cwd } = this.options;
    const own = mcp || mcpAlone ? await this.ownSettings(mcpAlone) : {};
    const servers = Object.keys(obj(own.mcp_servers));
    this.givesMinddy = mcp !== null;
    this.minddyName = codexMcpName(servers);
    this.translator.minddyServer = this.minddyName;
    this.alone = mcpAlone;
    // Codex forgets it between processes: a resumed thread needs it again.
    // `update_plan` is off by default: it gives the agent its task list (todos.ts).
    const config = {
      ...codexMcpConfig(mcp, servers, mcpAlone),
      // Codex also holds each hook back until someone reviews it in a terminal.
      ...(trustFolders.length ? { bypass_hook_trust: true } : {}),
      [CODEX_PLAN_TOOL]: true,
    };
    const options = { cwd, ...(model ? { model } : {}), config,
      ...(instructions ? { developerInstructions: instructions } : {}) };
    let result: Json | null = null;
    if (resumeId) {
      try {
        result = await this.request("thread/resume", { threadId: resumeId, excludeTurns: true, ...options });
      } catch (error) {
        this.options.emit({ type: "error", code: "resume_failed", message: messageOf(error) });
      }
    }
    // Codex would otherwise go on by itself with the goal the copied thread was given.
    if (!resumeId && forkId) {
      result = await this.request("thread/fork", { threadId: forkId, excludeTurns: true, deferGoalContinuation: true, ...options });
    }
    result ??= await this.request("thread/start", options);
    const events = this.translator.threadOpened(result);
    if (!events.length) throw new Error("Codex opened no thread");
    if (this.intruder) throw new Error(intruderMessage(this.intruder));
    this.emitAll(events);
  }

  /**
   * The person's Codex settings, with those of a folder Codex trusts. Their
   * servers cannot be kept out without it: with `required`, a
   * failed read refuses the start.
   */
  private async ownSettings(required: boolean): Promise<Json> {
    try {
      const { config } = await this.request("config/read", { includeLayers: false, cwd: this.options.cwd });
      if (!config || typeof config !== "object") throw new Error("Codex did not return its settings");
      return obj(config);
    } catch (error) {
      if (required || this.stopped) throw error;
      return {};
    }
  }

  /** Another MCP server started in a thread that must have none: the session ends. */
  private refuseServer(name: string): void {
    if (this.intruder) return;
    this.intruder = name;
    // While the thread opens, `open` refuses it.
    if (!this.translator.threadId) return;
    this.options.emit({ type: "error", message: intruderMessage(name) });
    this.options.stop?.();
  }

  /**
   * Starts a turn, or adds the message to the running one (`turn/steer`),
   * which keeps its model. A signed-out CLI gets an error instead: its turn
   * would fail after a minute of retries.
   */
  async send(text: string, turn: { model: string | null; effort: string | null; permissionMode?: string | null; fast?: boolean },
    files: readonly CodeCliFile[] = [], messageId?: string): Promise<void> {
    await this.handingOver?.catch(() => {});
    const threadId = this.translator.threadId;
    if (isCodexPermissionPreset(turn.permissionMode)) this.fullAccess = turn.permissionMode === CODEX_FULL_ACCESS;
    if (threadId && !this.translator.activeTurnId && await this.runCommand(threadId, text, messageId)) return;
    // `/name` of a skill hands Codex the skill itself, as its own `$name` does.
    const command = codeCommandOf(text);
    const skill = command ? (await this.skills()).find((candidate) => candidate.name === command.name) : undefined;
    // An image is read from its file; any other file by the path `text` lists.
    const input = [
      ...(skill ? [{ type: "skill", name: skill.name, path: skill.path }] : []),
      { type: "text", text, text_elements: [] },
      ...files.filter((file) => CODE_INLINE_IMAGE_MIMES.has(file.mime)).map((file) => ({ type: "localImage", path: file.path })),
    ];
    if (!threadId) throw new Error("Codex has no open thread");
    // A note from a side chat has no id: it needs one all the same, to be sent again if the turn is left before it is read.
    const id = messageId ?? `note-${this.nextId}`;
    const running = this.translator.activeTurnId;
    if (running) {
      // Before the answer: the model may get it first.
      this.steered.set(id, input);
      const steered = await this.request("turn/steer", {
        threadId, expectedTurnId: running, input, clientUserMessageId: id,
      }).then(() => true, () => false);
      // The turn ended meanwhile: the message starts the next one.
      if (steered) return;
      this.steered.delete(id);
    }
    try {
      if (!this.signedIn) {
        const account = await this.request("account/read", { refreshToken: false });
        if (account.account == null && account.requiresOpenaiAuth === true) {
          this.options.emit({ type: "error", code: "not_signed_in", message: CODEX_NOT_SIGNED_IN });
          this.messagesFailed(messageId);
          return;
        }
        this.signedIn = true;
      }
      // A preset is sent only to change the thread's: one the person's own settings already make stays theirs.
      const preset = isCodexPermissionPreset(turn.permissionMode) && turn.permissionMode !== this.translator.permissionMode
        ? turn.permissionMode : null;
      // The tier holds for the turns after it: it is sent only to change. Off, it goes back to Codex's usual one.
      this.fast = turn.fast ?? this.fast;
      const tier = this.fast ? await this.fastTier(turn.model) : null;
      const fast = tier !== null;
      // `turn/started` may come before the answer: it reports what was asked.
      this.translator.turnRequested(turn.model, turn.effort, preset);
      const result = await this.request("turn/start", {
        threadId,
        input,
        clientUserMessageId: id,
        ...(turn.model ? { model: turn.model } : {}),
        ...(turn.effort ? { effort: turn.effort } : {}),
        ...(fast !== this.fastApplied ? { serviceTier: tier } : {}),
        ...(preset ? codexPresetParams(preset) : {}),
      });
      this.fastApplied = fast;
      this.translator.turnAccepted(str(obj(result.turn).id));
    } catch (error) {
      if (!this.stopped) this.options.emit({ type: "error", message: messageOf(error) });
      this.messagesFailed(messageId);
    }
  }

  /** Codex did not take these messages. A note from a side chat has no id, and nothing to show. */
  private messagesFailed(...messageIds: Array<string | undefined>): void {
    for (const messageId of messageIds) if (messageId) this.options.emit({ type: "message_failed", messageId });
  }

  get permissionMode(): string | null {
    return this.fullAccess ? CODEX_FULL_ACCESS : this.translator.permissionMode;
  }

  /** Full access holds for the running turn, whose requests are all allowed; a stricter mode cannot, if it never asks. */
  setPermissionMode(mode: string): true | "next_turn" {
    this.fullAccess = mode === CODEX_FULL_ACCESS && this.translator.activeTurnId !== null;
    return this.fullAccess || "next_turn";
  }

  /** Stops the running turn, then the shell commands it left running: interrupting alone does not stop them. */
  async interrupt(): Promise<void> {
    const { threadId, activeTurnId } = this.translator;
    if (!threadId) return;
    this.translator.stoppingCommands();
    this.stopAsked = true;
    if (activeTurnId) await this.request("turn/interrupt", { threadId, turnId: activeTurnId }).catch(() => {});
    await this.request("thread/backgroundTerminals/clean", { threadId }).catch(() => {});
  }

  /** Ends the command a call left in the background. False when it no longer runs. */
  async stopCommand(toolId: string): Promise<boolean> {
    const command = this.translator.backgroundCommand(toolId);
    if (!command) return false;
    this.translator.stoppingCommands(toolId);
    const { terminated } = await this.request("thread/backgroundTerminals/terminate", { ...command });
    return terminated !== false;
  }

  /**
   * Leaves the running commands behind so that the model reads the messages
   * added to the turn (MIN-1406). Codex has no request for it: a message
   * waits until the model's own wait for the command ends, minutes later. This
   * does what Codex's terminal does: it interrupts the turn without cleaning
   * its terminals, which run on, and starts one with those messages. Codex
   * tells the model that the commands still run.
   *
   * Only while commands are all the turn waits for: an interrupt would cut
   * short a tool call or an answer being written.
   */
  backgroundCalls(): Promise<boolean> {
    const { threadId, activeTurnId } = this.translator;
    if (!threadId || !activeTurnId || this.handingOver || this.requests.size > 0 ||
      this.steered.size === 0 || !this.translator.waitsOnCommands) return Promise.resolve(false);
    this.stopAsked = false;
    const handing = this.handOver(threadId, activeTurnId).finally(() => {
      this.handingOver = null;
    });
    this.handingOver = handing;
    return handing;
  }

  private async handOver(threadId: string, turnId: string): Promise<boolean> {
    this.emitAll(this.translator.handOver());
    // Codex answers before it reports the end of the turn.
    const ended = new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), this.options.timeoutMs ?? TURN_END_TIMEOUT_MS);
      this.turnEnded = () => {
        clearTimeout(timer);
        resolve(true);
      };
    });
    await this.request("turn/interrupt", { threadId, turnId }).catch(() => {});
    if (!(await ended)) this.translator.handOverFailed();
    this.turnEnded = null;
    // It may also have ended by itself just before: its end was reported as it is.
    if (!this.translator.betweenTurns) return true;
    const waiting = [...this.steered];
    if (this.stopAsked || waiting.length === 0) {
      this.emitAll(this.translator.relayFailed(null));
      return true;
    }
    // Codex dropped them with the turn. They go as one message, under the id of the last.
    this.steered.clear();
    const last = waiting[waiting.length - 1][0];
    this.readWith = { id: last, others: waiting.slice(0, -1).map(([id]) => id) };
    try {
      const result = await this.request("turn/start", {
        threadId, input: waiting.flatMap(([, input]) => input), clientUserMessageId: last,
      });
      this.translator.turnAccepted(str(obj(result.turn).id));
    } catch (error) {
      if (!this.stopped) this.emitAll(this.translator.relayFailed(messageOf(error)));
      this.readWith = null;
      this.messagesFailed(...waiting.map(([id]) => id));
      return true;
    }
    // Stopped between the two turns: there was nothing to interrupt then.
    if (this.stopAsked) await this.interrupt();
    return true;
  }

  /** Deletes a saved thread for good. One Codex no longer has counts as deleted. */
  async deleteThread(threadId: string): Promise<void> {
    try {
      await this.request("thread/delete", { threadId });
    } catch (error) {
      // Codex has no code of its own for a missing thread.
      if (!/^no rollout found\b/i.test(messageOf(error))) throw error;
    }
  }

  /** Hands the person's answer back to the CLI request it belongs to. */
  respond(requestId: string, answer: CodeAnswer): void {
    const request = this.requests.get(requestId);
    if (!request) return;
    this.requests.delete(requestId);
    this.write({ id: request.id, result: codexReply(request, answer) });
  }

  /** The process ended, `byChoice` when minddy stopped it: pending calls fail and a running turn ends. */
  closed(byChoice = false): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const call of this.calls.values()) {
      clearTimeout(call.timer);
      call.reject(new Error("Codex stopped"));
    }
    this.calls.clear();
    this.requests.clear();
    this.turnEnded?.();
    this.emitAll(this.translator.ended(byChoice ? null : "Codex stopped before the turn finished."));
  }

  private serverRequest(id: unknown, method: string, params: Json): void {
    // The CLI numbers its requests from 0 in each process; the item or turn id
    // keeps a request id unique across a resumed session's processes.
    const requestId = `${str(params.itemId) ?? str(params.turnId) ?? "request"}:${String(id)}`.slice(0, 200);
    let events: CodeEventInput[];
    switch (method) {
      case "item/commandExecution/requestApproval":
      case "item/fileChange/requestApproval":
      case "item/permissions/requestApproval":
        events = this.translator.approval(requestId, method, params);
        break;
      case MCP_ELICITATION:
        // Codex asks this way before a tool that writes. A form or a link
        // from the server itself has no place in the chat: it is declined.
        if (obj(params._meta).codex_approval_kind !== "mcp_tool_call") {
          this.write({ id, result: codexReply({ method, params }, { kind: "approval", decision: "deny" }) });
          return;
        }
        events = this.translator.approval(requestId, method, params);
        break;
      case "item/tool/requestUserInput":
        events = this.translator.question(requestId, params);
        if (!events.length) {
          this.write({ id, result: { answers: {} } });
          return;
        }
        break;
      default:
        // Anything else (dynamic tools, token refresh) is
        // refused rather than left waiting.
        this.write({ id, error: { code: -32601, message: `minddy does not handle ${method}` } });
        return;
    }
    this.requests.set(requestId, { id, method, params });
    this.emitAll(events);
  }

  private request(method: string, params: Json): Promise<Json> {
    if (this.stopped) return Promise.reject(new Error("Codex stopped"));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.calls.delete(id);
        reject(new Error(`Codex did not answer ${method}`));
      }, this.options.timeoutMs ?? REQUEST_TIMEOUT_MS);
      this.calls.set(id, { resolve, reject, timer });
      this.write({ method, id, params });
    });
  }

  private notify(method: string): void {
    this.write({ method });
  }

  private write(message: Json): void {
    this.options.write(JSON.stringify(message));
  }

  private emitAll(events: CodeEventInput[]): void {
    for (const event of events) {
      if (event.type === "message_read") {
        this.steered.delete(event.messageId);
        if (event.messageId === this.readWith?.id) {
          for (const messageId of this.readWith.others) this.options.emit({ type: "message_read", messageId });
          this.readWith = null;
        }
      }
      this.options.emit(event);
      if (event.type === "turn_finished" && !event.parent) {
        const unread = [...this.steered.keys()];
        this.steered.clear();
        // Codex drops them with a turn the person stops.
        if (event.reason === "interrupted") this.messagesFailed(...unread);
      }
    }
  }
}

/** The result a CLI request expects for the person's answer. */
export function codexReply(request: { method: string; params: Json }, answer: CodeAnswer): Json {
  const allow = answer.kind === "approval" && answer.decision === "allow";
  switch (request.method) {
    case "item/tool/requestUserInput": {
      const answers: Json = {};
      if (answer.kind === "question") {
        for (const question of Array.isArray(request.params.questions) ? request.params.questions.map(obj) : []) {
          const id = str(question.id);
          const given = answer.answers.find((entry) => entry.question === (str(question.question) ?? str(question.header)));
          if (id && given) answers[id] = { answers: [given.answer] };
        }
      }
      return { answers };
    }
    case MCP_ELICITATION:
      return { action: allow ? "accept" : "decline", content: allow ? {} : null, _meta: null };
    case "item/permissions/requestApproval": {
      const requested = obj(request.params.permissions);
      const permissions: Json = {};
      if (allow) {
        // Only what the card showed (`CodexTranslator.approval`).
        if (obj(requested.network).enabled === true) permissions.network = { enabled: true };
        if (requested.fileSystem) permissions.fileSystem = requested.fileSystem;
      }
      return { permissions, scope: "turn" };
    }
    default:
      // `decline` refuses the command and the turn goes on, even when the
      // prompt lists only `accept` and `cancel` (`cancel` also stops the turn).
      return { decision: allow ? "accept" : "decline" };
  }
}

function intruderMessage(name: string): string {
  return `Codex started the computer's own MCP server "${name.slice(0, 200)}", which this conversation may not use.`;
}

function messageOf(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 20_000);
}
