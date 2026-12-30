import { describe, expect, it } from "vitest";

import { ClaudeStreamParser } from "./claude-parser";
import { CLAUDE_ALONE_ENV, CLAUDE_ENV, claudeArgs, ClaudeProtocol } from "./claude-protocol";
import type { CodeEventInput } from "./events";

/**
 * The control protocol against a fake Claude Code: it records every line
 * minddy writes and answers control requests the way the recorded CLI did.
 */

type Json = Record<string, any>;

const SECRET = "sk-ant-secret-value";

/** `refusals` answers a request with an error, in the CLI's words. */
function fakeCli(answers: Record<string, Json> = {}, refusals: Record<string, string> = {}) {
  const written: Json[] = [];
  const events: CodeEventInput[] = [];
  let turns = 0;
  const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => `turn-${++turns}` });
  const protocol: ClaudeProtocol = new ClaudeProtocol({
    parser,
    emit: (event) => events.push(event),
    write: (line) => {
      const message = JSON.parse(line) as Json;
      written.push(message);
      if (message.type !== "control_request") return;
      const refusal = refusals[message.request.subtype];
      const response = answers[message.request.subtype] ?? {};
      queueMicrotask(() => protocol.receive(JSON.stringify({
        type: "control_response", response: refusal
          ? { subtype: "error", request_id: message.request_id, error: refusal }
          : { subtype: "success", request_id: message.request_id, response },
      })));
    },
  });
  const receive = (message: Json) => protocol.receive(JSON.stringify(message));
  const requests = () => written.filter((m) => m.type === "control_request").map((m) => m.request);
  return { protocol, written, events, receive, requests };
}

const INITIALIZE = {
  models: [{ value: "default", displayName: "Default", supportedEffortLevels: ["low", "high"] },
    { value: "sonnet", displayName: "Sonnet", supportedEffortLevels: ["low", "high"] }],
  claude_code_version: "2.1.300",
  current_permission_mode: "default",
  account: { email: "user@example.com" },
};

const settings = (model: string, effort: string | null) => ({
  applied: { model, effort },
  effective: { env: { ANTHROPIC_API_KEY: SECRET } },
});

describe("claudeArgs", () => {
  it("passes a model, an effort and a session only when given", () => {
    const base = claudeArgs({});
    expect(base).toEqual(["-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
      "--include-partial-messages", "--permission-prompt-tool", "stdio", "--forward-subagent-text",
      "--allow-dangerously-skip-permissions"]);
    // A side chat starts from a copy, and goes back to its own session after that (MIN-1279).
    expect(claudeArgs({ resumeId: null, forkId: "s1", model: null, effort: null })).toEqual([...base, "--resume=s1", "--fork-session"]);
    expect(claudeArgs({ resumeId: "s2", forkId: "s1", model: null, effort: null })).toEqual([...base, "--resume=s2"]);
    expect(claudeArgs({ resumeId: "s1", model: "opus", effort: "high" }))
      .toEqual([...base, "--resume=s1", "--model", "opus", "--effort", "high"]);
    // Full access becomes a mode to switch to; the session starts in the person's own.
    expect(base.join(" ")).not.toMatch(/--permission-mode|--dangerously-skip-permissions/);
  });
});

describe("claudeArgs with minddy's context", () => {
  it("adds what minddy tells the agent to the end of Claude Code's system prompt (MIN-1205)", () => {
    expect(claudeArgs({ instructions: "You are running inside minddy." }).slice(-2))
      .toEqual(["--append-system-prompt", "You are running inside minddy."]);
    expect(claudeArgs({ instructions: null })).not.toContain("--append-system-prompt");
  });
});

describe("claudeArgs for a teammate's conversation", () => {
  it("loads none of the machine's MCP servers or connectors (MIN-1215)", () => {
    expect(claudeArgs({ mcpAlone: true }).slice(-3)).toEqual(["--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}']);
    // A repository's settings could turn the owner's connectors back on: these win over them, in one argument with fast mode.
    const args = claudeArgs({ mcpAlone: true, fast: true });
    expect(args.filter((arg) => arg === "--settings")).toHaveLength(1);
    expect(JSON.parse(args[args.indexOf("--settings") + 1])).toEqual({
      fastMode: true, env: { ENABLE_CLAUDEAI_MCP_SERVERS: "false" }, disableClaudeAiConnectors: true });
    expect(claudeArgs({})).not.toContain("--strict-mcp-config");
    expect(CLAUDE_ALONE_ENV).toMatchObject({ ...CLAUDE_ENV, ENABLE_CLAUDEAI_MCP_SERVERS: "false" });
  });
});

describe("claudeArgs for a read", () => {
  it("runs none of the person's hooks (MIN-1401)", () => {
    const args = claudeArgs({ mcpAlone: true, noHooks: true });
    expect(JSON.parse(args[args.indexOf("--settings") + 1])).toMatchObject({ disableAllHooks: true, disableClaudeAiConnectors: true });
    expect(claudeArgs({ mcpAlone: true }).join(" ")).not.toContain("disableAllHooks");
  });
});

describe("claudeArgs with sent files", () => {
  it("lets the CLI read the folder of the files sent to it (MIN-1203)", () => {
    expect(claudeArgs({ filesDir: "/data/s1" }).slice(-2)).toEqual(["--add-dir", "/data/s1"]);
  });
});

describe("ClaudeProtocol", () => {
  it("adds minddy's MCP server on stdin, and says when the CLI could not connect to it", async () => {
    const mcp = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };
    const connected = fakeCli({ mcp_set_servers: { added: ["minddy"], removed: [], errors: {} } });
    await connected.protocol.connectMinddy(mcp);
    expect(connected.requests()).toEqual([{ subtype: "mcp_set_servers", servers: {
      minddy: { type: "http", url: mcp.url, headers: { Authorization: "Bearer mdyat_test" } } } }]);
    expect(connected.events).toEqual([]);

    const refused = fakeCli({ mcp_set_servers: { added: [], removed: [], errors: { minddy: "HTTP 401" } } });
    await refused.protocol.connectMinddy(mcp);
    expect(refused.events).toEqual([{ type: "error", code: "mcp_unavailable",
      message: "Claude Code could not connect to minddy: HTTP 401" }]);
  });

  it("initializes, reads the applied settings and declares the CLI's models", async () => {
    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high") });
    const { capabilities, version } = await cli.protocol.initialize();
    expect(cli.requests().map((request) => request.subtype)).toEqual(["initialize", "get_settings"]);
    expect(version).toBe("2.1.300");
    expect(capabilities.defaultModel).toBe("default");
    expect(capabilities.models.map((model) => model.id)).toEqual(["default", "sonnet"]);
    // The mode a new session starts in: the person's own setting.
    expect(capabilities.defaultPermissionMode).toBe("default");

    cli.receive({ type: "system", subtype: "init", session_id: "native-1", model: "claude-opus-5-5" });
    expect(cli.events).toEqual([
      { type: "session", nativeSessionId: "native-1", cliVersion: "2.1.300" },
      { type: "turn_started", turnId: "turn-1", model: "claude-opus-5-5", effort: "high", permissionMode: "default" },
    ]);
  });

  it("sends an image inline beside the text, and a plain text when there is none (MIN-1203)", async () => {
    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high") });
    await cli.protocol.initialize({ model: null, effort: null });
    await cli.protocol.send("Look", { model: null, effort: null }, [{ path: "/data/s1/shot.png", name: "shot.png", mime: "image/png", data: new Uint8Array([104, 105]) }, { path: "/data/s1/notes.txt", name: "notes.txt", mime: "text/plain", data: new Uint8Array([1]) }]);
    expect(cli.written.at(-1)?.message.content).toEqual([
      { type: "text", text: "Look" },
      { type: "image", source: { type: "base64", media_type: "image/png", data: "aGk=" } },
    ]);
    await cli.protocol.send("Again", { model: null, effort: null }, [{ path: "/data/s1/notes.txt", name: "notes.txt", mime: "text/plain", data: new Uint8Array([1]) }]);
    expect(cli.written.at(-1)?.message.content).toBe("Again");
  });

  it("switches model and effort before a turn that changes them, and only then", async () => {
    const answers: Record<string, Json> = { initialize: INITIALIZE, get_settings: settings("claude-sonnet-5-5", "low") };
    const cli = fakeCli(answers);
    await cli.protocol.initialize({ model: "sonnet", effort: "low" });
    await cli.protocol.send("one", { model: "sonnet", effort: "low" });
    expect(cli.requests().map((request) => request.subtype)).toEqual(["initialize", "get_settings"]);
    expect(cli.written.at(-1)).toEqual({ type: "user", message: { role: "user", content: "one" },
      parent_tool_use_id: null, session_id: "" });

    answers.get_settings = settings("claude-opus-5-5", "high");
    await cli.protocol.send("two", { model: "opus", effort: "high" });
    expect(cli.requests().slice(2)).toEqual([
      { subtype: "set_model", model: "opus" },
      { subtype: "apply_flag_settings", settings: { effortLevel: "high" } },
      { subtype: "get_settings" },
    ]);
    expect(cli.written.at(-1)?.message.content).toBe("two");

    cli.receive({ type: "system", subtype: "init", session_id: "native-1", permissionMode: "acceptEdits" });
    const started = cli.events.find((event) => event.type === "turn_started");
    expect(started).toMatchObject({ model: "claude-opus-5-5", effort: "high", permissionMode: "acceptEdits" });
    expect(JSON.stringify(cli.events)).not.toContain(SECRET);
  });

  it("asks how large the context is when a turn starts, and goes without an older CLI's answer (MIN-1327)", async () => {
    const run = async (cli: ReturnType<typeof fakeCli>) => {
      cli.receive({ type: "system", subtype: "init", session_id: "native-1", model: "claude-opus-5-6" });
      await new Promise((resolve) => setTimeout(resolve));
      cli.receive({ type: "assistant", message: { id: "m", usage: { input_tokens: 40_000, output_tokens: 1 },
        content: [{ type: "text", text: "Hi" }] } });
      cli.receive({ type: "result", subtype: "success", modelUsage: { "claude-opus-5-6": { contextWindow: 1_000_000 } } });
      expect(cli.requests()).toEqual([{ subtype: "get_context_usage" }]);
      return cli.events.at(-1);
    };
    expect(await run(fakeCli({ get_context_usage: { maxTokens: 400_000 } })))
      .toMatchObject({ context: { usedTokens: 40_001, windowTokens: 400_000 } });
    expect(await run(fakeCli({}, { get_context_usage: "Unsupported control request subtype" })))
      .toMatchObject({ context: { usedTokens: 40_001, windowTokens: 1_000_000 } });
  });

  it("switches the permission mode before a turn when it differs from the CLI's", async () => {
    const answers: Record<string, Json> = { initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high"),
      set_permission_mode: { mode: "acceptEdits" } };
    const cli = fakeCli(answers);
    await cli.protocol.initialize();
    await cli.protocol.send("one", { model: null, effort: null, permissionMode: "default" });
    expect(cli.requests().map((request) => request.subtype)).toEqual(["initialize", "get_settings"]);

    await cli.protocol.send("two", { model: null, effort: null, permissionMode: "acceptEdits" });
    expect(cli.requests().slice(2)).toEqual([{ subtype: "set_permission_mode", mode: "acceptEdits" }]);
    expect(cli.written.at(-1)?.message.content).toBe("two");
    cli.receive({ type: "system", subtype: "init", session_id: "native-1" });
    expect(cli.events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "acceptEdits" });

    // Now the CLI's own mode: nothing to switch.
    await cli.protocol.send("three", { model: null, effort: null, permissionMode: "acceptEdits" });
    expect(cli.requests().filter((request) => request.subtype === "set_permission_mode")).toHaveLength(1);
  });

  it("shows a refused permission mode in the CLI's words and sends nothing in another one (MIN-1275)", async () => {
    const refusal = "Cannot set permission mode to bypassPermissions because the session was not launched with --dangerously-skip-permissions";
    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high") },
      { set_permission_mode: refusal });
    await cli.protocol.initialize();
    await cli.protocol.send("go", { model: null, effort: null, permissionMode: "bypassPermissions" }, [], "sent");
    expect(cli.events).toEqual([{ type: "error", message: refusal }, { type: "message_failed", messageId: "sent" }]);
    expect(cli.written.some((line) => line.type === "user")).toBe(false);
    await cli.protocol.send("go", { model: null, effort: null, permissionMode: "default" });
    expect(cli.written.at(-1)?.message.content).toBe("go");
  });

  it("switches the mode of a running turn, one change after the other (MIN-1317)", async () => {
    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high") });
    await cli.protocol.initialize();
    await cli.protocol.send("go", { model: null, effort: null, permissionMode: "default" });
    cli.receive({ type: "system", subtype: "init", session_id: "native-1" });
    const before = cli.written.length;
    // Back to the first mode before the CLI answered: the last pick is the one that holds.
    const picks = await Promise.all(["bypassPermissions", "default"].map((mode) => cli.protocol.setPermissionMode(mode)));
    expect(picks).toEqual([true, true]);
    expect(cli.written.slice(before).map((line) => line.request)).toEqual([
      { subtype: "set_permission_mode", mode: "bypassPermissions" }, { subtype: "set_permission_mode", mode: "default" }]);
  });

  it("says a refused change in the CLI's words and keeps the mode it had (MIN-1317)", async () => {
    const cli = fakeCli({ initialize: INITIALIZE }, { set_permission_mode: "auto mode is unavailable" });
    await cli.protocol.initialize();
    expect(await cli.protocol.setPermissionMode("auto")).toBe(false);
    expect(cli.events).toEqual([{ type: "error", message: "auto mode is unavailable" }]);
    // Still in its own mode: a turn in it needs no switch.
    await cli.protocol.send("go", { model: null, effort: null, permissionMode: "default" });
    expect(cli.written.at(-1)?.message.content).toBe("go");
  });

  it("stays in the mode picked when the agent enters plan mode by itself (MIN-1360)", async () => {
    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high") });
    await cli.protocol.initialize();
    expect(cli.protocol.permissionMode).toBe("default");
    await cli.protocol.send("go", { model: null, effort: null, permissionMode: "bypassPermissions" });
    cli.receive({ type: "system", subtype: "init", session_id: "native-1", permissionMode: "bypassPermissions" });
    cli.receive({ type: "system", subtype: "status", permissionMode: "plan" });
    expect(cli.protocol.permissionMode).toBe("bypassPermissions");
    await cli.protocol.setPermissionMode("default");
    expect(cli.protocol.permissionMode).toBe("default");
  });

  it("goes back to the CLI's default model when the choice is cleared", async () => {
    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", "high") });
    await cli.protocol.initialize({ model: "sonnet", effort: "high" });
    await cli.protocol.send("hi", { model: null, effort: "high" });
    expect(cli.requests().slice(2)).toEqual([{ subtype: "set_model" }, { subtype: "get_settings" }]);
  });

  it("interrupts the running turn and ends it as interrupted", async () => {
    const cli = fakeCli({ initialize: INITIALIZE, interrupt: { still_queued: [] } });
    await cli.protocol.initialize();
    await cli.protocol.send("count", { model: null, effort: null });
    cli.receive({ type: "system", subtype: "init", session_id: "native-1" });
    await cli.protocol.interrupt();
    expect(cli.requests().at(-1)).toEqual({ subtype: "interrupt" });
    cli.receive({ type: "result", subtype: "error_during_execution", is_error: true, session_id: "native-1" });
    expect(cli.events.at(-1)).toEqual({ type: "turn_finished", turnId: "turn-1", reason: "interrupted" });
  });

  it("asks approval and answers allow with the tool's input, deny with a message", async () => {
    const cli = fakeCli({ initialize: INITIALIZE });
    await cli.protocol.initialize();
    const input = { command: "rm -rf build", description: "Clean" };
    cli.receive({ type: "control_request", request_id: "r1",
      request: { subtype: "can_use_tool", tool_name: "Bash", input, tool_use_id: "toolu_1" } });
    cli.receive({ type: "control_request", request_id: "r2",
      request: { subtype: "can_use_tool", tool_name: "Bash", input, tool_use_id: "toolu_2" } });
    expect(cli.events).toEqual([
      { type: "approval", requestId: "r1", toolId: "toolu_1", tool: "Bash", summary: "rm -rf build" },
      { type: "approval", requestId: "r2", toolId: "toolu_2", tool: "Bash", summary: "rm -rf build" },
    ]);

    cli.protocol.respond("r1", { kind: "approval", decision: "allow" });
    cli.protocol.respond("r2", { kind: "approval", decision: "deny" });
    cli.protocol.respond("r2", { kind: "approval", decision: "allow" });
    expect(cli.written.filter((m) => m.type === "control_response").map((m) => m.response)).toEqual([
      { subtype: "success", request_id: "r1", response: { behavior: "allow", updatedInput: input } },
      { subtype: "success", request_id: "r2", response: { behavior: "deny", message: "The user denied this action." } },
    ]);
  });

  it("answers a question under the CLI's own question text", async () => {
    const cli = fakeCli({ initialize: INITIALIZE });
    await cli.protocol.initialize();
    const input = { questions: [
      { question: "Which name?", header: "Name", multiSelect: false,
        options: [{ label: "subtract (Recommended)", description: "" }, { label: "minus", description: "" }] },
      { question: "Which files?", header: "Files", multiSelect: true,
        options: [{ label: "a.js", description: "" }, { label: "b.js", description: "" }] },
    ] };
    cli.receive({ type: "control_request", request_id: "q1",
      request: { subtype: "can_use_tool", tool_name: "AskUserQuestion", input, tool_use_id: "toolu_q" } });
    expect(cli.events[0]).toMatchObject({ type: "question", requestId: "q1" });

    cli.protocol.respond("q1", { kind: "question", answers: [
      { question: "Which name?", answer: "subtract" },
      { question: "Which files?", answer: "a.js, b.js" },
    ] });
    expect(cli.written.at(-1)?.response).toEqual({ subtype: "success", request_id: "q1", response: {
      behavior: "allow",
      updatedInput: { ...input, answers: { "Which name?": "subtract", "Which files?": "a.js, b.js" } },
    } });
  });

  it("refuses a control request it does not handle so the CLI does not wait", () => {
    const cli = fakeCli();
    cli.receive({ type: "control_request", request_id: "x1", request: { subtype: "elicitation" } });
    expect(cli.written).toEqual([{ type: "control_response",
      response: { subtype: "error", request_id: "x1", error: "Unsupported request" } }]);
  });

  it("fails pending requests when the process ends", async () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo" });
    const protocol = new ClaudeProtocol({ parser, emit: () => {}, write: () => true });
    const pending = protocol.initialize();
    protocol.close();
    await expect(pending).rejects.toThrow("Claude Code stopped.");
    await expect(protocol.interrupt()).rejects.toThrow("Claude Code stopped.");
  });
});

describe("fast mode", () => {
  it("starts in fast mode through a flag setting, and switches it before a turn that changes it", async () => {
    expect(claudeArgs({ fast: true }).slice(-2)).toEqual(["--settings", JSON.stringify({ fastMode: true })]);
    expect(claudeArgs({ fast: false })).not.toContain("--settings");

    const cli = fakeCli({ initialize: INITIALIZE, get_settings: settings("claude-opus-5-5", null) });
    await cli.protocol.initialize({ model: null, effort: null }, true);
    await cli.protocol.send("one", { model: null, effort: null, fast: true });
    await cli.protocol.send("two", { model: null, effort: null });
    expect(cli.requests().map((request) => request.subtype)).toEqual(["initialize", "get_settings"]);

    await cli.protocol.send("three", { model: null, effort: null, fast: false });
    expect(cli.requests().slice(2)).toEqual([{ subtype: "apply_flag_settings", settings: { fastMode: false } }]);
    expect(cli.written.at(-1)?.message.content).toBe("three");
  });

  it("reads the plan's usage with get_usage", async () => {
    const cli = fakeCli({ get_usage: { rate_limits_available: true } });
    await expect(cli.protocol.usage()).resolves.toEqual({ rate_limits_available: true });
    expect(cli.requests()).toEqual([{ subtype: "get_usage", skip_behaviors: true }]);
  });
});

/** As Claude Code 2.1.354 reports a shell command: a task, whether the agent waits for it or not. */
describe("a command left in the background (MIN-1334)", () => {
  const call = (id: string, command: string) => ({ type: "assistant", message: { id: `msg_${id}`,
    content: [{ type: "tool_use", id, name: "Bash", input: { command } }] } });
  const started = (task: string, tool: string, is_backgrounded: boolean) => ({ type: "system", subtype: "task_started",
    task_id: task, tool_use_id: tool, task_type: "local_bash", is_backgrounded });
  const changed = (...tasks: string[]) => ({ type: "system", subtype: "background_tasks_changed",
    tasks: tasks.map((task_id) => ({ task_id, task_type: "local_bash" })) });
  const ended = (task: string, tool: string, status: string) => ({ type: "system", subtype: "task_notification",
    task_id: task, tool_use_id: tool, status, output_file: "/private/tmp/claude/tasks/b1.output" });
  const states = (events: CodeEventInput[]) => events.flatMap((event) => event.type === "background_command" ? [[event.toolId, event.state]] : []);

  it("says how it ends, and stops the task behind the call", async () => {
    const cli = fakeCli();
    cli.receive(call("dev", "npm run dev"));
    cli.receive(changed("b1"));
    cli.receive(started("b1", "dev", true));
    cli.receive(changed("b1"));
    expect(states(cli.events)).toEqual([["dev", "running"]]);
    expect(await cli.protocol.stopCommand("other")).toBe(false);
    expect(await cli.protocol.stopCommand("dev")).toBe(true);
    expect(cli.requests().at(-1)).toEqual({ subtype: "stop_task", task_id: "b1" });

    cli.receive({ type: "system", subtype: "task_updated", task_id: "b1", patch: { status: "killed" } });
    cli.receive(ended("b1", "dev", "stopped"));
    cli.receive(changed());
    expect(states(cli.events)).toEqual([["dev", "running"], ["dev", "interrupted"]]);
    expect(await cli.protocol.stopCommand("dev")).toBe(false);
    expect(JSON.stringify(cli.events)).not.toContain("/private/tmp");
  });

  it("leaves out one the agent waits for, until it moves to the background", () => {
    const cli = fakeCli();
    cli.receive(call("short", "npm test"));
    cli.receive(started("b1", "short", false));
    cli.receive(ended("b1", "short", "completed"));
    cli.receive(call("long", "npm run build"));
    cli.receive(started("b2", "long", false));
    expect(states(cli.events)).toEqual([]);
    cli.receive(changed("b2"));
    cli.receive(ended("b2", "long", "failed"));
    expect(states(cli.events)).toEqual([["long", "running"], ["long", "error"]]);
  });

  it("survives a stopped turn, and closes one whose end was lost", async () => {
    const cli = fakeCli();
    cli.receive(call("dev", "npm run dev"));
    cli.receive(started("b1", "dev", true));
    await cli.protocol.interrupt();
    cli.receive({ type: "result", subtype: "error_during_execution", is_error: true });
    expect(states(cli.events)).toEqual([["dev", "running"]]);
    cli.receive(changed());
    expect(states(cli.events)).toEqual([["dev", "running"], ["dev", "done"]]);
  });
});

describe("a message sent while a command runs (MIN-1406)", () => {
  it("carries its id, and is read once Claude Code gives it to the model", async () => {
    const { protocol, written, receive, events } = fakeCli({ initialize: INITIALIZE });
    await protocol.send("Faster", { model: null, effort: null }, [], "msg");
    expect(written.at(-1)).toMatchObject({ type: "user", uuid: "msg" });
    receive({ type: "command_lifecycle", command_uuid: "msg", state: "queued" });
    expect(events).toEqual([]);
    receive({ type: "command_lifecycle", command_uuid: "msg", state: "started" });
    expect(events).toEqual([{ type: "message_read", messageId: "msg" }]);
  });

  it("moves each command by its call, and says when Claude Code is not ready to", async () => {
    const ready = fakeCli({ background_tasks: { backgrounded: true } });
    expect(await ready.protocol.backgroundCalls(["tests", "build"])).toBe(true);
    expect(ready.requests()).toEqual([
      { subtype: "background_tasks", tool_use_id: "tests" }, { subtype: "background_tasks", tool_use_id: "build" },
    ]);
    expect(await fakeCli({ background_tasks: { backgrounded: false } }).protocol.backgroundCalls(["tests"])).toBe(false);
    await expect(fakeCli({}, { background_tasks: "disabled" }).protocol.backgroundCalls(["tests"])).rejects.toThrow("disabled");
  });
});
