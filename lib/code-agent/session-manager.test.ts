import { describe, expect, it, vi } from "vitest";

import { CodeSessionManager, type CodeSessionManagerDeps } from "../../desktop/src/code-agent/session-manager";
import type { CodeAdapterStartOptions, CodeAgentAdapter } from "../../desktop/src/code-agent/adapter";
import type { CodeAgentCapabilities } from "./capabilities";
import type { CodeEventMessage } from "./desktop";
import type { GitFileStat } from "./git-changes";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";

const CAPABILITIES: CodeAgentCapabilities = {
  models: [{ id: "opus", label: "Opus", efforts: ["low", "high"] }],
  permissionModes: [{ id: "default", kind: "ask" }, { id: "bypassPermissions", kind: "full_access" }],
  defaultModel: "opus", interrupt: true, resume: true, questions: true, approvals: true, subagents: true, workflows: false,
};

const MCP = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };

function setup(overrides: Partial<CodeSessionManagerDeps> = {}) {
  const delivered: CodeEventMessage[] = [];
  let options: CodeAdapterStartOptions | null = null;
  const run = { send: vi.fn(async () => {}), interrupt: vi.fn(async () => {}), respond: vi.fn(async () => {}),
    close: vi.fn(async () => {}) };
  const adapter: CodeAgentAdapter = {
    cli: "claude",
    capabilities: vi.fn(async () => CAPABILITIES),
    start: vi.fn(async (startOptions) => {
      options = startOptions;
      return run;
    }),
  };
  const manager = new CodeSessionManager({
    adapters: { claude: adapter },
    repository: () => "/repo",
    workspace: async () => "/repo",
    installed: async () => true,
    mcp: async () => MCP,
    deliver: (message) => delivered.push(message),
    now: () => new Date("2026-12-17T10:00:00.000Z"),
    ...overrides,
  });
  const start = (input: Partial<Parameters<CodeSessionManager["start"]>[0]> = {}) => manager.start({
    sessionId: SESSION, projectId: PROJECT, cli: "claude", model: null, effort: null, resumeId: null, nextSeq: 0,
    workspace: null, ...input,
  });
  return { manager, adapter, run, delivered, start, options: () => options! };
}

describe("code session manager", () => {
  it("refuses to start without an adapter, the CLI or the project's repository", async () => {
    expect(await setup().start({ cli: "codex" })).toEqual({ ok: false, reason: "unsupported" });
    expect(await setup({ installed: async () => false }).start()).toEqual({ ok: false, reason: "cli_missing" });
    expect(await setup({ workspace: async () => null }).start()).toEqual({ ok: false, reason: "no_repo" });
    expect(await setup({ workspace: async () => ({ reason: "worktree_failed", message: "fatal: invalid reference" }) })
      .start()).toEqual({ ok: false, reason: "worktree_failed", message: "fatal: invalid reference" });
    expect(await setup().start({ model: "gpt-6" })).toEqual({ ok: false, reason: "invalid_model" });
    expect(await setup().start({ model: "opus", effort: "max" })).toEqual({ ok: false, reason: "invalid_model" });
  });

  it("hands minddy's MCP server to the CLI, and starts without it when there is none", async () => {
    const connected = setup();
    await connected.start();
    expect(connected.options().mcp).toEqual(MCP);
    expect(JSON.stringify(connected.delivered)).not.toContain(MCP.token);

    const offline = setup({ mcp: async () => null });
    expect(await offline.start()).toMatchObject({ ok: true });
    expect(offline.options().mcp).toBeNull();
    expect(offline.delivered.flatMap((message) => message.events)).toEqual([
      expect.objectContaining({ type: "error", code: "mcp_unavailable" }),
    ]);
  });

  it("numbers events from the persisted seq, records the person's messages and delivers everything", async () => {
    const { start, manager, run, delivered, options } = setup();
    expect(await start({ nextSeq: 5, model: "opus", effort: "low" })).toEqual({ ok: true, capabilities: CAPABILITIES });
    expect(options()).toMatchObject({ cwd: "/repo", model: "opus", effort: "low", resumeId: null });

    expect(await manager.send({ sessionId: SESSION, text: "Fix it", model: "opus", effort: "high" })).toBe(true);
    expect(run.send).toHaveBeenCalledWith("Fix it", { model: "opus", effort: "high", permissionMode: null });
    options().emit({ type: "text", messageId: "m1", text: "Done." });

    expect(delivered.flatMap((message) => message.events).map((event) => [event.seq, event.type])).toEqual([
      [5, "user_message"], [6, "text"],
    ]);
    expect(delivered[0].events[0].at).toBe("2026-12-17T10:00:00.000Z");
    expect(await manager.send({ sessionId: SESSION, text: "Again", model: "unknown", effort: null })).toBe(false);
  });

  it("hands the CLI a permission mode it declared, and leaves the session's alone otherwise", async () => {
    const { start, manager, run } = setup();
    await start();
    await manager.send({ sessionId: SESSION, text: "One", model: null, effort: null, permissionMode: "bypassPermissions" });
    // A mode the CLI only reported, or a page that sends none.
    await manager.send({ sessionId: SESSION, text: "Two", model: null, effort: null, permissionMode: "on-request" });
    await manager.send({ sessionId: SESSION, text: "Three", model: null, effort: null });
    expect(run.send.mock.calls.map((call) => (call as unknown[])[1])).toEqual([
      { model: null, effort: null, permissionMode: "bypassPermissions" },
      { model: null, effort: null, permissionMode: null },
      { model: null, effort: null, permissionMode: null },
    ]);
  });

  it("starts a session once, even when the page asks twice", async () => {
    const { start, adapter } = setup();
    const [first, second] = await Promise.all([start(), start()]);
    expect(first).toEqual(second);
    expect(await start()).toMatchObject({ ok: true });
    expect(adapter.start).toHaveBeenCalledTimes(1);
  });

  it("replays to a reloaded page what it missed, and says when the CLI ended", async () => {
    const { start, manager, delivered, options } = setup();
    await start();
    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "text", messageId: "m1", text: "Hi" });
    expect(manager.attach(SESSION, 0)?.events.map((event) => event.seq)).toEqual([1]);
    options().ended();
    expect(manager.attach(SESSION, -1)).toMatchObject({ running: false });
    expect(delivered.at(-1)).toEqual({ sessionId: SESSION, events: [], ended: true });
    expect(await manager.send({ sessionId: SESSION, text: "Hi", model: null, effort: null })).toBe(false);
    expect(manager.attach("cccccccc-0000-4000-8000-000000000001", -1)).toBeNull();
  });

  it("records answers to questions and approvals before handing them to the CLI", async () => {
    const { start, manager, run, delivered } = setup();
    await start();
    await manager.respond({ sessionId: SESSION, requestId: "q1",
      answer: { kind: "question", answers: [{ question: "Name?", answer: "minus" }] } });
    await manager.respond({ sessionId: SESSION, requestId: "a1", answer: { kind: "approval", decision: "deny" } });
    expect(delivered.flatMap((message) => message.events).map((event) => event.type))
      .toEqual(["question_answered", "approval_resolved"]);
    expect(run.respond).toHaveBeenLastCalledWith("a1", { kind: "approval", decision: "deny" });
  });

  it("closes every session's CLI", async () => {
    const { start, manager, run } = setup();
    await start();
    await manager.closeAll();
    expect(run.close).toHaveBeenCalledOnce();
    expect(manager.attach(SESSION, -1)).toBeNull();
  });

  it("stops a CLI whose session was closed while it was starting", async () => {
    let opened: () => void = () => {};
    const { start, manager, run, adapter } = setup();
    vi.mocked(adapter.start).mockImplementation(() => new Promise((resolve) => {
      opened = () => resolve(run);
    }));
    const started = start();
    await vi.waitFor(() => expect(adapter.start).toHaveBeenCalled());
    const closed = manager.close(SESSION);
    opened();
    expect(await started).toEqual({ ok: false, reason: "failed" });
    await closed;
    expect(run.close).toHaveBeenCalledOnce();
    expect(manager.live()).toEqual([]);
  });

  it("lists the running sessions, and ends the turn a stopped CLI left open", async () => {
    const { start, manager, delivered, options } = setup();
    await start();
    expect(manager.live()).toEqual([SESSION]);
    options().emit({ type: "turn_started", turnId: "t1" });
    options().ended();
    expect(manager.live()).toEqual([]);
    expect(delivered.at(-2)?.events).toEqual([expect.objectContaining({
      type: "turn_finished", turnId: "t1", reason: "error", error: "Claude Code stopped before the turn finished.",
    })]);

    await start({ nextSeq: 10 });
    options().emit({ type: "turn_started", turnId: "t2" });
    const closing = manager.close(SESSION);
    options().ended();
    await closing;
    expect(delivered.at(-2)?.events).toEqual([expect.objectContaining({ turnId: "t2", reason: "interrupted" })]);
  });

  it("keeps the finished text rather than its live pieces for a page that comes back", async () => {
    const { start, manager, options } = setup();
    await start();
    options().emit({ type: "text_delta", messageId: "m1", delta: "Do" });
    options().emit({ type: "text_delta", messageId: "m2", delta: "Ne" });
    options().emit({ type: "text", messageId: "m1", text: "Done" });
    expect(manager.attach(SESSION, -1)?.events.map((event) => event.seq)).toEqual([1, 2]);
  });

  it("reports a branch switch and, when the CLI said nothing, the files a turn changed", async () => {
    const git = {
      branch: vi.fn(async () => "main"),
      uncommitted: vi.fn(async () => [{ path: "old.md", change: "modified" as const, additions: 1, deletions: 0 }]),
    };
    const { start, delivered, options } = setup({ git });
    await start();
    git.branch.mockResolvedValue("min-42-login");
    git.uncommitted.mockResolvedValue([
      { path: "old.md", change: "modified", additions: 1, deletions: 0 },
      { path: "math.js", change: "modified", additions: 3, deletions: 1 },
    ]);
    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    await vi.waitFor(() => expect(delivered.flatMap((message) => message.events).at(-1)?.type).toBe("branch"));
    const events = delivered.flatMap((message) => message.events);
    expect(events.filter((event) => event.type === "file_changed")).toEqual([
      expect.objectContaining({ path: "math.js", additions: 3 }),
    ]);
    expect(events.at(-1)).toMatchObject({ type: "branch", branch: "min-42-login" });
  });

  it("trusts the files the CLI reported during the turn", async () => {
    const git = { branch: vi.fn(async () => "main"), uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []) };
    const { start, delivered, options } = setup({ git });
    await start();
    git.uncommitted.mockResolvedValue([{ path: "math.js", change: "modified", additions: 9, deletions: 9 }]);
    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "file_changed", path: "math.js", change: "modified" });
    options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    await vi.waitFor(() => expect(git.uncommitted).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(delivered.flatMap((message) => message.events).filter((event) => event.type === "file_changed")).toHaveLength(1);
  });

  it("asks for the worktree the page requests, and records the branch a new conversation starts on", async () => {
    const workspace = vi.fn(async () => "/repo/.minddy/worktrees/min-42-login");
    const git = { branch: vi.fn(async () => "min-42-login"), uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []) };
    const { start, delivered, options } = setup({ workspace, git });
    const request = { kind: "issue" as const, issueId: PROJECT, branch: "min-42-login" };
    await start({ workspace: request });
    expect(workspace).toHaveBeenCalledWith(expect.objectContaining({ sessionId: SESSION, workspace: request }));
    expect(options().cwd).toBe("/repo/.minddy/worktrees/min-42-login");
    expect(delivered.flatMap((message) => message.events)).toEqual([
      expect.objectContaining({ type: "branch", branch: "min-42-login" }),
    ]);
  });

  it("stops the CLIs in a worktree before it goes, unless one is mid-turn", async () => {
    const { start, manager, run, options } = setup();
    await start();
    options().emit({ type: "turn_started", turnId: "t1" });
    expect(await manager.release("/repo")).toBe(false);
    expect(run.close).not.toHaveBeenCalled();
    options().emit({ type: "turn_finished", turnId: "t1", reason: "interrupted" });
    expect(await manager.release("/elsewhere")).toBe(true);
    expect(run.close).not.toHaveBeenCalled();
    expect(await manager.release("/repo")).toBe(true);
    expect(run.close).toHaveBeenCalledOnce();
  });

  it("marks a resumed session in the thread", async () => {
    const { start, delivered } = setup();
    await start({ resumeId: "native-1" });
    expect(delivered.flatMap((message) => message.events)).toEqual([expect.objectContaining({ type: "resumed", external: false })]);
  });

  it("records the branch another conversation left a resumed one's worktree on", async () => {
    const git = { branch: vi.fn(async () => "fix-logout"), uncommitted: vi.fn(async () => []) };
    const { start, delivered } = setup({ git });
    await start({ resumeId: "native-1" });
    expect(delivered.flatMap((message) => message.events).at(-1)).toMatchObject({ type: "branch", branch: "fix-logout" });
  });
});
