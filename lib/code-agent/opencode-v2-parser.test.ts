import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { codeEventSchema, type CodeEvent, type CodeEventInput } from "./events";
import { currentCodeTodos } from "./todos";
import { opencodeV2Capabilities, OpenCodeV2Translator } from "./opencode-v2-parser";

const FIXTURES = path.join(__dirname, "fixtures", "opencode-v2");

interface Header {
  root: string;
  cwd: string;
}

function fixture(name: string): { header: Header; events: Array<Record<string, any>> } {
  const [header, ...events] = readFileSync(path.join(FIXTURES, `${name}.jsonl`), "utf8").trim().split("\n")
    .map((line) => JSON.parse(line));
  return { header, events };
}

/**
 * Replays a recorded session: a turn starts where the person's message
 * reached the root session, and every streamed event goes through the
 * translator in order.
 */
function replay(name: string, hooks: { before?: (event: Record<string, any>, translator: OpenCodeV2Translator) => void } = {}) {
  const { header, events: recorded } = fixture(name);
  let ids = 0;
  const translator = new OpenCodeV2Translator(header.cwd, { now: () => 0, newId: () => `implicit-${++ids}` });
  translator.setRoot(header.root);
  translator.setMcpServers(["minddy"]);
  let turns = 0;
  const events: CodeEventInput[] = [];
  for (const event of recorded) {
    hooks.before?.(event, translator);
    if (event.type === "session.inbox.enqueued" && event.data.sessionID === header.root && event.data.item.type === "user") {
      events.push(...translator.startTurn(`turn-${++turns}`, "opencode/deepseek-v4.1-flash-free", "low"));
    }
    events.push(...translator.handle(event));
  }
  return { events, translator };
}

function stamped(events: CodeEventInput[]): CodeEvent[] {
  return events.map((event, seq) => ({ ...event, seq, at: "2026-12-18T10:00:00.000Z" }) as CodeEvent);
}

const ofType = <T extends CodeEventInput["type"]>(events: CodeEventInput[], type: T) =>
  events.filter((event): event is Extract<CodeEventInput, { type: T }> => event.type === type);

const readings = (events: CodeEventInput[]) => events.flatMap((event) => event.contextUsage ?? []);

describe("OpenCodeV2Translator on recorded sessions", () => {
  it("says how full the context was after the turn's last step (MIN-1205)", () => {
    const [finished] = ofType(replay("todos").events, "turn_finished");
    expect(finished.context).toEqual({ usedTokens: 16_473, model: "anthropic/claude-haiku-5-5" });
  });

  it("says it while the turn runs too, after each step (MIN-1327)", () => {
    const [first] = readings(replay("todos").events);
    expect(first).toMatchObject({ model: "anthropic/claude-haiku-5-5" });
    expect(first.usedTokens).toBeLessThan(16_473);
  });

  it("keeps the task list from the todowrite tool, without a tool line for it (MIN-1205)", () => {
    const { events } = replay("todos");
    expect(ofType(events, "tool_started").map((event) => event.name)).not.toContain("todowrite");
    expect(ofType(events, "todos")[0]).toEqual({ type: "todos", mode: "replace", todos: [
      { text: "List the files", status: "in_progress" }, { text: "Count them", status: "pending" },
      { text: "Say the count", status: "pending" }] });
    for (const event of stamped(events)) expect(codeEventSchema.safeParse(event).success).toBe(true);
    expect(currentCodeTodos(stamped(events))?.map((todo) => todo.status)).toEqual(["completed", "completed", "completed"]);
  });

  it("shows a compaction inside the run that made it, without the summary OpenCode streams (MIN-1205)", () => {
    const { events } = replay("compaction");
    const id = "msg_286233eec001C8iMVpYj1lXR3j";
    expect(ofType(events, "compaction")).toEqual([
      { type: "compaction", compactionId: id, state: "started", trigger: "manual" },
      { type: "compaction", compactionId: id, state: "finished", trigger: "manual" },
    ]);
    const types = events.map((event) => event.type).filter((type) => type !== "title");
    const at = types.indexOf("compaction");
    expect(types.slice(at - 1, at + 3)).toEqual(["turn_started", "compaction", "compaction", "turn_finished"]);
    expect(ofType(events, "text").map((event) => event.text)).toEqual(["pong"]);
  });

  it("ends a compaction OpenCode reports as failed", () => {
    const translator = new OpenCodeV2Translator("/repo", { now: () => 0, newId: () => "t" });
    translator.setRoot("ses_1");
    translator.handle({ type: "session.compaction.started", id: "evt_1", data: { sessionID: "ses_1", reason: "auto" } });
    expect(translator.handle({ type: "session.compaction.failed", data: { sessionID: "ses_1", reason: "auto" } }))
      .toEqual([{ type: "compaction", compactionId: "evt_1", state: "failed", trigger: "auto" }]);
  });

  it("hands over the image a read returned, named inside the worktree (MIN-1203)", () => {
    const { events } = replay("read-image");
    const [read] = ofType(events, "tool_finished");
    expect(read.foundImages).toEqual([{ name: "shot.png", dataUrl: expect.stringMatching(/^data:image\/png;base64,iVBOR/) }]);
    expect(read.output).not.toContain("base64");
  });

  it("reports the conversation's title when OpenCode renames it (MIN-1197)", () => {
    expect(ofType(replay("tools-write").events, "title")).toMatchObject([{ type: "title", title: "Create note.txt via bash" }]);
    expect(ofType(replay("approval-allow").events, "title")).toEqual([]);
  });

  it("runs a command, writes a file and answers, then ends the turn with its usage", () => {
    const { events } = replay("tools-write");
    expect(events[0]).toEqual({ type: "turn_started", turnId: "turn-1", model: "opencode/deepseek-v4.1-flash-free",
      effort: "low" });
    expect(ofType(events, "tool_started").map((event) => [event.name, event.tool])).toEqual([
      ["shell", { kind: "command", command: "ls" }],
      ["write", { kind: "edit", path: "note.txt" }],
    ]);
    expect(ofType(events, "tool_finished").map((event) => [event.ok, event.output])).toEqual([
      [true, "README.md\n"],
      [true, "Created file successfully: note.txt"],
    ]);
    expect(ofType(events, "file_changed")).toMatchObject([{ type: "file_changed", path: "note.txt", change: "modified" }]);
    expect(ofType(events, "reasoning")).toHaveLength(1);
    const [text] = ofType(events, "text");
    expect(text.text).toContain("note.txt");
    expect(ofType(events, "text_delta").every((delta) => delta.messageId === text.messageId)).toBe(true);
    // The prompt is the person's own message, never echoed back.
    expect(events.some((event) => JSON.stringify(event).includes("Run `ls`"))).toBe(false);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", turnId: "turn-1", reason: "done",
      usage: { outputTokens: 145 } });
  });

  it("maps reads, edits with their line counts, and searches, relative to the folder", () => {
    const { events } = replay("tools-edit");
    expect(ofType(events, "tool_started").map((event) => event.tool)).toEqual([
      { kind: "read", path: "README.md" },
      { kind: "edit", path: "README.md" },
      { kind: "search", query: "world", path: "." },
    ]);
    // Reported once: by the edit with its counts, not again by its step.
    expect(ofType(events, "file_changed")).toEqual([
      { type: "file_changed", path: "README.md", change: "modified", additions: 1, deletions: 1 },
    ]);
  });

  it("asks for an approval linked to its tool call, and a rejection ends the turn as interrupted", () => {
    const { events } = replay("approval-reject");
    const [approval] = ofType(events, "approval");
    const [started] = ofType(events, "tool_started");
    expect(approval).toEqual({ type: "approval", requestId: expect.stringMatching(/^per_/), toolId: started.toolId,
      tool: "read", summary: ".env" });
    expect(ofType(events, "tool_finished")).toEqual([{ type: "tool_finished", toolId: started.toolId, ok: false,
      output: "The user declined this tool call" }]);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "interrupted" });
  });

  it("goes on after an allowed approval", () => {
    const { events } = replay("approval-allow");
    expect(ofType(events, "approval")).toHaveLength(1);
    expect(ofType(events, "tool_finished")[0].ok).toBe(true);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" });
  });

  it("shows the question tool as its form, and keeps the fields to answer it", () => {
    const { events, translator } = replay("question");
    expect(ofType(events, "tool_started")).toEqual([]);
    const [question] = ofType(events, "question");
    expect(question.questions).toEqual([
      { question: "Which color do you prefer?", header: "Preferred color", multiSelect: false, options: [
        { label: "Red", description: "", recommended: false }, { label: "Blue", description: "", recommended: false }] },
      { question: "Which fruits are your favourites? (several allowed)", header: "Favourite fruits", multiSelect: true,
        options: ["Apple", "Pear", "Plum"].map((label) => ({ label, description: "", recommended: false })) },
    ]);
    expect(translator.formFields(question.requestId)?.map((field) => [field.key, field.multiple])).toEqual([
      ["q0", false], ["q1", true]]);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" });
  });

  it("ends the turn as interrupted when the question is dismissed", () => {
    const { events } = replay("question-dismissed");
    expect(ofType(events, "question")).toHaveLength(1);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "interrupted" });
  });

  it("keeps the turn open while a background sub-agent works, and links its work to the tool call", () => {
    const { events } = replay("subagent");
    expect(ofType(events, "turn_started")).toHaveLength(1);
    expect(ofType(events, "turn_finished")).toHaveLength(1);
    const call = ofType(events, "tool_started").find((event) => event.name === "subagent")!;
    const [started] = ofType(events, "subagent_started");
    expect(started).toMatchObject({ toolId: call.toolId, description: "List directory files", agentType: "general",
      prompt: expect.stringMatching(/^Use the shell tool to run `ls`/), model: "opencode/deepseek-v4.1-flash-free", effort: "low" });
    const child = started.subagentId;
    expect(ofType(events, "tool_started").filter((event) => event.parent === child).map((event) => event.tool))
      .toEqual([{ kind: "command", command: "ls" }]);
    expect(ofType(events, "subagent_finished")).toMatchObject([{ type: "subagent_finished", subagentId: child, status: "done",
      summary: expect.stringContaining("note.txt") }]);
    // The root's answer after the sub-agent's result belongs to the same turn.
    const finished = events.findIndex((event) => event.type === "turn_finished");
    expect(ofType(events.slice(0, finished), "text").at(-1)?.text).toContain("subagent reports");
  });

  it("keeps the turn open while a finished sub-agent works again on what the agent gave it (MIN-1320)", () => {
    const running: Array<[string, string[]]> = [];
    const { header } = fixture("subagent-restart");
    const { events, translator } = replay("subagent-restart", {
      before: (event, current) => {
        if (event.type === "session.execution.succeeded") {
          running.push([event.data.sessionID === header.root ? "root" : "child", current.runningSubagents()]);
        }
      },
    });
    const starts = ofType(events, "subagent_started");
    const child = starts[0].subagentId;
    // Each run says what it was asked.
    expect(starts.map((start) => start.prompt)).toEqual([
      expect.stringMatching(/^Use the shell tool to list/), expect.stringMatching(/^Using the shell tool, run `sleep 10/)]);
    // Each run of the sub-agent outlives the root's own: it is still the one to stop.
    expect(running).toEqual([
      ["root", [child]], ["child", [child]], ["root", [child]], ["child", [child]], ["root", []]]);
    expect(translator.runningSubagents()).toEqual([]);
    expect(ofType(events, "turn_started")).toHaveLength(1);
    expect(ofType(events, "turn_finished")).toHaveLength(1);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "done" });
    expect(ofType(events, "text").at(-1)?.text).toContain("reported the output `hi`");
    // The same sub-agent, linked to the call that first started it, once per run.
    const firstCall = ofType(events, "tool_started").find((event) => event.name === "subagent")!;
    expect(starts.map((event) => [event.subagentId, event.toolId, event.description])).toEqual([
      [child, firstCall.toolId, "List directory files"], [child, firstCall.toolId, "Read note after delay"]]);
    expect(ofType(events, "subagent_finished").map((event) => [event.subagentId, event.status, event.summary])).toEqual([
      [child, "done", expect.stringContaining("README.md")], [child, "done", expect.stringContaining("hi")]]);
    for (const event of stamped(events)) expect(codeEventSchema.safeParse(event).success).toBe(true);
  });

  it("ends an interrupted turn, with the stopped command as failed", () => {
    const { events } = replay("interrupt", {
      before: (event, translator) => {
        if (event.type === "session.tool.failed") translator.markAborting();
      },
    });
    expect(ofType(events, "tool_started")[0].tool).toEqual({ kind: "command", command: "sleep 60" });
    expect(ofType(events, "tool_finished")[0]).toMatchObject({ ok: false, output: expect.stringContaining("interrupted") });
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "interrupted" });
  });

  it("names the MCP tool a code-mode script calls", () => {
    const { events } = replay("mcp-codemode");
    expect(ofType(events, "tool_started").map((event) => [event.name, event.tool])).toEqual([
      ["execute", { kind: "mcp", server: "minddy", tool: "minddy_get_setup_guide",
        arguments: { code: "return await tools.minddy.minddy_get_setup_guide({});" } }],
    ]);
  });

  it("reports the result card a code-mode script publishes, with its real arguments", () => {
    const translator = new OpenCodeV2Translator("/repo");
    translator.setRoot("ses_root");
    translator.startTurn("t", null, null);
    const send = (type: string, data: Record<string, unknown>) =>
      translator.handle({ type, data: { sessionID: "ses_root", id: "call_1", ...data } });
    send("session.tool.input.started", { assistantMessageID: "msg_1", name: "execute" });
    send("session.tool.called", { input: { code: "const card = build();\nreturn tools.minddy.minddy_publish_result(card);" } });
    const card = { type: "Opinion", conclusion: "Reduce", blocks: [] };
    const events = send("session.tool.success", {
      content: [{ type: "text", text: '{"published":true,"records":[]}' }],
      metadata: { toolCalls: [
        { tool: "minddy.minddy_publish_result", status: "error", input: { type: "Refused" } },
        { tool: "minddy.minddy_get_issue", status: "completed", input: { issue: "MIN-1" } },
        { tool: "minddy.minddy_publish_result", status: "completed", input: card },
      ] },
    });
    expect(events.slice(1)).toEqual([
      { type: "tool_started", toolId: "call_1:2", name: "minddy.minddy_publish_result",
        tool: { kind: "mcp", server: "minddy", tool: "minddy_publish_result", arguments: card } },
      { type: "tool_finished", toolId: "call_1:2", ok: true, output: '{"published":true,"records":[]}' },
    ]);
  });

  it("ends the turn with the error when OpenCode cannot run the model", () => {
    const { events } = replay("variant-unavailable");
    expect(ofType(events, "error")).toEqual([{ type: "error", code: "provider.no-route",
      message: "Variant unavailable for opencode/deepseek-v4.1-flash-free: bogus" }]);
    expect(events.at(-1)).toMatchObject({ type: "turn_finished", reason: "error",
      error: "Variant unavailable for opencode/deepseek-v4.1-flash-free: bogus" });
  });
});

describe("OpenCodeV2Translator outside recordings", () => {
  const root = "ses_root";
  const run = (translator: OpenCodeV2Translator, type: string, data: Record<string, unknown>) =>
    translator.handle({ type, data: { sessionID: root, ...data } });

  it("opens a turn for a run nobody started from here, and ignores other sessions", () => {
    const translator = new OpenCodeV2Translator("/repo", { newId: () => "woken" });
    translator.setRoot(root);
    expect(translator.handle({ type: "session.execution.started", data: { sessionID: "ses_other" } })).toEqual([]);
    expect(run(translator, "session.execution.started", {})).toEqual([
      { type: "turn_started", turnId: "woken", model: null, effort: null }]);
    expect(run(translator, "session.execution.succeeded", {})).toEqual([
      { type: "turn_finished", turnId: "woken", reason: "done" }]);
  });

  it("says a long wait before a retry once", () => {
    const translator = new OpenCodeV2Translator("/repo", { now: () => 1_000 });
    translator.setRoot(root);
    translator.startTurn("t", null, null);
    const retry = { assistantMessageID: "msg_1", attempt: 1, at: 120_000, error: { type: "rate", message: "Quota used up" } };
    expect(run(translator, "session.retry.scheduled", retry)).toEqual([
      { type: "error", code: "retrying", message: "Quota used up" }]);
    expect(run(translator, "session.retry.scheduled", retry)).toEqual([]);
    expect(run(translator, "session.retry.scheduled", { ...retry, at: 5_000, error: { message: "Busy" } })).toEqual([]);
  });

  it("ends the turn and its sub-agents when it is stopped without OpenCode saying so", () => {
    const translator = new OpenCodeV2Translator("/repo");
    translator.setRoot(root);
    translator.startTurn("t", null, null);
    translator.handle({ type: "session.created", data: { sessionID: "ses_child", parentID: root, agent: "general" } });
    translator.handle({ type: "session.execution.started", data: { sessionID: "ses_child" } });
    expect(translator.runningSubagents()).toEqual(["ses_child"]);
    translator.markAborting();
    expect(translator.endTurn("interrupted")).toEqual([
      { type: "subagent_finished", subagentId: "ses_child", status: "interrupted" },
      { type: "turn_finished", turnId: "t", reason: "interrupted" },
    ]);
  });
});

describe("opencodeV2Capabilities", () => {
  const recorded = JSON.parse(readFileSync(path.join(FIXTURES, "capabilities.json"), "utf8"));

  it("lists every model by provider, with its variants and the server's default", () => {
    const capabilities = opencodeV2Capabilities(recorded.providers, recorded.models, recorded.default);
    expect(capabilities.defaultModel).toBe("opencode/deepseek-v4.1-flash-free");
    expect(capabilities.models.find((model) => model.id === "anthropic/claude-haiku-5-5")).toEqual({
      id: "anthropic/claude-haiku-5-5", label: "Claude Haiku 5.5", efforts: ["none", "low", "medium", "high", "xhigh", "max"],
      defaultEffort: "medium", provider: { id: "anthropic", label: "Anthropic" },
    });
    // A model id may itself hold a slash; minddy keeps `provider/model`.
    expect(capabilities.models.some((model) => model.id === "openrouter/openai/gpt-6.3-astra")).toBe(true);
    expect(new Set(capabilities.models.map((model) => model.provider?.label)))
      .toEqual(new Set(["Anthropic", "OpenCode", "OpenRouter", "OpenCode Go"]));
  });

  it("never reads a model's headers or body, and drops disabled ones", () => {
    const capabilities = opencodeV2Capabilities(null, { data: [
      { id: "m", providerID: "p", name: "M", headers: { authorization: "Bearer secret" }, body: { key: "secret" } },
      { id: "off", providerID: "p", enabled: false },
    ] }, { data: null });
    expect(capabilities.models).toEqual([{ id: "p/m", label: "M", efforts: [], provider: { id: "p", label: "p" } }]);
    expect(capabilities.defaultModel).toBeNull();
    expect(JSON.stringify(capabilities)).not.toContain("secret");
  });
});
