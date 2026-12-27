import { describe, expect, it } from "vitest";
import type { CodeEvent } from "./events";
import { codeBackgroundCommands, hasBackgroundCommand } from "./background-commands";
import {
  codeActivity, codeEventBatches, codeOpenCallIds, codeSessionPatch, codeSessionStatusOf, codeTurnsByUserMessage, lastCodeSeq, mergeCodeEvents,
} from "./session-state";
import { codeTurnSummaries } from "./to-assistant-messages";

type Body = CodeEvent extends infer E ? E extends CodeEvent ? Omit<E, "seq" | "at"> : never : never;

function session(...bodies: Body[]): CodeEvent[] {
  return bodies.map((body, seq) => ({
    ...body,
    seq,
    at: new Date(Date.UTC(2026, 11, 17, 10, 0, seq)).toISOString(),
  }) as CodeEvent);
}

const question = (requestId: string): Body => ({
  type: "question", requestId,
  questions: [{ question: "Which file?", header: "", multiSelect: false,
    options: [{ label: "A", description: "", recommended: false }, { label: "B", description: "", recommended: false }] }],
});

describe("mergeCodeEvents", () => {
  it("keeps each seq once, in order, and drops the deltas a final text replaced", () => {
    const [user, start, delta, text] = session(
      { type: "user_message", text: "Hi" },
      { type: "turn_started", turnId: "t1" },
      { type: "text_delta", messageId: "m1", delta: "Hel" },
      { type: "text", messageId: "m1", text: "Hello" },
    );
    const first = mergeCodeEvents([], [start, user, delta]);
    expect(first.map((event) => event.seq)).toEqual([0, 1, 2]);
    expect(mergeCodeEvents(first, [user, delta])).toBe(first);
    expect(mergeCodeEvents(first, [text]).map((event) => event.type)).toEqual(["user_message", "turn_started", "text"]);
    expect(lastCodeSeq(first)).toBe(2);
  });
});

describe("codeActivity", () => {
  it("tracks the running turn and what waits for the person", () => {
    const events = session(
      { type: "user_message", text: "Clean up" },
      { type: "turn_started", turnId: "t1" },
      { type: "approval", requestId: "a1", tool: "Bash", summary: "rm -rf build" },
      question("q1"),
    );
    const activity = codeActivity(events);
    expect(activity.turnActive).toBe(true);
    expect(activity.openApprovals.map((approval) => approval.requestId)).toEqual(["a1"]);
    expect(activity.openQuestion?.requestId).toBe("q1");
    expect(codeSessionStatusOf(activity)).toBe("waiting_input");
  });

  it("expires requests left open when the turn ends, and reports a failed turn", () => {
    const events = session(
      { type: "turn_started", turnId: "t1" },
      question("q1"),
      { type: "turn_finished", turnId: "t1", reason: "error", error: "Not logged in" },
    );
    const activity = codeActivity(events);
    expect(activity.openQuestion).toBeNull();
    expect(codeSessionStatusOf(activity)).toBe("error");
    // The next message clears the failure.
    expect(codeSessionStatusOf(codeActivity([...events, ...session(
      { type: "user_message", text: "Again" }).map((event) => ({ ...event, seq: 10 }))]))).toBe("idle");
  });

  it("waits for the turn of a message the CLI took, until it starts or fails (MIN-1212)", () => {
    const [sent, started, finished] = session(
      { type: "user_message", text: "Open Steam" },
      { type: "turn_started", turnId: "t1" },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    );
    expect(codeActivity([sent])).toMatchObject({ awaitingTurn: true, turnActive: false });
    expect(codeActivity([sent, started])).toMatchObject({ awaitingTurn: false, turnActive: true });
    expect(codeActivity([sent, started, finished]).awaitingTurn).toBe(false);
    // A message sent during a turn waits on nothing of its own.
    expect(codeActivity([started, { ...sent, seq: 5 }]).awaitingTurn).toBe(false);
    expect(codeActivity([sent, ...session({ type: "error", code: "spawn_failed", message: "No CLI" })
      .map((event) => ({ ...event, seq: 1 }))]).awaitingTurn).toBe(false);
  });

  it("does not count a runner's old warning about a repository's settings as a failure (MIN-1345)", () => {
    expect(codeActivity(session({ type: "user_message", text: "Go" } as Body,
      { type: "error", code: "repository_untrusted", message: "Started without its settings" })))
      .toMatchObject({ awaitingTurn: true, failed: false });
  });

  it("ignores a sub-agent's turns and a failed resume", () => {
    const activity = codeActivity(session(
      { type: "error", code: "resume_failed", message: "No conversation found" },
      { type: "session", nativeSessionId: "n2" },
      { type: "turn_started", turnId: "child", parent: "sub" } as Body,
      { type: "turn_finished", turnId: "child", reason: "done", parent: "sub" } as Body,
    ));
    expect(activity).toMatchObject({ turnActive: false, failed: false });
  });
});

describe("background work", () => {
  const left: Body[] = [
    { type: "turn_started", turnId: "t1" },
    { type: "subagent_started", subagentId: "s1", description: "Explore" },
  ];
  const status = (...bodies: Body[]) => codeSessionStatusOf(codeActivity(session(...left, ...bodies)));

  it("keeps a session running while a sub-agent its turn left behind works", () => {
    const done: Body = { type: "turn_finished", turnId: "t1", reason: "done" };
    expect(status(done)).toBe("running");
    expect(codeActivity(session(...left, done)).turnActive).toBe(false);
    expect(status(done, { type: "subagent_finished", subagentId: "s1", status: "done" })).toBe("idle");
    expect(status(done, { type: "resumed", external: false })).toBe("idle");
  });

  it("ends it with a turn that was stopped", () => {
    expect(status({ type: "turn_finished", turnId: "t1", reason: "interrupted" })).toBe("idle");
  });
});

describe("codeOpenCallIds", () => {
  it("keeps working only the calls of the running turn and of sub-agents still at work", () => {
    const events = session(
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "old", name: "Bash", tool: { kind: "command", command: "sleep 9" } },
      { type: "turn_finished", turnId: "t1", reason: "interrupted" },
      { type: "turn_started", turnId: "t2" },
      { type: "tool_started", toolId: "agent", name: "Agent", tool: { kind: "other" } },
      { type: "subagent_started", subagentId: "sub", toolId: "agent", description: "Explore" },
      { type: "tool_started", toolId: "child", name: "Read", tool: { kind: "read", path: "a.ts" }, parent: "sub" } as Body,
      { type: "tool_started", toolId: "live", name: "Bash", tool: { kind: "command", command: "npm test" } },
      { type: "tool_finished", toolId: "live", ok: true },
    );
    expect([...codeOpenCallIds(events)].sort()).toEqual(["agent", "child"]);
  });

  it("keeps a compaction working until it ends, unless its turn ended first (MIN-1205)", () => {
    const events = session(
      { type: "turn_started", turnId: "t1" },
      { type: "compaction", compactionId: "cut", state: "started" },
      { type: "turn_finished", turnId: "t1", reason: "error" },
      { type: "turn_started", turnId: "t2" },
      { type: "compaction", compactionId: "done", state: "started" },
      { type: "compaction", compactionId: "done", state: "finished" },
      { type: "compaction", compactionId: "live", state: "started" },
    );
    expect([...codeOpenCallIds(events)]).toEqual(["compaction:live"]);
  });

  it("counts a sub-agent started again after it finished as working (MIN-1320)", () => {
    const start: Body = { type: "subagent_started", subagentId: "sub", toolId: "call", description: "Explore" };
    const finish: Body = { type: "subagent_finished", subagentId: "sub", status: "done" };
    const turn: Body = { type: "turn_started", turnId: "t1" };
    expect([...codeOpenCallIds(session(turn, start, finish, start))]).toEqual(["call"]);
    expect([...codeOpenCallIds(session(turn, start, finish, start, finish))]).toEqual([]);
  });

  it("keeps a background sub-agent working after its turn ended", () => {
    const events = session(
      { type: "turn_started", turnId: "t1" },
      { type: "subagent_started", subagentId: "sub", description: "Explore" },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "tool_started", toolId: "child", name: "Grep", tool: { kind: "search", query: "todo" }, parent: "sub" } as Body,
    );
    expect([...codeOpenCallIds(events)].sort()).toEqual(["child", "subagent:sub"]);
  });
});

describe("codeBackgroundCommands (MIN-1334)", () => {
  const dev: Body = { type: "tool_started", toolId: "dev", name: "Bash", tool: { kind: "command", command: "npm run dev" } };
  const state = (value: "running" | "done"): Body => ({ type: "background_command", toolId: "dev", state: value });
  const turn: Body[] = [{ type: "turn_started", turnId: "t1" }, dev, state("running")];
  const states = (events: CodeEvent[], alive = true) => [...codeBackgroundCommands(events, alive).values()].map((command) => command.state);

  it("outlive the turn, a stopped one included, and end with the CLI", () => {
    for (const reason of ["done", "interrupted"] as const) {
      const events = session(...turn, { type: "turn_finished", turnId: "t1", reason });
      expect(codeBackgroundCommands(events, true).get("dev")).toEqual({ command: "npm run dev", state: "running", server: { url: null } });
      // The agent is done all the same: no call is open, no turn runs.
      expect(codeOpenCallIds(events)).toEqual(new Set());
      expect(codeSessionStatusOf(codeActivity(events))).toBe("idle");
      expect(hasBackgroundCommand(events)).toBe(true);
      expect(states(events, false)).toEqual(["interrupted"]);
      expect(states([...events, ...session({ type: "resumed", external: false }).map((event) => ({ ...event, seq: 99 }))]))
        .toEqual(["interrupted"]);
    }
    expect(hasBackgroundCommand(session(...turn, state("done")))).toBe(false);
  });

  it("finds a server's address in what the agent reads of it later (MIN-1375)", () => {
    const read = (tool: Extract<Body, { type: "tool_started" }>["tool"], output: string): Body[] => [
      { type: "tool_started", toolId: "log", name: "Tool", tool }, { type: "tool_finished", toolId: "log", ok: true, output },
    ];
    const server = (...bodies: Body[]) => codeBackgroundCommands(session(...bodies), true).get("dev")?.server;
    const banner = "- Local: http://localhost:3000";
    expect(server(...turn, ...read({ kind: "command", command: "tail dev.log" }, banner))).toEqual({ url: "http://localhost:3000" });
    expect(server(...turn, ...read({ kind: "read", path: "README.md" }, banner))).toEqual({ url: null });
    expect(server(...turn, ...read({ kind: "command", command: "tail dev.log" }, banner), state("done"))).toEqual({ url: "http://localhost:3000" });
    // OpenCode returns what the server printed with the call that started it.
    expect(server({ type: "turn_started", turnId: "t1" }, dev, { type: "tool_finished", toolId: "dev", ok: true, output: banner }, state("running")))
      .toEqual({ url: "http://localhost:3000" });
    expect(server(...turn, { type: "text", messageId: "m", text: "Open http://localhost:3000/login" })).toEqual({ url: "http://localhost:3000" });

    // Its page comes with a repeated `running`, which starts nothing again; the last one read shows.
    const page = (title: string): Body => ({ type: "background_command", toolId: "dev", state: "running", page: { title } });
    const named: Body = { type: "text", messageId: "m", text: "Open http://localhost:3000" };
    expect(server(...turn, named, page("Home"), page("New home"))).toEqual({ url: "http://localhost:3000", page: { title: "New home" } });
    expect(codeBackgroundCommands(session(...turn, named, page("Home"), state("done")), true).get("dev")?.state).toBe("done");

    const build: Body = { type: "tool_started", toolId: "dev", name: "Bash", tool: { kind: "command", command: "npm run build" } };
    expect(server({ type: "turn_started", turnId: "t1" }, build, state("running"))).toBeUndefined();
  });
});

describe("codeSessionPatch", () => {
  it("saves the native id on every session event, the branch and the reported permission mode", () => {
    expect(codeSessionPatch(session(
      { type: "session", nativeSessionId: "n1", cliVersion: "2.1.300" },
      { type: "error", code: "resume_failed", message: "gone" },
      { type: "session", nativeSessionId: "n2", cliVersion: null },
      { type: "turn_started", turnId: "t1", permissionMode: "acceptEdits" },
      { type: "branch", branch: "min-42-login" },
    ))).toEqual({ nativeSessionId: "n2", cliVersion: "2.1.300", permissionMode: "acceptEdits", branch: "min-42-login" });
    expect(codeSessionPatch(session({ type: "text", messageId: "m", text: "Hi" }))).toBeNull();
    expect(codeSessionPatch(session({ type: "turn_started", turnId: "t", permissionMode: "x".repeat(60) }))).toBeNull();
  });

  it("saves the title a CLI gave the conversation, not a sub-agent's (MIN-1197)", () => {
    expect(codeSessionPatch(session(
      { type: "title", title: "Fix login redirect" },
      { type: "title", title: "Explore auth", parent: "sub" } as Body,
    ))).toEqual({ title: "Fix login redirect" });
  });
});

describe("codeEventBatches", () => {
  it("leaves live deltas out and splits by count and size", () => {
    const many = session(...Array.from({ length: 450 }, (_, index): Body =>
      index % 3 === 0 ? { type: "text_delta", messageId: "m", delta: "x" } : { type: "text", messageId: `m${index}`, text: "y" }));
    const batches = codeEventBatches(many);
    expect(batches.flat().some((event) => event.type === "text_delta")).toBe(false);
    expect(batches.map((batch) => batch.length)).toEqual([200, 100]);

    const big = session(...Array.from({ length: 30 }, (_, index): Body =>
      ({ type: "text", messageId: `b${index}`, text: "z".repeat(190_000) })));
    const sized = codeEventBatches(big);
    expect(sized.length).toBeGreaterThan(1);
    for (const batch of sized) expect(JSON.stringify(batch).length).toBeLessThan(4_000_000);
  });
});

describe("codeTurnsByUserMessage", () => {
  it("groups turns under the message they follow, a turn the CLI started alone included", () => {
    const events = session(
      { type: "user_message", text: "One" },
      { type: "turn_started", turnId: "t1", model: "opus" },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "turn_started", turnId: "t2" },
      { type: "turn_finished", turnId: "t2", reason: "done" },
      { type: "user_message", text: "Two" },
      { type: "turn_started", turnId: "t3" },
    );
    const groups = codeTurnsByUserMessage(codeTurnSummaries(events), [events[0].at, events[5].at]);
    expect(groups.get(0)?.map((turn) => turn.turnId)).toEqual(["t1", "t2"]);
    expect(groups.get(1)?.map((turn) => turn.turnId)).toEqual(["t3"]);
    expect(groups.has(-1)).toBe(false);
  });
});
