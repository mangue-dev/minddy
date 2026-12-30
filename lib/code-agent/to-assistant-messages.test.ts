import { describe, expect, it } from "vitest";
import { buildAssistantBlocks, type AssistantTurn } from "@/lib/assistant-turns";
import type { AssistantMessage } from "@/lib/assistant-types";
import { assistantMessageReasoning } from "@/lib/assistant-reasoning";
import { parseAskUserQuestions } from "@/lib/ask-user";
import { storedToolResult, storedToolSuccess } from "@/lib/numo-tool-messages";
import type { CodeEvent } from "./events";
import { CodeMessageConverter,
  codeEventsToAssistantMessages,
  codeNotesOf,
  codeReceiptOf,
  codeSubagentOf,
  codeTurnSummaries,
  isSteeredCodeMessage,
  waitingCodeNotes,
} from "./to-assistant-messages";

/**
 * The code agent's events, read as Numo's chat reads them. The sequences
 * mirror the scenarios recorded in `fixtures/` (as an adapter will emit them),
 * and the assertions go through `buildAssistantBlocks`, the tool result map
 * and the ask_user helpers: what matters is what the thread shows.
 */

type Body = CodeEvent extends infer E ? E extends CodeEvent ? Omit<E, "seq" | "at"> : never : never;

/** Events numbered from 0, one second apart, as an adapter would stamp them. */
function session(...bodies: Body[]): CodeEvent[] {
  return bodies.map((body, seq) => ({
    ...body,
    seq,
    at: new Date(Date.UTC(2026, 11, 17, 10, 0, seq)).toISOString(),
  }) as CodeEvent);
}

const convert = (events: readonly CodeEvent[]) =>
  codeEventsToAssistantMessages(events, { conversationId: "s1" });

const turns = (messages: AssistantMessage[]) =>
  buildAssistantBlocks(messages).filter((b): b is AssistantTurn => b.kind === "turn");

/** The outcome of each call, from the role "tool" messages. */
function results(messages: AssistantMessage[]) {
  return new Map(messages
    .filter((m) => m.role === "tool" && m.tool_call_id)
    .map((m) => [m.tool_call_id, { result: storedToolResult(m.metadata)?.value, success: storedToolSuccess(m.metadata) }]));
}

const callNames = (messages: AssistantMessage[]) =>
  messages.flatMap((m) => m.tool_calls ?? []).map((c) => c.function.name);

const turn = (id: string, extra: Partial<Body & { type: "turn_started" }> = {}): Body =>
  ({ type: "turn_started", turnId: id, model: "sonnet", effort: "low", permissionMode: "default", ...extra }) as Body;

describe("codeEventsToAssistantMessages", () => {
  it("expires a question or an approval the CLI dropped when the turn ended", () => {
    const messages = convert(session(
      { type: "user_message", text: "Clean up" },
      turn("t1"),
      { type: "approval", requestId: "a1", tool: "Bash", summary: "rm -rf build" },
      { type: "question", requestId: "q1", questions: [{ question: "Which?", header: "", multiSelect: false,
        options: [{ label: "A", description: "", recommended: false }, { label: "B", description: "", recommended: false }] }] },
      { type: "turn_finished", turnId: "t1", reason: "interrupted" },
    ));
    const byCall = results(messages);
    expect(byCall.get("approval:a1")).toEqual({ result: { decision: "expired" }, success: false });
    expect(byCall.get("question:q1")).toEqual({ result: { status: "expired", questions: ["Which?"] }, success: false });
  });

  it("keeps an answered request as answered when the turn ends", () => {
    const messages = convert(session(
      { type: "user_message", text: "Run it" },
      turn("t1"),
      { type: "approval", requestId: "a1", tool: "Bash", summary: "npm test" },
      { type: "approval_resolved", requestId: "a1", decision: "allow" },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ));
    expect(results(messages).get("approval:a1")).toEqual({ result: { decision: "allow" }, success: true });
  });

  it("shows a simple turn as a question and its answer", () => {
    const messages = convert(session(
      { type: "session", nativeSessionId: "n1" },
      { type: "user_message", text: "Say hi" },
      turn("t1"),
      { type: "text", messageId: "m1", text: "Hi!" },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ));

    expect(messages.map((m) => [m.role, m.content])).toEqual([["user", "Say hi"], ["assistant", "Hi!"]]);
    expect(messages.every((m) => m.conversation_id === "s1")).toBe(true);
    expect(messages[1].created_at).toBe("2026-12-17T10:00:03.000Z");
  });

  it("keeps a message sent while the turn runs inside its work, under one accordion", () => {
    const messages = convert(session(
      { type: "user_message", text: "Fix the typo" },
      turn("t1"),
      { type: "tool_started", toolId: "a", name: "Read", tool: { kind: "read", path: "README.md" } },
      { type: "tool_finished", toolId: "a", ok: true },
      { type: "user_message", text: "The title too" },
      { type: "tool_started", toolId: "b", name: "Edit", tool: { kind: "edit", path: "README.md" } },
      { type: "tool_finished", toolId: "b", ok: true },
      { type: "text", messageId: "m1", text: "Both fixed." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "user_message", text: "Thanks" },
    ));
    const blocks = buildAssistantBlocks(messages, { joinsTurn: isSteeredCodeMessage });
    expect(blocks.map((block) => block.kind === "message" ? block.message.content : "turn")).toEqual(["Fix the typo", "turn", "Thanks"]);
    const [only] = blocks.filter((block): block is AssistantTurn => block.kind === "turn");
    expect(only.work.filter((message) => message.role === "user").map((message) => message.content)).toEqual(["The title too"]);
    expect(only.summary?.content).toBe("Both fixed.");
  });

  it("opens a new turn after a CLI that died mid-turn was started again", () => {
    const messages = convert(session(
      { type: "user_message", text: "Fix the typo" },
      turn("t1"),
      { type: "resumed", external: false },
      { type: "user_message", text: "Go on" },
    ));
    expect(messages.filter(isSteeredCodeMessage)).toEqual([]);
  });

  it("folds tools, an edit and a command into the work, under one turn per message", () => {
    const messages = convert(session(
      { type: "user_message", text: "Fix the typo" },
      turn("t1"),
      { type: "reasoning", messageId: "m1", text: "Find the file first.", durationMs: 1200 },
      { type: "tool_started", toolId: "a", name: "Read", tool: { kind: "read", path: "README.md" } },
      { type: "tool_started", toolId: "b", name: "Grep", tool: { kind: "search", query: "teh" } },
      { type: "tool_finished", toolId: "a", ok: true, output: "# Readme" },
      { type: "tool_finished", toolId: "b", ok: true, output: "README.md:3" },
      { type: "tool_started", toolId: "c", name: "Edit", tool: { kind: "edit", path: "README.md" } },
      { type: "tool_finished", toolId: "c", ok: true },
      { type: "file_changed", path: "README.md", change: "modified", additions: 1, deletions: 1 },
      { type: "tool_started", toolId: "d", name: "Bash", tool: { kind: "command", command: "npm test" } },
      { type: "tool_finished", toolId: "d", ok: false, output: "1 failing" },
      { type: "text", messageId: "m2", text: "Fixed, but a test fails." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "user_message", text: "Thanks" },
      turn("t2"),
      { type: "text", messageId: "m3", text: "You're welcome." },
      { type: "turn_finished", turnId: "t2", reason: "done" },
    ));

    const [first] = turns(messages);
    expect(first.summary?.content).toBe("Fixed, but a test fails.");
    expect(first.work.some((m) => assistantMessageReasoning(m)?.text === "Find the file first.")).toBe(true);
    // Parallel calls share a message, as one Numo round does; later ones follow.
    expect(first.work.map((m) => (m.tool_calls ?? []).map((c) => c.id)).filter((ids) => ids.length))
      .toEqual([["a", "b"], ["c"], ["d"]]);
    const command = JSON.parse(first.work.flatMap((m) => m.tool_calls ?? []).find((c) => c.id === "d")!.function.arguments);
    expect(command).toEqual({ kind: "command", command: "npm test" });

    const map = results(messages);
    expect(map.get("a")?.success).toBe(true);
    expect(map.get("d")).toEqual({ result: { ok: false, output: "1 failing", truncated: false }, success: false });
    // The second message opens its own block, not a turn folded into the first.
    expect(buildAssistantBlocks(messages).at(-1)).toMatchObject({ kind: "message", message: { content: "You're welcome." } });
  });

  it("keeps an answered question inside the same turn", () => {
    const questions = [{
      question: "Which language?",
      header: "Language",
      multiSelect: false,
      options: [
        { label: "TypeScript", description: "", recommended: true },
        { label: "Go", description: "", recommended: false },
      ],
    }];
    const messages = convert(session(
      { type: "user_message", text: "Start a project" },
      turn("t1"),
      { type: "question", requestId: "q1", questions },
      { type: "question_answered", requestId: "q1", answers: [{ question: "Which language?", answer: "Go" }] },
      { type: "text", messageId: "m1", text: "Go it is." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ));

    const all = turns(messages);
    expect(all).toHaveLength(1);
    expect(all[0].summary?.content).toBe("Go it is.");
    const ask = messages.flatMap((m) => m.tool_calls ?? []).find((c) => c.function.name === "ask_user")!;
    expect(parseAskUserQuestions(JSON.parse(ask.function.arguments))).toEqual(questions);
    // The question line only shows for a completed call, as Numo stores it.
    expect(results(messages).get(ask.id)?.success).toBe(true);
    expect(messages.find((m) => m.role === "user" && m.content === "Go")).toBeDefined();
  });

  it("waits on an open question with its call as the last visible message", () => {
    const messages = convert(session(
      { type: "user_message", text: "Start" },
      turn("t1"),
      { type: "question", requestId: "q1", questions: [{ question: "Name?", header: "", multiSelect: false, options: [] }] },
    ));
    const visible = messages.filter((m) => m.role !== "tool");
    expect(callNames(visible.slice(-1))).toEqual(["ask_user"]);
  });

  it("shows an approval as running until it is resolved, then marks a denial", () => {
    const events = session(
      { type: "user_message", text: "Delete build" },
      turn("t1"),
      { type: "tool_started", toolId: "x", name: "Bash", tool: { kind: "command", command: "rm -rf build" } },
      { type: "approval", requestId: "r1", toolId: "x", tool: "Bash", summary: "rm -rf build" },
      { type: "approval_resolved", requestId: "r1", decision: "deny" },
      { type: "tool_finished", toolId: "x", ok: false, output: "Permission denied" },
      { type: "text", messageId: "m1", text: "I did not delete it." },
    );

    const pending = convert(events.slice(0, 4));
    const approval = pending.flatMap((m) => m.tool_calls ?? []).find((c) => c.function.name === "code_approval")!;
    expect(JSON.parse(approval.function.arguments)).toEqual({ tool: "Bash", summary: "rm -rf build", requestId: "r1" });
    expect(results(pending).has(approval.id)).toBe(false);

    const done = results(convert(events));
    expect(done.get(approval.id)).toEqual({ result: { decision: "deny" }, success: false });
    expect(done.get("x")?.success).toBe(false);
  });

  it("leaves an interrupted turn's work as it is, with no answer", () => {
    const messages = convert(session(
      { type: "user_message", text: "Count to 100" },
      turn("t1"),
      { type: "text_delta", messageId: "m1", delta: "1, 2, " },
      { type: "text_delta", messageId: "m1", delta: "3" },
      { type: "turn_finished", turnId: "t1", reason: "interrupted" },
    ));
    expect(messages.map((m) => m.content)).toEqual(["Count to 100", "1, 2, 3"]);
    expect(codeTurnSummaries(session(turn("t1"), { type: "turn_finished", turnId: "t1", reason: "interrupted" }))[0].reason)
      .toBe("interrupted");
  });

  it("replaces live text with the final text under the same message id", () => {
    const events = session(
      { type: "user_message", text: "Hello" },
      turn("t1"),
      { type: "text_delta", messageId: "m1", delta: "Hel" },
      { type: "text_delta", messageId: "m1", delta: "lo th" },
      { type: "text", messageId: "m1", text: "Hello there." },
    );
    const live = convert(events.slice(0, 4));
    const final = convert(events);
    expect(live.at(-1)?.content).toBe("Hello th");
    expect(final).toHaveLength(2);
    expect(final.at(-1)?.content).toBe("Hello there.");
    expect(final.at(-1)?.id).toBe(live.at(-1)?.id);
  });

  it("nests a sub-agent's events under its call, on the Agent tool that launched it", () => {
    const messages = convert(session(
      { type: "user_message", text: "Research it" },
      turn("t1"),
      { type: "tool_started", toolId: "agent-1", name: "Agent", tool: { kind: "other", input: { prompt: "look" } } },
      { type: "subagent_started", subagentId: "sa1", toolId: "agent-1", description: "Look around", agentType: "Explore" },
      { type: "tool_started", toolId: "inner", name: "Glob", tool: { kind: "search", query: "*.ts" }, parent: "sa1" },
      { type: "tool_finished", toolId: "inner", ok: true, output: "a.ts", parent: "sa1" },
      { type: "subagent_started", subagentId: "sa2", description: "Go deeper", parent: "sa1" },
      { type: "text", messageId: "deep", text: "Deep result", parent: "sa2" },
      { type: "subagent_finished", subagentId: "sa2", status: "done", parent: "sa1" },
      { type: "text", messageId: "inner-text", text: "Found a.ts", parent: "sa1" },
      { type: "subagent_finished", subagentId: "sa1", status: "done", summary: "Found a.ts" },
      { type: "tool_finished", toolId: "agent-1", ok: true, output: "Found a.ts" },
      { type: "text", messageId: "m1", text: "Done researching." },
    ));

    // One line for the sub-agent: the Agent call carries it.
    expect(callNames(messages)).toEqual(["Agent"]);
    const host = messages.find((m) => m.tool_calls?.some((c) => c.id === "agent-1"))!;
    const view = codeSubagentOf(host, "agent-1")!;
    expect(view).toMatchObject({ id: "sa1", description: "Look around", agentType: "Explore", status: "done", summary: "Found a.ts" });
    expect(view.messages.filter((m) => m.role === "assistant" && m.content).map((m) => m.content))
      .toEqual(["Found a.ts"]);
    expect(results(view.messages).get("inner")?.success).toBe(true);

    const nestedHost = view.messages.find((m) => m.tool_calls?.some((c) => c.function.name === "code_subagent"))!;
    const nested = codeSubagentOf(nestedHost, "subagent:sa2")!;
    expect(nested.messages.map((m) => m.content)).toEqual(["Deep result"]);
    expect(results(view.messages).get("subagent:sa2")?.success).toBe(true);

    // Nothing of the sub-agents leaks into the main thread.
    expect(messages.some((m) => m.content === "Found a.ts" || m.content === "Deep result")).toBe(false);
    expect(results(messages).has("inner")).toBe(false);
    expect(turns(messages)[0].summary?.content).toBe("Done researching.");
  });

  it("shows a running sub-agent and keeps events of an unknown parent at the top level", () => {
    const messages = convert(session(
      { type: "user_message", text: "Go" },
      turn("t1"),
      { type: "subagent_started", subagentId: "sa1", description: "Background task" },
      { type: "text", messageId: "orphan", text: "From nowhere", parent: "missing" },
    ));
    const host = messages.find((m) => m.tool_calls?.length)!;
    expect(codeSubagentOf(host, "subagent:sa1")?.status).toBe("running");
    expect(results(messages).has("subagent:sa1")).toBe(false);
    expect(messages.at(-1)?.content).toBe("From nowhere");
  });

  it("shows a sub-agent given more work once, running again until it finishes (MIN-1320)", () => {
    const start = { type: "subagent_started", subagentId: "sa1", description: "Task" } as const;
    const first = { type: "subagent_finished", subagentId: "sa1", status: "done", summary: "First" } as const;
    const view = (messages: ReturnType<typeof convert>) => {
      const hosts = messages.filter((message) => codeSubagentOf(message, "subagent:sa1"));
      expect(hosts).toHaveLength(1);
      return codeSubagentOf(hosts[0], "subagent:sa1")!;
    };
    const again = view(convert(session(start, first, start)));
    expect(again.status).toBe("running");
    expect(again.summary).toBeUndefined();
    expect(view(convert(session(start, first, start, { ...first, summary: "Second" })))).toMatchObject({
      status: "done", summary: "Second" });
  });

  it("opens a sub-agent's thread with what it was asked, run after run (MIN-1324)", () => {
    const messages = convert(session(
      { type: "tool_started", toolId: "agent-1", name: "Agent", tool: { kind: "other", input: { prompt: "Saved before" } } },
      { type: "subagent_started", subagentId: "sa1", toolId: "agent-1", description: "Old" },
      { type: "subagent_started", subagentId: "sa2", description: "New", prompt: "Read a.ts", model: "haiku", effort: "low" },
      { type: "turn_started", turnId: "sa2", model: "claude-haiku-5-5", parent: "sa2" },
      { type: "text", messageId: "m1", text: "Read.", parent: "sa2" },
      { type: "subagent_finished", subagentId: "sa2", status: "done" },
      { type: "subagent_started", subagentId: "sa2", description: "New", prompt: "Read b.ts" },
    ));
    const view = (callId: string) => messages.map((message) => codeSubagentOf(message, callId)).find(Boolean)!;
    // A conversation saved without the prompt still has it in the call.
    expect(view("agent-1").messages.map((message) => message.content)).toEqual(["Saved before"]);
    expect(view("subagent:sa2")).toMatchObject({ model: "claude-haiku-5-5", effort: "low", status: "running" });
    expect(view("subagent:sa2").messages.map((message) => [message.role, message.content, message.metadata.codeSteered])).toEqual([
      ["user", "Read a.ts", undefined], ["assistant", "Read.", undefined], ["user", "Read b.ts", undefined]]);
    expect(messages.some((message) => message.role === "user")).toBe(false);
  });

  it("marks a failed sub-agent", () => {
    const messages = convert(session(
      { type: "subagent_started", subagentId: "sa1", description: "Task" },
      { type: "subagent_finished", subagentId: "sa1", status: "error", summary: "Crashed" },
    ));
    expect(results(messages).get("subagent:sa1")).toEqual({ result: { status: "error", summary: "Crashed" }, success: false });
  });

  it("shows an authentication failure that produced no output", () => {
    const messages = convert(session(
      { type: "user_message", text: "Hi" },
      turn("t1"),
      { type: "turn_finished", turnId: "t1", reason: "error", error: "Invalid API key" },
    ));
    expect(messages.at(-1)).toMatchObject({ role: "assistant", content: "Invalid API key", metadata: { codeError: true } });
  });

  it("drops the withheld-tools notice runners saved before MIN-1215 shipped", () => {
    const messages = convert(session(
      { type: "error", message: "Claude Code works without minddy's tools on a computer shared by a teammate.", code: "mcp_withheld" },
      { type: "user_message", text: "Hi" },
    ));
    expect(messages.filter((m) => m.metadata.codeError)).toHaveLength(0);
  });

  it("does not repeat an error the turn already reported", () => {
    const messages = convert(session(
      { type: "user_message", text: "Hi" },
      turn("t1"),
      { type: "error", message: "Quota exceeded", code: "quota" },
      { type: "turn_finished", turnId: "t1", reason: "error", error: "Quota exceeded" },
    ));
    expect(messages.filter((m) => m.metadata.codeError)).toHaveLength(1);
  });

  it("links each user message to the turn it started, whose settings are kept", () => {
    const events = session(
      { type: "user_message", text: "First" },
      turn("t1", { model: "haiku", effort: "low" }),
      { type: "text", messageId: "m1", text: "One" },
      { type: "turn_finished", turnId: "t1", reason: "done", usage: { inputTokens: 10, outputTokens: 2 } },
      { type: "user_message", text: "Second" },
      turn("t2", { model: "opus", effort: "high" }),
      { type: "text", messageId: "m2", text: "Two" },
      { type: "turn_finished", turnId: "t2", reason: "done" },
      // A turn the CLI starts by itself continues the thread without a user message.
      turn("t3"),
      { type: "text", messageId: "m3", text: "Background agent done" },
      { type: "turn_finished", turnId: "t3", reason: "done" },
    );
    const messages = convert(events);
    const summaries = new Map(codeTurnSummaries(events).map((s) => [s.turnId, s]));

    const users = messages.filter((m) => m.role === "user");
    expect(users.map((m) => m.content)).toEqual(["First", "Second"]);
    expect(users.map((m) => summaries.get(m.metadata.codeTurnId as string)?.model)).toEqual(["haiku", "opus"]);
    expect(summaries.get("t2")).toMatchObject({ effort: "high", reason: "done", endedAt: events[7].at });
    expect(summaries.get("t1")?.usage).toEqual({ inputTokens: 10, outputTokens: 2 });
    expect(messages.at(-1)?.content).toBe("Background agent done");
  });

  it("collects the files each turn changed, the last change of a path winning", () => {
    const summaries = codeTurnSummaries(session(
      turn("t1"),
      { type: "file_changed", path: "a.ts", change: "added", additions: 3 },
      { type: "file_changed", path: "b.ts", change: "modified", parent: "sa1" },
      { type: "file_changed", path: "a.ts", change: "modified", additions: 5, deletions: 1 },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      turn("t2"),
      { type: "file_changed", path: "c.ts", change: "deleted" },
    ));
    expect(summaries[0].fileChanges).toEqual([
      { path: "b.ts", change: "modified" },
      { path: "a.ts", change: "modified", additions: 5, deletions: 1 },
    ]);
    expect(summaries[1]).toMatchObject({ endedAt: null, reason: null, fileChanges: [{ path: "c.ts", change: "deleted" }] });
  });

  it("takes what git read of a turn over what its CLI reported, the git diff arriving after the turn (MIN-1205)", () => {
    const summaries = codeTurnSummaries(session(
      turn("t1"),
      { type: "file_changed", path: "a.ts", change: "modified", additions: 1 },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      turn("t2"),
      { type: "file_changed", path: "c.ts", change: "modified" },
      { type: "file_diff", turnId: "t1", path: "a.ts", change: "modified", additions: 4, deletions: 2, patch: "diff --git a/a.ts b/a.ts" },
      { type: "file_diff", turnId: "t1", path: "package-lock.json", change: "modified", additions: 9_000, deletions: 10, omitted: "too_large" },
    ));
    expect(summaries[0].fileChanges).toEqual([
      { path: "a.ts", change: "modified", additions: 4, deletions: 2, patches: ["diff --git a/a.ts b/a.ts"] },
      { path: "package-lock.json", change: "modified", additions: 9_000, deletions: 10, omitted: "too_large" },
    ]);
    // A turn git did not read keeps what its CLI reported.
    expect(summaries[1].fileChanges).toEqual([{ path: "c.ts", change: "modified" }]);
  });

  it("flags the message sent after an external resume", () => {
    const messages = convert(session(
      { type: "resumed", external: true },
      { type: "user_message", text: "Where were we?" },
    ));
    expect(messages).toHaveLength(1);
    expect(messages[0].metadata.codeResumedExternally).toBe(true);
  });

  it("shows a workflow once, with its latest status", () => {
    const messages = convert(session(
      { type: "workflow", workflowId: "w1", name: "Review", status: "running" },
      { type: "workflow", workflowId: "w1", name: "Review", status: "error" },
    ));
    expect(callNames(messages)).toEqual(["code_workflow"]);
    expect(results(messages).get("workflow:w1")?.success).toBe(false);
  });

  it("shows a compaction as a step of its turn, with what the CLI reported at the end (MIN-1205)", () => {
    const messages = convert(session(
      { type: "user_message", text: "/compact" },
      turn("t1"),
      { type: "compaction", compactionId: "c1", state: "started" },
      { type: "compaction", compactionId: "c1", state: "finished", trigger: "manual", tokensBefore: 61_506,
        tokensAfter: 25_850 },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ));
    expect(callNames(messages)).toEqual(["compact_context"]);
    const [block] = turns(messages);
    expect(block.work.flatMap((m) => m.tool_calls ?? []).map((c) => c.id)).toEqual(["compaction:c1"]);
    expect(results(messages).get("compaction:c1")).toEqual({ success: true,
      result: { status: "finished", trigger: "manual", tokensBefore: 61_506, tokensAfter: 25_850 } });
  });

  it("marks a compaction the CLI reports as failed", () => {
    const messages = convert(session(
      { type: "compaction", compactionId: "c1", state: "started", trigger: "auto" },
      { type: "compaction", compactionId: "c1", state: "failed", trigger: "auto" },
    ));
    expect(callNames(messages)).toEqual(["compact_context"]);
    expect(results(messages).get("compaction:c1")?.success).toBe(false);
  });

  it("reads events in seq order and ignores a repeated seq", () => {
    const events = session(
      { type: "user_message", text: "Hi" },
      turn("t1"),
      { type: "text", messageId: "m1", text: "Hello" },
    );
    const duplicate = { ...events[2], text: "Replayed" } as CodeEvent;
    const messages = convert([events[2], events[0], duplicate, events[1]]);
    expect(messages.map((m) => m.content)).toEqual(["Hi", "Hello"]);
    expect(new Set(messages.map((m) => m.id)).size).toBe(messages.length);
  });

  it("reads the same as a whole conversion while events arrive, without converting ended turns again (MIN-1384)", () => {
    const events = session(
      { type: "user_message", text: "Look" }, turn("t1"),
      { type: "text", messageId: "m1", text: "Reading." },
      { type: "tool_started", toolId: "c1", name: "Read", tool: { kind: "read", path: "a.ts" } },
      { type: "tool_finished", toolId: "c1", ok: true, output: "a" },
      { type: "tool_started", toolId: "c2", name: "Agent", tool: { kind: "other", input: { prompt: "Dig" } } },
      { type: "subagent_started", subagentId: "sa1", toolId: "c2", description: "Dig" },
      { type: "text", messageId: "m2", text: "One." }, { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "file_diff", turnId: "t1", path: "a.ts", change: "modified" },
      // An ended turn's sub-agent goes on during the next one.
      { type: "user_message", text: "Go on" }, turn("t2"),
      { type: "text", messageId: "s1", text: "Found", parent: "sa1" },
      { type: "text_delta", messageId: "m1", delta: "Same id" }, { type: "text", messageId: "m1", text: "Same id again." },
      { type: "subagent_finished", subagentId: "sa1", status: "done", summary: "Dug" },
      { type: "tool_finished", toolId: "c2", ok: true, output: "Dug" },
      { type: "turn_finished", turnId: "t2", reason: "done" },
      { type: "resumed", external: true },
      { type: "user_message", text: "Third" }, turn("t3"),
      { type: "question", requestId: "q1", questions: [{ question: "Which?", header: "", multiSelect: false, options: [] }] },
      { type: "question_answered", requestId: "q1", answers: [{ question: "Which?", answer: "B" }] },
      { type: "user_message", text: "And this" },
      { type: "turn_finished", turnId: "t3", reason: "interrupted" },
      // A note that waits for the next message, past the end of a turn.
      { type: "note", peer: "side_chat", sessionId: "5d1f6a52-6a0a-4f0e-9a53-0d9f5c0a1b2c", text: "Seen" },
      { type: "turn_finished", turnId: "t3b", reason: "error", error: "Late" },
      { type: "user_message", text: "/compact" }, turn("t4"), { type: "turn_finished", turnId: "t4", reason: "done" },
      { type: "user_message", text: "Fourth" }, turn("t5"),
      { type: "turn_finished", turnId: "t5", reason: "error", error: "Out of credit" },
      { type: "user_message", text: "Fifth" }, turn("t6"), { type: "text", messageId: "m9", text: "Done." },
    );
    const converter = new CodeMessageConverter("s1");
    let before: AssistantMessage[] = [];
    for (let count = 1; count <= events.length; count += 1) {
      const messages = converter.convert(events.slice(0, count));
      expect(messages, `after event ${count}`).toEqual(convert(events.slice(0, count)));
      before = count === events.length - 1 ? messages : before;
    }
    // The last event drew nothing but its own turn again.
    const last = converter.convert(events);
    expect(before.length).toBeGreaterThan(10);
    before.slice(0, -1).forEach((message, index) => expect(last[index]).toBe(message));
    // Other events under the same numbers: nothing is kept of the first ones.
    const others = session({ type: "user_message", text: "Another" }, turn("o1"));
    expect(converter.convert(others)).toEqual(convert(others));
  });

  it("says whether each message was read, one read after its turn ended included (MIN-1406)", () => {
    const events = session(
      { type: "user_message", text: "Old one" }, turn("t0"), { type: "turn_finished", turnId: "t0", reason: "done" },
      { type: "user_message", text: "Test", messageId: "a" }, turn("t1"), { type: "message_read", messageId: "a" },
      { type: "user_message", text: "Faster", messageId: "b" },
      { type: "turn_finished", turnId: "t1", reason: "done" }, { type: "message_read", messageId: "b" },
    );
    const receipts = (messages: AssistantMessage[]) => messages.map(codeReceiptOf);
    const converter = new CodeMessageConverter("s1");
    expect(receipts(converter.convert(events.slice(0, 5)))).toEqual([null, "delivered"]);
    expect(receipts(converter.convert(events.slice(0, -1)))).toEqual([null, "read", "delivered"]);
    expect(receipts(converter.convert(events))).toEqual([null, "read", "read"]);
  });

  it("says that a message whose sending failed was not delivered (MIN-1406)", () => {
    const events = session(
      { type: "user_message", text: "Test", messageId: "a" }, { type: "error", message: "Not signed in" },
      { type: "message_failed", messageId: "a" }, { type: "user_message", text: "Again", messageId: "b" },
    );
    const converter = new CodeMessageConverter("s1");
    expect(codeReceiptOf(converter.convert(events.slice(0, 2))[0])).toBe("delivered");
    const [failed, , again] = converter.convert(events);
    expect([failed, again].map(codeReceiptOf)).toEqual(["failed", "delivered"]);
  });

  it("gives distinct ids to two texts that share a CLI message id", () => {
    const messages = convert(session(
      { type: "text", messageId: "m1", text: "Let me look." },
      { type: "tool_started", toolId: "a", name: "Read", tool: { kind: "read", path: "x" } },
      { type: "text", messageId: "m1", text: "Done." },
    ));
    expect(messages.map((m) => m.content)).toEqual(["Let me look.", null, "Done."]);
    expect(new Set(messages.map((m) => m.id)).size).toBe(3);
  });

  it("keeps the files sent with a message, and the previews of the images a text cites", () => {
    const attachment = { storage_path: "chat/u1/a1", file_name: "shot.png", mime_type: "image/png", size_bytes: 3 };
    const image = { name: "docs/shot.png", src: "docs/shot.png", preview: "data:image/png;base64,AAAA" };
    const messages = convert(session(
      { type: "user_message", text: "Look", attachments: [attachment] },
      { type: "turn_started", turnId: "t1" },
      { type: "text_delta", messageId: "m1", delta: "Here: ![shot](docs/shot.png)" },
      { type: "text", messageId: "m1", text: "Here: ![shot](docs/shot.png)", images: [image] },
      { type: "text", messageId: "m2", text: "Done." },
    ));
    expect(messages[0].metadata.attachments).toEqual([attachment]);
    const texts = messages.filter((message) => message.role === "assistant");
    expect(texts.map((message) => message.metadata.citedImages)).toEqual([[image], []]);
    // The stored text stays what the agent wrote.
    expect(texts[0].content).toBe("Here: ![shot](docs/shot.png)");
  });
});

describe("notes between a conversation and its side chat (MIN-1279)", () => {
  const note = (text: string): Body => ({ type: "note", peer: "side_chat", sessionId: "aaaaaaaa-0000-4000-8000-000000000002", text });
  const received = (messages: AssistantMessage[]) =>
    messages.flatMap((message) => codeNotesOf(message).received.map(({ text }) => `${message.role}: ${text}`));

  it("shows one where the agent read it in its turn, without cutting the exchange", () => {
    const events = session(
      { type: "user_message", text: "Build it" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      note("The schema changed"),
      { type: "text", messageId: "m1", text: "I see." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    );
    const messages = convert(events);
    expect(received(messages)).toEqual(["assistant: The schema changed"]);
    expect(turns(messages)).toHaveLength(1);
    expect(waitingCodeNotes(events)).toEqual([]);
  });

  it("keeps one waiting out of the thread until the person's next message, a command aside", () => {
    const waiting: Body[] = [note("Rebase first"), { type: "user_message", text: "/compact" }];
    expect(waitingCodeNotes(session(...waiting))).toEqual([{ peer: "side_chat", text: "Rebase first" }]);
    expect(received(convert(session(...waiting)))).toEqual([]);
    const read = session(...waiting, { type: "user_message", text: "Go on" });
    expect(waitingCodeNotes(read)).toEqual([]);
    expect(received(convert(read))).toEqual(["user: Rebase first"]);
  });

  it("shows the notes a message sent, even one that says nothing else", () => {
    const messages = convert(session(
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "text", messageId: "m1", text: "", notes: ["Rebase first"] },
    ));
    expect(messages.flatMap((message) => codeNotesOf(message).sent)).toEqual(["Rebase first"]);
  });
});
