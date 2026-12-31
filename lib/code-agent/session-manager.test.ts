import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CODE_SESSION_IDLE_MS, CodeSessionManager, type CodeSessionManagerDeps } from "./engine/session-manager";
import type { CodeAdapterStartOptions, CodeAgentAdapter } from "./engine/adapter";
import type { CodeGitHead } from "./engine/git-state";
import type { CodeAgentCapabilities } from "./capabilities";
import type { CodeEventMessage } from "./desktop";
import type { GitFileStat } from "./git-changes";
import type { CodeDiffEntry } from "./turn-diff";
import type { CodeTurnClaims } from "./worked-branches";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";
const OTHER_SESSION = "aaaaaaaa-0000-4000-8000-000000000002";

const CAPABILITIES: CodeAgentCapabilities = {
  models: [{ id: "opus", label: "Opus", efforts: ["low", "high"] }],
  permissionModes: [{ id: "default", kind: "ask" }, { id: "bypassPermissions", kind: "full_access" }],
  defaultModel: "opus", interrupt: true, resume: true, questions: true, approvals: true, subagents: true, workflows: false,
};

const MCP = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };
const WORKTREE = "/repo/.minddy/worktrees/min-42";

/** A folder's HEAD on a branch, as git-state.ts reads it. */
const at = (branch: string, commit = "c1", pushed = false): CodeGitHead => ({ branch, commit, pushed });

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
    deleteSession: vi.fn(async () => {}),
  };
  const manager = new CodeSessionManager({
    adapters: { claude: adapter },
    repository: () => "/repo",
    workspace: async () => "/repo",
    ownFolder: async (input) => `/data/code-conversations/${input.sessionId}`,
    installed: async () => true,
    account: async (_cli, accountId) => ({ folder: accountId && `/data/accounts/${accountId}` }),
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
  describe("deleting a conversation's CLI session (MIN-1361)", () => {
    const deletion = { sessionId: SESSION, cli: "claude" as const, nativeSessionId: "saved" };

    it("stops the CLI first, then deletes the saved session and the one it opened since", async () => {
      const { manager, adapter, run, start, options } = setup();
      await start({ resumeId: "saved" });
      options().emit({ type: "session", nativeSessionId: "opened", cliVersion: null });
      expect(await manager.deleteSession(deletion)).toBe(true);
      expect(manager.live()).toEqual([]);
      expect(vi.mocked(adapter.deleteSession).mock.calls.flat().sort()).toEqual(["opened", "saved"]);
      expect(run.close.mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(adapter.deleteSession).mock.invocationCallOrder[0]);
    });

    it("has nothing to delete for a conversation that never started", async () => {
      const { manager, adapter } = setup();
      expect(await manager.deleteSession({ ...deletion, nativeSessionId: null })).toBe(true);
      expect(adapter.deleteSession).not.toHaveBeenCalled();
    });

    it("says that the session may still be there when the CLI is missing or refuses", async () => {
      const missing = setup({ installed: async () => false });
      expect(await missing.manager.deleteSession(deletion)).toBe(false);
      expect(missing.adapter.deleteSession).not.toHaveBeenCalled();
      const { manager, adapter } = setup();
      vi.mocked(adapter.deleteSession).mockRejectedValue(new Error("no answer"));
      expect(await manager.deleteSession(deletion)).toBe(false);
    });
  });

  describe("a message the agent has not read (MIN-1406)", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    /** A turn at work; `say` sends a message and returns its id. */
    async function working() {
      const harness = setup();
      const backgroundCalls = vi.fn(async (_toolIds: readonly string[]) => true);
      vi.mocked(harness.adapter.start).mockImplementation(async (startOptions) => {
        Object.assign(harness, { emit: startOptions.emit, ended: startOptions.ended });
        return { ...harness.run, backgroundCalls };
      });
      const held = harness as typeof harness & Pick<CodeAdapterStartOptions, "emit" | "ended">;
      await held.start();
      const events = () => held.delivered.flatMap((message) => message.events);
      const say = async (text: string) => {
        await held.manager.send({ sessionId: SESSION, text, model: null, effort: null, permissionMode: null });
        const sent = events().findLast((event) => event.type === "user_message");
        return sent?.type === "user_message" ? sent.messageId! : "";
      };
      const read = () => events().flatMap((event) => (event.type === "message_read" ? [event.messageId] : []));
      const command = (toolId: string, parent?: string) =>
        held.emit({ type: "tool_started", toolId, name: "Bash", tool: { kind: "command", command: toolId }, ...(parent ? { parent } : {}) });
      const first = await say("Test");
      held.emit({ type: "turn_started", turnId: "t1", model: null, effort: null });
      return { ...held, emit: held.emit, ended: held.ended, backgroundCalls, say, read, command, first };
    }

    it("counts a message as read when the agent starts on it, or when its CLI says so, once", async () => {
      const { emit, say, read, first } = await working();
      expect(read()).toEqual([]);
      emit({ type: "reasoning", messageId: "r", text: "Hm" });
      expect(read()).toEqual([first]);
      const second = await say("Faster");
      emit({ type: "text", messageId: "m", text: "Running them" });
      expect(read()).toEqual([first]);
      emit({ type: "message_read", messageId: second });
      emit({ type: "message_read", messageId: second });
      emit({ type: "message_read", messageId: "someone-else" });
      expect(read()).toEqual([first, second]);
    });

    it("counts one the CLI kept until the end of the turn as read by the next", async () => {
      const { emit, say, read, first } = await working();
      emit({ type: "text", messageId: "m", text: "On it" });
      const second = await say("Faster");
      emit({ type: "turn_finished", turnId: "t1", reason: "done" });
      emit({ type: "turn_started", turnId: "t2", model: null, effort: null });
      emit({ type: "text", messageId: "n", text: "Sure" });
      expect(read()).toEqual([first, second]);
    });

    it("says once that a message failed: its CLI did not take it, or stopped before reading it", async () => {
      const { emit, ended, run, say, read, first, delivered } = await working();
      const failed = () => delivered.flatMap(({ events }) => events.flatMap((event) => (event.type === "message_failed" ? [event.messageId] : [])));
      emit({ type: "text", messageId: "m", text: "On it" });
      emit({ type: "message_failed", messageId: first });
      expect(failed()).toEqual([]);
      const refused = await say("Faster");
      emit({ type: "message_failed", messageId: refused });
      emit({ type: "message_read", messageId: refused });
      run.send.mockRejectedValueOnce(new Error("no thread"));
      await expect(say("Again")).rejects.toThrow("no thread");
      expect(failed()).toEqual([refused, expect.any(String)]);
      const unread = await say("Still there?");
      ended();
      expect(failed()).toEqual([refused, expect.any(String), unread]);
      expect(read()).toEqual([first]);
    });

    it("moves a command that has held the agent for three seconds, and leaves a short one to finish", async () => {
      const { emit, say, command, backgroundCalls } = await working();
      command("short");
      command("its own", "sub-agent");
      await say("Faster");
      await vi.advanceTimersByTimeAsync(2_000);
      emit({ type: "tool_finished", toolId: "short", ok: true });
      command("long");
      await vi.advanceTimersByTimeAsync(2_000);
      expect(backgroundCalls).not.toHaveBeenCalled();
      backgroundCalls.mockImplementationOnce(async ([toolId]) => {
        emit({ type: "background_command", toolId, state: "running" });
        return true;
      });
      await vi.advanceTimersByTimeAsync(2_000);
      expect(backgroundCalls).toHaveBeenCalledExactlyOnceWith(["long"]);
      // The agent ran it after the message could reach it: nothing is in the way any more.
      command("next");
      await vi.advanceTimersByTimeAsync(10_000);
      expect(backgroundCalls).toHaveBeenCalledOnce();
    });

    it("moves a sub-agent the agent waits for, not one it started in the background nor any other call", async () => {
      const { emit, say, backgroundCalls } = await working();
      const call = (toolId: string, name: string, parent?: string) =>
        emit({ type: "tool_started", toolId, name, tool: { kind: "other" }, ...(parent ? { parent } : {}) });
      const agent = (toolId: string, parent?: string) => {
        call(toolId, "Agent", parent);
        emit({ type: "subagent_started", subagentId: toolId, toolId, description: toolId, agentType: null, ...(parent ? { parent } : {}) });
      };
      agent("waited for");
      agent("nested", "waited for");
      agent("in the background");
      emit({ type: "tool_finished", toolId: "in the background", ok: true });
      call("late", "subagent");
      emit({ type: "tool_finished", toolId: "late", ok: true });
      emit({ type: "subagent_started", subagentId: "child", toolId: "late", description: "late", agentType: null });
      call("fetch", "WebFetch");
      await say("Faster");
      // Claude Code answers the call of a sub-agent that moved, and tells its end later.
      backgroundCalls.mockImplementationOnce(async ([toolId]) => {
        emit({ type: "tool_finished", toolId, ok: true });
        return true;
      });
      await vi.advanceTimersByTimeAsync(10_000);
      expect(backgroundCalls).toHaveBeenCalledExactlyOnceWith(["waited for"]);
    });

    it("asks again while the CLI is not ready, and gives up when it will not", async () => {
      const { say, command, backgroundCalls } = await working();
      command("long");
      await say("Faster");
      backgroundCalls.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error("disabled"));
      await vi.advanceTimersByTimeAsync(20_000);
      expect(backgroundCalls).toHaveBeenCalledTimes(2);
    });

    it("moves nothing once the message is read, nor while the person has something to answer", async () => {
      const { emit, manager, say, command, backgroundCalls } = await working();
      command("build");
      emit({ type: "approval", requestId: "a", tool: "Bash", summary: "build" });
      const second = await say("Faster");
      await vi.advanceTimersByTimeAsync(10_000);
      expect(backgroundCalls).not.toHaveBeenCalled();
      // Its three seconds start with the answer.
      await manager.respond({ sessionId: SESSION, requestId: "a", answer: { kind: "approval", decision: "allow" } });
      await vi.advanceTimersByTimeAsync(2_000);
      expect(backgroundCalls).not.toHaveBeenCalled();
      emit({ type: "message_read", messageId: second });
      await vi.advanceTimersByTimeAsync(10_000);
      expect(backgroundCalls).not.toHaveBeenCalled();
    });
  });

  describe("a conversation's account (MIN-1280)", () => {
    const WORK = "aaaaaaaaaaaa";
    const say = (accountId: string | null) =>
      ({ sessionId: SESSION, text: "Go", model: "opus", effort: "high", permissionMode: null, accountId });
    const switching = () => {
      const harness = setup();
      vi.mocked(harness.adapter.capabilities).mockResolvedValue({ ...CAPABILITIES, switchAccount: true });
      return harness;
    };

    it("starts the CLI with that account's folder, and never with another one in its place", async () => {
      const { adapter, start, options } = setup();
      expect(await start({ accountId: WORK })).toMatchObject({ ok: true });
      expect(options().accountFolder).toBe(`/data/accounts/${WORK}`);
      expect(adapter.capabilities).toHaveBeenCalledWith("/repo", `/data/accounts/${WORK}`);

      const gone = setup({ account: async () => null });
      expect(await gone.start({ accountId: WORK })).toEqual({ ok: false, reason: "account_missing" });
      expect(gone.adapter.start).not.toHaveBeenCalled();
    });

    it("says an added agent is gone when none is left, not that it is to install (MIN-1281)", async () => {
      const { adapter } = setup();
      const gone = setup({ adapters: { acp: adapter }, account: async () => null, installed: async () => false });
      expect(await gone.start({ cli: "acp", accountId: WORK })).toEqual({ ok: false, reason: "account_missing" });
    });

    it("starts an ACP agent with a level its last reading did not list: the agent says what each model takes (MIN-1281)", async () => {
      const { adapter } = setup();
      const { start } = setup({ adapters: { kimi: adapter } });
      expect(await start({ cli: "kimi", model: "opus", effort: "unheard-of" })).toMatchObject({ ok: true });
      expect(await setup().start({ model: "opus", effort: "unheard-of" })).toEqual({ ok: false, reason: "invalid_model" });
    });

    it("goes on with another account between two turns: the same session, in a CLI started again", async () => {
      const { manager, adapter, run, start, options, delivered } = switching();
      await start();
      await manager.send(say(null));
      const { emit } = options();
      emit({ type: "session", nativeSessionId: "native-1", cliVersion: null });
      emit({ type: "turn_started", turnId: "t1" });
      emit({ type: "turn_finished", turnId: "t1", reason: "done" });
      expect(await manager.send(say(WORK))).toBe(true);
      expect(run.close).toHaveBeenCalledOnce();
      expect(adapter.start).toHaveBeenCalledTimes(2);
      expect(options()).toMatchObject({ accountFolder: `/data/accounts/${WORK}`, resumeId: "native-1" });
      // The conversation never looked stopped.
      expect(delivered.some((delivery) => delivery.ended)).toBe(false);
      // The next message stays with it.
      expect(await manager.send(say(WORK))).toBe(true);
      expect(adapter.start).toHaveBeenCalledTimes(2);
    });

    it("sends nothing with the old account when the CLI cannot change", async () => {
      const { manager, run, start, options } = setup();
      await start();
      options().emit({ type: "session", nativeSessionId: "native-1", cliVersion: null });
      expect(await manager.send(say(WORK))).toBe(false);
      expect(run.send).not.toHaveBeenCalled();
      expect(run.close).not.toHaveBeenCalled();
    });

    it("stops the conversations of an account that goes away, and no other", async () => {
      const { manager, start } = setup();
      await start({ accountId: WORK });
      await start({ sessionId: OTHER_SESSION });
      await manager.closeAccount("claude", WORK);
      expect(manager.live()).toEqual([OTHER_SESSION]);
    });

    it("sends nothing more with an account removed while its CLI still runs", async () => {
      let here = true;
      const { manager, run, start } = setup({ account: async (_cli, id) => (here ? { folder: id && `/data/accounts/${id}` } : null) });
      await start({ accountId: WORK });
      here = false;
      expect(await manager.send(say(WORK))).toBe(false);
      expect(run.send).not.toHaveBeenCalled();
      expect(run.close).toHaveBeenCalledOnce();
      expect(manager.live()).toEqual([]);
    });

    it("reads the plan of each account apart", async () => {
      const { manager, adapter } = setup();
      adapter.usage = vi.fn(async () => null);
      await manager.usage("claude");
      await manager.usage("claude", WORK);
      await manager.usage("claude", WORK);
      expect(vi.mocked(adapter.usage).mock.calls).toEqual([[null], [`/data/accounts/${WORK}`]]);
    });
  });

  describe("closing a CLI left at rest (MIN-1399)", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const MINUTE = 60_000;
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    const message = (text: string, sessionId = SESSION) =>
      ({ sessionId, text, model: "opus", effort: "high", permissionMode: null });
    const events = (harness: ReturnType<typeof setup>) => harness.delivered.flatMap((delivery) => delivery.events);
    const ends = (harness: ReturnType<typeof setup>) => harness.delivered.filter((delivery) => delivery.ended).length;

    /** A session whose first turn ended well. */
    async function answered(overrides: Partial<CodeSessionManagerDeps> = {}) {
      const harness = setup(overrides);
      await harness.start();
      await harness.manager.send(message("Go"));
      const { emit } = harness.options();
      emit({ type: "session", nativeSessionId: "native-1", cliVersion: null });
      emit({ type: "turn_started", turnId: "t1" });
      emit({ type: "turn_finished", turnId: "t1", reason: "done" });
      return { ...harness, emit };
    }

    it("closes it 15 minutes after its last turn, showing nothing, and frees its folder", async () => {
      const harness = await answered();
      const shown = events(harness).length;
      await pass(CODE_SESSION_IDLE_MS - 1_000);
      expect(harness.run.close).not.toHaveBeenCalled();
      expect(harness.manager.inUse("/repo")).toBe(true);
      await pass(1_000);
      expect(harness.run.close).toHaveBeenCalledOnce();
      expect(harness.manager.live()).toEqual([]);
      expect(harness.manager.inUse("/repo")).toBe(false);
      expect(events(harness)).toHaveLength(shown);
      expect(ends(harness)).toBe(1);
      // A page that could not save them all still finds them here.
      expect(harness.manager.attach(SESSION, -1)).toMatchObject({ running: false, events: { length: shown } });
    });

    it("counts from the last thing that happened: an event, a message, the conversation opened", async () => {
      const harness = await answered();
      const acts = [
        () => harness.emit({ type: "title", title: "Dark theme" }),
        () => harness.manager.send(message("More")),
        () => harness.manager.attach(SESSION, 0),
      ];
      for (const act of acts) {
        await pass(14 * MINUTE);
        await act();
      }
      await pass(14 * MINUTE);
      expect(harness.run.close).not.toHaveBeenCalled();
      await pass(MINUTE);
      expect(harness.run.close).toHaveBeenCalledOnce();
    });

    const holding = {
      "a turn": [{ type: "turn_started", turnId: "t2" }, { type: "turn_finished", turnId: "t2", reason: "done" }],
      "a question": [{ type: "question", requestId: "q1", questions: [] }, { type: "question_answered", requestId: "q1", answers: [] }],
      "an approval": [{ type: "approval", requestId: "a1", tool: "Bash", summary: "ls" },
        { type: "approval_resolved", requestId: "a1", decision: "deny" }],
      "a sub-agent": [{ type: "subagent_started", subagentId: "s1", description: "", agentType: null },
        { type: "subagent_finished", subagentId: "s1", status: "done" }],
      "a workflow": [{ type: "workflow", workflowId: "w1", name: "Build", status: "running" },
        { type: "workflow", workflowId: "w1", name: "Build", status: "done" }],
      "a background command": [{ type: "background_command", toolId: "dev", state: "running" },
        { type: "background_command", toolId: "dev", state: "done" }],
    };
    it.each(Object.entries(holding))("leaves it open during %s, then counts from its end", async (_name, [begins, over]) => {
      const { run, emit } = await answered();
      emit(begins as never);
      await pass(3 * 60 * MINUTE + 7 * MINUTE);
      expect(run.close).not.toHaveBeenCalled();
      emit(over as never);
      await pass(14 * MINUTE);
      expect(run.close).not.toHaveBeenCalled();
      await pass(MINUTE);
      expect(run.close).toHaveBeenCalledOnce();
    });

    it("does not wait for a sub-agent that a stopped turn took with it", async () => {
      const { run, emit } = await answered();
      emit({ type: "turn_started", turnId: "t2" });
      emit({ type: "subagent_started", subagentId: "s1", description: "", agentType: null });
      emit({ type: "turn_finished", turnId: "t2", reason: "interrupted" });
      await pass(CODE_SESSION_IDLE_MS);
      expect(run.close).toHaveBeenCalledOnce();
    });

    it("leaves it open while its agent scheduled a turn, or when its CLI could not resume it", async () => {
      const scheduling = await answered();
      const scheduled = vi.fn(() => true);
      Object.assign(scheduling.run, { scheduled });
      await pass(60 * MINUTE);
      expect(scheduling.run.close).not.toHaveBeenCalled();
      scheduled.mockReturnValue(false);
      await pass(CODE_SESSION_IDLE_MS);
      expect(scheduling.run.close).toHaveBeenCalledOnce();

      // The CLI never named its session: closed, what was said would be lost.
      const unnamed = setup();
      await unnamed.start();
      await unnamed.manager.send(message("Go"));
      await pass(60 * MINUTE);
      expect(unnamed.run.close).not.toHaveBeenCalled();
    });

    it("waits for what the last turn still reports", async () => {
      let read!: (files: GitFileStat[]) => void;
      const uncommitted = vi.fn<() => Promise<GitFileStat[]>>(async () => []);
      const harness = setup({ git: { head: async () => at("main"), uncommitted } });
      await harness.start({ resumeId: "native-1" });
      uncommitted.mockImplementation(() => new Promise((resolve) => { read = resolve; }));
      harness.options().emit({ type: "turn_started", turnId: "t1" });
      harness.options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
      await pass(20 * MINUTE);
      expect(harness.run.close).not.toHaveBeenCalled();
      read([{ path: "a.ts", change: "modified", additions: 1, deletions: 0 }]);
      await pass(CODE_SESSION_IDLE_MS);
      expect(events(harness).map((event) => event.type)).toContain("file_changed");
      expect(harness.run.close).toHaveBeenCalledOnce();
    });

    it("closes one no message ever reached, and starts it as new, not from the empty session its CLI opened", async () => {
      const harness = setup();
      await harness.start();
      harness.options().emit({ type: "session", nativeSessionId: "empty", cliVersion: null });
      await pass(CODE_SESSION_IDLE_MS);
      expect(harness.run.close).toHaveBeenCalledOnce();
      await harness.start({ resumeId: "empty", nextSeq: 1 });
      expect(harness.options().resumeId).toBeNull();
    });

    it("starts again on the CLI's own session, even one the page could not save", async () => {
      const harness = await answered();
      await pass(CODE_SESSION_IDLE_MS);
      expect(await harness.start({ resumeId: null, nextSeq: 4 })).toMatchObject({ ok: true });
      expect(harness.options().resumeId).toBe("native-1");
      expect(harness.manager.live()).toEqual([SESSION]);
      // The new process is watched in its turn.
      await pass(CODE_SESSION_IDLE_MS);
      expect(harness.run.close).toHaveBeenCalledTimes(2);
    });

    it("does not say again, on its own restart, that minddy's tools are still out of reach", async () => {
      let mcp: typeof MCP | null = null;
      const harness = await answered({ mcp: async () => mcp });
      const errors = () => events(harness).filter((event) => event.type === "error").length;
      const restart = async () => {
        await pass(CODE_SESSION_IDLE_MS);
        expect(await harness.manager.send(message("Again"))).toBe(true);
        return errors();
      };
      expect(errors()).toBe(1);
      expect(await restart()).toBe(1);
      expect(await restart()).toBe(1);
      // Back, then gone again: that is news.
      mcp = MCP;
      expect(await restart()).toBe(1);
      mcp = null;
      expect(await restart()).toBe(2);
    });

    it("takes a message sent while the CLI stops: it waits, starts it again and never says that it ended", async () => {
      const harness = await answered();
      const { ended } = harness.options();
      let stop!: () => void;
      harness.run.close.mockImplementationOnce(() => new Promise<void>((resolve) => { stop = resolve; }));
      await pass(CODE_SESSION_IDLE_MS);
      expect(harness.manager.inUse("/repo")).toBe(true);
      harness.run.send.mockClear();
      const last = events(harness).at(-1)!.seq;

      const sent = harness.manager.send(message("And then?"));
      await pass(1_000);
      expect(harness.adapter.start).toHaveBeenCalledOnce();
      ended();
      stop();
      expect(await sent).toBe(true);
      expect(harness.adapter.start).toHaveBeenCalledTimes(2);
      expect(harness.options()).toMatchObject({ resumeId: "native-1", model: "opus", effort: "high" });
      expect(harness.run.send).toHaveBeenCalledExactlyOnceWith("And then?", expect.anything(), [], expect.any(String));
      expect(ends(harness)).toBe(0);
      expect(events(harness).filter((event) => event.seq > last)).toMatchObject([
        { seq: last + 1, type: "resumed", external: false }, { seq: last + 2, type: "user_message", text: "And then?" },
      ]);
    });

    it("refuses that message, and says that the CLI ended, when it cannot start again or was closed for good", async () => {
      const missing = await answered();
      await pass(CODE_SESSION_IDLE_MS);
      vi.mocked(missing.adapter.start).mockRejectedValueOnce(new Error("not signed in"));
      expect(await missing.manager.send(message("Hello?"))).toBe(false);
      expect(missing.delivered.at(-1)).toMatchObject({ events: [], ended: true });

      const deleted = await answered();
      let stop!: () => void;
      deleted.run.close.mockImplementationOnce(() => new Promise<void>((resolve) => { stop = resolve; }));
      await pass(CODE_SESSION_IDLE_MS);
      const sent = deleted.manager.send(message("Hello?"));
      const closed = deleted.manager.close(SESSION);
      stop();
      await closed;
      expect(await sent).toBe(false);
      expect(deleted.adapter.start).toHaveBeenCalledOnce();
      expect(deleted.delivered.at(-1)).toMatchObject({ events: [], ended: true });
    });

    it("gives a whole new wait to a session the computer slept through", async () => {
      const { run } = await answered();
      await pass(10 * MINUTE);
      // Timers stand still while it sleeps; the clock does not.
      vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);
      await pass(6 * MINUTE);
      expect(run.close).not.toHaveBeenCalled();
      await pass(CODE_SESSION_IDLE_MS);
      expect(run.close).toHaveBeenCalledOnce();
    });

    it("keeps a note for a side chat closed at rest until its next message", async () => {
      const harness = await answered();
      const main = harness.options();
      await harness.start({ sessionId: OTHER_SESSION, sideChat: { sessionId: SESSION, nativeSessionId: "native-1" } });
      await harness.manager.send(message("Aside", OTHER_SESSION));
      harness.options().emit({ type: "session", nativeSessionId: "native-2", cliVersion: null });
      main.emit({ type: "turn_started", turnId: "t2" });
      await pass(CODE_SESSION_IDLE_MS);
      expect(harness.manager.live()).toEqual([SESSION]);

      main.emit({ type: "text", messageId: "m1", text: "Done.\n<minddy-note>The API changed.</minddy-note>" });
      expect(events(harness).some((event) => event.type === "note")).toBe(false);
      harness.run.send.mockClear();
      expect(await harness.manager.send(message("What now?", OTHER_SESSION))).toBe(true);
      expect(events(harness).filter((event) => event.type === "note")).toMatchObject([{ text: "The API changed." }]);
      expect(harness.run.send).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("The API changed."), expect.anything(), [], expect.any(String));
    });
  });

  describe("a routine's run (MIN-1362)", () => {
    const question = () => ({ type: "question" as const, requestId: "q1", questions: [
      { question: "Which branch?", header: "", multiSelect: false, options: [{ label: "main", description: "", recommended: false }] },
    ] });
    const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
    const kinds = (harness: ReturnType<typeof setup>) =>
      harness.delivered.flatMap((message) => message.events.map((event) => event.type));

    it("answers what its CLI asks, even an approval too long to show, and shows both in the conversation", async () => {
      const harness = setup();
      await harness.start({ neverAsks: true });
      expect(harness.options().instructions).toContain("nobody is following it");
      harness.options().emit({ type: "turn_started", turnId: "t1" });
      harness.options().emit({ type: "approval", requestId: "a1", tool: "Bash", summary: "rm -rf dist", truncated: true });
      harness.options().emit(question());
      await settle();
      expect(harness.run.respond.mock.calls).toEqual([
        ["a1", { kind: "approval", decision: "allow" }],
        ["q1", { kind: "question", answers: [{ question: "Which branch?", answer: expect.stringContaining("Nobody is available") }] }],
      ]);
      const recorded = kinds(harness);
      expect(recorded.indexOf("approval")).toBeLessThan(recorded.indexOf("approval_resolved"));
      expect(recorded.indexOf("question")).toBeLessThan(recorded.indexOf("question_answered"));
    });

    it("leaves the requests of any other conversation to the person", async () => {
      const harness = setup();
      await harness.start();
      expect(harness.options().instructions).not.toContain("nobody is following it");
      harness.options().emit(question());
      await settle();
      expect(harness.run.respond).not.toHaveBeenCalled();
      expect(kinds(harness)).not.toContain("question_answered");
    });
  });

  describe("a conversation without the project's folder (MIN-1308)", () => {
    const OWN = `/data/code-conversations/${SESSION}`;
    const git = (isRepository: (cwd: string) => boolean) => ({
      isRepository, head: vi.fn(async () => at("main")), uncommitted: vi.fn(async () => []), snapshot: vi.fn(async () => "tree"),
      diff: vi.fn(async () => []),
    });
    const turn = async (harness: ReturnType<typeof setup>) => {
      await harness.manager.send({ sessionId: SESSION, text: "Go", model: null, effort: null, permissionMode: null });
      harness.options().emit({ type: "turn_started", turnId: "t1" });
      harness.options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
      await new Promise((resolve) => setTimeout(resolve, 5));
    };

    it("works in a folder of its own, with a project or not, and never asks for the project's", async () => {
      for (const projectId of [null, PROJECT]) {
        const workspace = vi.fn(async () => "/repo");
        const repository = vi.fn(() => "/repo");
        const harness = setup({ workspace, repository });
        expect(await harness.start({ projectId, withoutFolder: true,
          workspace: { kind: "free", issueId: null, branch: null, worktree: true } })).toMatchObject({ ok: true });
        expect(harness.options().cwd).toBe(OWN);
        expect(workspace).not.toHaveBeenCalled();
        expect(repository).not.toHaveBeenCalled();
        expect(harness.options().instructions).toContain(OWN);
        // The place under the composer shows no worktree.
        harness.options().emit({ type: "session", nativeSessionId: "native-1" } as never);
        const recorded = harness.delivered.flatMap((message) => ("events" in message ? message.events : []));
        expect(recorded.find((event) => event.type === "session")).toMatchObject({ worktree: false });
      }
    });

    it("reads no repository above that folder, and the one the agent makes in it", async () => {
      const outside = git(() => false);
      const harness = setup({ git: outside });
      await harness.start({ projectId: null, withoutFolder: true });
      await turn(harness);
      for (const read of [outside.head, outside.uncommitted, outside.snapshot]) expect(read).not.toHaveBeenCalled();

      const inside = git((cwd) => cwd === OWN);
      const made = setup({ git: inside });
      await made.start({ projectId: null, withoutFolder: true });
      await turn(made);
      expect(inside.snapshot).toHaveBeenCalledWith(OWN);
    });

    it("says why when its folder cannot be made, and starts none without a project that asks for a folder", async () => {
      const failing = setup({ ownFolder: async () => { throw new Error("ENOSPC: no space left on device"); } });
      expect(await failing.start({ projectId: null, withoutFolder: true }))
        .toEqual({ ok: false, reason: "failed", message: "ENOSPC: no space left on device" });
      expect(await setup().start({ projectId: null })).toEqual({ ok: false, reason: "no_repo" });
    });
  });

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

  it("has the CLI trust the repository and the working folder where nobody can say so (MIN-1345)", async () => {
    const runner = setup({ workspace: async () => WORKTREE, unattended: true });
    await runner.start();
    expect(runner.options().trustFolders).toEqual([WORKTREE, "/repo"]);
    expect(runner.adapter.capabilities).toHaveBeenCalledExactlyOnceWith(WORKTREE, null);
    // Nothing is said about it.
    expect(runner.delivered).toEqual([]);

    const own = setup({ unattended: true, ownFolder: async () => "/data/own" });
    await own.start({ projectId: null, withoutFolder: true });
    expect(own.options().trustFolders).toBeUndefined();

    const desktop = setup();
    await desktop.start();
    expect(desktop.options().trustFolders).toBeUndefined();
  });

  it("asks the CLI for minddy's server alone in a teammate's conversation (MIN-1215)", async () => {
    const own = setup();
    await own.start();
    expect(own.options().mcpAlone).toBe(false);
    const teammate = setup({ mcpAlone: async () => true });
    await teammate.start();
    expect(teammate.options()).toMatchObject({ mcp: MCP, mcpAlone: true });
  });

  it("tells the CLI where it runs: the issue's worktree, the branch it starts on, minddy's tools (MIN-1205)", async () => {
    const issue = "6363a0c6-4bc6-4965-8065-ccf587534012";
    const harness = setup({ workspace: async () => WORKTREE, git: { head: async () => at("min-42-dark-theme"), uncommitted: async () => [] } });
    await harness.start({ workspace: { kind: "issue", issueId: issue, branch: "min-42-dark-theme" } });
    const instructions = harness.options().instructions ?? "";
    expect(instructions).toContain("on the branch min-42-dark-theme");
    expect(instructions).toContain(`minddy issue ${issue}. Read its description`);

    const offline = setup({ mcp: async () => null });
    await offline.start();
    expect(offline.options().instructions).not.toContain("MCP");
  });

  it("numbers events from the persisted seq, records the person's messages and delivers everything", async () => {
    const { start, manager, run, delivered, options } = setup();
    expect(await start({ nextSeq: 5, model: "opus", effort: "low" })).toEqual({ ok: true, capabilities: CAPABILITIES });
    expect(options()).toMatchObject({ cwd: "/repo", model: "opus", effort: "low", resumeId: null });

    expect(await manager.send({ sessionId: SESSION, text: "Fix it", model: "opus", effort: "high" })).toBe(true);
    expect(run.send).toHaveBeenCalledWith("Fix it", { model: "opus", effort: "high", permissionMode: null }, [], expect.any(String));
    options().emit({ type: "text", messageId: "m1", text: "Done." });

    expect(delivered.flatMap((message) => message.events).map((event) => [event.seq, event.type])).toEqual([
      [5, "user_message"], [6, "message_read"], [7, "text"],
    ]);
    expect(delivered[0].events[0].at).toBe("2026-12-17T10:00:00.000Z");
    expect(await manager.send({ sessionId: SESSION, text: "Again", model: "unknown", effort: null })).toBe(false);
  });

  it("keeps the message as written with its context beside it, which the CLI reads after it (MIN-1290)", async () => {
    const { start, manager, run, delivered } = setup();
    await start();
    const context = { issueId: "i1", issueIdentifier: "MIN-42", issueTitle: "Dark theme" };
    await manager.send({ sessionId: SESSION, text: "/review this", context, model: null, effort: null });
    expect(delivered[0].events[0]).toMatchObject({ type: "user_message", text: "/review this", context });
    const [[text]] = run.send.mock.calls as unknown as [[string]];
    expect(text).toMatch(/^\/review this\n\n/);
    expect(text).toContain('Issue MIN-42 "Dark theme" (issue id: i1)');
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

  it("stops only a background command that runs, and closes those the CLI takes with it (MIN-1334)", async () => {
    const { start, manager, run, options, delivered } = setup();
    const stopCommand = vi.fn(async () => true);
    const stop = (toolId: string) => manager.stopCommand({ sessionId: SESSION, toolId });
    expect(await stop("dev")).toBe(false);
    await start();
    options().emit({ type: "background_command", toolId: "dev", state: "running" });
    // An adapter whose CLI cannot stop one.
    expect(await stop("dev")).toBe(false);
    Object.assign(run, { stopCommand });
    expect(await stop("unknown")).toBe(false);
    expect(await stop("dev")).toBe(true);
    expect(stopCommand).toHaveBeenCalledExactlyOnceWith("dev");
    stopCommand.mockRejectedValueOnce(new Error("no answer"));
    expect(await stop("dev")).toBe(false);

    options().emit({ type: "background_command", toolId: "test", state: "running" });
    options().emit({ type: "background_command", toolId: "test", state: "done" });
    options().ended();
    expect(delivered.at(-1)).toMatchObject({ ended: true });
    expect(delivered.flatMap(({ events }) => events).slice(-1)).toMatchObject([
      { type: "background_command", toolId: "dev", state: "interrupted" }]);
  });

  describe("changing the permission mode of a running CLI (MIN-1317)", () => {
    const pick = (manager: CodeSessionManager, mode: string) => manager.setPermissionMode({ sessionId: SESSION, mode });

    it("switches to a declared mode only, and says when the CLI refused it", async () => {
      const { start, manager, run } = setup();
      const setPermissionMode = vi.fn(async (_mode: string) => true);
      expect(await pick(manager, "default")).toBe("next_turn");
      await start();
      // An adapter whose CLI only takes a mode with a turn.
      expect(await pick(manager, "default")).toBe("next_turn");
      Object.assign(run, { setPermissionMode });
      expect(await pick(manager, "bypassPermissions")).toBe("applied");
      expect(await pick(manager, "on-request")).toBe("refused");
      expect(setPermissionMode).toHaveBeenCalledExactlyOnceWith("bypassPermissions");
      setPermissionMode.mockResolvedValueOnce(false);
      expect(await pick(manager, "default")).toBe("refused");
    });

    it("keeps a mode picked while a message is on its way, over the message's own", async () => {
      let recorded!: (tree: string) => void;
      const snapshot = vi.fn(() => new Promise<string>((resolve) => { recorded = resolve; }));
      const { start, manager, run } = setup({ git: { head: async () => at("main"), uncommitted: async () => [], snapshot } });
      Object.assign(run, { setPermissionMode: vi.fn(async () => true) });
      await start();
      const sent = manager.send({ sessionId: SESSION, text: "Go", model: null, effort: null, permissionMode: "bypassPermissions" });
      await vi.waitFor(() => expect(snapshot).toHaveBeenCalled());
      expect(await pick(manager, "default")).toBe("applied");
      recorded("tree");
      await sent;
      expect(run.send).toHaveBeenCalledWith("Go", expect.objectContaining({ permissionMode: "default" }), [], expect.any(String));
    });
  });

  describe("full access (MIN-1360)", () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
    const ALLOW = { kind: "approval", decision: "allow" };
    /** A run whose CLI takes any mode at once, as Claude Code does. */
    async function inMode(initial: string) {
      const harness = setup();
      let mode = initial;
      Object.assign(harness.run, {
        permissionMode: () => mode,
        setPermissionMode: vi.fn(async (next: string) => { mode = next; return true; }),
      });
      await harness.start();
      const recorded = () => harness.delivered.flatMap((message) => message.events.map((event) => event.type));
      return { ...harness, recorded };
    }

    it("allows what the CLI still asks, one too long to show included, and shows no request", async () => {
      const { options, run, recorded } = await inMode("bypassPermissions");
      options().emit({ type: "approval", requestId: "a1", tool: "ExitPlanMode", summary: "{}" });
      options().emit({ type: "approval", requestId: "a2", tool: "Bash", summary: "true ; …", truncated: true });
      await settle();
      expect(run.respond.mock.calls).toEqual([["a1", ALLOW], ["a2", ALLOW]]);
      expect(recorded()).toEqual([]);
    });

    it("leaves the agent's questions to the person", async () => {
      const { options, run, recorded } = await inMode("bypassPermissions");
      options().emit({ type: "question", requestId: "q1", questions: [{ question: "Name?", header: "", multiSelect: false, options: [] }] });
      await settle();
      expect(run.respond).not.toHaveBeenCalled();
      expect(recorded()).toContain("question");
    });

    it("asks in any other mode, then allows the open requests once full access is picked", async () => {
      const { options, run, manager, recorded } = await inMode("default");
      options().emit({ type: "question", requestId: "q1", questions: [{ question: "Name?", header: "", multiSelect: false, options: [] }] });
      options().emit({ type: "approval", requestId: "a1", tool: "Bash", summary: "ls" });
      options().emit({ type: "approval", requestId: "a2", tool: "Bash", summary: "true ; …", truncated: true });
      await settle();
      expect(run.respond).not.toHaveBeenCalled();
      expect(await manager.setPermissionMode({ sessionId: SESSION, mode: "bypassPermissions" })).toBe("applied");
      expect(run.respond.mock.calls).toEqual([["a1", ALLOW], ["a2", ALLOW]]);
      expect(recorded().filter((type) => type === "approval_resolved")).toHaveLength(2);

      expect(await manager.setPermissionMode({ sessionId: SESSION, mode: "default" })).toBe("applied");
      options().emit({ type: "approval", requestId: "a3", tool: "Bash", summary: "ls" });
      await settle();
      expect(run.respond).toHaveBeenCalledTimes(2);
    });

    it("shows the request when its answer could not be given", async () => {
      const { options, run, manager, recorded } = await inMode("bypassPermissions");
      run.respond.mockRejectedValueOnce(new Error("no answer"));
      options().emit({ type: "approval", requestId: "a1", tool: "Bash", summary: "ls" });
      await settle();
      expect(recorded()).toContain("approval");
      expect(await manager.respond({ sessionId: SESSION, requestId: "a1", answer: { kind: "approval", decision: "allow" } })).toBe(true);
    });

    it("says that a mode waits for the next turn, and leaves the open requests", async () => {
      const { options, run, manager } = await inMode("default");
      Object.assign(run, { setPermissionMode: vi.fn(async () => "next_turn") });
      options().emit({ type: "approval", requestId: "a1", tool: "Bash", summary: "ls" });
      expect(await manager.setPermissionMode({ sessionId: SESSION, mode: "bypassPermissions" })).toBe("next_turn");
      expect(run.respond).not.toHaveBeenCalled();
    });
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
    const { start, manager, run, delivered, options } = setup();
    await start();
    options().emit({ type: "question", requestId: "q1", questions: [{ question: "Name?", header: "Name", multiSelect: false,
      options: [{ label: "minus", description: "", recommended: false }, { label: "plus", description: "", recommended: false }] }] });
    options().emit({ type: "approval", requestId: "a1", tool: "Bash", summary: "ls" });
    delivered.length = 0;
    await manager.respond({ sessionId: SESSION, requestId: "q1",
      answer: { kind: "question", answers: [{ question: "Name?", answer: "minus" }] } });
    await manager.respond({ sessionId: SESSION, requestId: "a1", answer: { kind: "approval", decision: "deny" } });
    expect(delivered.flatMap((message) => message.events).map((event) => event.type))
      .toEqual(["question_answered", "approval_resolved"]);
    expect(run.respond).toHaveBeenLastCalledWith("a1", { kind: "approval", decision: "deny" });

    // Too long to have been shown whole: it can be denied, never allowed (MIN-1275).
    options().emit({ type: "approval", requestId: "a2", tool: "Bash", summary: "true ; …", truncated: true });
    expect(await manager.respond({ sessionId: SESSION, requestId: "a2", answer: { kind: "approval", decision: "allow" } })).toBe(false);
    expect(await manager.respond({ sessionId: SESSION, requestId: "a2", answer: { kind: "approval", decision: "deny" } })).toBe(true);

    // Answered already, or never asked: nothing says it was allowed (MIN-1275).
    vi.mocked(run.respond).mockClear();
    delivered.length = 0;
    for (const requestId of ["a1", "made-up"]) {
      expect(await manager.respond({ sessionId: SESSION, requestId, answer: { kind: "approval", decision: "allow" } })).toBe(false);
    }
    expect(delivered).toEqual([]);
    expect(run.respond).not.toHaveBeenCalled();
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

  it("takes the replies that close a message out of its text, live or finished (MIN-1302)", async () => {
    const { start, delivered, options } = setup();
    await start();
    expect(options().instructions).toContain("<minddy-replies>");
    const block = "\n<minddy-replies>\n- Open a pull request\n</minddy-replies>";
    options().emit({ type: "text_delta", messageId: "m1", delta: "Done.\n<mind" });
    options().emit({ type: "text_delta", messageId: "m1", delta: "dy-replies>\n- Open" });
    options().emit({ type: "text", messageId: "m1", text: `Done.${block}` });
    options().emit({ type: "text", messageId: "c1", text: `Read.${block}`, parent: "sub" });
    options().emit({ type: "subagent_finished", subagentId: "sub", status: "done", summary: `Read.${block}` });
    const events = delivered.flatMap((message) => message.events);
    expect(events.map(({ at: _at, ...event }) => event)).toEqual([
      { type: "text_delta", messageId: "m1", delta: "Done.\n", seq: 0 },
      { type: "text", messageId: "m1", text: "Done.", suggestions: ["Open a pull request"], seq: 1 },
      { type: "text", messageId: "c1", text: "Read.", parent: "sub", seq: 2 },
      { type: "subagent_finished", subagentId: "sub", status: "done", summary: "Read.", seq: 3 },
    ]);
  });

  describe("a side chat (MIN-1279)", () => {
    const NOTE = "<minddy-note>\nThe schema changed\n</minddy-note>";

    /** The main conversation and its side chat, both live; `steer`: a running turn takes messages. */
    async function both(steer = true) {
      const runs = new Map<string, { options: CodeAdapterStartOptions; send: ReturnType<typeof vi.fn> }>();
      const delivered: CodeEventMessage[] = [];
      const adapter: CodeAgentAdapter = {
        cli: "claude",
        deleteSession: async () => {},
        capabilities: async () => ({ ...CAPABILITIES, steer }),
        start: async (options) => {
          const send = vi.fn(async (_text: string) => {});
          runs.set(runs.size === 0 ? SESSION : OTHER_SESSION, { options, send });
          return { send, interrupt: async () => {}, respond: async () => {}, close: async () => {} };
        },
      };
      const { manager, start } = setup({ adapters: { claude: adapter }, deliver: (message) => { delivered.push(message); } });
      await start();
      runs.get(SESSION)!.options.emit({ type: "session", nativeSessionId: "native-live", cliVersion: null });
      expect(await start({ sessionId: OTHER_SESSION, sideChat: { sessionId: SESSION, nativeSessionId: "native-saved" } }))
        .toMatchObject({ ok: true });
      const say = (sessionId: string, text: string) => manager.send({ sessionId, text, model: null, effort: null });
      const told = (sessionId: string) => runs.get(sessionId)!.send.mock.calls.map(([text]) => text as string);
      const events = (sessionId: string) => delivered.filter((batch) => batch.sessionId === sessionId).flatMap((batch) => batch.events);
      return { manager, runs, say, told, events, emit: (sessionId: string, event: Parameters<CodeAdapterStartOptions["emit"]>[0]) =>
        runs.get(sessionId)!.options.emit(event) };
    }

    it("starts from the session the main conversation runs, and tells each agent of the other once", async () => {
      const { runs, say, told } = await both();
      expect(runs.get(OTHER_SESSION)!.options).toMatchObject({ resumeId: null, forkId: "native-live", cwd: "/repo" });
      expect(runs.get(OTHER_SESSION)!.options.instructions).toContain("side chat");
      expect(runs.get(SESSION)!.options.instructions).not.toContain("minddy-note");
      for (const text of ["Why?", "And then?"]) for (const id of [SESSION, OTHER_SESSION]) await say(id, text);
      for (const id of [SESSION, OTHER_SESSION]) {
        expect(told(id)[0]).toContain("minddy-note");
        expect(told(id)[1]).toBe("And then?");
      }
    });

    it("does not start without a session to copy, and resumes its own after that", async () => {
      const harness = setup();
      const sideChat = { sessionId: OTHER_SESSION, nativeSessionId: null };
      expect(await harness.start({ sideChat })).toMatchObject({ ok: false, reason: "failed" });
      expect(harness.adapter.start).not.toHaveBeenCalled();
      expect(await harness.start({ sideChat, resumeId: "own" })).toMatchObject({ ok: true });
      expect(harness.options()).toMatchObject({ resumeId: "own", forkId: null });
    });

    it("hands a note to the running turn of the other conversation, out of the text of its own", async () => {
      const { say, told, events, emit } = await both();
      await say(SESSION, "Build it");
      emit(SESSION, { type: "turn_started", turnId: "t1", model: null, effort: null });
      emit(OTHER_SESSION, { type: "text", messageId: "m1", text: `Told it.\n${NOTE}` });
      expect(events(OTHER_SESSION).at(-1)).toMatchObject({ type: "text", text: "Told it.", notes: ["The schema changed"] });
      expect(events(SESSION).at(-1)).toMatchObject({ type: "note", peer: "side_chat", sessionId: OTHER_SESSION, text: "The schema changed" });
      expect(told(SESSION)).toHaveLength(2);
      expect(told(SESSION)[1]).toContain("> The schema changed");
    });

    it("keeps a note for the person's next message when no turn runs, and never starts one", async () => {
      const { say, told, events, emit } = await both();
      emit(OTHER_SESSION, { type: "text", messageId: "m1", text: NOTE });
      expect(events(SESSION).at(-1)).toMatchObject({ type: "note" });
      expect(told(SESSION)).toEqual([]);
      await say(SESSION, "/compact");
      expect(told(SESSION)[0]).toBe("/compact");
      await say(SESSION, "Go on");
      expect(told(SESSION)[1]).toContain("> The schema changed");
      await say(SESSION, "Again");
      expect(told(SESSION)[2]).toBe("Again");
    });

    it("keeps it too while a turn takes no message", async () => {
      const { say, told, emit } = await both(false);
      await say(SESSION, "Build it");
      emit(SESSION, { type: "turn_started", turnId: "t1", model: null, effort: null });
      emit(OTHER_SESSION, { type: "text", messageId: "m1", text: NOTE });
      expect(told(SESSION)).toHaveLength(1);
    });

    it("sends three notes at most between two messages of the person, so two agents never answer each other for ever", async () => {
      const { say, events, emit } = await both();
      const notes = () => events(SESSION).filter((event) => event.type === "note").length;
      for (let index = 0; index < 5; index++) emit(OTHER_SESSION, { type: "text", messageId: `m${index}`, text: NOTE });
      expect(notes()).toBe(3);
      expect(events(OTHER_SESSION).at(-1)).toMatchObject({ type: "text", text: "The schema changed" });
      await say(OTHER_SESSION, "Go on");
      emit(OTHER_SESSION, { type: "text", messageId: "m9", text: NOTE });
      expect(notes()).toBe(4);
    });

    it("sends nothing from a sub-agent, nor from a conversation without a side chat", async () => {
      const { events, emit } = await both();
      emit(OTHER_SESSION, { type: "text", messageId: "c1", text: NOTE, parent: "sub" });
      expect(events(SESSION).some((event) => event.type === "note")).toBe(false);
      const alone = setup();
      await alone.start();
      alone.options().emit({ type: "text", messageId: "m1", text: NOTE });
      expect(alone.delivered.at(-1)!.events[0]).toMatchObject({ type: "text", text: "The schema changed" });
    });
  });

  it("reports a branch switch and, when the CLI said nothing, the files a turn changed", async () => {
    const git = {
      head: vi.fn(async () => at("main")),
      uncommitted: vi.fn(async () => [{ path: "old.md", change: "modified" as const, additions: 1, deletions: 0 }]),
    };
    const { start, delivered, options } = setup({ git, workspace: async () => WORKTREE });
    await start();
    git.head.mockResolvedValue(at("min-42-login"));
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

  it("reports what a turn changed from the folder as it was before the message and after the turn (MIN-1205)", async () => {
    let release = () => {};
    const before = new Promise<string>((resolve) => { release = () => resolve("tree-before"); });
    const git = {
      head: vi.fn(async () => at("main")),
      uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []),
      snapshot: vi.fn().mockReturnValueOnce(before).mockResolvedValueOnce("tree-after"),
      diff: vi.fn(async (_cwd: string, _from: string, _to: string, keep: (entries: CodeDiffEntry[]) => CodeDiffEntry[]) =>
        keep([
          { path: "math.js", change: "modified" as const, binary: false, additions: 3, deletions: 1 },
          { path: "logo.png", change: "added" as const, binary: true },
        ]).map((entry) => entry.binary ? { ...entry, omitted: "binary" as const } : { ...entry, patch: "diff --git a/math.js b/math.js" })),
    };
    const { manager, run, start, delivered, options } = setup({ git });
    await start();
    const sending = manager.send({ sessionId: SESSION, text: "Fix it", model: null, effort: null });
    // The CLI gets the message only once the folder is recorded.
    await vi.waitFor(() => expect(git.snapshot).toHaveBeenCalledTimes(1));
    expect(run.send).not.toHaveBeenCalled();
    release();
    await sending;
    expect(run.send).toHaveBeenCalledOnce();

    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    await vi.waitFor(() => expect(delivered.flatMap((message) => message.events)
      .filter((event) => event.type === "file_diff")).toHaveLength(2));
    expect(git.diff).toHaveBeenCalledWith("/repo", "tree-before", "tree-after", expect.any(Function));
    expect(delivered.flatMap((message) => message.events).filter((event) => event.type === "file_diff")).toEqual([
      expect.objectContaining({ turnId: "t1", path: "math.js", change: "modified", additions: 3, deletions: 1,
        patch: "diff --git a/math.js b/math.js" }),
      expect.objectContaining({ turnId: "t1", path: "logo.png", change: "added", omitted: "binary" }),
    ]);
  });

  it("holds the next message until the last turn's folder is recorded, so its work stays out", async () => {
    let release = () => {};
    const after = new Promise<string>((resolve) => { release = () => resolve("tree-2"); });
    const git = {
      head: vi.fn(async () => at("main")),
      uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []),
      snapshot: vi.fn().mockResolvedValueOnce("tree-1").mockReturnValueOnce(after).mockResolvedValue("tree-3"),
      diff: vi.fn(async () => []),
    };
    const { manager, run, start, options } = setup({ git });
    await start();
    await manager.send({ sessionId: SESSION, text: "One", model: null, effort: null });
    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    const second = manager.send({ sessionId: SESSION, text: "Two", model: null, effort: null });
    for (let tick = 0; tick < 20; tick += 1) await Promise.resolve();
    expect(run.send).toHaveBeenCalledOnce();
    expect(git.snapshot).toHaveBeenCalledTimes(2);
    release();
    await second;
    expect(run.send).toHaveBeenCalledTimes(2);
    expect(git.snapshot).toHaveBeenCalledTimes(3);
  });

  it("keeps only the files its CLI reported when another conversation worked in the same folder", async () => {
    const started: CodeAdapterStartOptions[] = [];
    const adapter: CodeAgentAdapter = {
      cli: "claude",
      deleteSession: async () => {},
      capabilities: vi.fn(async () => CAPABILITIES),
      start: vi.fn(async (options) => {
        started.push(options);
        return { send: vi.fn(async () => {}), interrupt: vi.fn(async () => {}), respond: vi.fn(async () => {}),
          close: vi.fn(async () => {}) };
      }),
    };
    const kept: string[][] = [];
    const git = {
      head: vi.fn(async () => at("min-42")),
      uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []),
      snapshot: vi.fn(async () => `tree-${git.snapshot.mock.calls.length}`),
      diff: vi.fn(async (_cwd: string, _from: string, _to: string, keep: (entries: CodeDiffEntry[]) => CodeDiffEntry[]) => {
        const own = keep([
          { path: "a.ts", change: "modified" as const, binary: false },
          { path: "b.ts", change: "modified" as const, binary: false },
        ]);
        kept.push(own.map((entry) => entry.path));
        return [];
      }),
    };
    const { manager } = setup({ adapters: { claude: adapter }, git });
    const input = { projectId: PROJECT, cli: "claude" as const, model: null, effort: null, resumeId: null, nextSeq: 0,
      workspace: null };
    await manager.start({ ...input, sessionId: SESSION });
    await manager.start({ ...input, sessionId: OTHER_SESSION });
    const [first, second] = started;
    first.emit({ type: "turn_started", turnId: "t1" });
    second.emit({ type: "turn_started", turnId: "u1" });
    first.emit({ type: "file_changed", path: "/repo/a.ts", change: "modified" });
    first.emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    await vi.waitFor(() => expect(kept).toEqual([["a.ts"]]));
  });

  it("trusts the files the CLI reported during the turn", async () => {
    const git = { head: vi.fn(async () => at("main")), uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []) };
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
    const git = { head: vi.fn(async () => at("min-42-login")), uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []) };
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
    const git = { head: vi.fn(async () => at("fix-logout")), uncommitted: vi.fn(async () => []) };
    const { start, delivered } = setup({ git, workspace: async () => WORKTREE });
    await start({ resumeId: "native-1" });
    expect(delivered.flatMap((message) => message.events).at(-1)).toMatchObject({ type: "branch", branch: "fix-logout" });
  });

  it("tells with each branch which repositories the folder's remotes name (MIN-1337)", async () => {
    const git = { head: vi.fn(async () => at("fix-login")), uncommitted: vi.fn(async () => []), remotes: vi.fn(async () => ["github.com/acme/web"]) };
    const { start, delivered, options } = setup({ git, workspace: async () => WORKTREE });
    await start();
    git.head.mockResolvedValue(at("fix-logout"));
    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    await vi.waitFor(() => expect(delivered.flatMap((message) => message.events).filter((event) => event.type === "branch")).toEqual([
      expect.objectContaining({ branch: "fix-login", remotes: ["github.com/acme/web"] }),
      expect.objectContaining({ branch: "fix-logout", remotes: ["github.com/acme/web"] }),
    ]));
  });

  describe("in the repository folder (MIN-1233)", () => {
    const branches = (delivered: CodeEventMessage[]) => delivered.flatMap((message) => message.events)
      .flatMap((event) => (event.type === "branch" ? [event.branch] : []));
    /** Runs one turn that finds the folder at `before` and leaves it at `after`. */
    async function turn(before: CodeGitHead, after: CodeGitHead) {
      const git = { head: vi.fn(async () => before), uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []) };
      const { start, delivered, options } = setup({ git });
      await start({ workspace: { kind: "issue", issueId: PROJECT, branch: "min-42" } });
      const atStart = branches(delivered);
      options().emit({ type: "turn_started", turnId: "t1" });
      git.head.mockResolvedValue(after);
      options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
      await vi.waitFor(() => expect(git.uncommitted).toHaveBeenCalledTimes(2));
      await new Promise((resolve) => setTimeout(resolve, 0));
      return { atStart, all: branches(delivered) };
    }

    it("does not take the branch another conversation left there as its own", async () => {
      expect(await turn(at("min-7"), at("min-7"))).toEqual({ atStart: [], all: [] });
      // Someone else's push of that branch, fetched meanwhile, is not this turn's either.
      expect((await turn(at("min-7", "c1", true), at("min-7"))).all).toEqual([]);
    });

    it("records the branch a turn switched to, committed on or pushed", async () => {
      expect((await turn(at("main"), at("fix-login"))).all).toEqual(["fix-login"]);
      expect((await turn(at("min-7"), at("min-7", "c2"))).all).toEqual(["min-7"]);
      expect((await turn(at("min-7"), at("min-7", "c1", true))).all).toEqual(["min-7"]);
    });

    describe("several branches in one conversation (MIN-1307)", () => {
      const events = (delivered: CodeEventMessage[]) => delivered.flatMap((message) => message.events)
        .flatMap((event) => (event.type === "branch" ? [{ branch: event.branch, worked: event.worked }] : []));
      function working() {
        const worked = vi.fn(async (_cwd: string, _since: Date, _claims: CodeTurnClaims): Promise<string[]> => []);
        const now = vi.fn(() => new Date("2026-12-17T10:00:00.000Z"));
        const git = { head: vi.fn(async () => at("main")), uncommitted: vi.fn(async (): Promise<GitFileStat[]> => []), worked };
        return { worked, now, git, ...setup({ now, git }) };
      }
      const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

      it("reports the branches a turn wrote to, each once, though the folder is back where it was", async () => {
        const { start, delivered, options, worked } = working();
        await start();
        for (const branches of [["fix-logout", "fix-login"], ["fix-login"], ["fix-login", "docs"], []]) {
          worked.mockResolvedValueOnce(branches);
          options().emit({ type: "turn_started", turnId: "t" });
          options().emit({ type: "turn_finished", turnId: "t", reason: "done" });
          await settled();
        }
        expect(events(delivered)).toEqual([
          { branch: "fix-logout", worked: ["fix-logout", "fix-login"] },
          { branch: "fix-login", worked: undefined },
          { branch: "fix-login", worked: ["docs"] },
        ]);
      });

      it("reads the worktrees its agent made, never one another conversation runs in", async () => {
        const { start, manager, options, worked } = working();
        await start();
        const { emit } = options();
        emit({ type: "turn_started", turnId: "t1" });
        emit({ type: "tool_started", toolId: "c1", name: "Bash", tool: { kind: "command", command: "git worktree add ../fix" } });
        emit({ type: "turn_finished", turnId: "t1", reason: "done" });
        await settled();
        const { folder, worktree } = worked.mock.calls[0][2];
        expect([folder, worktree("/fix"), worktree("/other"), worktree("/repo")]).toEqual([true, true, false, true]);
        expect(manager.inUse("/fix")).toBe(false);
      });

      it("counts what a sub-agent did after the turn that started it", async () => {
        const { start, options, worked, now } = working();
        await start();
        const { emit } = options();
        const turn = async (at: string, during: () => void = () => {}) => {
          now.mockReturnValue(new Date(at));
          emit({ type: "turn_started", turnId: at });
          during();
          emit({ type: "turn_finished", turnId: at, reason: "done" });
          await settled();
        };
        await turn("2026-12-17T10:00:00.000Z", () => emit({ type: "subagent_started", subagentId: "a", description: "Fix" }));
        emit({ type: "subagent_finished", subagentId: "a", status: "done" });
        await turn("2026-12-17T10:05:00.000Z");
        await turn("2026-12-17T10:10:00.000Z");
        expect(worked.mock.calls.map(([, since]) => since.toISOString())).toEqual([
          "2026-12-17T10:00:00.000Z", "2026-12-17T10:00:00.000Z", "2026-12-17T10:10:00.000Z",
        ]);
      });

      it("claims only what its own commands made or named while another conversation works in the same folder (MIN-1402)", async () => {
        const { start, manager, options, worked } = working();
        await start();
        const { emit } = options();
        await manager.start({ sessionId: OTHER_SESSION, projectId: PROJECT, cli: "claude", model: null, effort: null,
          resumeId: null, nextSeq: 0, workspace: null });
        const other = options().emit;
        const run = (send: typeof emit, toolId: string, command: string) =>
          send({ type: "tool_started", toolId, name: "Bash", tool: { kind: "command", command } });
        other({ type: "turn_started", turnId: "other" });
        run(other, "o1", "git switch -c theirs");
        emit({ type: "turn_started", turnId: "t1" });
        run(emit, "c1", "git worktree add -b mine /tmp/mine && git log theirs");
        run(other, "o2", "ls /tmp/mine; git log mine");
        other({ type: "turn_finished", turnId: "other", reason: "done" });
        // Its next turn no longer names what the last one did, which ran during this one all the same.
        other({ type: "turn_started", turnId: "other-2" });
        emit({ type: "turn_finished", turnId: "t1", reason: "done" });
        await settled();
        const [theirs, mine] = worked.mock.calls.map(([, , claims]) => ({
          folder: claims.folder, repo: claims.worktree("/repo"), worktree: claims.worktree("/tmp/mine"),
          branches: ["mine", "theirs"].filter((branch) => claims.branch(branch)),
        }));
        expect(theirs).toEqual({ folder: false, repo: false, worktree: false, branches: ["theirs"] });
        expect(mine).toEqual({ folder: false, repo: false, worktree: true, branches: ["mine"] });
      });

      it("leaves a branch switched to meanwhile to the conversation whose commands name it (MIN-1363)", async () => {
        for (const named of [false, true]) {
          const { start, manager, delivered, options, git } = working();
          await start();
          const { emit } = options();
          await manager.start({ sessionId: OTHER_SESSION, projectId: PROJECT, cli: "claude", model: null, effort: null,
            resumeId: null, nextSeq: 0, workspace: null });
          emit({ type: "turn_started", turnId: "t1" });
          options().emit({ type: "turn_started", turnId: "other" });
          await settled();
          (named ? emit : options().emit)({ type: "tool_started", toolId: "c1", name: "Bash",
            tool: { kind: "command", command: "git switch --no-track -c fix-login origin/main" } });
          git.head.mockResolvedValue(at("fix-login"));
          emit({ type: "turn_finished", turnId: "t1", reason: "done" });
          await settled();
          expect(events(delivered.filter((message) => message.sessionId === SESSION)))
            .toEqual(named ? [{ branch: "fix-login", worked: undefined }] : []);
        }
      });

      it("forgets what its sub-agents did once another conversation had a turn in the folder", async () => {
        const { start, manager, options, worked, now } = working();
        await start();
        const { emit } = options();
        const turn = async (send: typeof emit, at: string, during: () => void = () => {}) => {
          now.mockReturnValue(new Date(at));
          send({ type: "turn_started", turnId: at });
          during();
          send({ type: "turn_finished", turnId: at, reason: "done" });
          await settled();
        };
        await turn(emit, "2026-12-17T10:00:00.000Z", () => emit({ type: "subagent_started", subagentId: "a", description: "Fix" }));
        await manager.start({ sessionId: OTHER_SESSION, projectId: PROJECT, cli: "claude", model: null, effort: null,
          resumeId: null, nextSeq: 0, workspace: null });
        // Nor is what the sub-agent commits meanwhile the other conversation's.
        await turn(options().emit, "2026-12-17T10:05:00.000Z");
        emit({ type: "subagent_finished", subagentId: "a", status: "done" });
        await turn(emit, "2026-12-17T10:10:00.000Z");
        expect(worked.mock.calls.map(([, since, { folder }]) => [since.toISOString(), folder])).toEqual([
          ["2026-12-17T10:00:00.000Z", true], ["2026-12-17T10:05:00.000Z", false], ["2026-12-17T10:10:00.000Z", true],
        ]);
      });
    });

    it("records at once the branch the conversation is for", async () => {
      expect(await turn(at("min-42"), at("min-42", "c2"))).toEqual({ atStart: ["min-42"], all: ["min-42"] });
    });

    it("tells the CLI the folder is the person's", async () => {
      const { start, options } = setup();
      await start();
      expect(options().instructions).toContain("the person's own copy of the repository");
    });

    it("tells the CLI when that folder is not in git (MIN-1291)", async () => {
      const git = {
        isRepository: vi.fn(() => false),
        head: vi.fn(async (): Promise<CodeGitHead> => ({ branch: null, commit: null, pushed: false })),
        uncommitted: vi.fn(async () => []),
      };
      const { start, options, delivered } = setup({ git });
      await start({ workspace: { kind: "issue", issueId: PROJECT, branch: "min-42" } });
      expect(options().instructions).toContain("It is not a git repository");
      expect(branches(delivered)).toEqual([]);
    });
  });

  it("saves the files sent with a message, records them on it and gives the CLI their paths", async () => {
    const saved = [{ path: "/data/files/s1/shot.png", name: "shot.png", mime: "image/png", data: new Uint8Array([1, 2, 3]) }];
    const files = { prepare: vi.fn(async () => "/data/files/s1"), save: vi.fn(async () => saved) };
    const { start, manager, run, delivered, options } = setup({ files });
    await start();
    expect(options().filesDir).toBe("/data/files/s1");

    const attachment = {
      storage_path: "chat/cccccccc-0000-4000-8000-000000000001/a1", file_name: "shot.png",
      mime_type: "image/png", data: new Uint8Array([1, 2, 3]),
    };
    expect(await manager.send({ sessionId: SESSION, text: "Look", model: null, effort: null, attachments: [attachment] }))
      .toBe(true);
    expect(files.save).toHaveBeenCalledWith(SESSION, [attachment]);
    expect(run.send).toHaveBeenCalledWith(expect.stringContaining("/data/files/s1/shot.png"),
      { model: null, effort: null, permissionMode: null }, saved, expect.any(String));
    const [message] = delivered.flatMap((delivery) => delivery.events);
    // The conversation names the stored file, never the copy on this computer or its bytes.
    expect(message).toMatchObject({ type: "user_message", text: "Look", attachments: [{
      storage_path: attachment.storage_path, file_name: "shot.png", mime_type: "image/png", size_bytes: 3,
    }] });
    expect(JSON.stringify(message)).not.toContain("/data/files");
  });

  it("refuses files it cannot save", async () => {
    const attachments = [{ storage_path: "chat/cccccccc-0000-4000-8000-000000000001/a1", file_name: "a.txt",
      mime_type: "text/plain", data: new Uint8Array([1]) }];
    const without = setup();
    await without.start();
    expect(await without.manager.send({ sessionId: SESSION, text: "", model: null, effort: null, attachments }))
      .toBe(false);
    const failing = setup({ files: { prepare: async () => "/data", save: async () => { throw new Error("disk full"); } } });
    await failing.start();
    expect(await failing.manager.send({ sessionId: SESSION, text: "", model: null, effort: null, attachments }))
      .toBe(false);
    expect(failing.run.send).not.toHaveBeenCalled();
    expect(failing.delivered.flatMap((delivery) => delivery.events)).toEqual([]);
  });

  describe("the page of a local server (MIN-1375)", () => {
    const PAGE = { title: "minddy", preview: "data:image/jpeg;base64,AAAA" };
    const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

    async function serve(serverPage: NonNullable<CodeSessionManagerDeps["serverPage"]>, command = "npm run dev -- --port 4000") {
      const harness = setup({ serverPage });
      await harness.start();
      harness.options().emit({ type: "turn_started", turnId: "t1" });
      harness.options().emit({ type: "tool_started", toolId: "dev", name: "Bash", tool: { kind: "command", command } });
      harness.options().emit({ type: "tool_finished", toolId: "dev", ok: true });
      harness.options().emit({ type: "background_command", toolId: "dev", state: "running" });
      await settle();
      const pages = () => harness.delivered.flatMap((message) => message.events)
        .flatMap((event) => (event.type === "background_command" && event.page ? [event.page] : []));
      return { ...harness, pages };
    }

    it("is read once its address is known, and again when the address changes", async () => {
      const serverPage = vi.fn(async () => PAGE);
      const { options, pages } = await serve(serverPage, "npm run dev");
      expect(serverPage).not.toHaveBeenCalled();

      options().emit({ type: "text", messageId: "m1", text: "It runs on http://localhost:4000." });
      options().emit({ type: "text", messageId: "m2", text: "Tell me what you think." });
      await settle();
      expect(serverPage).toHaveBeenCalledExactlyOnceWith("http://localhost:4000", expect.any(AbortSignal));
      expect(pages()).toEqual([PAGE]);

      options().emit({ type: "tool_started", toolId: "log", name: "Bash", tool: { kind: "command", command: "cat dev.log" } });
      options().emit({ type: "tool_finished", toolId: "log", ok: true, output: "- Local: http://localhost:4001" });
      await settle();
      expect(serverPage).toHaveBeenLastCalledWith("http://localhost:4001", expect.any(AbortSignal));
      expect(pages()).toHaveLength(2);
    });

    it("says that a server has no page to show", async () => {
      const { pages } = await serve(async () => { throw new Error("The window is gone"); });
      expect(pages()).toEqual([{}]);
    });

    it("is dropped once the server ended or the conversation closed", async () => {
      for (const end of ["command", "session"] as const) {
        let finish: (page: typeof PAGE) => void = () => {};
        let signal: AbortSignal | null = null;
        const { manager, options, pages, delivered } = await serve((_url, given) => {
          signal = given;
          return new Promise((resolve) => { finish = resolve; });
        });
        if (end === "command") options().emit({ type: "background_command", toolId: "dev", state: "done" });
        else await manager.close(SESSION);
        expect(signal!.aborted).toBe(true);
        const count = delivered.length;
        finish(PAGE);
        await settle();
        expect(pages()).toEqual([]);
        expect(delivered).toHaveLength(count);
      }
    });
  });

  it("previews the images a call read inside the worktree, and keeps the events in order", async () => {
    let finish: (value: { preview: string; width: number; height: number }) => void = () => {};
    const preview = vi.fn((source: { dataUrl: string } | { path: string }) =>
      "path" in source
        ? new Promise<{ preview: string; width: number; height: number }>((resolve) => { finish = resolve; })
        : Promise.resolve({ preview: "data:image/png;base64,AAAA", width: 2, height: 2 }));
    const { start, delivered, options } = setup({ preview });
    await start();
    options().emit({ type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "/repo/docs/shot.png" } });
    options().emit({ type: "tool_finished", toolId: "r1", ok: true });
    options().emit({ type: "text", messageId: "m1", text: "Seen." });
    // The text waits behind the call whose preview is not ready yet.
    expect(delivered.flatMap((delivery) => delivery.events).map((event) => event.type)).toEqual(["tool_started"]);

    await vi.waitFor(() => expect(preview).toHaveBeenCalled());
    finish({ preview: "data:image/jpeg;base64,BBBB", width: 1600, height: 900 });
    await vi.waitFor(() => expect(delivered.flatMap((delivery) => delivery.events)).toHaveLength(3));
    const events = delivered.flatMap((delivery) => delivery.events);
    expect(events.map((event) => [event.seq, event.type])).toEqual([[0, "tool_started"], [1, "tool_finished"], [2, "text"]]);
    expect(events[1]).toMatchObject({ images: [{ name: "docs/shot.png", preview: "data:image/jpeg;base64,BBBB",
      width: 1600, height: 900 }] });
    expect(preview).toHaveBeenCalledWith({ path: "/repo/docs/shot.png" });
  });

  it("never reads an image outside the worktree, and names a returned one without its folder", async () => {
    const preview = vi.fn(async () => ({ preview: "data:image/png;base64,AAAA" }));
    const { start, delivered, options } = setup({ preview });
    await start();
    options().emit({ type: "text", messageId: "m1", text: "![key](/etc/secret.png) and ![shot](docs/shot.png)" });
    options().emit({ type: "tool_finished", toolId: "t1", ok: true,
      foundImages: [{ name: "/Users/someone/Desktop/photo.png", dataUrl: "data:image/png;base64,AAAA" }] });
    await vi.waitFor(() => expect(delivered.flatMap((delivery) => delivery.events)).toHaveLength(2));
    const [text, tool] = delivered.flatMap((delivery) => delivery.events);
    expect(preview).not.toHaveBeenCalledWith({ path: "/etc/secret.png" });
    expect(text).toMatchObject({ images: [{ name: "docs/shot.png", src: "docs/shot.png" }] });
    expect(tool).toMatchObject({ images: [{ name: "photo.png" }] });
    expect(tool).not.toHaveProperty("foundImages");
  });

  it("previews an image outside the worktree once the agent read it or the person named it", async () => {
    const preview = vi.fn(async () => ({ preview: "data:image/png;base64,AAAA" }));
    const { start, delivered, options, manager } = setup({ preview });
    await start();
    await manager.send({ sessionId: SESSION, text: "Attach /shots/named.png please.", model: null, effort: null });
    options().emit({ type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "/shots/read.png" } });
    options().emit({ type: "tool_finished", toolId: "r1", ok: true });
    options().emit({ type: "text", messageId: "m1",
      text: "![a](/shots/read.png) ![b](/shots/named.png) ![c](/shots/other.png)" });
    await vi.waitFor(() => expect(delivered.flatMap((delivery) => delivery.events)
      .some((event) => event.type === "text")).toBe(true));
    const text = delivered.flatMap((delivery) => delivery.events).find((event) => event.type === "text");
    // Under its file name alone: the chat never shows a path outside the worktree.
    expect(text).toMatchObject({ images: [
      { name: "read.png", src: "/shots/read.png" },
      { name: "named.png", src: "/shots/named.png" },
    ] });
    expect(preview).not.toHaveBeenCalledWith({ path: "/shots/other.png" });
  });

  it("keeps only the fast mode of a model that offers it", async () => {
    const fastCapabilities = { ...CAPABILITIES, models: [{ id: "opus", label: "Opus", efforts: [], fast: true },
      { id: "haiku", label: "Haiku", efforts: [] }] };
    const h = setup();
    vi.mocked(h.adapter.capabilities).mockResolvedValue(fastCapabilities);
    await h.start({ model: "opus", fast: true });
    expect(h.options().fast).toBe(true);
    await h.manager.send({ sessionId: SESSION, text: "go", model: "haiku", effort: null, fast: true, permissionMode: null,
      attachments: [] });
    expect((h.run.send.mock.calls.at(-1) as unknown[] | undefined)?.[1]).toMatchObject({ model: "haiku", fast: false });
  });

  it("reads a plan's usage once for a while, and again once a turn has used some", async () => {
    const usage = vi.fn(async () => ({ cli: "claude" as const, windows: [] }));
    const h = setup();
    h.adapter.usage = usage;
    await h.manager.usage("claude");
    await h.manager.usage("claude");
    expect(usage).toHaveBeenCalledTimes(1);
    expect(await setup().manager.usage("codex")).toBeNull();

    await h.start();
    h.options().emit({ type: "turn_started", turnId: "t1" });
    h.options().emit({ type: "turn_finished", turnId: "t1", reason: "done" });
    await h.manager.usage("claude");
    expect(usage).toHaveBeenCalledTimes(2);
  });
});
