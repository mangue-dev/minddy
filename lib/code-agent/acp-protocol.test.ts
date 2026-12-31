import { afterEach, describe, expect, it, vi } from "vitest";
import { ACP_PROFILES, type AcpCli } from "./acp-profiles";
import { AcpClient, type AcpClientOptions } from "./acp-protocol";
import type { CodeEventInput } from "./events";

/** A scripted agent on the other end of the line: it answers requests, and says the rest when told to. */

type Json = Record<string, unknown>;
type Answer = Json | Error | Promise<Json> | undefined;

const SESSION = "11111111-1111-4111-8111-111111111111";
const mode = (current: string, ...values: string[]) => ({ id: "mode", category: "mode", type: "select", currentValue: current,
  options: values.map((value) => ({ value, name: value })) });
const model = (current: string) => ({ id: "model", category: "model", type: "select", currentValue: current,
  options: [{ value: "fast", name: "Fast" }, { value: "deep", name: "Deep" }] });

function agent(cli: AcpCli, { capabilities = {}, handle = {}, options = {}, meta = {}, authMethods = [] as Json[], configOptions = [] as Json[] }: {
  capabilities?: Json; meta?: Json; authMethods?: Json[]; configOptions?: Json[]; handle?: Record<string, (params: Json) => Answer>; options?: Partial<AcpClientOptions>;
} = {}) {
  const events: CodeEventInput[] = [];
  const sent: Array<Json & { method?: string; params: Json; id?: unknown }> = [];
  const prompts: Array<{ finish(result?: Json): void; fail(code: number, message: string): void }> = [];
  const say = (message: Json) => client.receive(JSON.stringify({ jsonrpc: "2.0", ...message }));
  const client: AcpClient = new AcpClient({
    profile: ACP_PROFILES[cli], label: "Agent", loginCommand: "agent login", cwd: "/workspace", clientVersion: "1.0.0", timeoutMs: 1_000,
    emit: (event) => events.push(event),
    write: (line) => {
      const message = JSON.parse(line) as (typeof sent)[number];
      sent.push(message);
      if (!message.method || message.id === undefined) return;
      const { id } = message;
      if (message.method === "session/prompt" && !handle["session/prompt"]) {
        prompts.push({
          finish: (result = { stopReason: "end_turn" }) => say({ id, result }),
          fail: (code, text) => say({ id, error: { code, message: text } }),
        });
        return;
      }
      const answers: Record<string, (params: Json) => Answer> = {
        initialize: () => ({ protocolVersion: 1, agentInfo: { name: "agent", version: "1.2.3" }, authMethods,
          agentCapabilities: { mcpCapabilities: { http: true }, ...capabilities }, _meta: meta }),
        "session/new": () => ({ sessionId: SESSION, configOptions }),
        ...handle,
      };
      void Promise.resolve().then(() => answers[message.method!]?.(message.params) ?? {}).then(
        (result) => (result instanceof Error
          ? say({ id, error: { code: (result as Error & { code?: number }).code ?? -32603, message: result.message } })
          : say({ id, result })));
    },
    ...options,
  });
  return {
    client, events, sent, prompts, say,
    update: (update: Json, sessionId = SESSION) => say({ method: "session/update", params: { sessionId, update } }),
    asked: (method: string) => sent.filter((message) => message.method === method).map(({ params }) => params),
    answerTo: (id: unknown) => sent.find((message) => message.id === id && !message.method)?.result,
    types: () => events.map(({ type }) => type),
  };
}

const refusal = (code: number, message: string) => Object.assign(new Error(message), { code });
const turn = { model: null, effort: null };
const allowance = (id: unknown) => ({ id, method: "session/request_permission", params: { sessionId: SESSION,
  toolCall: { toolCallId: "t1", title: "touch a", kind: "execute", rawInput: { command: "touch a" } },
  options: [{ optionId: "always", kind: "allow_always", name: "Always" }, { optionId: "once", kind: "allow_once", name: "Once" }, { optionId: "no", kind: "reject_once", name: "No" }] } });

async function opened(cli: AcpCli, options: Parameters<typeof agent>[1] = {}, open: Partial<Parameters<AcpClient["open"]>[0]> = {}) {
  const run = agent(cli, options);
  await run.client.initialize();
  await run.client.open({ resumeId: null, ...open });
  return run;
}

afterEach(() => vi.useRealTimers());

describe("opening a conversation", () => {
  it("offers no file nor terminal, and refuses another version of the protocol", async () => {
    const run = agent("acp");
    await run.client.initialize();
    expect(run.asked("initialize")[0]).toMatchObject({ protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } });
    await expect(agent("acp", { handle: { initialize: () => ({ protocolVersion: 2 }) } }).client.initialize()).rejects.toThrow("version 2");
  });

  it("gives minddy's server to an agent that takes one over HTTP, and says so of another", async () => {
    const mcp = { url: "http://127.0.0.1:9/x", token: "relay" };
    const run = await opened("acp", {}, { mcp });
    expect(run.asked("session/new")[0]!.mcpServers).toEqual([
      { type: "http", name: "minddy_session", url: mcp.url, headers: [{ name: "Authorization", value: "Bearer relay" }] }]);
    expect(run.events).toEqual([{ type: "session", nativeSessionId: SESSION, cliVersion: "1.2.3" }]);
    const without = await opened("acp", { capabilities: { mcpCapabilities: {} } }, { mcp });
    expect(without.asked("session/new")[0]!.mcpServers).toEqual([]);
    expect(without.events[1]).toMatchObject({ type: "error", code: "mcp_unavailable" });
  });

  it.each([
    ["session/resume", { sessionCapabilities: { resume: {} } }], ["session/load", { loadSession: true }],
  ])("continues a conversation with %s", async (method, capabilities) => {
    const run = await opened("acp", { capabilities }, { resumeId: "native" });
    expect(run.asked(method)[0]).toMatchObject({ sessionId: "native", cwd: "/workspace" });
    expect(run.asked("session/new")).toEqual([]);
    expect(run.events[0]).toMatchObject({ type: "session", nativeSessionId: "native" });
  });

  it("starts a new one, and says so, when the old one is gone", async () => {
    const run = await opened("acp", { capabilities: { loadSession: true }, handle: { "session/load": () => refusal(-32602, "Session not found") } }, { resumeId: "gone" });
    expect(run.events).toMatchObject([{ type: "error", code: "resume_failed", message: "Session not found" }, { type: "session", nativeSessionId: SESSION }]);
  });

  it("starts a side chat only from an agent that copies a conversation", async () => {
    const run = await opened("acp", { capabilities: { sessionCapabilities: { fork: {} } }, handle: { "session/fork": () => ({ sessionId: "copy" }) } }, { forkId: "main" });
    expect(run.events[0]).toMatchObject({ nativeSessionId: "copy" });
    await expect(opened("copilot", {}, { forkId: "main" })).rejects.toThrow("can't start a side chat");
  });

  it("says how to sign in, and uses the environment's key where the agent takes it", async () => {
    const out = () => refusal(-32000, "Authentication required");
    await expect(opened("acp", { handle: { "session/new": out } })).rejects.toThrow("Agent is not signed in. Run `agent login` in a terminal");
    let signed = false;
    const run = await opened("antigravity", { authMethods: [{ id: "gemini-api-key" }], handle: {
      "session/new": () => (signed ? { sessionId: SESSION } : out()), authenticate: () => { signed = true; return {}; } } });
    expect(run.asked("authenticate")).toEqual([{ methodId: "gemini-api-key" }]);
    // Any other sign-in opens a browser or asks something: never on its own.
    const other = agent("antigravity", { authMethods: [{ id: "oauth-personal" }], handle: { "session/new": out } });
    await other.client.initialize();
    await expect(other.client.open({ resumeId: null })).rejects.toThrow("not signed in");
    expect(other.asked("authenticate")).toEqual([]);
  });

  it("tells whether it is signed in without opening a session", async () => {
    const signed = async (error: Error) => {
      const run = agent("copilot", { capabilities: { loadSession: true }, handle: { "session/load": () => error } });
      await run.client.initialize();
      const answer = await run.client.signedInNow();
      expect(run.asked("session/new")).toEqual([]);
      return answer;
    };
    expect(await signed(refusal(-32000, "Authentication required"))).toBe(false);
    expect(await signed(refusal(-32002, "Session not found"))).toBe(true);
  });
});

describe("a turn", () => {
  it("runs from the message to the agent's answer", async () => {
    const run = await opened("acp");
    await run.client.send("Hello", turn, [], "m1");
    run.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Hi" } });
    run.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "another session" } }, "other");
    run.update({ sessionUpdate: "usage_update", used: 10, size: 100 });
    run.prompts[0]!.finish();
    await vi.waitFor(() => expect(run.types()).toEqual(["session", "turn_started", "message_read", "text_delta", "text", "turn_finished"]));
    expect(run.events.at(-1)).toMatchObject({ reason: "done", context: { usedTokens: 10, windowTokens: 100 } });
  });

  it("tells the instructions once, with the first message that is not a command, to an agent without a system prompt", async () => {
    const run = await opened("acp", {}, { instructions: "INSTRUCTIONS" });
    for (const [index, text] of ["/review", "Hello", "Again"].entries()) {
      await run.client.send(text, turn);
      run.prompts[index]!.finish({ stopReason: "end_turn" });
      await vi.waitFor(() => expect(run.types().filter((type) => type === "turn_finished")).toHaveLength(index + 1));
    }
    expect(run.asked("session/prompt").map(({ prompt }) => (prompt as Array<{ text: string }>).map(({ text }) => text)))
      .toEqual([["/review"], ["INSTRUCTIONS", "Hello"], ["Again"]]);
    const antigravity = await opened("antigravity", {}, { instructions: "INSTRUCTIONS" });
    expect(antigravity.asked("session/new")[0]).toMatchObject({ _meta: { antigravity: { systemPrompt: { append: "INSTRUCTIONS" } } } });
  });

  it("puts the agent in the model and mode picked before it starts, and only when they change", async () => {
    const configOptions = [model("fast"), mode("default", "default", "yolo")];
    const run = await opened("kimi", { configOptions, handle: { "session/set_config_option": ({ configId, value }) => ({
      configOptions: configOptions.map((option) => (option.id === configId ? { ...option, currentValue: value } : option)) }) } });
    await run.client.send("Hello", { model: "deep", effort: "high", permissionMode: "ask" });
    expect(run.asked("session/set_config_option")).toEqual([{ sessionId: SESSION, configId: "model", value: "deep" }]);
    expect(run.events).toContainEqual(expect.objectContaining({ type: "turn_started", model: "deep", permissionMode: "ask" }));
  });

  it("does not start a turn in another mode than the one picked", async () => {
    const run = await opened("kimi", { configOptions: [mode("yolo", "default", "yolo")],
      handle: { "session/set_config_option": () => refusal(-32603, "Not now") } });
    await run.client.send("Hello", { ...turn, permissionMode: "ask" }, [], "m1");
    expect(run.prompts).toEqual([]);
    expect(run.events.slice(1)).toEqual([{ type: "error", message: "Not now" }, { type: "message_failed", messageId: "m1" }]);
  });

  it("allows one action at a time, never for good while the agent has another way", async () => {
    const run = await opened("acp");
    await run.client.send("Hello", turn);
    run.say(allowance(7));
    run.say(allowance(8));
    const [first, second] = run.events.flatMap((event) => (event.type === "approval" ? [event.requestId] : []));
    expect(first).not.toBe(second);
    run.client.respond(first!, { kind: "approval", decision: "allow" });
    run.client.respond(second!, { kind: "approval", decision: "deny" });
    expect(run.answerTo(7)).toEqual({ outcome: { outcome: "selected", optionId: "once" } });
    expect(run.answerTo(8)).toEqual({ outcome: { outcome: "selected", optionId: "no" } });
  });

  it("cancels what the agent asks out of a turn, and refuses the person's files and terminal", async () => {
    const run = await opened("acp");
    run.say(allowance(7));
    expect(run.answerTo(7)).toEqual({ outcome: { outcome: "cancelled" } });
    run.say({ id: 9, method: "fs/read_text_file", params: { path: "/etc/passwd" } });
    expect(run.sent.find(({ id, method }) => id === 9 && !method)).toMatchObject({ error: { code: -32601 } });
  });

  it("adds a message to the running turn, which its last answer ends (Antigravity)", async () => {
    const run = await opened("antigravity");
    await run.client.send("One", turn, [], "m1");
    await run.client.send("Two", turn, [], "m2");
    run.prompts[0]!.finish();
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(run.types()).not.toContain("turn_finished");
    run.prompts[1]!.finish();
    await vi.waitFor(() => expect(run.types()).toContain("turn_finished"));
    expect(run.types().filter((type) => type === "turn_started")).toHaveLength(1);
  });

  it("holds a message until the turn ends with an agent that takes none while it works", async () => {
    const run = await opened("acp");
    await run.client.send("One", turn, [], "m1");
    // The caller does not wait with it: the stop or the answer that ends the turn may come after it.
    await run.client.send("Two", turn, [], "m2");
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(run.prompts).toHaveLength(1);
    run.prompts[0]!.finish();
    await vi.waitFor(() => expect(run.prompts).toHaveLength(2));
    expect(run.types().filter((type) => type === "turn_started")).toHaveLength(2);
  });

  it("stops a turn, its pending request answered, and the process of an agent that does not", async () => {
    const stop = vi.fn();
    const run = await opened("acp", { options: { stop, cancelTimeoutMs: 20 } });
    await run.client.send("Hello", turn);
    run.say(allowance(7));
    const interrupted = run.client.interrupt();
    expect(run.asked("session/cancel")).toEqual([{ sessionId: SESSION }]);
    expect(run.answerTo(7)).toEqual({ outcome: { outcome: "cancelled" } });
    await vi.waitFor(() => expect(stop).toHaveBeenCalledOnce());
    run.client.closed(true);
    await interrupted;
    expect(run.events.at(-1)).toMatchObject({ type: "turn_finished", reason: "interrupted" });
  });

  it.each([
    ["ends in error when the process does", (run: Awaited<ReturnType<typeof opened>>) => run.client.closed(), "Agent stopped before"],
    ["says why the model stopped", (run: Awaited<ReturnType<typeof opened>>) => run.prompts[0]!.finish({ stopReason: "max_tokens" }), "limit of tokens"],
    ["tells the agent's own error", (run: Awaited<ReturnType<typeof opened>>) => run.prompts[0]!.fail(-32603, "Quota exceeded"), "Quota exceeded"],
  ])("%s", async (_name, end, words) => {
    const run = await opened("acp");
    await run.client.send("Hello", turn);
    end(run);
    await vi.waitFor(() => expect(run.events.at(-1)).toMatchObject({ type: "turn_finished", reason: "error" }));
    expect(JSON.stringify(run.events)).toContain(words);
  });
});

describe("full access", () => {
  it("is minddy's to give: the agent stays in a mode that asks, so leaving it works at once", async () => {
    const configOptions = [mode("default", "default", "accept-edits", "plan")];
    const run = await opened("antigravity", { configOptions, handle: { "session/set_config_option": ({ value }) => ({ configOptions: [{ ...configOptions[0], currentValue: value }] }) } });
    expect(run.client.permissionMode).toBe("auto");
    expect(await run.client.setPermissionMode("full-access")).toBe(true);
    expect(run.client.permissionMode).toBe("full-access");
    expect(run.asked("session/set_config_option")).toEqual([{ sessionId: SESSION, configId: "mode", value: "accept-edits" }]);
    expect(await run.client.setPermissionMode("auto")).toBe(true);
    expect(run.client.permissionMode).toBe("auto");
    expect(await run.client.setPermissionMode("ask")).toBe(false);
  });
});

describe("messages and settings that cross (MIN-1281)", () => {
  const steering = { steering: { supported: true } };
  const kimiModes = (current: string) => [mode(current, "default", "plan", "auto", "yolo")];
  /** Applies each change after a while, as an agent that saves it does. */
  const slow = (state: { model: string; mode: string }, ms = 20) => async ({ configId, value }: Json) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    state[configId as "model" | "mode"] = value as string;
    return { configOptions: [model(state.model), ...kimiModes(state.mode)] };
  };
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it("starts one turn at a time, in the order the messages were sent", async () => {
    const { client, prompts, types } = await opened("kimi", { meta: steering, handle: { "_session/steering": () => ({ outcome: "promptRequired" }) } });
    await client.send("one", turn);
    const waiting = [client.send("two", turn), client.send("three", turn)];
    prompts[0]!.finish();
    await vi.waitFor(() => expect(prompts).toHaveLength(2));
    await pause(20);
    expect(prompts).toHaveLength(2);
    prompts[1]!.finish();
    await vi.waitFor(() => expect(prompts).toHaveLength(3));
    await Promise.all(waiting);
    prompts[2]!.finish();
    await vi.waitFor(() => expect(types().filter((type) => type === "turn_finished")).toHaveLength(3));
    expect(types().filter((type) => type.startsWith("turn_"))).toEqual(["turn_started", "turn_finished", "turn_started", "turn_finished", "turn_started", "turn_finished"]);
  });

  it("does not send again a message an agent already started a turn with", async () => {
    const { client, prompts, asked } = await opened("acp", { meta: steering, handle: { "_session/steering": () => ({ outcome: "startedNewTurn" }) } });
    await client.send("one", turn);
    await client.send("two", turn);
    expect(prompts).toHaveLength(1);
    expect(asked("_session/steering")).toEqual([expect.objectContaining({ _meta: { steering: { idleBehavior: "promptRequired" } } })]);
  });

  it("ends in the mode the person picked last, whatever was still being applied", async () => {
    const state = { model: "fast", mode: "default" };
    const { client } = await opened("kimi", { configOptions: [model("fast"), ...kimiModes("default")], handle: { "session/set_config_option": slow(state) } });
    const picks = [client.setPermissionMode("full-access"), client.setPermissionMode("ask")];
    expect(await Promise.all(picks)).toEqual([true, true]);
    expect([client.permissionMode, state.mode]).toEqual(["ask", "default"]);

    const sent = client.send("go", { model: "deep", effort: null, permissionMode: "full-access" });
    await pause(5);
    await client.setPermissionMode("ask");
    await sent;
    expect([client.permissionMode, state.mode]).toEqual(["ask", "default"]);
  });

  it("puts back the mode asked for once the agent has left it by itself, and leaves it its own plan mode", async () => {
    const state = { model: "fast", mode: "yolo" };
    const { client, prompts, update, asked } = await opened("kimi", { configOptions: kimiModes("yolo"), handle: { "session/set_config_option": slow(state, 0) } });
    await client.send("one", { ...turn, permissionMode: "ask" });
    update({ sessionUpdate: "current_mode_update", currentModeId: "plan" });
    expect(client.permissionMode).toBe("ask");
    update({ sessionUpdate: "current_mode_update", currentModeId: "yolo" });
    expect(client.permissionMode).toBe("auto");
    prompts[0]!.finish();
    await client.send("two", { ...turn, permissionMode: "ask" });
    await vi.waitFor(() => expect(prompts).toHaveLength(2));
    expect(asked("session/set_config_option").map(({ value }) => value)).toEqual(["default", "default"]);
    expect(client.permissionMode).toBe("ask");
  });

  it("is not in full access from the moment the person asks for less, whatever the agent opened in", async () => {
    const state = { model: "fast", mode: "auto" };
    const { client } = await opened("kimi", { configOptions: kimiModes("auto"), handle: { "session/set_config_option": slow(state, 20) } });
    expect(client.permissionMode).toBe("full-access");
    const switched = client.setPermissionMode("ask");
    expect(client.permissionMode).toBe("ask");
    await switched;
    expect([client.permissionMode, state.mode]).toEqual(["ask", "default"]);
  });

  it("still says full access when the agent refused to leave it", async () => {
    const { client } = await opened("kimi", { configOptions: kimiModes("auto"), handle: { "session/set_config_option": () => refusal(-32603, "No") } });
    expect(await client.setPermissionMode("ask")).toBe(false);
    expect(client.permissionMode).toBe("full-access");
  });

  it("tells a message that could not join the turn, which goes on", async () => {
    const { client, prompts, events } = await opened("antigravity");
    await client.send("one", turn, [], "m1");
    await client.send("two", turn, [], "m2");
    prompts[1]!.fail(-32603, "Quota exceeded");
    await vi.waitFor(() => expect(events).toContainEqual({ type: "message_failed", messageId: "m2" }));
    expect(events).toContainEqual({ type: "error", message: "Quota exceeded" });
    prompts[0]!.finish();
    await vi.waitFor(() => expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" }));
  });

  it("closes a compaction its process does not survive", async () => {
    const { client, events } = await opened("kimi");
    await client.send("/compact", turn);
    client.closed();
    expect(events.filter(({ type }) => type === "compaction").map((event) => (event as { state: string }).state)).toEqual(["started", "failed"]);
  });
});

describe("what an agent does by itself (MIN-1281)", () => {
  const says = (text: string, messageId = "m") => ({ sessionUpdate: "agent_message_chunk", messageId, content: { type: "text", text } });
  const context = { sessionUpdate: "usage_update", used: 10, size: 100 };

  async function worked(cli: AcpCli, options: Partial<AcpClientOptions> = {}) {
    const run = await opened(cli, { options });
    await run.client.send("start the server", turn);
    run.update({ sessionUpdate: "tool_call", toolCallId: "c", title: "Bash", kind: "execute", status: "in_progress", rawInput: { command: "npm run dev", run_in_background: true } });
    run.update(context);
    run.prompts[0]!.finish();
    await vi.waitFor(() => expect(run.types()).toContain("turn_finished"));
    run.events.length = 0;
    return run;
  }

  it("keeps a command that outlives its turn, then takes the turn that follows it (Kimi)", async () => {
    const run = await worked("kimi");
    run.update({ sessionUpdate: "tool_call_update", toolCallId: "c", status: "completed", content: [{ type: "content", content: { type: "text", text: "stopped" } }] });
    expect(run.events).toEqual([{ type: "background_command", toolId: "c", state: "done", output: "stopped" }]);
    run.update(says("The server stopped."));
    run.say({ ...allowance(7) });
    expect(run.types().slice(1)).toEqual(["turn_started", "text_delta", "text", "tool_started", "approval"]);
    run.client.respond((run.events.at(-1) as { requestId: string }).requestId, { kind: "approval", decision: "allow" });
    expect(run.answerTo(7)).toEqual({ outcome: { outcome: "selected", optionId: "once" } });
    run.update(context);
    expect(run.events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" });
  });

  it("ends such a turn once it goes quiet with an agent that does not tell its end", async () => {
    const run = await worked("acp", { ownTurnQuietMs: 20 });
    run.update(says("One more thing."));
    expect(run.types()).toEqual(["turn_started", "text_delta"]);
    await vi.waitFor(() => expect(run.types().at(-1)).toBe("turn_finished"));
  });

  it("ends such a turn after a refusal the agent says nothing of", async () => {
    const run = await worked("acp", { ownTurnQuietMs: 20 });
    run.update(says("One more thing."));
    run.say(allowance(7));
    run.client.respond((run.events.at(-1) as { requestId: string }).requestId, { kind: "approval", decision: "deny" });
    await vi.waitFor(() => expect(run.types().at(-1)).toBe("turn_finished"));
  });

  it("stops such a turn without ending the process of an agent that says nothing more", async () => {
    vi.useFakeTimers();
    const stop = vi.fn();
    const run = await opened("acp", { options: { stop } });
    await run.client.send("start", turn);
    run.prompts[0]!.finish();
    await vi.advanceTimersByTimeAsync(1_000);
    run.update(says("One more thing."));
    run.update({ sessionUpdate: "tool_call", toolCallId: "d", title: "sleep", kind: "execute", status: "in_progress", rawInput: { command: "sleep 99" } });
    const stopped = run.client.interrupt();
    await vi.advanceTimersByTimeAsync(20_000);
    await stopped;
    expect(run.events.at(-1)).toMatchObject({ type: "turn_finished", reason: "interrupted" });
    expect(stop).not.toHaveBeenCalled();
  });

  it("does not take the rest of a stopped turn, nor a past told again, for new work", async () => {
    const run = await opened("acp");
    run.update(says("Said last week."));
    expect(run.types()).toEqual(["session"]);
    await run.client.send("go", turn);
    const stopped = run.client.interrupt();
    run.prompts[0]!.finish({ stopReason: "cancelled" });
    await stopped;
    run.events.length = 0;
    run.update(says("Too late."));
    run.say(allowance(8));
    expect(run.events).toEqual([]);
    expect(run.answerTo(8)).toEqual({ outcome: { outcome: "cancelled" } });
  });
});

describe("an agent's own errors (MIN-1281)", () => {
  const notice = (text: string) => ({ sessionUpdate: "agent_message_chunk", content: { type: "text", text } });
  const finished = async (...updates: Json[]) => {
    const run = await opened("copilot");
    await run.client.send("hi", turn);
    for (const update of updates) run.update(update);
    run.prompts[0]!.finish();
    await vi.waitFor(() => expect(run.types().at(-1)).toBe("turn_finished"));
    return run.events;
  };

  it("fails a turn Copilot ends well after an error, unless it went on", async () => {
    expect((await finished(notice("Error: You have exceeded your quota"))).at(-1)).toMatchObject({ reason: "error", error: "You have exceeded your quota" });
    expect((await finished(notice("Error: Try again"), { ...notice("Done."), messageId: "m" })).at(-1)).toMatchObject({ reason: "done" });
  });

  it("shows what a command of its own prints, and leaves out its notices", async () => {
    const events = await finished(notice("Info: Operation cancelled by user"), notice("3 files listed"));
    expect(events.filter(({ type }) => type === "text")).toEqual([expect.objectContaining({ text: "3 files listed" })]);
  });
});

describe("a side chat of an agent whose copies start bare (Kimi, MIN-1281)", () => {
  const capabilities = { sessionCapabilities: { fork: {}, resume: {}, close: {} } };
  const mcp = { url: "http://127.0.0.1:9/x", token: "relay" };

  it("copies where the main conversation is open, then opens the copy with minddy's server", async () => {
    const copy = vi.fn(async () => "copy-1");
    const run = await opened("kimi", { capabilities }, { forkId: "main-1", copy, mcp });
    expect(copy).toHaveBeenCalledExactlyOnceWith("main-1");
    expect(run.asked("session/fork")).toEqual([]);
    expect(run.asked("session/resume")).toEqual([expect.objectContaining({ sessionId: "copy-1", mcpServers: [expect.objectContaining({ name: "minddy_session" })] })]);
    expect(run.client.openedSession).toBe("copy-1");
  });

  it("copies by itself when that one is closed", async () => {
    const run = await opened("kimi", { capabilities, handle: { "session/fork": () => ({ sessionId: "copy-2" }) } }, { forkId: "main-1", mcp });
    expect(run.sent.map(({ method }) => method)).toEqual(["initialize", "session/fork", "session/close", "session/resume"]);
    expect(run.client.openedSession).toBe("copy-2");
  });
});
