import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { codeEventSchema, type CodeEvent, type CodeEventInput } from "./events";
import { currentCodeTodos } from "./todos";
import { opencodeCapabilities, OpenCodeTranslator, splitOpenCodeModel } from "./opencode-parser";

interface FixtureLine {
  dir: "in" | "out";
  ch: "http" | "sse";
  data: Record<string, any>;
}

function fixture(name: string): FixtureLine[] {
  const file = path.join(__dirname, "fixtures", "opencode", `${name}.jsonl`);
  return readFileSync(file, "utf8").trim().split("\n").slice(1).map((line) => JSON.parse(line));
}

/**
 * Replays a recorded session: the session id comes from the first session
 * response, a turn starts where the spike sent a prompt, and every event the
 * server streamed goes through the translator in order.
 */
function replay(name: string): { events: CodeEventInput[]; translator: OpenCodeTranslator } {
  let translator: OpenCodeTranslator | null = null;
  let request: Record<string, any> | null = null;
  let rootSet = false;
  let turns = 0;
  const events: CodeEventInput[] = [];
  for (const line of fixture(name)) {
    const data = line.data;
    if (line.ch === "http" && line.dir === "in") {
      request = data;
      translator ??= new OpenCodeTranslator(decodeURIComponent(/directory=([^&]+)/.exec(data.path)![1]));
      if (data.method === "POST" && /^\/session\/[^/]+\/(prompt_async|message)\?/.test(data.path)) {
        const model = data.body.model ? `${data.body.model.providerID}/${data.body.model.modelID}` : null;
        events.push(...translator.startTurn(`turn-${++turns}`, model, data.body.variant ?? null));
      }
    } else if (line.ch === "http") {
      if (!rootSet && request && /^\/session(\/ses_[^/?]+)?\?/.test(request.path) && data.body?.id) {
        translator!.setRoot(data.body.id);
        rootSet = true;
      }
      if (request?.path.startsWith("/mcp?")) translator!.setMcpServers(Object.keys(data.body));
    } else {
      events.push(...translator!.handle(data));
    }
  }
  return { events, translator: translator! };
}

function stamped(events: CodeEventInput[]): CodeEvent[] {
  return events.map((event, seq) => ({ ...event, seq, at: "2026-12-18T10:00:00.000Z" }) as CodeEvent);
}

const ofType = <T extends CodeEventInput["type"]>(events: CodeEventInput[], type: T) =>
  events.filter((event): event is Extract<CodeEventInput, { type: T }> => event.type === type);

const readings = (events: CodeEventInput[]) => events.flatMap((event) => event.contextUsage ?? []);

describe("OpenCodeTranslator on recorded sessions", () => {
  it("reports the title OpenCode gives the conversation once, never its placeholder (MIN-1197)", () => {
    expect(ofType(replay("approval").events, "title")).toEqual([
      { type: "title", title: "Adding subtract function to math.js" },
    ]);
    expect(ofType(replay("auth-error").events, "title")).toEqual([]);
  });

  it("streams a reply and closes it under the same message id, without echoing the prompt", () => {
    const { events } = replay("simple");
    expect(events[0]).toEqual({ type: "turn_started", turnId: "turn-1", model: "opencode/deepseek-v4.1-flash-free",
      effort: "low" });
    const [delta] = ofType(events, "text_delta");
    expect(ofType(events, "text")).toEqual([{ type: "text", messageId: delta.messageId, text: "pong" }]);
    expect(events.some((event) => JSON.stringify(event).includes("Reply with the single word"))).toBe(false);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", turnId: "turn-1", reason: "done",
      usage: { outputTokens: 4 } });
  });

  it("says how full the context was after the turn's last step (MIN-1205)", () => {
    const [finished] = ofType(replay("todos").events, "turn_finished");
    expect(finished.context).toEqual({ usedTokens: 62_722, model: "opencode/deepseek-v4.1-flash-free" });
  });

  it("says it while the turn runs too, after each step (MIN-1327)", () => {
    expect(readings(replay("todos").events)[0]).toEqual({ usedTokens: 61_852, model: "opencode/deepseek-v4.1-flash-free" });
  });

  it("keeps the task list from todo.updated, without a tool line for todowrite (MIN-1205)", () => {
    const { events } = replay("todos");
    expect(ofType(events, "tool_started").map((event) => event.name)).not.toContain("todowrite");
    expect(ofType(events, "todos")[0]).toEqual({ type: "todos", mode: "replace", todos: [
      { text: "List the files", status: "in_progress" }, { text: "Count them", status: "pending" },
      { text: "Say the count", status: "pending" }] });
    for (const event of stamped(events)) expect(codeEventSchema.safeParse(event).success).toBe(true);
    expect(currentCodeTodos(stamped(events))?.map((todo) => todo.status)).toEqual(["completed", "completed", "completed"]);
  });

  it("shows a compaction with its trigger, and keeps the summary OpenCode writes out of the thread (MIN-1205)", () => {
    const { events } = replay("compaction");
    expect(ofType(events, "compaction")).toEqual([
      { type: "compaction", compactionId: "prt_286244edd00173F9JnLZbAMHaY", state: "started", trigger: "manual" },
      { type: "compaction", compactionId: "prt_286244edd00173F9JnLZbAMHaY", state: "finished" },
    ]);
    expect(ofType(events, "text").map((event) => event.text)).toEqual(["pong"]);
    expect(ofType(events, "reasoning")).toEqual([]);
    expect(ofType(events, "text_delta").every((event) => !event.delta.includes("Objective"))).toBe(true);
  });

  it("ends a compaction still open when its turn ends", () => {
    const translator = new OpenCodeTranslator("/repo");
    translator.setRoot("ses_1");
    translator.startTurn("t", null, null);
    translator.handle({ type: "session.status", properties: { sessionID: "ses_1", status: { type: "busy" } } });
    expect(ofType(translator.handle({ type: "message.part.updated", properties: { part: {
      id: "prt_c", sessionID: "ses_1", messageID: "msg_u", type: "compaction", auto: true } } }), "compaction"))
      .toEqual([{ type: "compaction", compactionId: "prt_c", state: "started", trigger: "auto" }]);
    const events = translator.handle({ type: "session.idle", properties: { sessionID: "ses_1" } });
    expect(events.map((event) => event.type)).toEqual(["compaction", "turn_finished"]);
    expect(events[0]).toEqual({ type: "compaction", compactionId: "prt_c", state: "failed" });
  });

  it("maps reads, edits and commands, with results and changed files relative to the folder", () => {
    const { events } = replay("tools-edit");
    expect(ofType(events, "tool_started").map((event) => [event.name, event.tool])).toEqual([
      ["read", { kind: "read", path: "math.js" }],
      ["edit", { kind: "edit", path: "math.js" }],
      ["bash", { kind: "command", command: "node -e \"import('./math.js').then(m=>console.log(m.subtract(5,2)))\"" }],
    ]);
    const finished = ofType(events, "tool_finished");
    expect(finished.every((event) => event.ok)).toBe(true);
    expect(finished[2].output).toBe("3\n");
    expect(ofType(events, "file_changed")).toEqual([
      { type: "file_changed", path: "math.js", change: "modified", additions: 4, deletions: 0 },
    ]);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" });
  });

  it("asks approvals linked to the tool call they guard", () => {
    const { events } = replay("approval");
    const started = ofType(events, "tool_started");
    const approvals = ofType(events, "approval");
    expect(approvals).toEqual([
      { type: "approval", requestId: "per_28146e92d001JMYhHccIyqhZ9e", toolId: started[1].toolId, tool: "edit",
        summary: "math.js" },
      { type: "approval", requestId: "per_28146f474001KMnrC2UKJS3JRa", toolId: started[2].toolId, tool: "bash",
        summary: "node -e \"import('./math.js').then(m=>console.log(m.subtract(5,2)))\"" },
    ]);
    expect(ofType(replay("approval-session-rules").events, "approval")).toHaveLength(2);
  });

  it("reports a refused tool call as failed with OpenCode's reason", () => {
    const { events } = replay("approval-reject");
    const edit = ofType(events, "tool_started").find((event) => event.name === "edit")!;
    expect(ofType(events, "tool_finished").find((event) => event.toolId === edit.toolId)).toMatchObject({
      ok: false,
      output: expect.stringContaining("Do not edit files in this repository."),
    });
    expect(ofType(events, "file_changed")).toEqual([]);
  });

  it("ends an aborted turn as interrupted and keeps the text written before", () => {
    const { events } = replay("interrupt");
    const finished = ofType(events, "turn_finished");
    expect(finished.map((event) => [event.turnId, event.reason])).toEqual([["turn-1", "interrupted"], ["turn-2", "done"]]);
    const firstEnd = events.indexOf(finished[0]);
    expect(ofType(events.slice(0, firstEnd), "text").map((event) => event.text)).toEqual(["I'll run that command now.\n\n"]);
    expect(ofType(events.slice(firstEnd), "text").map((event) => event.text)).toEqual(["ok"]);
  });

  it("nests a sub-agent's work under the task call that started it", () => {
    const { events } = replay("subagent");
    const task = ofType(events, "tool_started").find((event) => event.name === "task")!;
    const [started] = ofType(events, "subagent_started");
    expect(started).toEqual({ type: "subagent_started", subagentId: "ses_d7eb8176bffeTa8VZnAqociGys",
      toolId: task.toolId, description: "Read and summarize README", agentType: "general",
      prompt: expect.stringMatching(/^Read the file README\.md/), model: "opencode/deepseek-v4.1-flash-free" });
    const childEvents = events.filter((event) => event.parent === started.subagentId);
    expect(childEvents.map((event) => event.type)).toEqual(["tool_started", "tool_finished", "text_delta", "text"]);
    expect(events.indexOf(started)).toBeLessThan(events.indexOf(childEvents[0]));
    expect(ofType(events, "subagent_finished")).toEqual([{ type: "subagent_finished",
      subagentId: started.subagentId, status: "done", summary: "A tiny demo project." }]);
    // The child session going idle does not end the parent's turn.
    const finished = ofType(events, "turn_finished");
    expect(finished).toHaveLength(1);
    expect(events.at(-1)).toBe(finished[0]);
    expect(events.filter((event) => !event.parent && event.type === "text").map((event) => (event as { text: string }).text))
      .toEqual(["A tiny demo project."]);
  });

  it("asks OpenCode's questions in the question card shape, without a separate tool line", () => {
    const { events, translator } = replay("question");
    expect(ofType(events, "question")).toEqual([{
      type: "question",
      requestId: "que_2814835a9001TNvi80gorY4bKe",
      questions: [{
        question: "Which function name do you prefer: `subtract` or `minus`?",
        header: "Function name",
        multiSelect: false,
        options: [
          { label: "subtract", description: "Use `subtract` as the function name", recommended: false },
          { label: "minus", description: "Use `minus` as the function name", recommended: false },
        ],
      }],
    }]);
    expect(ofType(events, "tool_started")).toEqual([]);
    expect(translator.askedQuestions("que_2814835a9001TNvi80gorY4bKe")).toEqual([{
      question: "Which function name do you prefer: `subtract` or `minus`?", labels: ["subtract", "minus"], multiple: false,
    }]);
  });

  it("splits an MCP tool name on a known server", () => {
    const { events } = replay("mcp-session");
    expect(ofType(events, "tool_started")).toEqual([{ type: "tool_started", toolId: expect.any(String),
      name: "spike_echo", tool: { kind: "mcp", server: "spike", tool: "echo", arguments: { text: "hello from minddy" } } }]);
    expect(ofType(events, "tool_finished")[0]).toMatchObject({ ok: true, output: "echo: hello from minddy" });
  });

  it("keeps the reasoning trace with its duration, before the answer", () => {
    const { events } = replay("variant-reasoning");
    const [reasoning] = ofType(events, "reasoning");
    expect(reasoning.text).toContain("17*23");
    expect(reasoning.durationMs).toBeGreaterThan(0);
    expect(events.indexOf(reasoning)).toBeLessThan(events.indexOf(ofType(events, "text")[0]));
    expect(ofType(events, "turn_started").map((event) => event.effort)).toEqual(["high", "bogus"]);
  });

  it("continues a resumed session", () => {
    const { events } = replay("resume");
    expect(ofType(events, "text").map((event) => event.text)).toEqual(["pong"]);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" });
  });

  it.each([
    ["auth-expired-key", "APIError", "This API key has expired."],
    ["auth-invalid-key", "APIError", "Missing Authentication header"],
    ["quota-exceeded", "APIError", "Key limit exceeded"],
  ])("reports %s as an error that ends the turn", (name, code, message) => {
    const { events } = replay(name);
    const errors = ofType(events, "error");
    expect(errors).toEqual([{ type: "error", message: expect.stringContaining(message), code }]);
    expect(errors[0].message).not.toContain("responseHeaders");
    expect(ofType(events, "turn_finished")).toEqual([
      { type: "turn_finished", turnId: "turn-1", reason: "error", error: errors[0].message },
    ]);
  });

  it("reports an unknown model once, ignoring the repeat with a stack trace", () => {
    const { events } = replay("auth-error");
    expect(ofType(events, "error").map((event) => event.message)).toEqual([
      "Model not found: openrouter/openai/gpt-oss-20b. Did you mean: openai/gpt-oss-20b, openai/gpt-oss-safeguard-20b, openai/gpt-oss-120b?",
      "Model not found: opencode-go/claude-haiku-5-5.",
    ]);
    expect(ofType(events, "turn_finished").map((event) => event.reason)).toEqual(["error", "error"]);
  });
});

describe("OpenCodeTranslator details", () => {
  const ROOT = "ses_root";
  const part = (fields: Record<string, unknown>) => ({ type: "message.part.updated",
    properties: { part: { sessionID: ROOT, messageID: "msg_a", ...fields } } });
  const setup = () => {
    const translator = new OpenCodeTranslator("/repo");
    translator.setRoot(ROOT);
    translator.handle({ type: "message.updated", properties: { info: { id: "msg_a", role: "assistant" } } });
    return translator;
  };

  it("reports created, patched and moved files", () => {
    const translator = setup();
    translator.handle(part({ id: "prt_w", type: "tool", tool: "write", callID: "c1",
      state: { status: "running", input: { filePath: "/repo/src/new.ts" } } }));
    expect(translator.handle(part({ id: "prt_w", type: "tool", tool: "write", callID: "c1",
      state: { status: "completed", input: { filePath: "/repo/src/new.ts" }, output: "", metadata: { exists: false } } })))
      .toContainEqual({ type: "file_changed", path: "src/new.ts", change: "added" });
    const files = [
      { filePath: "/repo/a.ts", type: "update", additions: 1, deletions: 2 },
      { filePath: "/repo/b.ts", type: "delete" },
      { filePath: "/repo/c.ts", movePath: "/repo/d.ts", type: "move" },
    ];
    const patched = translator.handle(part({ id: "prt_p", type: "tool", tool: "apply_patch", callID: "c2",
      state: { status: "completed", input: { patchText: "*** Begin Patch\n*** Update File: a.ts\n" }, output: "",
        metadata: { files } } }));
    expect(patched[0]).toMatchObject({ type: "tool_started", tool: { kind: "edit", path: "a.ts" } });
    expect(ofType(patched, "file_changed")).toEqual([
      { type: "file_changed", path: "a.ts", change: "modified", additions: 1, deletions: 2 },
      { type: "file_changed", path: "b.ts", change: "deleted" },
      { type: "file_changed", path: "d.ts", change: "renamed" },
    ]);
  });

  it("fails a command that exits with an error and cuts long output", () => {
    const translator = setup();
    const events = translator.handle(part({ id: "prt_b", type: "tool", tool: "bash", callID: "c1",
      state: { status: "completed", input: { command: "false", workdir: "/repo/web" }, output: "x".repeat(20_000),
        metadata: { exit: 1 } } }));
    expect(events[0]).toMatchObject({ tool: { kind: "command", command: "false", cwd: "web" } });
    expect(events[1]).toMatchObject({ type: "tool_finished", ok: false, truncated: true });
    expect((events[1] as { output: string }).output).toHaveLength(16_000);
  });

  it("keeps how the tests went when the cut takes their totals away (MIN-1380)", () => {
    const events = setup().handle(part({ id: "prt_b", type: "tool", tool: "bash", callID: "c1",
      state: { status: "completed", input: { command: "npm test" }, output: `${"x".repeat(20_000)}\n# tests 3\n# pass 2\n# fail 1`,
        metadata: { exit: 1 } } }));
    expect(events[1]).toMatchObject({ truncated: true, tests: { passed: 2, failed: 1, skipped: 0 } });
  });

  it("maps searches and web tools, and an unknown tool to other", () => {
    const translator = setup();
    const tool = (id: string, name: string, input: Record<string, unknown>) =>
      translator.handle(part({ id, type: "tool", tool: name, callID: id, state: { status: "running", input } }))[0];
    expect(tool("p1", "grep", { pattern: "TODO", path: "/repo/lib" })).toMatchObject({ tool: { kind: "search", query: "TODO", path: "lib" } });
    expect(tool("p2", "webfetch", { url: "https://example.com" })).toMatchObject({ tool: { kind: "web", url: "https://example.com" } });
    expect(tool("p3", "skill", { name: "review" })).toMatchObject({ tool: { kind: "other", input: { name: "review" } } });
  });

  it("closes the text being written when the turn is interrupted", () => {
    const translator = setup();
    translator.startTurn("t1", null, null);
    translator.handle({ type: "session.status", properties: { sessionID: ROOT, status: { type: "busy" } } });
    translator.handle(part({ id: "prt_t", type: "text", text: "", time: { start: 1 } }));
    translator.handle({ type: "message.part.delta", properties: { sessionID: ROOT, messageID: "msg_a", partID: "prt_t",
      field: "text", delta: "Half a sen" } });
    expect(translator.handle({ type: "session.error", properties: { sessionID: ROOT,
      error: { name: "MessageAbortedError", data: { message: "Aborted" } } } })).toEqual([
      { type: "text", messageId: "prt_t", text: "Half a sen" },
      { type: "turn_finished", turnId: "t1", reason: "interrupted" },
    ]);
  });

  it("says once why OpenCode waits a long time before trying again", () => {
    const translator = new OpenCodeTranslator("/repo", () => 1_000_000);
    translator.setRoot(ROOT);
    const retry = (message: string, next: number) => translator.handle({ type: "session.status",
      properties: { sessionID: ROOT, status: { type: "retry", attempt: 1, message, next } } });
    expect(retry("Free usage exceeded", 5_000_000)).toEqual([]);
    translator.startTurn("t1", null, null);
    expect(retry("Too many requests", 1_002_000)).toEqual([]);
    expect(retry("Free usage exceeded", 5_000_000))
      .toEqual([{ type: "error", code: "retrying", message: "Free usage exceeded" }]);
    expect(retry("Free usage exceeded", 9_000_000)).toEqual([]);
  });

  it("does not end a turn on an idle that comes before the turn got busy", () => {
    const translator = setup();
    translator.startTurn("t1", null, null);
    expect(translator.handle({ type: "session.idle", properties: { sessionID: ROOT } })).toEqual([]);
    translator.handle({ type: "session.status", properties: { sessionID: ROOT, status: { type: "busy" } } });
    expect(translator.handle({ type: "session.idle", properties: { sessionID: ROOT } }))
      .toEqual([{ type: "turn_finished", turnId: "t1", reason: "done" }]);
  });

  it("makes paths relative to the folder as OpenCode resolved it", () => {
    const translator = new OpenCodeTranslator("/var/folders/x/repo");
    translator.setRoot(ROOT);
    translator.handle({ type: "message.updated", properties: { info: { id: "msg_a", role: "assistant", sessionID: ROOT,
      path: { cwd: "/private/var/folders/x/repo", root: "/private/var/folders/x/repo" } } } });
    expect(translator.handle(part({ id: "prt_r", type: "tool", tool: "read", callID: "c1",
      state: { status: "running", input: { filePath: "/private/var/folders/x/repo/src/a.ts" } } }))[0])
      .toMatchObject({ tool: { kind: "read", path: "src/a.ts" } });
  });

  it("ignores events of other sessions in the same folder", () => {
    const translator = setup();
    expect(translator.handle({ type: "message.part.updated", properties: { part: { sessionID: "ses_other",
      messageID: "msg_x", id: "prt_x", type: "text", text: "hi", time: { start: 1, end: 2 } } } })).toEqual([]);
  });
});

describe("splitOpenCodeModel", () => {
  it("splits on the first slash only", () => {
    expect(splitOpenCodeModel("openrouter/z-ai/glm-5")).toEqual({ providerID: "openrouter", modelID: "z-ai/glm-5" });
    expect(splitOpenCodeModel("opus")).toBeNull();
    expect(splitOpenCodeModel(null)).toBeNull();
  });
});

describe("opencodeCapabilities", () => {
  const providersBody = () => fixture("models").find((line) => line.dir === "out" && line.data.body?.providers)!.data.body;

  it("offers every provider and model, with their variants as efforts", () => {
    const capabilities = opencodeCapabilities(providersBody());
    expect(new Set(capabilities.models.map((model) => model.provider?.id))).toEqual(new Set(["openrouter", "opencode-go", "opencode"]));
    expect(capabilities.models).toHaveLength(35);
    expect(capabilities.models).toContainEqual({ id: "openrouter/z-ai/glm-5.4", label: "GLM-5.4",
      efforts: ["low", "high", "max"], contextWindow: 1048576, provider: { id: "openrouter", label: "OpenRouter" } });
    expect(capabilities.models).toContainEqual(expect.objectContaining({ id: "opencode/big-pickle", efforts: [] }));
    expect(capabilities).toMatchObject({ interrupt: true, resume: true, questions: true, approvals: true,
      subagents: true, workflows: false });
  });

  it("defaults to the configured model, and guesses none otherwise", () => {
    // Without a configured model OpenCode picks from recent use, which the API does not expose.
    expect(opencodeCapabilities(providersBody()).defaultModel).toBeNull();
    expect(opencodeCapabilities(providersBody(), "opencode/big-pickle").defaultModel).toBe("opencode/big-pickle");
    expect(opencodeCapabilities(providersBody(), "gone/model").defaultModel).toBeNull();
  });

  it("keeps no provider key or option", () => {
    const body = { providers: [{ id: "p", name: "P", key: "sk-secret-1", options: { apiKey: "sk-secret-2" },
      models: { m: { id: "m", name: "M", options: { apiKey: "sk-secret-3" }, variants: { high: {}, off: { disabled: true } } } } }],
    default: { p: "m" } };
    const capabilities = opencodeCapabilities(body);
    expect(JSON.stringify(capabilities)).not.toMatch(/sk-secret/);
    expect(capabilities.models[0].efforts).toEqual(["high"]);
  });
});
