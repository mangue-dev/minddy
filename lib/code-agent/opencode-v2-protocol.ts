import { MCP_SERVER_NAME } from "@/lib/mcp-agents";
import type { CodeAgentCapabilities } from "./capabilities";
import { codeCommandOf } from "./commands";
import type { CodeAnswer } from "./desktop";
import type { CodeEventInput } from "./events";
import { fileUrlOf, type CodeCliFile } from "./images";
import { mcpUnavailable, opencodeV2McpConfig, type CodeMcpServer } from "./mcp-server";
import { asRecord, asString, splitOpenCodeModel } from "./opencode-parser";
import {
  errorText, failure, ok, type OpenCodeClientOptions, type OpenCodeResponse, type OpenCodeTransport,
} from "./opencode-protocol";
import {
  isOpenCodeV2PermissionMode, OPENCODE_V2_PERMISSION_MODES, opencodeV2Capabilities, opencodeV2PermissionModeOf,
  OpenCodeV2Translator, type OpenCodeV2FormField, type OpenCodeV2PermissionMode,
} from "./opencode-v2-parser";

/**
 * The client of OpenCode 2's server (MIN-1132): the "v2 API" under `/api/`
 * that `opencode serve` has answered since OpenCode 2. Its old routes now
 * serve the web interface, so OpenCode 1 keeps `./opencode-protocol`, and
 * the desktop adapter picks one by asking `GET /api/info` (`isOpenCodeV2`).
 *
 * The working folder goes with each call as `location[directory]`, or in the
 * body of a new session. The model and its variant belong to the session
 * (`POST …/model`), set before a message when they change; the stream
 * reports the rest.
 */

/** A server with no model yet is still loading its catalog: it is asked again, this many times. */
const SKILL_LIST_ATTEMPTS = 6;
const SKILL_LIST_DELAY_MS = 1_000;
const MODEL_LIST_ATTEMPTS = 10;
const MODEL_LIST_DELAY_MS = 500;
/** How long a new MCP server gets to connect before the session goes on without it. */
const MCP_CONNECT_ATTEMPTS = 20;
const MCP_CONNECT_DELAY_MS = 250;

/** The session instruction entry that holds what minddy tells the agent (agent-context.ts). */
const INSTRUCTIONS_KEY = "minddy";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The path of a call, run in the working folder. */
export function opencodeV2Path(path: string, cwd: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}location%5Bdirectory%5D=${encodeURIComponent(cwd)}`;
}

/** The version a server reports when it serves the v2 API, else null (OpenCode 1 answers with its web page). */
export async function opencodeV2Version(transport: OpenCodeTransport): Promise<string | null> {
  const info = await transport.request("GET", "/api/info").catch(() => null);
  if (!info || !ok(info)) return null;
  return asString(asRecord(info.body).version) ?? null;
}

/** Capabilities read from the server: its providers, their models and the default one. */
export async function loadOpenCodeV2Capabilities(transport: OpenCodeTransport, cwd: string,
  options: { delayMs?: number } = {}): Promise<CodeAgentCapabilities> {
  const get = (path: string) => transport.request("GET", opencodeV2Path(path, cwd));
  let models: OpenCodeResponse | null = null;
  for (let attempt = 1; attempt <= MODEL_LIST_ATTEMPTS; attempt += 1) {
    models = await get("/api/model");
    if (!ok(models)) throw new Error(failure(models, "OpenCode did not list its models"));
    const listed = asRecord(models.body).data;
    // A server that just started answers an empty list until its catalog is loaded.
    if (Array.isArray(listed) && listed.length > 0) break;
    if (attempt < MODEL_LIST_ATTEMPTS) await wait(options.delayMs ?? MODEL_LIST_DELAY_MS);
  }
  const [providers, fallback, commands, skills] = await Promise.all([
    get("/api/provider").catch(() => null),
    get("/api/model/default").catch(() => null),
    get("/api/command").catch(() => null),
    settledSkills(get, options.delayMs ?? SKILL_LIST_DELAY_MS),
  ]);
  const body = (response: OpenCodeResponse | null) => (response && ok(response) ? response.body : null);
  return opencodeV2Capabilities(body(providers), models!.body, body(fallback), [body(commands), skills]);
}

/**
 * The skills, once the server has found them all. It looks for them in the
 * background after it starts (the folder's `.claude/skills`,
 * `.agents/skills`, `.opencode/skills`, the person's own): until then it
 * answers none, then only its own. The list is read again until two
 * readings agree.
 */
async function settledSkills(get: (path: string) => Promise<OpenCodeResponse>, delayMs: number): Promise<unknown> {
  let last: string | null = null;
  let body: unknown = null;
  for (let attempt = 1; attempt <= SKILL_LIST_ATTEMPTS; attempt += 1) {
    const response = await get("/api/skill").catch(() => null);
    if (!response || !ok(response)) return body;
    body = response.body;
    const listed = asRecord(body).data;
    const ids = Array.isArray(listed) ? JSON.stringify(listed.map((skill) => asRecord(skill).id)) : null;
    if (ids !== null && ids !== "[]" && ids === last) return body;
    last = ids;
    if (attempt < SKILL_LIST_ATTEMPTS) await wait(delayMs);
  }
  return body;
}

/** The person's answers as a form takes them: one value per field key, an option's value when one matches. */
export function opencodeV2FormAnswer(fields: OpenCodeV2FormField[] | null,
  answers: Array<{ question: string; answer: string }>): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  if (!fields) return out;
  fields.forEach((field, index) => {
    const entry = answers.find((candidate) => candidate.question === field.question) ?? answers[index];
    const text = entry?.answer.trim() ?? "";
    if (!text) return;
    const valueOf = (label: string) => field.options.find((option) => option.label === label)?.value;
    if (!field.multiple) {
      out[field.key] = valueOf(text) ?? text;
      return;
    }
    // The question card joins a multiple choice with ", ".
    const picked = text.split(", ").map((label) => label.trim()).filter(Boolean);
    out[field.key] = picked.every((label) => valueOf(label) !== undefined) ? picked.map((label) => valueOf(label)!) : [text];
  });
  return out;
}

export interface OpenCodeV2ClientOptions extends OpenCodeClientOptions {
  /** The server's version, from `GET /api/info`; sessions no longer carry it. */
  version?: string | null;
  /** Waits between attempts; tests shorten them. */
  delayMs?: number;
}

export class OpenCodeV2Client {
  readonly translator: OpenCodeV2Translator;
  private readonly newId: () => string;
  private sessionId: string | null = null;
  /** The model and variant last given to the session, as `provider/model` and variant. */
  private applied: { model: string | null; effort: string | null } | null = null;
  /** The last permission mode change, which the next one waits for. */
  private switching: Promise<unknown> = Promise.resolve();
  /** The last change did not reach every sub-agent: the same mode is set again when next asked for. */
  private missedSubagent = false;
  private data: string[] = [];
  private readonly options: OpenCodeV2ClientOptions;

  constructor(options: OpenCodeV2ClientOptions) {
    this.options = options;
    this.newId = options.newId ?? (() => globalThis.crypto.randomUUID());
    this.translator = new OpenCodeV2Translator(options.cwd, { newId: this.newId });
  }

  get nativeSessionId(): string | null {
    return this.sessionId;
  }

  get turnActive(): boolean {
    return this.translator.turnActive;
  }

  private call(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<OpenCodeResponse> {
    return this.options.transport.request(method, path, body);
  }

  private emitAll(events: CodeEventInput[]): void {
    for (const event of events) this.options.emit(event);
  }

  /** Opens the session: the saved one when it still exists, a copy of `forkId`, else a new one. Returns its id. */
  async start(resumeId: string | null, mcp: CodeMcpServer | null = null, forkId: string | null = null): Promise<string> {
    const { cwd } = this.options;
    if (mcp) await this.connectMinddy(mcp);
    const servers = await this.call("GET", opencodeV2Path("/api/mcp", cwd)).catch(() => null);
    if (servers && ok(servers)) {
      const list = asRecord(servers.body).data;
      this.translator.setMcpServers((Array.isArray(list) ? list : []).flatMap((server) => {
        const name = asString(asRecord(server).name);
        return name ? [name] : [];
      }));
    }

    let info: Record<string, unknown> | null = null;
    if (resumeId) {
      const found = await this.call("GET", `/api/session/${encodeURIComponent(resumeId)}`);
      const data = asRecord(asRecord(found.body).data);
      if (ok(found) && asString(data.id) === resumeId) info = data;
    }
    if (resumeId && !info) {
      // The saved session is gone from OpenCode: say so, then continue in a new one.
      this.options.emit({ type: "error", code: "resume_failed",
        message: "The previous OpenCode session no longer exists. The conversation continues in a new session." });
    }
    if (!resumeId && forkId) {
      const copied = await this.call("POST", `/api/session/${encodeURIComponent(forkId)}/fork`, {});
      const data = asRecord(asRecord(copied.body).data);
      if (!ok(copied) || !asString(data.id)) throw new Error(failure(copied, "OpenCode could not copy the session"));
      info = data;
    }
    if (!info) {
      const created = await this.call("POST", "/api/session", { location: { directory: cwd } });
      const data = asRecord(asRecord(created.body).data);
      if (!ok(created) || !asString(data.id)) throw new Error(failure(created, "OpenCode could not create a session"));
      info = data;
    }
    const id = asString(info.id)!;
    this.sessionId = id;
    await this.giveInstructions(id);
    this.translator.setRoot(id);
    this.translator.setPermissionMode(opencodeV2PermissionModeOf(info.permissions));
    this.translator.addRoot(asRecord(info.location).directory);
    this.options.emit({ type: "session", nativeSessionId: id, cliVersion: this.options.version?.slice(0, 200) ?? null });
    return id;
  }

  /**
   * Attaches what the agent is told about where it runs to the session, as
   * its own instruction entry: written again on every start, it replaces the
   * last one. A server that refuses it still runs the session.
   */
  private async giveInstructions(sessionId: string): Promise<void> {
    const { instructions } = this.options;
    if (!instructions) return;
    await this.call("PUT", `/api/experimental/session/${sessionId}/instructions/entries/${INSTRUCTIONS_KEY}`,
      { value: instructions }).catch(() => null);
  }

  /**
   * Adds minddy's MCP server for this folder: held by the running server, over
   * the person's own servers, never written to their configuration.
   */
  private async connectMinddy(mcp: CodeMcpServer): Promise<void> {
    const { connected, cwd } = this.options;
    if (connected?.get(cwd) === mcp.token) return;
    let problem: string | null = null;
    try {
      const added = await this.call("PUT", opencodeV2Path(`/api/experimental/mcp/${encodeURIComponent(MCP_SERVER_NAME)}`, cwd),
        opencodeV2McpConfig(mcp));
      problem = ok(added) ? await this.mcpStatus() : failure(added, "HTTP error");
    } catch (error) {
      problem = errorText(error);
    }
    if (problem) this.options.emit(mcpUnavailable("opencode", problem));
    else connected?.set(cwd, mcp.token);
  }

  /** Null once minddy's server is connected, else why not. */
  private async mcpStatus(): Promise<string | null> {
    for (let attempt = 1; attempt <= MCP_CONNECT_ATTEMPTS; attempt += 1) {
      const listed = await this.call("GET", opencodeV2Path("/api/mcp", this.options.cwd));
      if (!ok(listed)) return failure(listed, "HTTP error");
      const list = asRecord(listed.body).data;
      const server = (Array.isArray(list) ? list.map(asRecord) : []).find((entry) => entry.name === MCP_SERVER_NAME);
      const status = asRecord(server?.status);
      if (status.status === "connected") return null;
      if (server && status.status !== "pending") return asString(status.error) ?? asString(status.status) ?? "unknown status";
      if (attempt < MCP_CONNECT_ATTEMPTS) await wait(this.options.delayMs ?? MCP_CONNECT_DELAY_MS);
    }
    return "still connecting";
  }

  /**
   * Starts a turn, in the permission mode chosen for it. A message sent while
   * a turn runs joins it: OpenCode steers it into the same run.
   */
  async send(text: string, turn: { model: string | null; effort: string | null; permissionMode?: string | null },
    files: readonly CodeCliFile[] = [], messageId?: string): Promise<void> {
    const sessionId = this.requireSession();
    const model = splitOpenCodeModel(turn.model);
    const command = this.translator.turnActive ? null : await this.commandOf(text);
    if (!this.translator.turnActive) {
      // Never in another mode than the one chosen: it might ask for less (MIN-1275).
      if (!(await this.setPermissionMode(turn.permissionMode ?? null))) {
        if (messageId) this.options.emit({ type: "message_failed", messageId });
        return;
      }
      this.emitAll(this.translator.startTurn(this.newId(), model ? turn.model : null, turn.effort));
    }
    try {
      const problem = await this.applyModel(sessionId, model ? turn.model : null, turn.effort);
      if (problem) {
        this.notTaken(problem, messageId);
        return;
      }
      // OpenCode reads each file from its URL: an image becomes part of the message, a text file its content.
      const attached = files.length ? { files: files.map((file) => ({ uri: fileUrlOf(file.path), name: file.name })) } : {};
      const response = command?.kind === "compact"
        ? await this.call("POST", `/api/session/${sessionId}/compact`, {})
        : command?.kind === "command"
          ? await this.call("POST", `/api/session/${sessionId}/command`, { name: command.name, text: command.args, ...attached })
          : await this.call("POST", `/api/session/${sessionId}/prompt`, {
            text, ...attached, ...(command?.kind === "skill" ? { skills: [{ id: command.id }] } : {}),
          });
      if (!ok(response)) this.notTaken(failure(response, "OpenCode did not take the message"), messageId);
      const inboxId = messageId && ok(response) ? asString(asRecord(asRecord(response.body).data).id) : undefined;
      if (messageId && inboxId) this.emitAll(this.translator.messageTaken(inboxId, messageId));
    } catch (error) {
      this.notTaken(`OpenCode did not take the message: ${errorText(error)}`, messageId);
    }
  }

  /** OpenCode refused what the person sent: the turn ends on it. */
  private notTaken(problem: string, messageId: string | undefined): void {
    this.emitAll(this.translator.failTurn(problem));
    if (messageId) this.options.emit({ type: "message_failed", messageId });
  }

  /**
   * What a "/" typed at the start of a message names: OpenCode's `/compact`,
   * a command it lists (run as one) or a skill (handed over with the
   * message). Null for any other text.
   */
  private async commandOf(text: string): Promise<
    { kind: "compact" } | { kind: "command"; name: string; args: string } | { kind: "skill"; id: string } | null> {
    const typed = codeCommandOf(text);
    if (!typed) return null;
    if (typed.name === "compact") return { kind: "compact" };
    const [commands, skills] = await Promise.all([this.listed("/api/command"), this.listed("/api/skill")]);
    if (commands.some((item) => item.name === typed.name)) return { kind: "command", ...typed };
    const skill = skills.find((item) => item.name === typed.name || item.id === typed.name);
    const id = skill ? asString(skill.id) : undefined;
    return id ? { kind: "skill", id } : null;
  }

  private async listed(path: string): Promise<Record<string, unknown>[]> {
    const response = await this.call("GET", opencodeV2Path(path, this.options.cwd)).catch(() => null);
    const items = response && ok(response) ? asRecord(response.body).data : null;
    return Array.isArray(items) ? items.map(asRecord) : [];
  }

  /**
   * Sets the session's rules for a mode other than its own, a running turn
   * and every sub-agent included: OpenCode reads them again before each tool.
   * A refusal is shown in OpenCode's words, and false.
   */
  setPermissionMode(mode: string | null): Promise<boolean> {
    const sessionId = this.requireSession();
    // One at a time: each compares with the mode the one before it left.
    const switched = this.switching.then(() => this.applyPermissionMode(sessionId, mode));
    this.switching = switched;
    return switched;
  }

  private async applyPermissionMode(sessionId: string, mode: string | null): Promise<boolean> {
    if (!isOpenCodeV2PermissionMode(mode)) return true;
    if (mode === this.translator.currentPermissionMode && !this.missedSubagent) return true;
    const problem = await this.setRules(sessionId, mode);
    if (problem) {
      this.options.emit({ type: "error", message: problem });
      return false;
    }
    this.translator.setPermissionMode(mode);
    // A sub-agent's session copied the rules when it started, and keeps them once
    // finished, when the agent can still send it more work: all change with the root.
    const { ids, problem: unlisted } = await this.subagents(sessionId);
    const problems = await Promise.all(ids.map((id) => this.setRules(id, mode)));
    const missed = problems.find((failed) => failed !== null) ?? unlisted;
    this.missedSubagent = missed !== null;
    if (missed) this.options.emit({ type: "error", message: `A sub-agent may keep its previous permissions. ${missed}` });
    return true;
  }

  /**
   * Every session under this one, finished or not, as OpenCode lists them:
   * the translator only knows those seen since the app started. Its own are
   * kept when the list cannot be read, with the reason.
   */
  private async subagents(root: string): Promise<{ ids: string[]; problem: string | null }> {
    const found = new Set(this.translator.subagents());
    let problem: string | null = null;
    // Grows while it is read: a sub-agent can have its own.
    const parents = new Set([root, ...found]);
    for (const parent of parents) {
      let query: string | null = `parentID=${encodeURIComponent(parent)}`;
      while (query) {
        const response: OpenCodeResponse | string = await this.call("GET", `/api/session?${query}&limit=100`).catch(errorText);
        if (typeof response === "string" || !ok(response)) {
          problem ??= typeof response === "string" ? response : failure(response, "OpenCode did not list the sub-agents");
          break;
        }
        const body = asRecord(response.body);
        const page = Array.isArray(body.data) ? body.data : [];
        for (const item of page) {
          const id = asString(asRecord(item).id);
          if (id && id !== root) {
            found.add(id);
            parents.add(id);
          }
        }
        const next: string | undefined = page.length ? asString(asRecord(body.cursor).next) : undefined;
        query = next ? `cursor=${encodeURIComponent(next)}` : null;
      }
    }
    return { ids: [...found], problem };
  }

  /** Null once the session has the mode's rules, or is gone; else why not. */
  private async setRules(sessionId: string, mode: OpenCodeV2PermissionMode): Promise<string | null> {
    try {
      const response = await this.call("PATCH", `/api/session/${encodeURIComponent(sessionId)}`,
        { permissions: OPENCODE_V2_PERMISSION_MODES[mode].rules });
      if (ok(response) || (response.status === 404 && sessionId !== this.sessionId)) return null;
      return failure(response, "OpenCode did not take the permission mode");
    } catch (error) {
      return `OpenCode did not take the permission mode: ${errorText(error)}`;
    }
  }

  /**
   * Gives the session the chosen model and variant when they changed. No model
   * means OpenCode's default: a new session already has it, one that was
   * given another model gets the default back.
   */
  private async applyModel(sessionId: string, model: string | null, effort: string | null): Promise<string | null> {
    const wanted = { model, effort };
    if (this.applied ? this.applied.model === model && this.applied.effort === effort : !model && !effort) return null;
    let ref = splitOpenCodeModel(model);
    if (!ref) {
      const fallback = await this.call("GET", opencodeV2Path("/api/model/default", this.options.cwd));
      const data = asRecord(asRecord(fallback.body).data);
      const providerID = asString(data.providerID);
      const modelID = asString(data.id);
      if (!ok(fallback) || !providerID || !modelID) {
        this.applied = wanted;
        return null;
      }
      ref = { providerID, modelID };
    }
    const response = await this.call("POST", `/api/session/${sessionId}/model`, {
      model: { id: ref.modelID, providerID: ref.providerID, ...(effort ? { variant: effort } : {}) },
    });
    if (!ok(response)) return failure(response, "OpenCode did not take the model");
    this.applied = wanted;
    return null;
  }

  async interrupt(): Promise<void> {
    const sessionId = this.requireSession();
    this.translator.markAborting();
    // Sub-agents run in the background and outlive the root's run: they stop with it.
    await Promise.all(this.translator.runningSubagents().map((child) =>
      this.call("POST", `/api/session/${encodeURIComponent(child)}/interrupt`).catch(() => null)));
    const response = await this.call("POST", `/api/session/${sessionId}/interrupt`);
    // Nothing was running here (the root waits on a sub-agent): the turn ends all the same.
    if (ok(response) && asRecord(response.body).interrupted === false && this.translator.turnActive) {
      this.emitAll(this.translator.endTurn("interrupted"));
    }
  }

  /** Ends the command a call left in the background. False when it no longer runs. */
  async stopCommand(toolId: string): Promise<boolean> {
    const shell = this.translator.backgroundShell(toolId);
    return shell !== null && ok(await this.endShell(shell));
  }

  /** Moves what the session waits for to the background (MIN-1406); a sub-agent's commands belong to its own session. */
  async backgroundCalls(): Promise<boolean> {
    const response = await this.call("POST", `/api/session/${this.requireSession()}/background`);
    if (!ok(response)) throw new Error(failure(response, "OpenCode did not move the command to the background"));
    return true;
  }

  private endShell(id: string): Promise<OpenCodeResponse> {
    return this.call("DELETE", opencodeV2Path(`/api/shell/${encodeURIComponent(id)}`, this.options.cwd));
  }

  async respond(requestId: string, answer: CodeAnswer): Promise<void> {
    // OpenCode only knows a request in the session that made it, a sub-agent's included.
    const sessionId = encodeURIComponent(this.translator.askerOf(requestId) ?? this.requireSession());
    const id = encodeURIComponent(requestId);
    let response: OpenCodeResponse;
    if (answer.kind === "approval") {
      response = await this.call("POST", `/api/session/${sessionId}/permission/${id}/reply`,
        { decision: answer.decision === "allow" ? "once" : "reject" });
    } else {
      const values = opencodeV2FormAnswer(this.translator.formFields(requestId), answer.answers);
      response = Object.keys(values).length
        ? await this.call("POST", `/api/session/${sessionId}/form/${id}/reply`, { answer: values })
        : await this.call("DELETE", `/api/session/${sessionId}/form/${id}`);
    }
    if (!ok(response)) this.options.emit({ type: "error", message: failure(response, "OpenCode did not take the answer") });
  }

  /**
   * Stops a running turn and the background commands before the session is
   * left: the server, shared with other conversations, would keep them running.
   */
  async close(): Promise<void> {
    if (this.sessionId && this.translator.turnActive) await this.interrupt().catch(() => {});
    await Promise.all(this.translator.backgroundShells().map((shell) => this.endShell(shell).catch(() => null)));
  }

  /** One line of the `/api/event` stream (Server-Sent Events). */
  feedSseLine(line: string): void {
    if (line.startsWith("data:")) {
      this.data.push(line.slice(line.startsWith("data: ") ? 6 : 5));
      return;
    }
    if (line !== "" || !this.data.length) return;
    const payload = this.data.join("\n");
    this.data = [];
    let event: unknown;
    try {
      event = JSON.parse(payload);
    } catch {
      return;
    }
    this.handleEvent(event);
  }

  handleEvent(event: unknown): void {
    this.emitAll(this.translator.handle(event));
  }

  private requireSession(): string {
    if (!this.sessionId) throw new Error("The OpenCode session is not open");
    return this.sessionId;
  }
}

/**
 * `OPENCODE_CONFIG_CONTENT` for the server minddy starts: the person's own,
 * with OpenCode 2's task list turned on (`experimental.todo`, off by
 * default; OpenCode 1 ignores it) and, for OpenCode 1, minddy's `plugin` after
 * theirs. A setting of theirs wins, and content that is not plain JSON stays
 * as it is.
 */
export function opencodeConfigContent(own: string | undefined, plugin?: string): string | undefined {
  let config: Record<string, unknown> = {};
  if (own?.trim()) {
    try {
      const parsed: unknown = JSON.parse(own);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return own;
      config = parsed as Record<string, unknown>;
    } catch {
      return own;
    }
  }
  const added: Record<string, unknown> = {};
  const plugins = config.plugin ?? [];
  if (plugin && Array.isArray(plugins)) added.plugin = [...plugins, plugin];
  const experimental = config.experimental ?? {};
  if (typeof experimental === "object" && !Array.isArray(experimental) && !("todo" in experimental)) {
    added.experimental = { ...experimental, todo: true };
  }
  return Object.keys(added).length ? JSON.stringify({ ...config, ...added }) : own;
}
