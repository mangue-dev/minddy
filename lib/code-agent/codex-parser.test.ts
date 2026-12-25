import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CodexTranslator, codexCapabilities, codexFastTier } from "./codex-parser";
import { codeEventSchema, type CodeEvent, type CodeEventInput } from "./events";
import { currentCodeTodos } from "./todos";

/**
 * Replays the `codex app-server` sessions recorded in `fixtures/codex/`
 * (codex-cli 0.178.0) through the translator, as the protocol client feeds
 * it: responses to `thread/start` / `thread/resume`, notifications, and the
 * CLI's own requests.
 */

type Json = Record<string, unknown>;

function records(name: string): Array<{ dir: "in" | "out"; data: Json }> {
  const file = path.join(__dirname, "fixtures", "codex", `${name}.jsonl`);
  return readFileSync(file, "utf8").split("\n").slice(1).filter(Boolean)
    .map((line) => JSON.parse(line) as { dir: "in" | "out"; ch: string; data: unknown })
    .filter((record) => record.ch === "rpc" && typeof record.data === "object" && record.data !== null)
    .map((record) => ({ dir: record.dir, data: record.data as Json }));
}

function replay(name: string): { events: CodeEventInput[]; translator: CodexTranslator; results: Json[] } {
  const translator = new CodexTranslator("/workspace/unused");
  const events: CodeEventInput[] = [];
  const results: Json[] = [];
  const sent = new Map<unknown, string>();
  for (const { dir, data } of records(name)) {
    const params = (data.params ?? {}) as Json;
    if (dir === "in") {
      if (typeof data.method === "string" && data.id !== undefined) sent.set(data.id, data.method);
      if (data.method === "turn/start") {
        translator.turnRequested((params.model as string) ?? null, (params.effort as string) ?? null);
      }
      continue;
    }
    if (typeof data.method === "string" && data.id !== undefined) {
      const requestId = String(data.id);
      events.push(...(data.method === "item/tool/requestUserInput"
        ? translator.question(requestId, params)
        : translator.approval(requestId, data.method, params)));
    } else if (typeof data.method === "string") {
      events.push(...translator.notification(data.method, params));
    } else {
      const method = sent.get(data.id);
      const result = (data.result ?? {}) as Json;
      results.push({ method, result });
      if (method === "thread/start" || method === "thread/resume") events.push(...translator.threadOpened(result));
    }
  }
  return { events, translator, results };
}

function stamped(events: CodeEventInput[]): CodeEvent[] {
  return events.map((event, seq) => ({ ...event, seq, at: "2026-12-18T10:00:00.000Z" }) as CodeEvent);
}

const ofType = <T extends CodeEventInput["type"]>(events: CodeEventInput[], type: T) =>
  events.filter((event): event is Extract<CodeEventInput, { type: T }> => event.type === type);

const readings = (events: CodeEventInput[]) => events.flatMap((event) => event.contextUsage ?? []);

describe("codex translator", () => {
  it("runs a review in one turn, with its findings as the agent's text (MIN-1205)", () => {
    const events = replay("review").events;
    const turns = events.filter((event) => event.type === "turn_started" || event.type === "turn_finished")
      .map((event) => `${event.type}:${"turnId" in event ? event.turnId : ""}`);
    // The review turn starts under its own id and ends under the one review/start answered.
    expect(turns).toEqual([
      "turn_started:01a28675-bb7b-7503-8dfd-25f2c8fd2bc5", "turn_finished:01a28675-bb7b-7503-8dfd-25f2c8fd2bc5",
      "turn_started:01a28675-c6ef-7971-9313-5012b0a7f05f", "turn_finished:01a28675-c6ef-7971-9313-5012b0a7f05f",
    ]);
    const texts = events.filter((event) => event.type === "text");
    expect(texts.at(-1)).toMatchObject({ text: expect.stringContaining("one-based indexing") });
    expect(events.some((event) => event.type === "user_message")).toBe(false);
  });

  it("reports the session, the turn's settings, streamed text and its usage", () => {
    const { events } = replay("simple");
    expect(events[0]).toEqual({ type: "session", nativeSessionId: "01a28143-1ded-7370-9acf-7dfa9de29a4f",
      cliVersion: "0.178.0" });
    expect(ofType(events, "turn_started")).toEqual([{ type: "turn_started",
      turnId: "01a28143-1e57-7800-92fe-460ed9fb4c75", model: "gpt-5.6-luna", effort: "low", permissionMode: "never" }]);
    const [delta] = ofType(events, "text_delta");
    const [text] = ofType(events, "text");
    expect(delta.delta).toBe("pong");
    expect(text).toMatchObject({ messageId: delta.messageId, text: "pong" });
    expect(events.at(-1)).toEqual({ type: "turn_finished", turnId: "01a28143-1e57-7800-92fe-460ed9fb4c75",
      reason: "done", usage: { inputTokens: 9593, outputTokens: 5 }, context: { usedTokens: 9598, windowTokens: 258400 } });
  });

  it("keeps the plan update_plan sends, whole each time (MIN-1205)", () => {
    const { events } = replay("todos");
    const updates = ofType(events, "todos");
    expect(updates.length).toBeGreaterThan(1);
    expect(updates[0]).toEqual({ type: "todos", mode: "replace", todos: [
      { text: "List the files", status: "in_progress" }, { text: "Count them", status: "pending" },
      { text: "Say the count", status: "pending" }] });
    for (const event of stamped(events)) expect(codeEventSchema.safeParse(event).success).toBe(true);
    expect(currentCodeTodos(stamped(events))?.map((todo) => todo.status)).toEqual(["completed", "completed", "completed"]);
  });

  it("says how full the context is while the turn runs, with its window (MIN-1327)", () => {
    const { events } = replay("tools-edit");
    const live = readings(events);
    expect(live.length).toBeGreaterThan(0);
    expect(live[0].windowTokens).toBe(258_400);
    expect(live[0].usedTokens).toBeLessThan(ofType(events, "turn_finished").at(-1)!.context!.usedTokens);
  });

  it("shows a context compaction inside the turn that ran it (MIN-1205)", () => {
    const { events } = replay("compaction");
    const id = "01a28622-a0e8-74f0-9db8-90e7ab1f22e4";
    const types = events.map((event) => event.type);
    const at = types.indexOf("compaction");
    expect(types.slice(at - 1, at + 3)).toEqual(["turn_started", "compaction", "compaction", "turn_finished"]);
    expect(ofType(events, "compaction")).toMatchObject([
      { type: "compaction", compactionId: id, state: "started" },
      { type: "compaction", compactionId: id, state: "finished" },
    ]);
    expect(ofType(events, "tool_started")).toEqual([]);
  });

  it("shows commands, reads and edits with their results and the changed file", () => {
    const { events } = replay("tools-edit");
    const tools = ofType(events, "tool_started").map((event) => event.tool);
    expect(tools).toEqual([
      { kind: "command", command: "git status --short --branch && git remote -v && rg --files -g 'math.js' -g 'AGENTS.md'" },
      { kind: "read", path: "math.js" },
      { kind: "edit", path: "math.js" },
      { kind: "command", command: "node -e \"import('./math.js').then(m=>console.log(m.subtract(5,2)))\"" },
    ]);
    const finished = ofType(events, "tool_finished");
    expect(finished.map((event) => event.ok)).toEqual([true, true, true, true]);
    expect(finished.at(-1)?.output).toBe("3\n");
    expect(ofType(events, "file_changed")).toEqual([
      { type: "file_changed", path: "math.js", change: "modified", additions: 4, deletions: 0 },
    ]);
    // Text written before the first command comes first.
    expect(events.findIndex((event) => event.type === "text"))
      .toBeLessThan(events.findIndex((event) => event.type === "tool_started"));
  });

  it("asks approvals for the tool already shown", () => {
    const { events } = replay("approval");
    const approvals = ofType(events, "approval");
    expect(approvals.map((event) => [event.requestId, event.tool])).toEqual([
      ["0", "shell"], ["1", "shell"], ["2", "apply_patch"], ["3", "shell"],
    ]);
    expect(approvals[2].summary).toBe("math.js");
    expect(approvals[0].summary).toContain("git status --short --branch");
    for (const approval of approvals) {
      const started = events.findIndex((event) => event.type === "tool_started" && event.toolId === approval.toolId);
      expect(started).toBeGreaterThanOrEqual(0);
      expect(started).toBeLessThan(events.indexOf(approval));
    }
  });

  it("ends an interrupted turn as interrupted, and the session goes on", () => {
    const { events } = replay("interrupt");
    expect(ofType(events, "turn_finished").map((event) => event.reason)).toEqual(["interrupted", "done"]);
    const command = ofType(events, "tool_finished")[0];
    expect(command.ok).toBe(false);
    expect(command.output).toContain("1\r\n2\r\n");
  });

  it("resumes the thread with its settings and counts only the new turn's usage", () => {
    const { events } = replay("resume");
    expect(events[0]).toMatchObject({ type: "session", nativeSessionId: "01a28143-1ded-7370-9acf-7dfa9de29a4f" });
    expect(ofType(events, "turn_started")[0]).toMatchObject({ model: "gpt-5.6-luna", effort: "low",
      permissionMode: "never" });
    expect(ofType(events, "turn_finished")[0].usage).toEqual({ inputTokens: 9617, outputTokens: 5 });
  });

  it("nests a sub-agent's work under it and keeps its turn out of the top level", () => {
    const { events } = replay("subagent");
    const child = "01a28145-615d-7531-bce5-a7500944459b";
    expect(ofType(events, "subagent_started")).toEqual([{ type: "subagent_started", subagentId: child,
      description: "read_math", agentType: null, model: "gpt-6-luna", effort: "low" }]);
    const childEvents = events.filter((event) => event.parent === child && event.type !== "text_delta");
    expect(childEvents.map((event) => event.type)).toEqual(["tool_started", "tool_finished", "text"]);
    expect(ofType(events, "turn_started")).toHaveLength(1);
    expect(ofType(events, "turn_finished")).toHaveLength(1);
    const [finished] = ofType(events, "subagent_finished");
    expect(finished).toMatchObject({ subagentId: child, status: "done" });
    expect(finished.summary).toBe((childEvents.at(-1) as { text: string }).text);
    expect(events.at(-2)).toMatchObject({ type: "text" });
    expect(events.at(-2)?.parent).toBeUndefined();
  });

  it("asks request_user_input questions in the question card's shape", () => {
    const { events } = replay("question");
    expect(ofType(events, "question")).toEqual([{ type: "question", requestId: "0", questions: [{
      question: "Which second arithmetic function should I add to math.js?",
      header: "Function",
      multiSelect: false,
      options: [
        { label: "subtract", description: "Add subtraction as the second arithmetic operation.", recommended: false },
        { label: "multiply", description: "Add multiplication as the second arithmetic operation.", recommended: false },
      ],
    }] }]);
  });

  it("reports a sign-in failure once, not every retry", () => {
    const { events } = replay("auth-error");
    const errors = ofType(events, "error");
    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe("not_signed_in");
    const [finished] = ofType(events, "turn_finished");
    expect(finished.reason).toBe("error");
    expect(finished.error).toContain("401 Unauthorized");
  });

  it("shows MCP calls with their server, tool, arguments and result", () => {
    const { events } = replay("mcp-session");
    const mcp = ofType(events, "tool_started");
    expect(mcp.map((event) => event.tool)).toEqual([
      { kind: "mcp", server: "spike", tool: "echo", arguments: { text: "hello from A" } },
      { kind: "mcp", server: "spike_two", tool: "echo_two", arguments: { text: "hello from B" } },
    ]);
    expect(ofType(events, "tool_finished").map((event) => [event.ok, event.output]))
      .toEqual([[true, "echo: hello from A"], [true, "echo: hello from B"]]);
  });

  it("keeps tool and message ids unique in every session", () => {
    for (const name of ["simple", "tools-edit", "approval", "interrupt", "resume", "subagent", "question", "mcp-session"]) {
      const { events } = replay(name);
      const toolIds = ofType(events, "tool_started").map((event) => event.toolId);
      const messageIds = ofType(events, "text").map((event) => event.messageId);
      expect(new Set(toolIds).size).toBe(toolIds.length);
      expect(new Set(messageIds).size).toBe(messageIds.length);
    }
  });

  it("hands over the images a call looked at or returned (MIN-1203)", () => {
    const translator = new CodexTranslator("/repo/");
    translator.threadOpened({ thread: { id: "th" } });
    const view = { type: "imageView", id: "v1", path: "/repo/docs/shot.png" };
    translator.notification("item/started", { threadId: "th", item: view });
    expect(ofType(translator.notification("item/completed", { threadId: "th", item: view }), "tool_finished"))
      .toEqual([expect.objectContaining({ toolId: "v1", foundImages: [{ name: "docs/shot.png", path: "/repo/docs/shot.png" }] })]);

    const mcp = { type: "mcpToolCall", id: "m1", server: "browser", tool: "screenshot", status: "inProgress", arguments: {} };
    translator.notification("item/started", { threadId: "th", item: mcp });
    const done = { ...mcp, status: "completed", result: { content: [
      { type: "text", text: "Captured" }, { type: "image", data: "AAAA", mimeType: "image/png" },
    ] } };
    expect(ofType(translator.notification("item/completed", { threadId: "th", item: done }), "tool_finished")[0].foundImages)
      .toEqual([{ name: "image-1.png", dataUrl: "data:image/png;base64,AAAA" }]);
  });

  it("counts added, deleted and renamed files from their patches", () => {
    const translator = new CodexTranslator("/repo/");
    translator.threadOpened({ thread: { id: "th" } });
    const item = { type: "fileChange", id: "p1", status: "completed", changes: [
      { path: "/repo/new.ts", kind: { type: "add" }, diff: "a\nb\n" },
      { path: "/repo/old.ts", kind: { type: "delete" }, diff: "x\n" },
      { path: "/repo/a.ts", kind: { type: "update", move_path: "/repo/b.ts" }, diff: "@@ -1 +1 @@\n-a\n+b\n" },
      { path: "/elsewhere/c.ts", kind: { type: "update", move_path: null }, diff: "@@ -1 +1,2 @@\n a\n+b\n" },
    ] };
    expect(ofType(translator.notification("item/completed", { threadId: "th", item }), "file_changed")).toEqual([
      { type: "file_changed", path: "new.ts", change: "added", additions: 2, deletions: 0 },
      { type: "file_changed", path: "old.ts", change: "deleted", additions: 0, deletions: 1 },
      { type: "file_changed", path: "b.ts", change: "renamed", additions: 1, deletions: 1 },
      { type: "file_changed", path: "/elsewhere/c.ts", change: "modified", additions: 1, deletions: 0 },
    ]);
  });
});

describe("codex capabilities", () => {
  it("lists the visible models with their efforts and the default one", () => {
    const { results } = replay("models");
    const list = results.find((entry) => entry.method === "model/list")?.result as { data: unknown[] };
    const capabilities = codexCapabilities(list.data);
    expect(capabilities.models.map((model) => model.id)).toEqual(["gpt-6-luna", "gpt-5.6-luna"]);
    expect(capabilities.models[0]).toEqual({ id: "gpt-6-luna", label: "GPT-6-Luna",
      efforts: ["low", "medium", "high", "xhigh", "max"], defaultEffort: "medium" });
    expect(capabilities.defaultModel).toBe("gpt-6-luna");
    expect(capabilities).toMatchObject({ interrupt: true, resume: true, approvals: true, subagents: true,
      questions: false, workflows: false });
  });
});

describe("codexFastTier", () => {
  it("finds the tier Codex names Fast, else its priority tier, and gives none to a model without tiers", () => {
    expect(codexFastTier({ serviceTiers: [{ id: "flex", name: "Flex" }, { id: "priority", name: "Fast" }] })).toBe("priority");
    expect(codexFastTier({ serviceTiers: [{ id: "priority", name: "Priority" }] })).toBe("priority");
    expect(codexFastTier({ serviceTiers: [] })).toBeNull();
    expect(codexFastTier({})).toBeNull();
    expect(codexCapabilities([{ id: "gpt-6", model: "gpt-6", displayName: "GPT-6", isDefault: true,
      serviceTiers: [{ id: "priority", name: "Fast" }] }]).models[0].fast).toBe(true);
  });
});
