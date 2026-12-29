import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { claudeCapabilities, ClaudeStreamParser } from "./claude-parser";
import { codeEventSchema, type CodeEvent, type CodeEventInput } from "./events";
import { currentCodeTodos } from "./todos";
import { codeEventsToAssistantMessages, codeSubagentOf } from "./to-assistant-messages";

/**
 * Replays the Claude Code sessions recorded in `fixtures/claude/` through the
 * parser, as the protocol client does: stream messages go to `push`,
 * `can_use_tool` requests to `permissionRequest`, and what minddy sent at the
 * time (an interrupt, the settings a turn was switched to) is replayed in place.
 */

type Line = { dir: "in" | "out"; ch: string; data: unknown };

function fixture(name: string): Line[] {
  const file = path.join(__dirname, "fixtures", "claude", `${name}.jsonl`);
  return fs.readFileSync(file, "utf8").trim().split("\n").slice(1).map((line) => JSON.parse(line) as Line);
}

function message(line: Line): Record<string, any> | null {
  if (line.ch !== "stdout" && line.ch !== "stdin") return null;
  if (typeof line.data !== "string") return line.data as Record<string, any>;
  try {
    return JSON.parse(line.data);
  } catch {
    return null;
  }
}

function replay(name: string, cwd = `/workspace/claude-${name}`): CodeEventInput[] {
  let turns = 0;
  const parser = new ClaudeStreamParser({ cwd, cliVersion: "2.1.300", turnId: () => `turn-${++turns}` });
  const events: CodeEventInput[] = [];
  for (const line of fixture(name)) {
    const msg = message(line);
    if (!msg) continue;
    if (line.dir === "in") {
      if (msg.type === "control_request" && msg.request.subtype === "interrupt") parser.markInterrupted();
      continue;
    }
    if (msg.type === "control_request" && msg.request.subtype === "can_use_tool") {
      events.push(...parser.permissionRequest(msg.request_id, msg.request));
    } else if (msg.type === "control_response") {
      const applied = msg.response?.response?.applied;
      if (applied) parser.setTurnSettings({ model: applied.model, effort: applied.effort });
    } else {
      events.push(...parser.push(msg));
    }
  }
  return events;
}

const ofType = <T extends CodeEventInput["type"]>(events: CodeEventInput[], type: T) =>
  events.filter((event): event is Extract<CodeEventInput, { type: T }> => event.type === type);

const readings = (events: CodeEventInput[]) => events.flatMap((event) => event.contextUsage ?? []);

function numbered(events: CodeEventInput[]): CodeEvent[] {
  return events.map((event, seq) => ({ ...event, seq, at: "2026-12-17T10:00:00.000Z" }) as CodeEvent);
}

const FIXTURES = ["simple", "turn-settings", "tools-edit", "approval", "interrupt", "resume", "question", "subagent",
  "auth-error", "mcp-session", "mcp-set-servers", "compaction", "todos"];

describe("ClaudeStreamParser", () => {
  it.each(FIXTURES)("produces only valid events with unique ids for %s", (name) => {
    const events = replay(name);
    for (const event of numbered(events)) expect(codeEventSchema.safeParse(event).success, JSON.stringify(event)).toBe(true);
    const toolIds = ofType(events, "tool_started").map((event) => event.toolId);
    expect(new Set(toolIds).size).toBe(toolIds.length);
    expect(ofType(events, "session")).toHaveLength(1);
    expect(ofType(events, "turn_started").filter((event) => !event.parent).length).toBe(ofType(events, "turn_finished").length);
  });

  it("streams the text of a simple turn under the id of its final text", () => {
    const events = replay("simple");
    expect(events[0]).toEqual({ type: "session", nativeSessionId: "559319de-c58e-4d43-b051-58035a91ea2b",
      cliVersion: "2.1.300" });
    expect(events[1]).toEqual({ type: "turn_started", turnId: "turn-1", model: "claude-haiku-5-5", effort: null,
      permissionMode: "auto" });
    const [delta] = ofType(events, "text_delta");
    const [text] = ofType(events, "text");
    expect(delta.delta).toBe("pong");
    expect(text).toMatchObject({ type: "text", messageId: delta.messageId, text: "pong" });
    const [finished] = ofType(events, "turn_finished");
    expect(finished).toMatchObject({ turnId: "turn-1", reason: "done", usage: { outputTokens: 4 } });
    expect(finished.usage?.costUsd).toBeCloseTo(0.009011);
  });

  it("maps reads, edits and commands to their kinds with paths relative to the folder", () => {
    const events = replay("tools-edit");
    expect(ofType(events, "tool_started").map((event) => [event.name, event.tool])).toEqual([
      ["Read", { kind: "read", path: "math.js" }],
      ["Edit", { kind: "edit", path: "math.js" }],
      ["Bash", { kind: "command", command: "node -e \"import('./math.js').then(m=>console.log(m.subtract(5,2)))\"" }],
    ]);
    const bash = ofType(events, "tool_started").find((event) => event.name === "Bash");
    expect(ofType(events, "tool_finished").find((event) => event.toolId === bash?.toolId))
      .toMatchObject({ ok: true, output: "3" });
    expect(ofType(events, "file_changed")).toEqual([{ type: "file_changed", path: "math.js", change: "modified",
      additions: 4, deletions: 0 }]);
    expect(ofType(events, "text").at(-1)?.text).toMatch(/^Output: `3`/);
  });

  it("asks approval for a tool with a short summary", () => {
    const events = replay("approval");
    const edit = ofType(events, "tool_started").find((event) => event.name === "Edit");
    expect(ofType(events, "approval")).toEqual([{ type: "approval", requestId: "74de3a1d-bec6-4bbc-b476-7fa269c9e725",
      toolId: edit?.toolId, tool: "Edit", summary: "math.js" }]);
  });

  it("turns AskUserQuestion into a question card without a tool line", () => {
    const events = replay("question");
    expect(ofType(events, "question")).toEqual([{
      type: "question",
      requestId: "93d21842-ee97-4ef6-bf21-e22fbc9d936c",
      questions: [{
        question: "Which name do you prefer for the new function in math.js: `subtract` or `minus`?",
        header: "Name",
        multiSelect: false,
        options: [
          { label: "subtract", description: expect.stringMatching(/^Matches the verb-style/), recommended: true },
          { label: "minus", description: "Shorter, reads like the operator it implements.", recommended: false },
        ],
      }],
    }]);
    expect(ofType(events, "tool_started")).toEqual([]);
    expect(ofType(events, "tool_finished")).toEqual([]);
  });

  it("ends an interrupted turn as interrupted and keeps the session for the next one", () => {
    const events = replay("interrupt");
    expect(ofType(events, "tool_finished")[0]).toMatchObject({ ok: false });
    expect(ofType(events, "turn_finished").map((event) => event.reason)).toEqual(["interrupted", "done"]);
    expect(ofType(events, "text").at(-1)?.text).toBe("still-here");
  });

  it("recognizes an interrupt from the stream alone", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "t" });
    parser.push({ type: "system", subtype: "init", session_id: "s", model: "m", permissionMode: "default" });
    const events = parser.push({ type: "result", subtype: "error_during_execution", is_error: true,
      terminal_reason: "aborted_tools", session_id: "s" });
    expect(events).toEqual([{ type: "turn_finished", turnId: "t", reason: "interrupted" }]);
  });

  it("reports the model and effort a turn was switched to", () => {
    const started = ofType(replay("turn-settings"), "turn_started");
    expect(started.map((event) => [event.model, event.effort])).toEqual([
      ["claude-haiku-5-5", null],
      ["claude-sonnet-5-5", "medium"],
    ]);
  });

  it("keeps the resumed session's id", () => {
    expect(ofType(replay("resume", "/workspace/claude-simple"), "session")[0].nativeSessionId)
      .toBe("559319de-c58e-4d43-b051-58035a91ea2b");
  });

  it("knows of the turns its agent scheduled, until they are due or cancelled (MIN-1399)", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo" });
    let calls = 0;
    const call = (name: string, input: Record<string, unknown>, result: Record<string, unknown>, isError = false) => {
      const id = `tool-${++calls}`;
      parser.push({ type: "assistant", message: { id: `m${calls}`, content: [{ type: "tool_use", id, name, input }] } });
      parser.push({ type: "user", tool_use_result: result,
        message: { content: [{ type: "tool_result", tool_use_id: id, content: "", is_error: isError }] } });
      return parser.scheduled;
    };
    const HOUR = 3_600_000;
    expect(parser.scheduled).toBe(false);
    expect(call("ScheduleWakeup", { delaySeconds: 1_800 }, { scheduledFor: Date.now() + HOUR / 2 })).toBe(true);
    expect(call("ScheduleWakeup", { stop: true }, { scheduledFor: 0, stopped: true })).toBe(false);
    // One that already fired.
    expect(call("ScheduleWakeup", { delaySeconds: 60 }, { scheduledFor: Date.now() - HOUR })).toBe(false);
    expect(call("CronCreate", { recurring: false }, { id: "past", recurring: false, nextFireAt: Date.now() - HOUR })).toBe(false);
    expect(call("CronCreate", { recurring: false }, { id: "once", recurring: false, nextFireAt: Date.now() + HOUR })).toBe(true);
    expect(call("CronDelete", { id: "once" }, { id: "once" })).toBe(false);
    expect(call("CronCreate", {}, { id: "no" }, true)).toBe(false);
    expect(call("CronCreate", {}, { id: "daily", recurring: true, nextFireAt: Date.now() - HOUR })).toBe(true);
    expect(call("CronDelete", { id: "daily" }, { id: "daily" })).toBe(false);
  });

  it("links a background sub-agent's work to it and follows the turn the CLI starts itself", () => {
    const events = replay("subagent");
    const agent = ofType(events, "tool_started").find((event) => event.name === "Agent");
    expect(agent).toBeDefined();
    const id = agent?.toolId as string;
    expect(ofType(events, "subagent_started")).toEqual([{ type: "subagent_started", subagentId: id, toolId: id,
      description: "Summarize README.md and math.js", agentType: "general-purpose",
      prompt: expect.stringMatching(/^In the working directory .*README\.md/) }]);
    // The model it really runs on, from its first message.
    expect(ofType(events, "turn_started").filter((event) => event.parent)).toEqual([
      { type: "turn_started", turnId: id, model: "claude-haiku-5-5", parent: id }]);
    const reads = ofType(events, "tool_started").filter((event) => event.name === "Read");
    expect(reads.map((event) => [event.tool, event.parent])).toEqual([
      [{ kind: "read", path: "README.md" }, id],
      [{ kind: "read", path: "math.js" }, id],
    ]);
    expect(ofType(events, "text").filter((event) => event.parent === id)).toHaveLength(1);
    const [finished] = ofType(events, "subagent_finished");
    expect(finished).toMatchObject({ subagentId: id, status: "done" });
    expect(finished.summary).toMatch(/^- README\.md/);

    const types = events.filter((event) => !event.parent).map((event) => event.type);
    expect(types.filter((type) => type === "turn_started")).toHaveLength(2);
    // The sub-agent finishes between the first turn's end and the turn the CLI starts on its own.
    expect(types.indexOf("subagent_finished")).toBeGreaterThan(types.indexOf("turn_finished"));
    expect(types.lastIndexOf("turn_started")).toBeGreaterThan(types.indexOf("subagent_finished"));

    const messages = codeEventsToAssistantMessages(numbered(events), { conversationId: "c" });
    const call = messages.find((item) => item.tool_calls?.some((tool) => tool.id === id));
    const view = call && codeSubagentOf(call, id);
    expect(view).toMatchObject({ status: "done", model: "claude-haiku-5-5", effort: null });
    expect(view?.messages[0]).toMatchObject({ role: "user", content: expect.stringContaining("Report exactly one line") });
    expect(view?.messages.flatMap((item) => item.tool_calls ?? []).map((tool) => tool.function.name))
      .toEqual(["Read", "Read"]);
  });

  it("reports a missing sign-in as an error and an errored turn", () => {
    const events = replay("auth-error");
    expect(ofType(events, "error")).toEqual([{ type: "error", message: "Not logged in · Please run /login",
      code: "authentication_failed" }]);
    expect(ofType(events, "text")).toEqual([]);
    expect(ofType(events, "turn_finished")[0]).toMatchObject({ reason: "error",
      error: "Not logged in · Please run /login" });
  });

  it.each(["mcp-session", "mcp-set-servers"])("shows an MCP call with its server and tool (%s)", (name) => {
    const events = replay(name);
    const [call] = ofType(events, "tool_started");
    expect(call.tool).toEqual({ kind: "mcp", server: "spike", tool: "echo", arguments: { text: "hello" } });
    expect(ofType(events, "tool_finished")[0]).toMatchObject({ toolId: call.toolId, ok: true, output: "echo: hello" });
  });

  it("closes a running turn when the process ends", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "t" });
    parser.push({ type: "system", subtype: "init", session_id: "s" });
    expect(parser.end("boom")).toEqual([{ type: "turn_finished", turnId: "t", reason: "error", error: "boom" }]);
    expect(parser.end(null)).toEqual([]);
  });

  it("hands over the image a read returned, named inside the worktree (MIN-1203)", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "t" });
    parser.push({ type: "assistant", message: { id: "m", content: [
      { type: "tool_use", id: "r", name: "Read", input: { file_path: "/repo/docs/shot.png" } },
    ] } });
    const events = parser.push({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "r", content: [
      { type: "image", source: { type: "base64", data: "AAAA", media_type: "image/png" } },
    ] }] } });
    expect(ofType(events, "tool_finished")).toEqual([expect.objectContaining({ toolId: "r", ok: true,
      foundImages: [{ name: "docs/shot.png", dataUrl: "data:image/png;base64,AAAA" }] })]);
  });

  it("keeps the task list from the task tools, by id, without a tool line for them (MIN-1205)", () => {
    const events = replay("todos");
    expect(ofType(events, "tool_started").map((event) => event.name)).not.toContain("TaskCreate");
    expect(ofType(events, "tool_started").map((event) => event.name)).not.toContain("TaskUpdate");
    expect(ofType(events, "todos").every((event) => event.mode === "update")).toBe(true);
    expect(currentCodeTodos(numbered(events))).toEqual([
      { id: "1", text: "Read notes.txt", status: "completed" },
      { id: "2", text: "Summarize it", status: "in_progress" },
    ]);
  });

  it("says how full the context was at the turn's end, with the window of its model (MIN-1205)", () => {
    const [finished] = ofType(replay("todos"), "turn_finished");
    expect(finished.context).toEqual({ usedTokens: 72_166, windowTokens: 1_000_000 });
  });

  describe("the context while a turn runs (MIN-1327)", () => {
    const usage = (input: number, output: number) => ({ input_tokens: input, cache_read_input_tokens: 40_000, output_tokens: output });
    const call = (id: string, input: number) => ({ type: "assistant", message: { id, usage: usage(input, 1),
      content: [{ type: "tool_use", id: `tool-${id}`, name: "Bash", input: { command: "ls" } }] } });
    const done = { type: "result", subtype: "success", modelUsage: { "claude-opus-5-6": { contextWindow: 1_000_000 } } };
    const start = () => {
      const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "turn-1" });
      parser.push({ type: "system", subtype: "init", session_id: "s", model: "claude-opus-5-6" });
      return parser;
    };

    it("moves after each model call, in the window Claude Code works in rather than the model's own", () => {
      const parser = start();
      parser.setContextUsage({ maxTokens: 400_000, totalTokens: 12 });
      expect(readings(parser.push(call("a", 1_000)))).toEqual([{ usedTokens: 41_001, windowTokens: 400_000 }]);
      expect(readings(parser.push(call("b", 9_000)))).toEqual([{ usedTokens: 49_001, windowTokens: 400_000 }]);
      expect(parser.push(done)).toMatchObject([{ type: "turn_finished", context: { usedTokens: 49_001, windowTokens: 400_000 } }]);
    });

    it("counts the whole output of a call once it is written", () => {
      const parser = start();
      parser.push(call("a", 1_000));
      parser.push({ type: "stream_event", event: { type: "message_delta", usage: usage(1_000, 500) } });
      const result = { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "tool-a", content: "ok" }] } };
      expect(readings(parser.push(result))).toEqual([{ usedTokens: 41_500 }]);
    });

    it("leaves the reading as it was after an error message, which counts no token", () => {
      const parser = start();
      parser.push(call("a", 1_000));
      parser.push({ type: "assistant", error: "rate_limit", message: { id: "e", usage: { input_tokens: 0, output_tokens: 0 },
        content: [{ type: "text", text: "Limit reached" }] } });
      expect(parser.push(done)).toMatchObject([{ context: { usedTokens: 41_001 } }]);
    });

    it("does not count a sub-agent's calls", () => {
      const parser = start();
      expect(readings(parser.push({ ...call("a", 1_000), parent_tool_use_id: "agent-1" }))).toEqual([]);
    });

    it("forgets the window when the model changes", () => {
      const parser = start();
      parser.setContextUsage({ maxTokens: 400_000 });
      parser.setTurnSettings({ model: "claude-haiku-5-5", effort: null });
      expect(readings(parser.push(call("a", 1_000)))).toEqual([{ usedTokens: 41_001 }]);
    });
  });

  it("takes TodoWrite's whole list", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", cliVersion: "2.1.300", turnId: () => "turn-1" });
    parser.push({ type: "assistant", message: { id: "m", content: [{ type: "tool_use", id: "w", name: "TodoWrite",
      input: { todos: [{ content: "Plan", status: "completed", activeForm: "Planning" }, { content: "Build", status: "in_progress" }] } }] } });
    const events = parser.push({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "w", content: "ok" }] } });
    expect(events).toEqual([{ type: "todos", mode: "replace",
      todos: [{ text: "Plan", status: "completed" }, { text: "Build", status: "in_progress" }] }]);
  });

  it("shows a /compact as a compaction inside its own turn, with its trigger and sizes (MIN-1205)", () => {
    const events = replay("compaction");
    const compactions = ofType(events, "compaction");
    expect(compactions).toEqual([
      { type: "compaction", compactionId: "compaction-1", state: "started" },
      { type: "compaction", compactionId: "compaction-1", state: "finished", trigger: "manual",
        tokensBefore: 61_506, tokensAfter: 25_850 },
    ]);
    // The compaction runs between the second turn's start and end; the summary the CLI replays is not text.
    const types = events.map((event) => event.type);
    const second = types.indexOf("turn_started", types.indexOf("turn_finished"));
    expect(types.slice(second, second + 3)).toEqual(["turn_started", "compaction", "compaction"]);
    expect(types[second + 3]).toBe("turn_finished");
    expect(ofType(events, "text").map((event) => event.text)).not.toContainEqual(expect.stringContaining("Summary"));
  });

  it("ends a compaction the CLI reports as failed, or one still open when the turn ends", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "t" });
    parser.push({ type: "system", subtype: "status", status: "compacting" });
    expect(ofType(parser.push({ type: "system", subtype: "status", status: null, compact_result: "failed",
      compact_error: "Not enough messages" }), "compaction")).toEqual([
      { type: "compaction", compactionId: "compaction-1", state: "failed" }]);
    parser.push({ type: "system", subtype: "status", status: "compacting" });
    expect(ofType(parser.end("crashed"), "compaction")).toEqual([
      { type: "compaction", compactionId: "compaction-2", state: "failed" }]);
  });

  it("cuts long tool output and counts the lines of a new file", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "t" });
    parser.push({ type: "assistant", message: { id: "m", content: [
      { type: "tool_use", id: "w", name: "Write", input: { file_path: "/repo/src/a.ts", content: "a\nb\n" } },
      { type: "tool_use", id: "b", name: "Bash", input: { command: "yes" } },
    ] } });
    const events = parser.push({ type: "user", tool_use_result: { type: "create" }, message: { content: [
      { type: "tool_result", tool_use_id: "w", content: "ok" },
      { type: "tool_result", tool_use_id: "b", content: "y".repeat(20_000) },
    ] } });
    expect(ofType(events, "file_changed")).toEqual([{ type: "file_changed", path: "src/a.ts", change: "added",
      additions: 2, deletions: 0 }]);
    expect(ofType(events, "tool_finished")[1]).toMatchObject({ truncated: true });
    expect(ofType(events, "tool_finished")[1].output).toHaveLength(16_000);
  });

  it("keeps how the tests went when the cut takes their totals away (MIN-1380)", () => {
    const parser = new ClaudeStreamParser({ cwd: "/repo", turnId: () => "t" });
    parser.push({ type: "assistant", message: { id: "m", content: [
      { type: "tool_use", id: "b", name: "Bash", input: { command: "npx vitest run" } },
    ] } });
    const [finished] = ofType(parser.push({ type: "user", message: { content: [
      { type: "tool_result", tool_use_id: "b", is_error: true, content: `${"y".repeat(20_000)}\n      Tests  1 failed | 2 passed (3)` },
    ] } }), "tool_finished");
    expect(finished).toMatchObject({ truncated: true, tests: { passed: 2, failed: 1, skipped: 0 } });
  });
});

describe("claudeCapabilities", () => {
  it("lists the models from initialize with their effort levels", () => {
    const init = fixture("models").map(message).find((msg) => msg?.response?.request_id === "minddy-1");
    const capabilities = claudeCapabilities(init?.response.response);
    expect(capabilities.defaultModel).toBe("default");
    expect(capabilities.models.find((model) => model.id === "haiku"))
      .toEqual({ id: "haiku", label: "Haiku 5.5", resolvedId: "claude-haiku-5-5",
        efforts: ["low", "medium", "high", "xhigh", "max"] });
    expect(capabilities.models.find((model) => model.id === "claude-haiku-4-5-20251001")?.efforts).toEqual([]);
    expect(capabilities).toMatchObject({ interrupt: true, resume: true, questions: true, approvals: true,
      subagents: true, workflows: false });
  });

  it("offers the kept built-in commands and every command the person or a plugin added (MIN-1205)", () => {
    // Entries as Claude Code 2.1 lists them in `initialize`.
    const capabilities = claudeCapabilities({ models: [], commands: [
      { name: "compact", description: "Free up context by summarizing the conversation so far",
        argumentHint: "<optional custom summarization instructions>", builtin: true },
      { name: "model", description: "Set the AI model for Claude Code", argumentHint: "<model>", builtin: true },
      { name: "clear", description: "Start a new session with empty context", builtin: true },
      { name: "security-review", description: "Complete a security review of the pending changes", builtin: true },
      { name: "notion-issue", description: "Work on a Notion issue from its link" },
      { name: "vercel:deploy", description: "Deploy the current project to Vercel", argumentHint: "[prod]" },
    ] });
    expect(capabilities.commands).toEqual([
      { name: "compact", description: "Free up context by summarizing the conversation so far",
        argumentHint: "<optional custom summarization instructions>" },
      { name: "security-review", description: "Complete a security review of the pending changes" },
      { name: "notion-issue", description: "Work on a Notion issue from its link" },
      { name: "vercel:deploy", description: "Deploy the current project to Vercel", argumentHint: "[prod]" },
    ]);
  });
});

describe("claudeCapabilities fast mode", () => {
  const init = (reason: string | undefined) => ({
    models: [{ value: "opus", displayName: "Opus", supportsFastMode: true }, { value: "haiku", displayName: "Haiku" }],
    ...(reason === undefined ? {} : { fast_mode_disabled_reason: reason }),
  });

  it("offers fast mode on the models that support it, while the account can turn it on", () => {
    for (const reason of [undefined, "sdk_opt_in_required"]) {
      const models = claudeCapabilities(init(reason)).models;
      expect(models.find((model) => model.id === "opus")?.fast).toBe(true);
      expect(models.find((model) => model.id === "haiku")?.fast).toBeUndefined();
    }
    // An account without it (its plan, an organization's policy) gets no toggle.
    expect(claudeCapabilities(init("org_disabled")).models.some((model) => model.fast)).toBe(false);
  });
});
