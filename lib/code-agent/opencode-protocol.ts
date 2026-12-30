import type { CodeAgentCapabilities } from "./capabilities";
import { codeCommandOf } from "./commands";
import type { CodeAnswer } from "./desktop";
import type { CodeEventInput } from "./events";
import { fileUrlOf, type CodeCliFile } from "./images";
import { mcpUnavailable, opencodeMcpServer, type CodeMcpServer } from "./mcp-server";
import {
  asRecord, asString, opencodeCapabilities, OpenCodeTranslator, splitOpenCodeModel, type OpenCodeAskedQuestion,
} from "./opencode-parser";

/**
 * The OpenCode protocol client (MIN-1132): drives one session of an
 * `opencode serve` server through its v1 HTTP API and reads its event stream.
 * The transport is abstract (the desktop adapter wraps `fetch` with the
 * server's Basic auth), so the client is pure and tested with a fake one.
 *
 * Every call is scoped to the working folder with `?directory=`. A turn is
 * `prompt_async` with the chosen model and variant (OpenCode does not keep
 * the variant, so it goes with every message); the stream reports the rest.
 */

export interface OpenCodeResponse {
  status: number;
  body: unknown;
}

export interface OpenCodeTransport {
  request(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<OpenCodeResponse>;
}

export interface OpenCodeClientOptions {
  transport: OpenCodeTransport;
  cwd: string;
  emit(event: CodeEventInput): void;
  /**
   * The minddy token each folder of this server already has. Adding the
   * server again would cut the calls of another session in the same folder.
   */
  connected?: Map<string, string>;
  /** What the agent is told about where it runs (agent-context.ts), added to its system prompt. */
  instructions?: string | null;
  /** Turn ids; they must stay unique across runs of the same conversation. */
  newId?: () => string;
}

export const ok = (response: OpenCodeResponse) => response.status >= 200 && response.status < 300;

export function failure(response: OpenCodeResponse, fallback: string): string {
  const body = asRecord(response.body);
  const message = asString(asRecord(body.data).message) ?? asString(body.message);
  return (message ? `${fallback}: ${message}` : `${fallback} (HTTP ${response.status})`).slice(0, 2_000);
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 2_000) : String(error).slice(0, 2_000);
}

/** A call the transport gave up waiting for (`AbortSignal.timeout`). */
function isTimeout(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}

/** The path of a call, scoped to the working folder. */
export function opencodePath(path: string, cwd: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}directory=${encodeURIComponent(cwd)}`;
}

/** Capabilities read from the server: its providers and the configured default model. */
export async function loadOpenCodeCapabilities(transport: OpenCodeTransport, cwd: string): Promise<CodeAgentCapabilities> {
  const [providers, config, commands] = await Promise.all([
    transport.request("GET", opencodePath("/config/providers", cwd)),
    transport.request("GET", opencodePath("/config", cwd)).catch(() => null),
    transport.request("GET", opencodePath("/command", cwd)).catch(() => null),
  ]);
  if (!ok(providers)) throw new Error(failure(providers, "OpenCode did not list its models"));
  // The configuration can hold secrets (MCP headers): only `model` is read.
  const configModel = config && ok(config) ? asString(asRecord(config.body).model) : undefined;
  return opencodeCapabilities(providers.body, configModel, commands && ok(commands) ? commands.body : null);
}

/** The person's answers as OpenCode takes them: one list of option labels per question, in order. */
export function opencodeAnswers(asked: OpenCodeAskedQuestion[] | null,
  answers: Array<{ question: string; answer: string }>): string[][] {
  if (!asked) return answers.map((entry) => (entry.answer.trim() ? [entry.answer.trim()] : []));
  return asked.map((question, index) => {
    const entry = answers.find((candidate) => candidate.question === question.question) ?? answers[index];
    const text = entry?.answer.trim() ?? "";
    if (!text) return [];
    if (question.labels.includes(text)) return [text];
    // The question card joins a multiple choice with ", ".
    const picked = text.split(", ").map((label) => label.trim());
    return question.multiple && picked.every((label) => question.labels.includes(label)) ? picked : [text];
  });
}

export class OpenCodeClient {
  private readonly translator: OpenCodeTranslator;
  private readonly newId: () => string;
  private sessionId: string | null = null;
  private data: string[] = [];
  private readonly options: OpenCodeClientOptions;

  constructor(options: OpenCodeClientOptions) {
    this.options = options;
    this.translator = new OpenCodeTranslator(options.cwd);
    this.newId = options.newId ?? (() => globalThis.crypto.randomUUID());
  }

  get nativeSessionId(): string | null {
    return this.sessionId;
  }

  get turnActive(): boolean {
    return this.translator.turnActive;
  }

  private call(method: "GET" | "POST", path: string, body?: unknown): Promise<OpenCodeResponse> {
    return this.options.transport.request(method, opencodePath(path, this.options.cwd), body);
  }

  private emitAll(events: CodeEventInput[]): void {
    for (const event of events) this.options.emit(event);
  }

  /** Opens the session: the saved one when it still exists, a copy of `forkId`, else a new one. Returns its id. */
  async start(resumeId: string | null, mcp: CodeMcpServer | null = null, forkId: string | null = null): Promise<string> {
    if (mcp) await this.connectMinddy(mcp);
    const servers = await this.call("GET", "/mcp").catch(() => null);
    if (servers && ok(servers)) this.translator.setMcpServers(Object.keys(asRecord(servers.body)));

    let info: Record<string, unknown> | null = null;
    if (resumeId) {
      const found = await this.call("GET", `/session/${encodeURIComponent(resumeId)}`);
      if (ok(found) && asString(asRecord(found.body).id) === resumeId) info = asRecord(found.body);
    }
    if (resumeId && !info) {
      // The saved session is gone from OpenCode: say so, then continue in a new one.
      this.options.emit({ type: "error", code: "resume_failed",
        message: "The previous OpenCode session no longer exists. The conversation continues in a new session." });
    }
    if (!resumeId && forkId) {
      const copied = await this.call("POST", `/session/${encodeURIComponent(forkId)}/fork`, {});
      if (!ok(copied) || !asString(asRecord(copied.body).id)) throw new Error(failure(copied, "OpenCode could not copy the session"));
      info = asRecord(copied.body);
    }
    if (!info) {
      const created = await this.call("POST", "/session", {});
      if (!ok(created) || !asString(asRecord(created.body).id)) {
        throw new Error(failure(created, "OpenCode could not create a session"));
      }
      info = asRecord(created.body);
    }
    const id = asString(info.id)!;
    this.sessionId = id;
    this.translator.setRoot(id);
    this.translator.addRoot(info.directory);
    this.options.emit({ type: "session", nativeSessionId: id, cliVersion: asString(info.version)?.slice(0, 200) ?? null });
    return id;
  }

  /**
   * Adds minddy's MCP server to the running server, for this folder: held in
   * memory, over the person's own servers.
   */
  private async connectMinddy(mcp: CodeMcpServer): Promise<void> {
    const { connected, cwd } = this.options;
    if (connected?.get(cwd) === mcp.token) return;
    const server = opencodeMcpServer(mcp);
    let failure: string | null = null;
    try {
      const response = await this.call("POST", "/mcp", server);
      const status = asRecord(asRecord(response.body)[String(server.name)]);
      if (!ok(response)) failure = `HTTP ${response.status}`;
      else if (status.status !== "connected") failure = asString(status.error) ?? asString(status.status) ?? "unknown status";
    } catch (error) {
      failure = errorText(error);
    }
    if (failure) this.options.emit(mcpUnavailable("opencode", failure));
    else connected?.set(cwd, mcp.token);
  }

  /** Starts a turn. A message sent while a turn runs joins it: OpenCode queues it in the same run. */
  async send(text: string, turn: { model: string | null; effort: string | null },
    files: readonly CodeCliFile[] = [], messageId?: string): Promise<void> {
    const sessionId = this.requireSession();
    if (!this.translator.turnActive && await this.runCommand(sessionId, text, turn, files, messageId)) return;
    // OpenCode reads each file from its URL: an image becomes part of the message, a text file its content.
    const body: Record<string, unknown> = { parts: [
      { type: "text", text },
      ...files.map((file) => ({ type: "file", mime: file.mime || "application/octet-stream", filename: file.name,
        url: fileUrlOf(file.path) })),
    ] };
    const model = splitOpenCodeModel(turn.model);
    if (model) body.model = model;
    if (turn.effort) body.variant = turn.effort;
    // OpenCode 1 keeps no system prompt on the session: each message brings it.
    if (this.options.instructions) body.system = this.options.instructions;
    if (!this.translator.turnActive) {
      this.emitAll(this.translator.startTurn(this.newId(), model ? turn.model : null, turn.effort));
    }
    if (messageId) this.translator.messageSent(messageId, text);
    let response: OpenCodeResponse;
    try {
      response = await this.call("POST", `/session/${sessionId}/prompt_async`, body);
    } catch (error) {
      this.notTaken(`OpenCode did not take the message: ${errorText(error)}`, messageId);
      return;
    }
    if (!ok(response)) this.notTaken(failure(response, "OpenCode did not take the message"), messageId);
  }

  /** OpenCode refused what the person sent: the turn ends on it. */
  private notTaken(problem: string, messageId: string | undefined): void {
    this.emitAll(this.translator.failTurn(problem));
    if (messageId) this.options.emit({ type: "message_failed", messageId });
  }

  /**
   * A "/" command typed at the start of a message: `/compact` summarizes the
   * session, any command OpenCode lists runs as one. Both answer once the
   * turn ends, so the turn's events say how it went. Returns false for any
   * other text.
   */
  private async runCommand(sessionId: string, text: string, turn: { model: string | null; effort: string | null },
    files: readonly CodeCliFile[], messageId?: string): Promise<boolean> {
    const command = codeCommandOf(text);
    if (!command) return false;
    let call: { path: string; body: Record<string, unknown> };
    if (command.name === "compact") {
      // Summarizing takes a model: the turn's, else the one the configuration names.
      const model = splitOpenCodeModel(turn.model) ?? splitOpenCodeModel(await this.configModel());
      if (!model) {
        this.notTaken("OpenCode needs a model to compact: pick one, then try again", messageId);
        return true;
      }
      call = { path: `/session/${sessionId}/summarize`, body: { ...model, auto: false } };
    } else {
      const listed = await this.call("GET", "/command").catch(() => null);
      const names = listed && ok(listed) && Array.isArray(listed.body) ? listed.body.map((item) => asRecord(item).name) : [];
      if (!names.includes(command.name)) return false;
      call = { path: `/session/${sessionId}/command`, body: {
        command: command.name, arguments: command.args,
        ...(splitOpenCodeModel(turn.model) ? { model: turn.model } : {}),
        ...(turn.effort ? { variant: turn.effort } : {}),
        ...(files.length ? { parts: files.map((file) => ({ type: "file", mime: file.mime || "application/octet-stream",
          filename: file.name, url: fileUrlOf(file.path) })) } : {}),
      } };
    }
    this.emitAll(this.translator.startTurn(this.newId(), splitOpenCodeModel(turn.model) ? turn.model : null, turn.effort));
    // The call answers when the turn ends, often past the transport's
    // timeout: a timeout says nothing, the stream's events end the turn.
    void this.call("POST", call.path, call.body).then(
      (response) => {
        if (!ok(response)) this.notTaken(failure(response, "OpenCode did not run the command"), messageId);
      },
      (error) => {
        if (!isTimeout(error)) this.notTaken(`OpenCode did not run the command: ${errorText(error)}`, messageId);
      },
    );
    return true;
  }

  private async configModel(): Promise<string | null> {
    const config = await this.call("GET", "/config").catch(() => null);
    return config && ok(config) ? asString(asRecord(config.body).model) ?? null : null;
  }

  async interrupt(): Promise<void> {
    const sessionId = this.requireSession();
    this.translator.markAborting();
    await this.call("POST", `/session/${sessionId}/abort`);
  }

  async respond(requestId: string, answer: CodeAnswer): Promise<void> {
    const id = encodeURIComponent(requestId);
    let response: OpenCodeResponse;
    if (answer.kind === "approval") {
      response = await this.call("POST", `/permission/${id}/reply`,
        { reply: answer.decision === "allow" ? "once" : "reject" });
    } else {
      const answers = opencodeAnswers(this.translator.askedQuestions(requestId), answer.answers);
      response = answers.some((labels) => labels.length)
        ? await this.call("POST", `/question/${id}/reply`, { answers })
        : await this.call("POST", `/question/${id}/reject`);
    }
    if (!ok(response)) this.options.emit({ type: "error", message: failure(response, "OpenCode did not take the answer") });
  }

  /** Stops a running turn before the session is left. */
  async close(): Promise<void> {
    if (this.sessionId && this.translator.turnActive) await this.interrupt().catch(() => {});
  }

  /** One line of the `/event` stream (Server-Sent Events). */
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
