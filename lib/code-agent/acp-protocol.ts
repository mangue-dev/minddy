import { MCP_SERVER_NAME } from "@/lib/mcp-agents";
import { acpCommands, acpForm, acpFormAnswer, AcpTranslator } from "./acp-parser";
import { ACP_FULL_ACCESS, acpModeChanges, acpModeHolds, acpModeNow, acpPermissionModes, type AcpProfile } from "./acp-profiles";
import { AcpSettings } from "./acp-settings";
import type { CodeAgentCapabilities } from "./capabilities";
import { obj, str } from "./codex-parser";
import { codeCommandOf, type CodeAgentCommand } from "./commands";
import type { CodeAnswer } from "./desktop";
import type { CodeEventInput } from "./events";
import { base64Of, isInlineImage, type CodeCliFile } from "./images";
import { mcpUnavailable, type CodeMcpServer } from "./mcp-server";

/**
 * The client side of the Agent Client Protocol, version 1 (MIN-1281): JSON-RPC
 * 2.0 over JSON lines, one session per process. It opens the session, starts
 * each turn with the settings chosen for it, answers what the agent asks and
 * hands its updates to the translator.
 *
 * Transport-agnostic: the engine writes the lines to the process and feeds its
 * stdout back through `receive`. minddy offers the agent neither its files nor
 * a terminal: an agent uses its own tools, in the folder it was started in,
 * under its own sandbox. It never signs a person in.
 */

type Json = Record<string, unknown>;

const PROTOCOL_VERSION = 1;
/**
 * minddy's server under a name of the session's own: next to a `minddy` the
 * person set up themselves, Copilot and Antigravity only listen to that one.
 */
const SESSION_SERVER = `${MCP_SERVER_NAME}_session`;
const REQUEST_TIMEOUT_MS = 60_000;
/** An agent may start its MCP servers before it answers. */
const OPEN_TIMEOUT_MS = 120_000;
/** Time a usage report gets to follow the end of the turn it belongs to. */
const LATE_USAGE_MS = 250;
/** Time the list of commands gets to follow the opening of a session. */
const COMMANDS_WAIT_MS = 2_000;
/** Time an agent gets to end a turn it was asked to cancel. */
const CANCEL_TIMEOUT_MS = 10_000;

/** How long an agent that works on its own stays silent, with nothing running, before its turn reads as over: most say nothing of its end. */
const OWN_TURN_QUIET_MS = 15_000;
/** What comes this soon after a turn was cut short belongs to it. */
const CUT_SETTLE_MS = 2_000;

/** The id of no session. */
const NO_SESSION = "00000000-0000-4000-8000-000000000000";

const AUTH_REQUIRED = -32000;
const METHOD_NOT_FOUND = -32601;

export class AcpError extends Error {
  readonly code: number | null;

  constructor(message: string, code: number | null) {
    super(message);
    this.code = code;
  }
}

export interface AcpClientOptions {
  profile: AcpProfile;
  /** The agent's name, for what minddy says of it. */
  label: string;
  /** The command that signs it in, when minddy knows one. */
  loginCommand: string | null;
  cwd: string;
  write(line: string): unknown;
  emit(event: CodeEventInput): void;
  clientVersion: string;
  timeoutMs?: number;
  cancelTimeoutMs?: number;
  ownTurnQuietMs?: number;
  /** Ends the process of an agent that does not stop its turn. */
  stop?(): unknown;
}

export interface AcpOpenOptions {
  /** Folders outside the working one that the agent may read: the files the person sends. */
  folders?: readonly string[];
  resumeId: string | null;
  forkId?: string | null;
  /** Copies that session where it is open, when it is: some agents lock it while they work in it. */
  copy?: ((sessionId: string) => Promise<string>) | null;
  mcp?: CodeMcpServer | null;
  instructions?: string | null;
}

interface TurnSettings {
  model: string | null;
  effort: string | null;
  permissionMode?: string | null;
}

/** A request from the agent waiting for the person. */
type PendingRequest = { id: unknown } & (
  | { kind: "approval"; options: Json[]; toolId: string | undefined }
  | { kind: "question"; fields: NonNullable<ReturnType<typeof acpForm>>["fields"]; schema: unknown });

export class AcpClient {
  readonly translator: AcpTranslator;
  private readonly settings = new AcpSettings();
  private readonly options: AcpClientOptions;
  private nextId = 1;
  private readonly calls = new Map<number, {
    resolve(result: Json): void;
    reject(error: Error): void;
    timer: ReturnType<typeof setTimeout> | null;
  }>();
  private readonly requests = new Map<string, PendingRequest>();
  private agent: Json = {};
  private agentVersion: string | null = null;
  private authMethods: string[] = [];
  private steersByRequest = false;
  private sessionId: string | null = null;
  private commands: CodeAgentCommand[] | null = null;
  private commandsKnown: (() => void) | null = null;
  /** `session/prompt` requests without an answer: the turn lasts until none is left. */
  private prompts = 0;
  /** Resolves when the running turn has ended. */
  private turnEnd: { done: Promise<void>; resolve(): void } | null = null;
  private cancelTimer: ReturnType<typeof setTimeout> | null = null;
  private cancelled = false;
  private stopped = false;
  /** The mode the person last picked, and whether minddy allows what the agent asks. */
  private picked: string | null = null;
  /** The last mode asked for, which one asked before it must not replace. */
  private wanted: string | null = null;
  /** The mode being switched to, until the agent has taken it. */
  private switching: string | null = null;
  /** Changes of settings, one at a time. */
  private changing: Promise<unknown> = Promise.resolve();
  /** Messages, one at a time: each starts a turn or joins the one before. */
  private sending: Promise<unknown> = Promise.resolve();
  /** The running turn is one the agent took by itself. */
  private ownTurn = false;
  private ownTurnTimer: ReturnType<typeof setTimeout> | null = null;
  /** A turn has run in this process: what comes before one repeats the past. */
  private worked = false;
  private cutAt = 0;
  private compactionId: string | null = null;
  /** Told with the first message of the run, by an agent whose system prompt takes nothing. */
  private preamble: string | null = null;
  private usageUpdated: (() => void) | null = null;

  constructor(options: AcpClientOptions) {
    this.options = options;
    this.translator = new AcpTranslator({ cwd: options.cwd, minddyServer: SESSION_SERVER, namesMessages: options.profile.namesMessages });
  }

  /** One line of the agent's stdout; one that is not a message is its own log. */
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
      if (call.timer) clearTimeout(call.timer);
      if (message.error !== undefined) {
        const { code, message: text, data } = obj(message.error);
        call.reject(new AcpError(errorText(str(text), data) ?? `${this.options.label} refused a request`, typeof code === "number" ? code : null));
      } else call.resolve(obj(message.result));
      return;
    }
    const params = obj(message.params);
    if (id !== undefined && id !== null) this.agentRequest(id, method, params);
    else if (method === "session/update" && (!this.sessionId || params.sessionId === this.sessionId)) this.updated(obj(params.update));
  }

  private updated(update: Json): void {
    switch (update.sessionUpdate) {
      case "available_commands_update":
        this.commands = acpCommands(update.availableCommands);
        this.commandsKnown?.();
        return;
      case "config_option_update":
        this.settings.replaced(update.configOptions);
        this.checkMode();
        return;
      case "current_mode_update":
        this.settings.modeChanged(update.currentModeId);
        this.checkMode();
        return;
      default:
        if (this.translator.startsWork(update)) this.startOwnTurn();
        this.emitAll(this.translator.update(update));
        if (update.sessionUpdate === "usage_update") this.usageUpdated?.();
        if (this.ownTurn) {
          if (update.sessionUpdate === "usage_update" && this.options.profile.usageEndsTurn) this.endOwnTurn();
          else this.watchOwnTurn();
        }
    }
  }

  /**
   * An agent goes on by itself once a command it left running has ended: a
   * turn like any other, that no request of minddy's holds open.
   */
  private startOwnTurn(): void {
    if (this.translator.turnId || !this.worked || this.stopped || Date.now() - this.cutAt < CUT_SETTLE_MS) return;
    this.startTurn();
    this.ownTurn = true;
    this.watchOwnTurn();
  }

  private watchOwnTurn(): void {
    if (this.ownTurnTimer) clearTimeout(this.ownTurnTimer);
    this.ownTurnTimer = this.ownTurn ? setTimeout(() => {
      // Stopped by the person: an agent that says nothing more is done, whatever it left open.
      if (!this.cancelled && (this.translator.working || this.requests.size > 0)) this.watchOwnTurn();
      else this.endOwnTurn();
    }, this.cancelled ? CUT_SETTLE_MS : this.options.ownTurnQuietMs ?? OWN_TURN_QUIET_MS) : null;
  }

  private endOwnTurn(): void {
    // A message that joined it has its own answer, which ends it.
    if (this.ownTurn && this.prompts === 0) this.endTurn(this.cancelled ? "interrupted" : "done");
  }

  /** The agent left the mode the person picked: that one is no longer in force. A mode of its own that minddy does not know leaves it. */
  private checkMode(): void {
    const mode = this.options.profile.modes.find(({ id }) => id === this.picked);
    if (mode && !acpModeHolds(mode, this.settings) && acpModeNow(this.options.profile, this.settings) !== null) this.picked = null;
  }

  async initialize(): Promise<void> {
    const result = await this.request("initialize", {
      protocolVersion: PROTOCOL_VERSION,
      clientInfo: { name: "minddy", title: "minddy", version: this.options.clientVersion },
      clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false, elicitation: { form: {} } },
    });
    if (result.protocolVersion !== PROTOCOL_VERSION) {
      throw new Error(`${this.options.label} speaks version ${String(result.protocolVersion)} of the Agent Client Protocol, and minddy version ${PROTOCOL_VERSION}.`);
    }
    this.agent = obj(result.agentCapabilities);
    this.agentVersion = str(obj(result.agentInfo).version)?.slice(0, 200) ?? null;
    this.authMethods = (Array.isArray(result.authMethods) ? result.authMethods.map(obj) : []).flatMap((method) => str(method.id) ?? []);
    this.steersByRequest = [result, this.agent].some((source) => obj(obj(source._meta).steering).supported === true);
  }

  private can(capability: string): boolean {
    const value = obj(this.agent.sessionCapabilities)[capability];
    return value !== undefined && value !== null && value !== false;
  }

  /**
   * Opens the conversation: continues the agent's session, copies another one
   * (`forkId`), or starts a new one when there is none or it can no longer be
   * continued.
   */
  async open({ resumeId, forkId = null, copy = null, mcp = null, instructions = null, folders = [] }: AcpOpenOptions): Promise<void> {
    const { profile, cwd, label } = this.options;
    const takesMcp = obj(this.agent.mcpCapabilities).http === true;
    const setup = {
      cwd,
      mcpServers: mcp && takesMcp ? [{ type: "http", name: SESSION_SERVER, url: mcp.url,
        headers: [{ name: "Authorization", value: `Bearer ${mcp.token}` }] }] : [],
      ...(folders.length && this.can("additionalDirectories") ? { additionalDirectories: [...folders] } : {}),
      ...(instructions ? this.systemPrompt(instructions) : {}),
    };
    let result: Json | null = null;
    let sessionId: string | null = null;
    if (resumeId) {
      // `session/load` tells the whole conversation again, which the translator leaves out: no turn runs.
      const method = this.can("resume") ? "session/resume" : this.agent.loadSession === true ? "session/load" : null;
      try {
        if (!method) throw new Error(`${label} can't continue a saved conversation.`);
        result = await this.signedIn(() => this.request(method, { sessionId: resumeId, ...setup }, OPEN_TIMEOUT_MS));
        sessionId = resumeId;
      } catch (error) {
        if (this.stopped || isAuthError(error)) throw this.explained(error);
        this.options.emit({ type: "error", code: "resume_failed", message: messageOf(error) });
      }
    } else if (forkId) {
      if (!this.can("fork")) throw new Error(`${label} can't start a side chat: it does not copy a conversation. Start a new conversation instead.`);
      if (profile.copiesBare && this.can("resume")) {
        const copied = await (copy ? copy(forkId) : this.copy(forkId));
        result = await this.signedIn(() => this.request("session/resume", { sessionId: copied, ...setup }, OPEN_TIMEOUT_MS));
        sessionId = copied;
      } else result = await this.signedIn(() => this.request("session/fork", { sessionId: forkId, ...setup }, OPEN_TIMEOUT_MS));
    }
    result ??= await this.signedIn(() => this.request("session/new", setup, OPEN_TIMEOUT_MS));
    sessionId ??= str(result.sessionId) ?? null;
    if (!sessionId) throw new Error(`${label} opened no session`);
    this.sessionId = sessionId;
    this.settings.opened(result);
    this.options.emit({ type: "session", nativeSessionId: sessionId, cliVersion: this.agentVersion });
    if (mcp && !takesMcp) this.options.emit(mcpUnavailable(profile.cli, "it takes no MCP server over HTTP."));
  }

  /** Copies a session and lets go of the copy, for a request, or a process, that opens it with what it needs. */
  async copy(sessionId: string): Promise<string> {
    const result = await this.signedIn(() => this.request("session/fork", { sessionId, cwd: this.options.cwd, mcpServers: [] }, OPEN_TIMEOUT_MS));
    const copied = str(result.sessionId);
    if (!copied) throw new Error(`${this.options.label} opened no session`);
    if (this.can("close")) await this.request("session/close", { sessionId: copied }).catch(() => {});
    return copied;
  }

  private systemPrompt(instructions: string): Json {
    const { profile } = this.options;
    if (profile.systemPrompt) return profile.systemPrompt(instructions);
    if (this.can("systemPrompt")) return { systemPrompt: { mode: "append", content: [{ type: "text", text: instructions }] } };
    this.preamble = instructions;
    return {};
  }

  /** Runs a request that needs an account. A key the environment holds is used where the agent has a sign-in for it. */
  private async signedIn(request: () => Promise<Json>): Promise<Json> {
    try {
      return await request();
    } catch (error) {
      const method = this.options.profile.keyAuthMethod;
      if (!isAuthError(error) || !method || !this.authMethods.includes(method)) throw this.explained(error);
      await this.request("authenticate", { methodId: method }).catch(() => {
        throw this.explained(error);
      });
      return request().catch((again: unknown) => {
        throw this.explained(again);
      });
    }
  }

  private explained(error: unknown): unknown {
    if (!isAuthError(error)) return error;
    const { label, loginCommand } = this.options;
    return new AcpError(`${label} is not signed in. ${loginCommand ? `Run \`${loginCommand}\` in a terminal` : "Sign in with its own command"}, then try again.`, AUTH_REQUIRED);
  }

  /** What the open session offers. */
  async capabilities(): Promise<CodeAgentCapabilities> {
    if (!this.commands) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, this.options.timeoutMs ?? COMMANDS_WAIT_MS);
        this.commandsKnown = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    }
    const { profile } = this.options;
    return {
      models: this.settings.models(),
      defaultModel: this.settings.defaultModel,
      permissionModes: acpPermissionModes(profile, this.settings),
      livePermissionMode: true,
      liveFullAccess: true,
      defaultPermissionMode: this.permissionMode,
      interrupt: true,
      resume: this.can("resume") || this.agent.loadSession === true,
      questions: true,
      approvals: true,
      subagents: profile.subagents === true,
      workflows: false,
      steer: this.steers,
      commands: this.commands ?? [],
    };
  }

  private get steers(): boolean {
    return this.options.profile.steersByPrompt === true || this.steersByRequest;
  }

  /**
   * Whether an account is signed in, without starting a session: an agent
   * checks it before it looks for the one it is asked to load, which no agent
   * has. Null when it can't be told.
   */
  async signedInNow(): Promise<boolean | null> {
    if (this.agent.loadSession !== true) return null;
    try {
      await this.request("session/load", { sessionId: NO_SESSION, cwd: this.options.cwd, mcpServers: [] });
      return true;
    } catch (error) {
      if (isAuthError(error)) return false;
      return error instanceof AcpError ? true : null;
    }
  }

  /** Leaves nothing of a session opened only to read what the agent offers; false when the agent has no request for it. */
  async discard(): Promise<boolean> {
    if (!this.sessionId) return true;
    const { sessionId } = this;
    if (this.can("delete")) return this.request("session/delete", { sessionId }).then(() => true, () => false);
    if (this.can("close")) await this.request("session/close", { sessionId }).catch(() => {});
    return false;
  }

  get openedSession(): string | null {
    return this.sessionId;
  }

  /** Deletes a saved session. One the agent no longer has counts as deleted. */
  async deleteSession(sessionId: string): Promise<void> {
    if (!this.can("delete")) throw new Error(`${this.options.label} can't delete a conversation from minddy.`);
    try {
      await this.request("session/delete", { sessionId });
    } catch (error) {
      if (!/not found|unknown session|no such/i.test(messageOf(error))) throw error;
    }
  }

  /**
   * Starts a turn, or adds the message to the running one, which keeps its
   * model. An agent that takes nothing while it works gets it at the end of
   * its turn, which the caller does not wait for: a stop or an answer, sent
   * after the message, may be what ends that turn.
   */
  async send(text: string, turn: TurnSettings, files: readonly CodeCliFile[] = [], messageId?: string): Promise<void> {
    if (!this.sessionId) throw new Error(`${this.options.label} has no open session`);
    let hold = () => {};
    const held = new Promise<void>((resolve) => {
      hold = resolve;
    });
    if (this.translator.turnId) hold();
    const sent = this.sending.then(() => this.sendNext(text, turn, files, messageId, hold));
    this.sending = sent.catch(() => {});
    return Promise.race([sent, held]);
  }

  private async sendNext(text: string, turn: TurnSettings, files: readonly CodeCliFile[], messageId: string | undefined,
    hold: () => void): Promise<void> {
    const prompt = this.promptOf(text, files);
    do {
      while (this.translator.turnId) {
        hold();
        if (await this.steer(prompt, messageId)) return;
        await this.turnEnd?.done;
      }
      if (this.stopped) return this.messageFailed(messageId);
      try {
        await this.apply(turn);
      } catch (error) {
        if (!this.stopped) this.options.emit({ type: "error", message: messageOf(error) });
        return this.messageFailed(messageId);
      }
      // The agent may have started a turn of its own meanwhile.
    } while (this.translator.turnId);
    const command = codeCommandOf(text)?.name;
    this.startTurn();
    if (messageId) this.options.emit({ type: "message_read", messageId });
    // The protocol has no word for it in version 1: the turn is the compaction.
    this.compactionId = command === "compact" ? `${this.translator.turnId}:compact` : null;
    if (this.compactionId) this.options.emit({ type: "compaction", compactionId: this.compactionId, state: "started", trigger: "manual" });
    // A command is recognized at the start of the message alone.
    if (this.preamble && !command) {
      prompt.unshift({ type: "text", text: this.preamble });
      this.preamble = null;
    }
    this.prompt(prompt);
  }

  private startTurn(): void {
    let resolve = () => {};
    const done = new Promise<void>((ended) => {
      resolve = ended;
    });
    this.turnEnd = { done, resolve };
    this.cancelled = false;
    this.worked = true;
    this.emitAll(this.translator.turnStarted({ model: this.settings.defaultModel, effort: this.settings.of("thought_level")?.current ?? null,
      permissionMode: this.permissionMode }));
  }

  private promptOf(text: string, files: readonly CodeCliFile[]): Json[] {
    const images = obj(this.agent.promptCapabilities).image === true ? files.filter(isInlineImage) : [];
    return [{ type: "text", text }, ...images.map((file) => ({ type: "image", mimeType: file.mime, data: base64Of(file.data) }))];
  }

  /** Not awaited: a turn lasts as long as the agent works. */
  private prompt(prompt: Json[], joined?: string): void {
    this.prompts += 1;
    void this.request("session/prompt", { sessionId: this.sessionId, prompt }, null)
      .then((result) => this.answered(result, null, joined), (error: unknown) => this.answered({}, error, joined));
  }

  /** `joined`: the message of a prompt that joined the running turn. */
  private async answered(result: Json, error: unknown, joined: string | undefined): Promise<void> {
    this.prompts -= 1;
    if (this.stopped) return;
    if (error && joined) this.emitAll(this.translator.messageRefused(joined));
    // A message that joins the turn is answered on its own: the last answer is the turn's.
    if (this.prompts > 0 || !this.translator.turnId) {
      if (error && !this.cancelled) this.options.emit({ type: "error", message: messageOf(this.explained(error)) });
      return;
    }
    const cutShort = stopText(result.stopReason) ?? this.translator.failure ?? undefined;
    const reason = this.cancelled || result.stopReason === "cancelled" ? "interrupted" : error || cutShort ? "error" : "done";
    if (!this.translator.contextRead) await this.lateUsage();
    // Another message may have joined while waiting.
    if (this.stopped || this.prompts > 0 || !this.translator.turnId) return;
    if (isAuthError(error)) this.options.emit({ type: "error", code: "not_signed_in", message: messageOf(this.explained(error)) });
    this.endTurn(reason, reason === "error" ? error ? messageOf(this.explained(error)) : cutShort : undefined, this.usageOf(result));
  }

  private async lateUsage(): Promise<void> {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, LATE_USAGE_MS);
      this.usageUpdated = () => {
        clearTimeout(timer);
        resolve();
      };
    });
    this.usageUpdated = null;
  }

  private usageOf(result: Json): { inputTokens?: number; outputTokens?: number } | undefined {
    if (!this.options.profile.usageByTurn) return undefined;
    const { inputTokens, outputTokens } = obj(result.usage);
    const usage = { ...(isCount(inputTokens) ? { inputTokens } : {}), ...(isCount(outputTokens) ? { outputTokens } : {}) };
    return Object.keys(usage).length ? usage : undefined;
  }

  private endTurn(reason: "done" | "interrupted" | "error", error?: string, usage?: { inputTokens?: number; outputTokens?: number }): void {
    if (this.cancelTimer) clearTimeout(this.cancelTimer);
    this.cancelTimer = null;
    this.requests.clear();
    this.ownTurn = false;
    this.watchOwnTurn();
    if (reason !== "done") this.cutAt = Date.now();
    if (this.compactionId) {
      this.options.emit({ type: "compaction", compactionId: this.compactionId, state: reason === "done" ? "finished" : "failed", trigger: "manual" });
      this.compactionId = null;
    }
    this.emitAll(this.translator.turnFinished(reason, { usage, error, closed: this.stopped }));
    this.turnEnd?.resolve();
    this.turnEnd = null;
  }

  /** Adds a message to the running turn; false when it has to wait for its end. */
  private async steer(prompt: Json[], messageId: string | undefined): Promise<boolean> {
    if (this.cancelled || !this.steers) return false;
    if (this.steersByRequest) {
      // Left to itself, an agent whose turn just ended would start one that minddy does not hold.
      const { outcome } = await this.request("_session/steering", { sessionId: this.sessionId, prompt,
        _meta: { steering: { idleBehavior: "promptRequired" } } }).catch((): Json => ({}));
      if (outcome !== "injected" && outcome !== "startedNewTurn") {
        // It has no turn running after all.
        this.endOwnTurn();
        return false;
      }
      if (messageId && this.translator.turnId) this.translator.messageSteered(messageId);
      else if (messageId) this.options.emit({ type: "message_read", messageId });
      return true;
    }
    if (messageId) this.translator.messageSteered(messageId);
    this.prompt(prompt, messageId);
    return true;
  }

  /** Puts the session in the model, the thinking level and the mode a turn asks for. */
  private async apply({ model, effort, permissionMode }: TurnSettings): Promise<void> {
    // First, so that one the person picks meanwhile comes after it.
    if (permissionMode) await this.changeMode(permissionMode);
    await this.inTurn(async () => {
      if (model) await this.set("model", model);
      // The levels depend on the model: one it does not have leaves its own.
      if (effort && this.settings.of("thought_level")?.values.some(({ value }) => value === effort)) await this.set("thought_level", effort);
    });
    // Another model may bring another mode.
    if (permissionMode && this.wanted === permissionMode && this.permissionMode !== permissionMode) await this.changeMode(permissionMode);
  }

  private inTurn(change: () => Promise<void>): Promise<void> {
    const changed = this.changing.then(change);
    this.changing = changed.catch(() => {});
    return changed;
  }

  private async set(name: string, value: string): Promise<void> {
    const setting = this.settings.of(name);
    if (!setting || setting.current === value) return;
    const { sessionId } = this;
    if (setting.method === "session/set_config_option") {
      const { configOptions } = await this.request(setting.method, { sessionId, configId: setting.id, value });
      setting.current = value;
      this.settings.replaced(configOptions);
      this.checkMode();
      return;
    }
    await this.request(setting.method, { sessionId, ...(setting.method === "session/set_model" ? { modelId: value } : { modeId: value }) });
    setting.current = value;
  }

  private async changeMode(id: string): Promise<void> {
    this.wanted = id;
    // Out of full access at once: what the agent asks meanwhile goes to the person.
    if (id !== ACP_FULL_ACCESS && this.picked === ACP_FULL_ACCESS) this.picked = null;
    this.switching = id;
    await this.inTurn(async () => {
      if (id === this.modeInForce) return;
      const mode = this.options.profile.modes.find((candidate) => candidate.id === id);
      const changes = mode && acpModeChanges(mode, this.settings);
      if (!changes) throw new Error(`${this.options.label} does not offer this permission mode.`);
      for (const { setting, value } of changes) await this.set(setting, value);
      // The person picked another one meanwhile, which comes next.
      if (this.wanted === id) this.picked = id;
    }).finally(() => {
      if (this.switching === id) this.switching = null;
    });
  }

  /** The agent has work of its own under way that no event tells the end of. */
  get leftRunning(): boolean {
    return this.translator.leftRunning;
  }

  private get modeInForce(): string | null {
    return this.picked ?? acpModeNow(this.options.profile, this.settings);
  }

  /** Never full access once the person has asked for less, even before the agent has taken it. */
  get permissionMode(): string | null {
    const mode = this.modeInForce;
    return mode === ACP_FULL_ACCESS && this.switching ? this.switching : mode;
  }

  /** Switches the mode, a running turn included. */
  async setPermissionMode(id: string): Promise<boolean> {
    try {
      await this.changeMode(id);
      return true;
    } catch (error) {
      if (!this.stopped) this.options.emit({ type: "error", message: messageOf(error) });
      return false;
    }
  }

  /** Stops the running turn. The agent answers its prompt once it did. */
  async interrupt(): Promise<void> {
    if (!this.translator.turnId || !this.sessionId) return;
    this.cancelled = true;
    this.write({ method: "session/cancel", params: { sessionId: this.sessionId } });
    // The protocol asks for it: the agent waits for these answers to end its turn.
    for (const request of this.requests.values()) {
      this.write({ id: request.id, result: request.kind === "approval" ? { outcome: { outcome: "cancelled" } } : { action: "cancel" } });
    }
    this.requests.clear();
    this.watchOwnTurn();
    this.cancelTimer ??= setTimeout(() => this.options.stop?.(), this.options.cancelTimeoutMs ?? CANCEL_TIMEOUT_MS);
    await this.turnEnd?.done;
  }

  /** Hands the person's answer back to the request it belongs to. */
  respond(requestId: string, answer: CodeAnswer): void {
    const request = this.requests.get(requestId);
    if (!request) return;
    this.requests.delete(requestId);
    if (request.kind === "question") {
      const content = acpFormAnswer(request.fields, request.schema, answer);
      this.write({ id: request.id, result: Object.keys(content).length ? { action: "accept", content } : { action: "decline" } });
      return;
    }
    const allow = answer.kind === "approval" && answer.decision === "allow";
    if (!allow && request.toolId) this.translator.refused(request.toolId);
    this.watchOwnTurn();
    // Never for good unless the agent offers nothing else: minddy's button allows one action.
    const option = (allow ? ["allow_once", "allow_always"] : ["reject_once", "reject_always"])
      .flatMap((kind) => request.options.filter((candidate) => candidate.kind === kind))[0];
    this.write({ id: request.id, result: { outcome: option ? { outcome: "selected", optionId: option.optionId } : { outcome: "cancelled" } } });
  }

  /** The process ended, `byChoice` when minddy stopped it: pending calls fail and a running turn ends. */
  closed(byChoice = false): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const call of this.calls.values()) {
      if (call.timer) clearTimeout(call.timer);
      call.reject(new Error(`${this.options.label} stopped`));
    }
    this.calls.clear();
    this.commandsKnown?.();
    this.endTurn(byChoice || this.cancelled ? "interrupted" : "error",
      byChoice || this.cancelled ? undefined : `${this.options.label} stopped before the turn finished.`);
  }

  private agentRequest(id: unknown, method: string, params: Json): void {
    // An agent numbers its requests from the start in each process; the call or the turn
    // keeps an id unique across a resumed session's processes.
    const scope = str(obj(params.toolCall).toolCallId) ?? str(params.toolCallId) ?? "";
    if (method === "session/request_permission" && !this.translator.turnId && this.sessionId === params.sessionId) this.startOwnTurn();
    const requestId = `${this.translator.turnId ?? "request"}:${scope}`.slice(0, 180) + `:${String(id).slice(0, 18)}`;
    if (method === "session/request_permission") {
      if (!this.translator.turnId || this.cancelled) return this.write({ id, result: { outcome: { outcome: "cancelled" } } });
      const options = Array.isArray(params.options) ? params.options.map(obj) : [];
      this.requests.set(requestId, { id, kind: "approval", options, toolId: str(obj(params.toolCall).toolCallId) });
      this.emitAll(this.translator.approval(requestId, params));
      return;
    }
    if (method === "elicitation/create") {
      const form = this.translator.turnId && !this.cancelled ? acpForm(params) : null;
      if (!form) return this.write({ id, result: { action: this.cancelled ? "cancel" : "decline" } });
      this.requests.set(requestId, { id, kind: "question", fields: form.fields, schema: params.requestedSchema });
      this.emitAll([{ type: "question", requestId, questions: form.questions }]);
      return;
    }
    // Files, terminals and anything newer: refused rather than left waiting.
    this.write({ id, error: { code: METHOD_NOT_FOUND, message: `minddy does not handle ${method}` } });
  }

  private messageFailed(messageId: string | undefined): void {
    if (messageId) this.options.emit({ type: "message_failed", messageId });
  }

  /** `timeoutMs` null: the answer comes when the work is over. */
  private request(method: string, params: Json, timeoutMs: number | null = REQUEST_TIMEOUT_MS): Promise<Json> {
    if (this.stopped) return Promise.reject(new Error(`${this.options.label} stopped`));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = timeoutMs === null ? null : setTimeout(() => {
        this.calls.delete(id);
        reject(new Error(`${this.options.label} did not answer ${method}`));
      }, this.options.timeoutMs ?? timeoutMs);
      this.calls.set(id, { resolve, reject, timer });
      this.write({ id, method, params });
    });
  }

  private write(message: Json): void {
    this.options.write(JSON.stringify({ jsonrpc: "2.0", ...message }));
  }

  private emitAll(events: readonly CodeEventInput[]): void {
    for (const event of events) this.options.emit(event);
  }
}

function isAuthError(error: unknown): boolean {
  return error instanceof AcpError && error.code === AUTH_REQUIRED;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Why a turn that ended by itself stopped short, when it did. */
function stopText(reason: unknown): string | undefined {
  switch (reason) {
    case "max_tokens": return "The model reached its limit of tokens for one answer.";
    case "max_turn_requests": return "The agent reached its limit of requests for one turn.";
    case "refusal": return "The model refused to go on.";
    default: return undefined;
  }
}

/** An error in the agent's words, with the detail many put in `data` behind a general message. */
function errorText(message: string | undefined, data: unknown): string | undefined {
  const detail = str(data) ?? str(obj(data).details) ?? str(obj(data).message);
  if (!detail || detail === message) return message;
  return message && !/^internal error$/i.test(message) ? `${message}: ${detail}` : detail;
}

function messageOf(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 20_000);
}
