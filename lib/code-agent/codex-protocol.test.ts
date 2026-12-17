import { describe, expect, it } from "vitest";
import { CodexClient } from "./codex-protocol";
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
  const all: Record<string, Reply> = {
    initialize: {}, "thread/start": THREAD, "thread/resume": THREAD, "account/read": SIGNED_IN,
    "turn/start": { turn: { id: "turn-1" } }, "turn/interrupt": {}, "thread/backgroundTerminals/clean": {},
    ...replies,
  };
  const client: CodexClient = new CodexClient({
    cwd: "/repo",
    clientVersion: "1.2.3",
    emit: (event) => events.push(event),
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
  return { client, written, events, push, sent };
}

async function opened(replies?: Record<string, Reply>, resumeId: string | null = null) {
  const h = harness(replies);
  await h.client.initialize();
  await h.client.open(resumeId, null);
  return h;
}

describe("codex protocol client", () => {
  it("starts with the handshake and a thread that leaves the person's settings alone", async () => {
    const { written, events } = await opened();
    expect(written.slice(0, 3)).toEqual([
      { method: "initialize", id: 1, params: { clientInfo: { name: "minddy", title: "minddy", version: "1.2.3" },
        capabilities: { experimentalApi: true } } },
      { method: "initialized" },
      { method: "thread/start", id: 2, params: { cwd: "/repo" } },
    ]);
    expect(written.every((message) => !("jsonrpc" in message))).toBe(true);
    expect(events).toEqual([{ type: "session", nativeSessionId: "th-1", cliVersion: "0.178.0" }]);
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

    // A turn with the CLI's defaults sends neither, and the sign-in is not asked again.
    await client.send("Again", { model: null, effort: null });
    expect(sent("turn/start")[1].params).not.toHaveProperty("model");
    expect(sent("turn/start")[1].params).not.toHaveProperty("effort");
    expect(sent("account/read")).toHaveLength(1);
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
    expect(resumed.sent("thread/resume")[0].params).toEqual({ threadId: "th-1", excludeTurns: true, cwd: "/repo" });
    expect(resumed.sent("thread/start")).toHaveLength(0);

    const fresh = await opened({ "thread/resume": new Error("no rollout found"),
      "thread/start": { thread: { id: "th-2" } } }, "gone");
    expect(fresh.events.map((event) => event.type)).toEqual(["error", "session"]);
    expect(fresh.events[0]).toMatchObject({ code: "resume_failed" });
    expect(fresh.events[1]).toMatchObject({ nativeSessionId: "th-2" });
  });

  it("ends a running turn when the process stops", async () => {
    const { client, events, push } = await opened({ "turn/interrupt": undefined });
    await client.send("Work", { model: null, effort: null });
    push({ method: "turn/started", params: { threadId: "th-1", turn: { id: "turn-1" } } });
    const pending = client.interrupt();
    client.closed();
    await pending;
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", turnId: "turn-1", reason: "error" });
  });
});
