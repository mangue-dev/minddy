import { describe, expect, it, vi } from "vitest";
import { CodexClient, codexTrustArgs } from "./codex-protocol";
import type { CodeEventInput } from "./events";

/**
 * The `codex app-server` client over a fake transport: what it writes for a
 * start, a turn, an interrupt, answers to the CLI's requests and a resume,
 * with the CLI's answers shaped as recorded in `fixtures/codex/`.
 */

type Json = Record<string, unknown>;
type Reply = Json | Error | ((params: Json) => Json) | undefined;

const THREAD = { thread: { id: "th-1", cliVersion: "0.178.0" }, model: "gpt-6-luna",
  reasoningEffort: "medium", approvalPolicy: "on-request" };
const SIGNED_IN = { account: { type: "chatgpt" }, requiresOpenaiAuth: true };

function harness(replies: Record<string, Reply> = {}) {
  const written: Json[] = [];
  const events: CodeEventInput[] = [];
  const stop = vi.fn();
  const all: Record<string, Reply> = {
    initialize: {}, "thread/start": THREAD, "thread/resume": THREAD, "config/read": { config: {} }, "account/read": SIGNED_IN,
    "turn/start": { turn: { id: "turn-1" } }, "turn/interrupt": {}, "thread/backgroundTerminals/clean": {},
    ...replies,
  };
  const client: CodexClient = new CodexClient({
    cwd: "/repo",
    clientVersion: "1.2.3",
    emit: (event) => events.push(event),
    stop,
    write: (line) => {
      const message = JSON.parse(line) as Json;
      written.push(message);
      const reply = typeof message.method === "string" && message.id !== undefined ? all[message.method] : undefined;
      if (reply === undefined) return;
      queueMicrotask(() => client.receive(JSON.stringify(reply instanceof Error
        ? { id: message.id, error: { code: -32600, message: reply.message } }
        : { id: message.id, result: typeof reply === "function" ? reply(message.params as Json) : reply })));
    },
  });
  const push = (message: Json) => client.receive(JSON.stringify(message));
  const sent = (method: string) => written.filter((message) => message.method === method);
  return { client, written, events, push, sent, stop };
}

async function opened(replies?: Record<string, Reply>, resumeId: string | null = null) {
  const h = harness(replies);
  await h.client.initialize();
  await h.client.open({ resumeId, model: null });
  return h;
}

describe("codex protocol client", () => {
  it("starts with the handshake and a thread that leaves the person's settings alone", async () => {
    const { written, events } = await opened();
    expect(written.slice(0, 3)).toEqual([
      { method: "initialize", id: 1, params: { clientInfo: { name: "minddy", title: "minddy", version: "1.2.3" },
        capabilities: { experimentalApi: true } } },
      { method: "initialized" },
      { method: "thread/start", id: 2, params: { cwd: "/repo", config: { "tools.update_plan.enabled": true } } },
    ]);
    expect(written.every((message) => !("jsonrpc" in message))).toBe(true);
    expect(events).toEqual([{ type: "session", nativeSessionId: "th-1", cliVersion: "0.178.0" }]);
  });

  it("hands Codex an image sent with a message by its path (MIN-1203)", async () => {
    const { client, sent } = await opened();
    await client.send("Look", { model: null, effort: null }, [{ path: "/data/s1/shot.png", name: "shot.png", mime: "image/png", data: new Uint8Array([104, 105]) }, { path: "/data/s1/notes.txt", name: "notes.txt", mime: "text/plain", data: new Uint8Array([1]) }]);
    expect(sent("turn/start")[0].params).toMatchObject({ input: [
      { type: "text", text: "Look", text_elements: [] },
      { type: "localImage", path: "/data/s1/shot.png" },
    ] });
  });

  describe("\"/\" commands (MIN-1205)", () => {
    // As `skills/list` answers for a folder.
    const SKILLS = { data: [{ cwd: "/repo", errors: [], skills: [
      { name: "pdf", description: "Work with PDF files", path: "/home/me/.codex/skills/pdf/SKILL.md", scope: "user", enabled: true },
      { name: "off", description: "Turned off", path: "/home/me/.codex/skills/off/SKILL.md", scope: "user", enabled: false },
    ] }] };

    it("runs /compact and /review through their own requests, the review's words as its instructions", async () => {
      const { client, sent } = await opened({ "thread/compact/start": {}, "review/start": { turn: { id: "turn-r" } } });
      await client.send("/compact", { model: null, effort: null });
      expect(sent("thread/compact/start")[0].params).toEqual({ threadId: "th-1" });
      await client.send("/review", { model: null, effort: null });
      await client.send("/review only the parser", { model: null, effort: null });
      expect(sent("review/start").map((message) => message.params)).toEqual([
        { threadId: "th-1", target: { type: "uncommittedChanges" } },
        { threadId: "th-1", target: { type: "custom", instructions: "only the parser" } },
      ]);
      expect(sent("turn/start")).toHaveLength(0);
    });

    it("hands a skill over with the message, and sends any other \"/\" text as is", async () => {
      const { client, sent, push } = await opened({ "skills/list": SKILLS });
      await client.send("/pdf extract the tables", { model: null, effort: null });
      expect(sent("skills/list")[0].params).toEqual({ cwds: ["/repo"] });
      expect(sent("turn/start")[0].params).toMatchObject({ input: [
        { type: "skill", name: "pdf", path: "/home/me/.codex/skills/pdf/SKILL.md" },
        { type: "text", text: "/pdf extract the tables", text_elements: [] },
      ] });
      push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "completed" } } });
      await client.send("/off now", { model: null, effort: null });
      expect(sent("turn/start")[1].params).toMatchObject({ input: [{ type: "text", text: "/off now", text_elements: [] }] });
    });

    it("offers its own commands, then the enabled skills", async () => {
      const { client } = await opened({ "model/list": { data: [] }, "skills/list": SKILLS });
      expect((await client.capabilities()).commands).toEqual([
        { name: "compact", description: "" },
        { name: "review", description: "" },
        { name: "pdf", description: "Work with PDF files" },
      ]);
    });
  });

  it("starts each turn with the model and effort chosen for it", async () => {
    const { client, sent, events, push } = await opened();
    await client.send("Add subtract", { model: "gpt-5.6-luna", effort: "low" });
    expect(sent("account/read")).toHaveLength(1);
    expect(sent("turn/start")[0].params).toEqual({ threadId: "th-1",
      input: [{ type: "text", text: "Add subtract", text_elements: [] }], model: "gpt-5.6-luna", effort: "low" });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    expect(events.at(-1)).toEqual({ type: "turn_started", turnId: "turn-1", model: "gpt-5.6-luna", effort: "low",
      permissionMode: "on-request" });

    push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "completed" } } });
    // A turn with the CLI's defaults sends neither, and the sign-in is not asked again.
    await client.send("Again", { model: null, effort: null });
    expect(sent("turn/start")[1].params).not.toHaveProperty("model");
    expect(sent("turn/start")[1].params).not.toHaveProperty("effort");
    expect(sent("account/read")).toHaveLength(1);
  });

  it("puts the thread in a permission preset with the turn that changes it, and only then", async () => {
    const { client, sent, events, push } = await opened({ "thread/start": { ...THREAD, sandbox: { type: "workspaceWrite" } } });
    // The person's own settings already make the `auto` preset: nothing to send.
    await client.send("One", { model: null, effort: null, permissionMode: "auto" });
    expect(sent("turn/start")[0].params).not.toHaveProperty("approvalPolicy");
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    expect(events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "auto" });
    push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "completed" } } });

    await client.send("Two", { model: null, effort: null, permissionMode: "ask" });
    expect(sent("turn/start")[1].params).toMatchObject({ approvalPolicy: "untrusted",
      sandboxPolicy: { type: "workspaceWrite" }, approvalsReviewer: "user" });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-2" } } });
    expect(events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "ask" });
    push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-2", status: "completed" } } });

    await client.send("Three", { model: null, effort: null, permissionMode: "full-access" });
    expect(sent("turn/start")[2].params).toMatchObject({ approvalPolicy: "never", sandboxPolicy: { type: "dangerFullAccess" } });
    expect(sent("turn/start")[2].params).not.toHaveProperty("approvalsReviewer");
    // Codex confirms what the thread now runs with.
    push({ method: "thread/settings/updated", params: { threadId: "th-1",
      threadSettings: { approvalPolicy: "never", sandboxPolicy: { type: "dangerFullAccess" } } } });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-3" } } });
    expect(events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "full-access" });
  });

  it("holds full access from the running turn on, any other mode from the next one (MIN-1360)", async () => {
    const { client, sent, push } = await opened({ "thread/start": { ...THREAD, sandbox: { type: "workspaceWrite" } } });
    expect(client.setPermissionMode("full-access")).toBe("next_turn");
    expect(client.permissionMode).toBe("auto");
    await client.send("One", { model: null, effort: null, permissionMode: "auto" });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });

    expect(client.setPermissionMode("full-access")).toBe(true);
    expect(client.permissionMode).toBe("full-access");
    // Changed back: the turn asks again, in the mode it started in.
    expect(client.setPermissionMode("ask")).toBe("next_turn");
    expect(client.permissionMode).toBe("auto");
    client.setPermissionMode("full-access");
    push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "completed" } } });

    // Codex itself still has to be told.
    await client.send("Two", { model: null, effort: null, permissionMode: "full-access" });
    expect(sent("turn/start")[1].params).toMatchObject({ approvalPolicy: "never", sandboxPolicy: { type: "dangerFullAccess" } });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-2" } } });
    expect(client.setPermissionMode("ask")).toBe("next_turn");
    expect(client.permissionMode).toBe("full-access");
  });

  it("reports a policy that makes no preset by its own name, and leaves it alone", async () => {
    const { client, sent, events, push } = await opened({ "thread/start": { ...THREAD, approvalPolicy: "untrusted",
      sandbox: { type: "readOnly" } } });
    await client.send("One", { model: null, effort: null, permissionMode: "untrusted" });
    expect(sent("turn/start")[0].params).not.toHaveProperty("approvalPolicy");
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    expect(events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "untrusted" });
  });

  it("adds a message sent while a turn runs to that turn", async () => {
    const { client, sent, push } = await opened({ "turn/steer": { turnId: "turn-1" } });
    await client.send("Count", { model: null, effort: null });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    await client.send("Count to five instead", { model: null, effort: null });
    expect(sent("turn/steer")[0].params).toEqual({ threadId: "th-1", expectedTurnId: "turn-1",
      input: [{ type: "text", text: "Count to five instead", text_elements: [] }] });
    expect(sent("turn/start")).toHaveLength(1);
  });

  it("does not start a turn when Codex is not signed in", async () => {
    const { client, sent, events } = await opened({ "account/read": { account: null, requiresOpenaiAuth: true } });
    await client.send("Hello", { model: null, effort: null });
    expect(sent("turn/start")).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({ type: "error", code: "not_signed_in" });
  });

  it("interrupts the running turn, then the shell commands it left running", async () => {
    const { client, written, push } = await opened();
    await client.send("Count", { model: null, effort: null });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    await client.interrupt();
    expect(written.slice(-2).map((message) => [message.method, message.params])).toEqual([
      ["turn/interrupt", { threadId: "th-1", turnId: "turn-1" }],
      ["thread/backgroundTerminals/clean", { threadId: "th-1" }],
    ]);
  });

  it("answers approvals, refusing without stopping the turn", async () => {
    const { client, written, events, push } = await opened();
    push({ method: "item/commandExecution/requestApproval", id: 0, params: { threadId: "th-1", itemId: "exec-1",
      command: "/bin/zsh -lc pwd", commandActions: [{ type: "unknown", command: "pwd" }],
      availableDecisions: ["accept", "cancel"] } });
    push({ method: "item/fileChange/requestApproval", id: 1, params: { threadId: "th-1", itemId: "exec-2",
      reason: null } });
    const approvals = events.filter((event) => event.type === "approval");
    expect(approvals).toEqual([
      { type: "approval", requestId: "exec-1:0", toolId: "exec-1", tool: "shell", summary: "pwd" },
      { type: "approval", requestId: "exec-2:1", toolId: "exec-2", tool: "apply_patch", summary: "" },
    ]);
    client.respond("exec-1:0", { kind: "approval", decision: "deny" });
    client.respond("exec-2:1", { kind: "approval", decision: "allow" });
    expect(written.slice(-2)).toEqual([{ id: 0, result: { decision: "decline" } }, { id: 1, result: { decision: "accept" } }]);
  });

  it("maps the person's answers back to the question ids", async () => {
    const { client, written, events, push } = await opened();
    push({ method: "item/tool/requestUserInput", id: 4, params: { threadId: "th-1", itemId: "exec-9", questions: [
      { id: "arithmetic_function", header: "Function", question: "Which function?", isOther: true, isSecret: false,
        options: [{ label: "subtract", description: "" }, { label: "multiply", description: "" }] },
    ] } });
    const question = events.find((event) => event.type === "question");
    expect(question).toMatchObject({ requestId: "exec-9:4" });
    client.respond("exec-9:4", { kind: "question", answers: [{ question: "Which function?", answer: "subtract" }] });
    expect(written.at(-1)).toEqual({ id: 4, result: { answers: { arithmetic_function: { answers: ["subtract"] } } } });
  });

  it("refuses a request it does not handle instead of leaving the CLI waiting", async () => {
    const { written, events, push } = await opened();
    const before = events.length;
    push({ method: "item/tool/call", id: 7, params: { threadId: "th-1", tool: "x" } });
    expect(written.at(-1)).toMatchObject({ id: 7, error: { code: -32601 } });
    expect(events).toHaveLength(before);
  });

  it("resumes the CLI's thread, or starts a new one when it cannot", async () => {
    const resumed = await opened({}, "th-1");
    expect(resumed.sent("thread/resume")[0].params).toEqual({ threadId: "th-1", excludeTurns: true, cwd: "/repo",
      config: { "tools.update_plan.enabled": true } });
    expect(resumed.sent("thread/start")).toHaveLength(0);

    const fresh = await opened({ "thread/resume": new Error("no rollout found"),
      "thread/start": { thread: { id: "th-2" } } }, "gone");
    expect(fresh.events.map((event) => event.type)).toEqual(["error", "session"]);
    expect(fresh.events[0]).toMatchObject({ code: "resume_failed" });
    expect(fresh.events[1]).toMatchObject({ nativeSessionId: "th-2" });
  });

  it("starts a side chat from a copy of a thread, and refuses when it cannot be copied (MIN-1279)", async () => {
    const h = harness({ "thread/fork": { thread: { id: "th-copy" } } });
    await h.client.initialize();
    await h.client.open({ resumeId: null, forkId: "th-1", model: null });
    expect(h.sent("thread/fork")[0].params).toMatchObject({ threadId: "th-1", excludeTurns: true, deferGoalContinuation: true });
    expect(h.sent("thread/start")).toHaveLength(0);
    expect(h.events[0]).toMatchObject({ type: "session", nativeSessionId: "th-copy" });

    const gone = harness({ "thread/fork": new Error("no rollout found") });
    await gone.client.initialize();
    await expect(gone.client.open({ resumeId: null, forkId: "gone", model: null })).rejects.toThrow("no rollout found");
    expect(gone.sent("thread/start")).toHaveLength(0);
  });

  it("gives minddy's MCP server to the thread it starts and to the one it resumes", async () => {
    const mcp = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };
    const config = { mcp_servers: { minddy: { url: mcp.url, http_headers: { Authorization: "Bearer mdyat_test" }, enabled: true } },
      "tools.update_plan.enabled": true };
    const { client, sent, events, push } = harness();
    await client.initialize();
    await client.open({ resumeId: null, model: null, mcp });
    expect(sent("thread/start")[0].params).toEqual({ cwd: "/repo", config });
    const failed = (name: string) => push({ method: "mcpServer/startupStatus/updated",
      params: { threadId: "th-1", name, status: "failed", error: "connection refused", failureReason: null } });
    failed("figma");
    expect(events).toHaveLength(1);
    failed("minddy");
    expect(events.at(-1)).toEqual({ type: "error", code: "mcp_unavailable",
      message: "Codex could not connect to minddy: connection refused" });
    // Codex reports the same failure again for the turn.
    failed("minddy");
    expect(events).toHaveLength(2);

    const resumed = harness();
    await resumed.client.initialize();
    await resumed.client.open({ resumeId: "th-1", model: null, mcp });
    expect(resumed.sent("thread/resume")[0].params).toMatchObject({ threadId: "th-1", config });
  });

  const MCP = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };
  const SERVER = { url: MCP.url, http_headers: { Authorization: "Bearer mdyat_test" }, enabled: true };
  const OWN = { config: { mcp_servers: { minddy: { url: MCP.url, bearer_token_env_var: "MINE" }, "my.db": { command: "db" } } } };
  const starting = (name: string) => ({ method: "mcpServer/startupStatus/updated", params: { threadId: "th-1", name, status: "starting" } });

  it("turns off each of the machine's MCP servers in a teammate's conversation (MIN-1215, MIN-1275)", async () => {
    const { client, sent, events, push } = harness({ "config/read": OWN });
    await client.initialize();
    await client.open({ resumeId: null, model: null, mcp: MCP, mcpAlone: true });
    // Codex merges the settings it is given: a server left out would still start.
    expect(sent("thread/start")[0].params).toEqual({ cwd: "/repo", config: {
      features: { apps: false, plugins: false },
      mcp_servers: { minddy: { enabled: false }, "my.db": { enabled: false }, minddy_session: SERVER },
      "tools.update_plan.enabled": true } });
    push(starting("minddy_session"));
    push({ method: "item/started", params: { threadId: "th-1", item: { id: "m1", type: "mcpToolCall", server: "minddy_session", tool: "minddy_get_issue" } } });
    expect(events.at(-1)).toMatchObject({ type: "tool_started", tool: { server: "minddy" } });

    const without = harness({ "config/read": OWN });
    await without.client.initialize();
    await without.client.open({ resumeId: "th-1", model: null, mcpAlone: true });
    expect(without.sent("thread/resume")[0].params).toMatchObject({ config: {
      mcp_servers: { minddy: { enabled: false }, "my.db": { enabled: false } } } });
  });

  it("starts no teammate's conversation when the machine's servers cannot be kept out (MIN-1275)", async () => {
    const unread = harness({ "config/read": new Error("invalid config") });
    await unread.client.initialize();
    await expect(unread.client.open({ resumeId: null, model: null, mcp: MCP, mcpAlone: true })).rejects.toThrow("invalid config");
    expect(unread.sent("thread/start")).toEqual([]);

    const early = harness({ "thread/start": () => {
      early.push(starting("from-a-plugin"));
      return THREAD;
    } });
    await early.client.initialize();
    await expect(early.client.open({ resumeId: null, model: null, mcp: MCP, mcpAlone: true })).rejects.toThrow("from-a-plugin");

    const late = harness();
    await late.client.initialize();
    await late.client.open({ resumeId: null, model: null, mcp: MCP, mcpAlone: true });
    late.push(starting("from-a-plugin"));
    expect(late.stop).toHaveBeenCalledOnce();
    expect(late.events.at(-1)).toMatchObject({ type: "error", message: expect.stringContaining("from-a-plugin") });
  });

  it("keeps the person's servers in their own conversation, but never sends their own minddy token (MIN-1275)", async () => {
    const { client, sent, push, stop } = harness({ "config/read": OWN });
    await client.initialize();
    await client.open({ resumeId: null, model: null, mcp: MCP });
    expect(sent("thread/start")[0].params).toEqual({ cwd: "/repo", config: {
      mcp_servers: { minddy: { enabled: false }, minddy_session: SERVER }, "tools.update_plan.enabled": true } });
    push(starting("my.db"));
    expect(stop).not.toHaveBeenCalled();
  });

  it("trusts folders for the process, and runs their hooks in a new thread and a resumed one (MIN-1345)", async () => {
    expect(codexTrustArgs([])).toEqual([]);
    expect(codexTrustArgs(["/repo", 'C:\\a "b"'])).toEqual(["-c",
      'projects={"/repo"={trust_level="trusted"},"C:\\\\a \\"b\\""={trust_level="trusted"}}']);

    const { client, sent } = harness();
    await client.initialize();
    await client.open({ resumeId: null, model: null, trustFolders: ["/repo"] });
    await client.open({ resumeId: "th-1", model: null, trustFolders: ["/repo"] });
    await client.open({ resumeId: null, model: null });
    expect(sent("thread/start")[0].params).toMatchObject({ config: { bypass_hook_trust: true } });
    expect(sent("thread/resume")[0].params).toMatchObject({ config: { bypass_hook_trust: true } });
    expect(sent("thread/start")[1].params).not.toHaveProperty("config.bypass_hook_trust");
  });

  it("gives what minddy tells the agent as developer instructions, to a new thread and a resumed one (MIN-1205)", async () => {
    const { client, sent } = harness();
    await client.initialize();
    await client.open({ resumeId: null, model: null, instructions: "You are running inside minddy." });
    expect(sent("thread/start")[0].params).toEqual({ cwd: "/repo", config: { "tools.update_plan.enabled": true },
      developerInstructions: "You are running inside minddy." });

    const resumed = harness();
    await resumed.client.initialize();
    await resumed.client.open({ resumeId: "th-1", model: null, instructions: "You are running inside minddy." });
    expect(resumed.sent("thread/resume")[0].params)
      .toMatchObject({ threadId: "th-1", developerInstructions: "You are running inside minddy." });
  });

  it("asks the person before an MCP tool that writes, and declines what a server asks itself", async () => {
    const { client, written, events, push } = await opened();
    const request = (id: number, meta: Json | null) => push({ id, method: "mcpServer/elicitation/request", params: {
      threadId: "th-1", turnId: "turn-1", serverName: "minddy", mode: "form", _meta: meta,
      message: 'Allow the minddy MCP server to run tool "minddy_add_comment"?',
      requestedSchema: { type: "object", properties: {} } } });
    const toolCall = { codex_approval_kind: "mcp_tool_call", tool_params: { issue: "MIN-42" } };
    request(0, toolCall);
    expect(events.at(-1)).toEqual({ type: "approval", requestId: "turn-1:0", tool: "minddy: minddy_add_comment",
      summary: '{"issue":"MIN-42"}' });
    client.respond("turn-1:0", { kind: "approval", decision: "allow" });
    expect(written.at(-1)).toEqual({ id: 0, result: { action: "accept", content: {}, _meta: null } });
    request(1, toolCall);
    client.respond("turn-1:1", { kind: "approval", decision: "deny" });
    expect(written.at(-1)).toEqual({ id: 1, result: { action: "decline", content: null, _meta: null } });

    const before = events.length;
    request(2, null);
    expect(written.at(-1)).toEqual({ id: 2, result: { action: "decline", content: null, _meta: null } });
    expect(events).toHaveLength(before);
  });

  it("says an API refusal in its own words rather than as JSON", async () => {
    const { client, events, push } = await opened();
    await client.send("Work", { model: null, effort: null });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    const message = JSON.stringify({ type: "error", status: 400, error: { message: "The model is not supported." } });
    push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "failed", error: { message } } } });
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "error", error: "The model is not supported." });
  });

  it("ends a running turn when the process stops", async () => {
    const { client, events, push } = await opened({ "turn/interrupt": undefined });
    await client.send("Work", { model: null, effort: null });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    const pending = client.interrupt();
    client.closed();
    await pending;
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", turnId: "turn-1", reason: "error" });

    const stopped = await opened({});
    await stopped.client.send("Work", { model: null, effort: null });
    stopped.push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    stopped.client.closed(true);
    expect(stopped.events.at(-1)).toEqual({ type: "turn_finished", turnId: "turn-1", reason: "interrupted" });
  });

  it("asks for the fast tier with the turn that turns fast mode on or off, and only then", async () => {
    const models = { data: [{ id: "gpt-6", model: "gpt-6", isDefault: true, serviceTiers: [{ id: "priority", name: "Fast" }] },
      { id: "gpt-6-mini", model: "gpt-6-mini", serviceTiers: [] }] };
    const { client, sent, push } = await opened({ "model/list": models });
    const turn = async (text: string, options: Parameters<CodexClient["send"]>[1]) => {
      await client.send(text, options);
      push({ method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "completed" } } });
    };
    client.startFast(true);
    await turn("one", { model: null, effort: null });
    await turn("two", { model: null, effort: null });
    await turn("three", { model: null, effort: null, fast: false });
    // A model without a fast tier runs at the normal one.
    await turn("four", { model: "gpt-6-mini", effort: null, fast: true });
    expect(sent("turn/start").map((message) => (message.params as Json).serviceTier))
      .toEqual(["priority", undefined, null, undefined]);
    expect(sent("model/list")).toHaveLength(1);
  });

  it("reads the account's rate limits", async () => {
    const { client, sent } = await opened({ "account/rateLimits/read": { rateLimits: { primary: { usedPercent: 7 } } } });
    await expect(client.rateLimits()).resolves.toEqual({ rateLimits: { primary: { usedPercent: 7 } } });
    expect(sent("account/rateLimits/read")).toHaveLength(1);
  });
});

/** Codex does not announce that a command moved to the background: its item stays open while the model goes on, or only checks on it. */
describe("a command left in the background (MIN-1334)", () => {
  const item = (method: string, fields: Json, threadId = "th-1") => ({ method: `item/${method}`, params: { threadId, item: fields } });
  const command = (id: string, fields: Json = {}) => ({ type: "commandExecution", id, command: `/bin/zsh -lc '${id}'`,
    cwd: "/repo", processId: `p-${id}`, status: "inProgress", commandActions: [], ...fields });
  const completed = { method: "turn/completed", params: { threadId: "th-1", turn: { id: "turn-1", status: "completed" } } };
  const background = (events: CodeEventInput[]) => events.filter((event) => event.type === "background_command");

  it("shows once the agent goes on, then ends with its output", async () => {
    const { events, push } = await opened();
    push(item("started", command("quick")));
    push(item("completed", command("quick", { status: "completed", exitCode: 0, aggregatedOutput: "ok" })));
    push(item("started", command("build")));
    // Called at the same time, then looked at again: the agent waits for both.
    push(item("started", command("lint")));
    push(item("completed", command("lint", { status: "completed", exitCode: 0, aggregatedOutput: "clean" })));
    push(item("started", { type: "reasoning", id: "rs" }));
    push(item("started", { type: "agentMessage", id: "m" }));
    expect(background(events)).toEqual([]);
    push(item("started", command("pwd")));
    push(item("completed", command("pwd", { status: "completed", exitCode: 0, aggregatedOutput: "/repo" })));
    expect(background(events)).toHaveLength(1);
    push(completed);
    expect(background(events)).toEqual([{ type: "background_command", toolId: "build", state: "running" }]);
    push(item("completed", command("build", { status: "completed", exitCode: 0, aggregatedOutput: "built" })));
    expect(background(events).at(-1)).toEqual({ type: "background_command", toolId: "build", state: "done", output: "built" });
    expect(events.filter((event) => event.type === "tool_finished").map((event) => event.toolId)).toEqual(["quick", "lint", "pwd"]);
  });

  it("stops the one asked for: Codex reports a failure, the conversation a stop", async () => {
    const { client, events, push, sent } = await opened({ "thread/backgroundTerminals/terminate": { terminated: true } });
    push(item("started", command("dev")));
    push(item("started", command("crash")));
    expect(await client.stopCommand("dev")).toBe(false);
    push(completed);
    expect(await client.stopCommand("dev")).toBe(true);
    expect(sent("thread/backgroundTerminals/terminate").map((message) => message.params))
      .toEqual([{ threadId: "th-1", processId: "p-dev" }]);
    for (const id of ["dev", "crash"]) push(item("completed", command(id, { status: "failed", exitCode: 1 })));
    expect(background(events).slice(-2)).toEqual([
      { type: "background_command", toolId: "dev", state: "interrupted" },
      { type: "background_command", toolId: "crash", state: "error" },
    ]);
  });

  it("keeps a sub-agent's in its own thread", async () => {
    const { events, push } = await opened();
    push(item("started", command("watch"), "th-child"));
    push(completed);
    expect(background(events)).toEqual([]);
    push({ method: "turn/completed", params: { threadId: "th-child", turn: { id: "turn-c", status: "completed" } } });
    expect(background(events)).toEqual([{ type: "background_command", toolId: "watch", state: "running", parent: "th-child" }]);
  });

  it("deletes a saved thread, one already gone included, and reports any other refusal (MIN-1361)", async () => {
    const deleting = async (reply: Reply) => {
      const h = harness({ "thread/delete": reply });
      await h.client.initialize();
      await h.client.deleteThread("th-1");
      return h.sent("thread/delete")[0].params;
    };
    expect(await deleting({})).toEqual({ threadId: "th-1" });
    await expect(deleting(new Error("no rollout found for thread id th-1"))).resolves.toBeDefined();
    await expect(deleting(new Error("Invalid request: unknown variant `thread/delete`"))).rejects.toThrow("unknown variant");
  });
});
