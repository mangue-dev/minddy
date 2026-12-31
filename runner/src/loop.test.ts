import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { shortCode } from "@/lib/app-urls";
import type { CodeMachineCommand } from "@/lib/code-agent/remote";
import { RunnerHttpError, RunnerRevokedError, type RunnerApi } from "./api";
import type { RunnerMachine } from "./engine";
import { queueCodeMessage, queuedCodeMessages } from "@/lib/code-agent/message-queue";
import { RunnerLoop } from "./loop";

const PROJECT = "0b1c2d3e-4f50-4617-8829-3a4b5c6d7e8f";
const at = "2026-12-18T10:00:00.000Z";

function setup(live: { ids: string[] }, options: {
  config?: string; home?: string; interrupt?: (sessionId: string) => Promise<boolean>;
  repository?: () => Promise<null>; clones?: string;
} = {}) {
  const finish = vi.fn(async () => {});
  const api = {
    deviceId: "device",
    origin: "https://minddy.example.com",
    finish,
    reportClone: vi.fn(async () => {}),
    leave: vi.fn(async () => {}),
    session: vi.fn(async (id: string) => ({ session: { id, projectId: PROJECT }, events: [] })),
    repository: vi.fn(options.repository ?? (async () => null)),
    files: vi.fn(async () => []),
    sessionSummary: vi.fn(async (id: string) => ({ session: { id }, mayRun: true })),
  } as unknown as RunnerApi;
  const machine = {
    bridge: { onEvent: () => () => {}, clis: async () => [], interrupt: options.interrupt ?? (async () => true) },
    sessions: { live: () => live.ids, closeAll: async () => {} },
  } as unknown as RunnerMachine;
  const update = vi.fn(async () => ({ ok: true }));
  const exit = vi.fn();
  const log = vi.fn();
  const loop = new RunnerLoop({
    api, machine, version: "0.50.0", platform: "linux", log,
    repositories: { config: options.config ?? "/nonexistent/config", repositories: options.clones ?? "/nonexistent/clones" },
    update, exit, ...(options.home ? { home: options.home } : {}),
  });
  return { loop, finish, update, exit, api, log };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("runner loop (MIN-1212)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("updates once no turn runs, reports it, then exits for the service to restart it", async () => {
    const live = { ids: ["busy-session"] };
    const { loop, finish, update, exit } = setup(live);
    expect(await loop.run({ kind: "update", id: "u1", sessionId: null, createdAt: at })).toBeNull();

    // A conversation still runs: no new one starts and the update waits.
    expect(await loop.run({ kind: "start", id: "c1", sessionId: "s2", createdAt: at } as CodeMachineCommand))
      .toEqual({ status: "failed", reason: "busy" });
    await vi.advanceTimersByTimeAsync(1);
    expect(update).not.toHaveBeenCalled();

    live.ids = [];
    await vi.advanceTimersByTimeAsync(30_000);
    expect(update).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledWith("u1", { status: "done" });
    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(75));
  });

  it("deletes the CLI sessions of deleted conversations and confirms those that are gone (MIN-1361)", async () => {
    const { loop, api } = setup({ ids: [] });
    const deletion = (sessionId: string) => ({ sessionId, cli: "codex" as const, nativeSessionId: `native-${sessionId}` });
    const deleteSession = vi.fn(async ({ sessionId }: { sessionId: string }) => sessionId === "gone");
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, { deleteSession });
    const confirmDeletions = vi.fn(async () => {});
    Object.assign(api, {
      claim: vi.fn(() => new Promise(() => {})).mockResolvedValueOnce({ commands: [], requests: [], deletions: [deletion("gone"), deletion("kept")] } as never),
      heartbeat: vi.fn(async () => ({ latest: null })), workingSessions: vi.fn(async () => []), confirmDeletions,
    });
    loop.start();
    await vi.waitFor(() => expect(confirmDeletions).toHaveBeenCalledExactlyOnceWith(["gone"]));
    expect(deleteSession).toHaveBeenCalledTimes(2);
    await loop.stop();
  });

  it("reads its agents' plans when a device asks, and sends them instead of an answer (MIN-1431)", async () => {
    const { loop, api } = setup({ ids: [] });
    const usage = { cli: "claude", windows: [{ period: "week", model: null, percent: 42, resetsAt: null }] };
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, {
      capabilities: async () => null, usage: async () => usage,
      clis: async () => [{ cli: "claude", installed: true, signedIn: true }],
    });
    const sendUsage = vi.fn(async () => {});
    const answer = vi.fn(async () => {});
    Object.assign(api, {
      claim: vi.fn(() => new Promise(() => {})).mockResolvedValueOnce({ commands: [], deletions: [], requests: [{ kind: "usage", id: "r1", createdAt: at }] } as never),
      heartbeat: vi.fn(async () => ({ latest: null })), workingSessions: vi.fn(async () => []), sendUsage, answer,
    });
    loop.start();
    await vi.waitFor(() => expect(sendUsage).toHaveBeenCalledExactlyOnceWith({ claude: usage }));
    expect(answer).not.toHaveBeenCalled();
    await loop.stop();
  });

  it("declares the accounts ready on the machine, and a CLI that only an added one is signed in to (MIN-1280)", async () => {
    const { loop, api } = setup({ ids: [] });
    const work = { id: "aaaaaaaaaaaa", name: "Work", signedIn: true };
    const capabilities = vi.fn(async () => null);
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, {
      capabilities,
      clis: async () => [{ cli: "claude", installed: true, signedIn: true, accounts: [work] },
        { cli: "codex", installed: true, signedIn: false, accounts: [work] }],
    });
    const heartbeat = vi.fn(async () => ({ latest: null }));
    Object.assign(api, { claim: vi.fn(() => new Promise(() => {})), heartbeat, workingSessions: vi.fn(async () => []) });
    loop.start();
    await vi.waitFor(() => expect(heartbeat).toHaveBeenCalled());
    expect(heartbeat).toHaveBeenCalledWith(expect.objectContaining({ clis: ["claude", "codex"], accounts: {
      claude: [{ id: null, name: null }, { id: work.id, name: "Work" }], codex: [{ id: work.id, name: "Work" }],
    } }));
    expect(capabilities.mock.calls).toEqual([["claude", null, null], ["codex", null, work.id]]);
    await loop.stop();
  });

  it("stays online behind an agent that never answers, and asks one that failed again soon (MIN-1281)", async () => {
    const { loop, api } = setup({ ids: [] });
    let answer: (value: unknown) => void = () => {};
    const capabilities = vi.fn(() => new Promise((resolve) => { answer = resolve; }));
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, {
      capabilities, clis: async () => [{ cli: "antigravity", installed: true, signedIn: true }],
    });
    const heartbeat = vi.fn(async (_beat: { capabilities?: unknown }) => ({ latest: null }));
    Object.assign(api, { claim: vi.fn(() => new Promise(() => {})), heartbeat, workingSessions: vi.fn(async () => []) });
    loop.start();
    await vi.advanceTimersByTimeAsync(25_000);
    expect(heartbeat).toHaveBeenCalledOnce();
    expect(heartbeat.mock.lastCall?.[0]).not.toHaveProperty("capabilities");
    answer({ models: [] });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(heartbeat.mock.lastCall?.[0]).toMatchObject({ capabilities: { antigravity: { models: [] } } });
    expect(capabilities).toHaveBeenCalledOnce();

    capabilities.mockImplementation(async () => null);
    await vi.advanceTimersByTimeAsync(31 * 60_000);
    expect(capabilities).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(6 * 60_000);
    expect(capabilities).toHaveBeenCalledTimes(3);
    await loop.stop();
  });

  it("never tells an added agent's models as those of the one that takes its place (MIN-1281)", async () => {
    const { loop, api } = setup({ ids: [] });
    let accounts = [{ id: "aaaaaaaaaaaa", name: "Private", signedIn: null }];
    const capabilities = vi.fn(async (): Promise<unknown> => ({ models: [{ id: "private-model" }] }));
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, {
      capabilities, clis: async () => [{ cli: "acp", installed: true, signedIn: null, accounts }],
    });
    const heartbeat = vi.fn(async (_beat: { capabilities?: unknown }) => ({ latest: null }));
    Object.assign(api, { claim: vi.fn(() => new Promise(() => {})), heartbeat, workingSessions: vi.fn(async () => []) });
    loop.start();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(heartbeat.mock.lastCall?.[0]).toMatchObject({ capabilities: { acp: { models: [{ id: "private-model" }] } } });
    accounts = [{ id: "bbbbbbbbbbbb", name: "Shared", signedIn: null }];
    capabilities.mockImplementation(() => new Promise(() => {}));
    await vi.advanceTimersByTimeAsync(90_000);
    expect(heartbeat.mock.lastCall?.[0]).toMatchObject({ accounts: { acp: [{ id: "bbbbbbbbbbbb" }] }, capabilities: {} });
    expect(JSON.stringify(heartbeat.mock.lastCall?.[0])).not.toContain("private-model");
    await loop.stop();
  });

  it("reports the CLIs an older instance knows when it refuses the added agents (MIN-1281)", async () => {
    const { loop, api } = setup({ ids: [] });
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, {
      capabilities: async () => null,
      clis: async () => [{ cli: "claude", installed: true, signedIn: true }, { cli: "antigravity", installed: true, signedIn: true }],
    });
    const heartbeat = vi.fn(async ({ clis }: { clis: string[] }) => {
      if (clis.includes("antigravity")) throw new RunnerHttpError(400, "invalid_body");
      return { latest: null };
    });
    Object.assign(api, { claim: vi.fn(() => new Promise(() => {})), heartbeat, workingSessions: vi.fn(async () => []) });
    loop.start();
    await vi.waitFor(() => expect(heartbeat).toHaveBeenCalledTimes(2));
    expect(heartbeat.mock.calls.map(([{ clis }]) => clis)).toEqual([["claude", "antigravity"], ["claude"]]);
    await loop.stop();
  });

  it("stops for good once its token is refused, so that its service leaves it stopped (MIN-1275)", async () => {
    const { loop, exit, api } = setup({ ids: [] });
    api.claim = vi.fn(async () => { throw new RunnerRevokedError(); });
    api.heartbeat = vi.fn(async () => ({ latest: null }));
    api.workingSessions = vi.fn(async () => []);
    loop.start();
    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0));
  });

  it("clones nothing for a conversation without a project or without its folder (MIN-1308)", async () => {
    for (const session of [{ projectId: null, withoutFolder: true }, { projectId: PROJECT, withoutFolder: true }]) {
      const { loop, api } = setup({ ids: [] });
      api.session = vi.fn(async (id: string) => ({ session: { id, ...session }, events: [] })) as unknown as RunnerApi["session"];
      const bridge = { attach: async () => null, start: vi.fn(async () => ({ ok: false, reason: "cli_missing" })), withoutFolder: true };
      Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, bridge);
      expect(await loop.run({ kind: "start", id: "c1", sessionId: "s1", createdAt: at } as CodeMachineCommand))
        .toMatchObject({ status: "failed", reason: "cli_missing" });
      expect(bridge.start).toHaveBeenCalledWith(expect.objectContaining(session));
      expect(api.repository).not.toHaveBeenCalled();
    }
  });

  it("reports a project with no repository before starting anything", async () => {
    const { loop } = setup({ ids: [] });
    expect(await loop.run({ kind: "start", id: "c1", sessionId: "s1", createdAt: at } as CodeMachineCommand))
      .toEqual({ status: "failed", reason: "no_repo" });
  });
});

describe("conversations side by side (MIN-1215)", () => {
  it("runs the commands of different conversations at once, and those of one in order", async () => {
    const pending = new Map<string, ReturnType<typeof deferred<boolean>>>();
    const started: string[] = [];
    const { loop, finish } = setup({ ids: [] }, {
      interrupt: (sessionId) => {
        started.push(sessionId);
        const step = deferred<boolean>();
        pending.set(sessionId, step);
        return step.promise;
      },
    });
    const stop = (id: string, sessionId: string) => ({ kind: "interrupt", id, sessionId, createdAt: at }) as CodeMachineCommand;
    loop.take(stop("c1", "s1"));
    loop.take(stop("c2", "s2"));
    loop.take(stop("c3", "s1"));
    await vi.waitFor(() => expect(started).toEqual(["s1", "s2"]));

    // The second conversation ends first; the first one's next command waits for its first.
    pending.get("s2")!.resolve(true);
    await vi.waitFor(() => expect(finish).toHaveBeenCalledWith("c2", { status: "done" }));
    expect(started).toEqual(["s1", "s2"]);
    pending.get("s1")!.resolve(true);
    await vi.waitFor(() => expect(started).toEqual(["s1", "s2", "s1"]));
    pending.get("s1")!.resolve(true);
    await vi.waitFor(() => expect(finish).toHaveBeenCalledWith("c3", { status: "done" }));
  });

  it("clones a project once for the conversations that start in it together", async () => {
    const answer = deferred<null>();
    const { loop, api } = setup({ ids: [] }, { repository: () => answer.promise });
    const start = (id: string, sessionId: string) => ({ kind: "start", id, sessionId, createdAt: at }) as CodeMachineCommand;
    const first = loop.run(start("c1", "s1"));
    const second = loop.run(start("c2", "s2"));
    await vi.waitFor(() => expect(api.repository).toHaveBeenCalledOnce());
    answer.resolve(null);
    expect(await first).toEqual({ status: "failed", reason: "no_repo" });
    expect(await second).toEqual({ status: "failed", reason: "no_repo" });
    expect(api.repository).toHaveBeenCalledOnce();
  });
});

describe("a first clone, told to whoever waits for it (MIN-1344)", () => {
  const start = { kind: "start", id: "c1", sessionId: "s1", createdAt: at } as CodeMachineCommand;
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("says it clones for as long as it does, and stops with the command's own report", async () => {
    const answer = deferred<null>();
    const { loop, api } = setup({ ids: [] }, { repository: () => answer.promise });
    const ran = loop.run(start);
    await vi.advanceTimersByTimeAsync(65_000);
    expect(vi.mocked(api.reportClone).mock.calls).toEqual([["c1", true], ["c1", true], ["c1", true]]);
    answer.resolve(null);
    expect(await ran).toEqual({ status: "failed", reason: "no_repo" });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(api.reportClone).toHaveBeenCalledTimes(3);
  });

  it("clones all the same when the instance refuses the report", async () => {
    const { loop, api } = setup({ ids: [] });
    vi.mocked(api.reportClone).mockRejectedValue(new RunnerHttpError(400, "invalid"));
    expect(await loop.run(start)).toEqual({ status: "failed", reason: "no_repo" });
    expect(api.repository).toHaveBeenCalledOnce();
  });

  it("reports a failed clone by its reason alone, and keeps the details in its own log", async () => {
    // The folder the clone would take is there already, and is not a clone.
    const clones = mkdtempSync(path.join(tmpdir(), "minddy-runner-clones-"));
    mkdirSync(path.join(clones, shortCode(PROJECT)));
    try {
      vi.useRealTimers();
      const { loop, log } = setup({ ids: [] }, { clones });
      // Exactly this: an instance refuses a report with a field it does not know.
      expect(await loop.run(start)).toEqual({ status: "failed", reason: "clone_failed" });
      expect(log).toHaveBeenCalledWith(expect.stringContaining("already exists"));
    } finally {
      rmSync(clones, { recursive: true, force: true });
    }
  });
});

describe("queued messages on a runner (MIN-1275)", () => {
  const SESSION = "s-queued";
  const turnEnd = { seq: 1, at, type: "turn_finished", turnId: "t1", reason: "done" };

  /** A runner whose conversation just ended a turn with a message waiting; `answer` is what the instance says of it now. */
  async function afterTurn(answer: Record<string, unknown>, calls: Record<string, unknown> = {}) {
    const { loop, api } = setup({ ids: [] });
    const send = vi.fn(async () => true);
    const close = vi.fn(async () => {});
    let deliver: (message: unknown) => void = () => {};
    const session = { id: SESSION, projectId: PROJECT, status: "running", heartbeatAt: at, model: "opus", effort: "low",
      fastMode: false, permissionMode: "bypassPermissions" };
    Object.assign((loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, { send, close });
    Object.assign(api, {
      claim: vi.fn(() => new Promise(() => {})), heartbeat: vi.fn(async () => ({ latest: null })),
      workingSessions: vi.fn(async () => []), appendEvents: vi.fn(async () => 0), updateSession: vi.fn(async () => ({ session, mayRun: true })), ...calls,
      publishLive: vi.fn(async () => "off"),
      sessionSummary: vi.fn(async () => ({ session: { ...session, permissionMode: "plan", fastMode: true }, mayRun: true, ...answer })),
    });
    loop.start();
    const recorders = loop.recorders as unknown as { deps: { bridge: { attach?: unknown } } };
    recorders.deps.bridge.attach = async () => ({ running: true, events: [] });
    await loop.recorders.adopt({ session, events: [] } as never);
    deliver = (message) => loop.recorders.peek(SESSION)!.receive(message as never);
    queueCodeMessage(SESSION, "Next");
    queueCodeMessage(SESSION, "And then");
    deliver({ sessionId: SESSION, events: [turnEnd], ended: false });
    return { send, close };
  }

  it("sends the next one with the settings chosen by now, not those the turn started with", async () => {
    const { send, close } = await afterTurn({});
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ text: "Next", permissionMode: "plan", fast: true }));
    expect(close).not.toHaveBeenCalled();
    expect(queuedCodeMessages(SESSION)).toHaveLength(1);
  });

  it("sends none and closes the conversation once its owner may no longer use the machine", async () => {
    const { send, close } = await afterTurn({ mayRun: false });
    await vi.waitFor(() => expect(close).toHaveBeenCalledWith(SESSION));
    expect(send).not.toHaveBeenCalled();
    expect(queuedCodeMessages(SESSION)).toEqual([]);
  });

  it.each([
    ["says it may no longer run", async () => ({ session: {}, mayRun: false })],
    ["no longer knows it", async () => { throw new RunnerHttpError(404, "not_found"); }],
  ])("stops a conversation when the instance %s as it is saved", async (_case, updateSession) => {
    const { close } = await afterTurn({ mayRun: true }, { updateSession: vi.fn(updateSession) });
    await vi.waitFor(() => expect(close).toHaveBeenCalledWith(SESSION));
  });

  it("keeps it when a save fails for another reason", async () => {
    const updateSession = vi.fn(async () => { throw new RunnerHttpError(503, null); });
    const { send, close } = await afterTurn({}, { updateSession });
    await vi.waitFor(() => expect(send).toHaveBeenCalled());
    expect(updateSession).toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });
});

describe("a stop on a machine no longer shared (MIN-1335)", () => {
  const SESSION = "s-background";
  const stop = { kind: "interrupt", id: "c1", sessionId: SESSION, createdAt: at } as CodeMachineCommand;

  function stopping(options: Parameters<typeof setup>[1] = {}) {
    const runner = setup({ ids: [SESSION] }, options);
    const close = vi.fn(async () => {});
    Object.assign((runner.loop as unknown as { deps: { machine: RunnerMachine } }).deps.machine.bridge, { close });
    return { ...runner, close };
  }

  it("closes the conversation, with the commands it left in the background", async () => {
    const { loop, api, finish, close } = stopping();
    vi.mocked(api.sessionSummary).mockResolvedValue({ session: {} as never, mayRun: false });
    loop.take(stop);
    await vi.waitFor(() => expect(close).toHaveBeenCalledExactlyOnceWith(SESSION));
    expect(finish).toHaveBeenCalledWith("c1", { status: "done" });
  });

  it("closes it when the machine's owner lost the project too", async () => {
    const { loop, api, close } = stopping();
    vi.mocked(api.sessionSummary).mockRejectedValue(new RunnerHttpError(404, "not_found"));
    loop.take(stop);
    await vi.waitFor(() => expect(close).toHaveBeenCalledExactlyOnceWith(SESSION));
  });

  it("closes it even when its CLI did not take the stop", async () => {
    const { loop, api, finish, close } = stopping({ interrupt: async () => { throw new Error("no answer"); } });
    vi.mocked(api.sessionSummary).mockResolvedValue({ session: {} as never, mayRun: false });
    loop.take(stop);
    await vi.waitFor(() => expect(close).toHaveBeenCalledExactlyOnceWith(SESSION));
    expect(finish).toHaveBeenCalledWith("c1", { status: "failed", reason: "failed" });
  });

  it.each([
    ["may still run", async () => ({ session: {} as never, mayRun: true })],
    ["cannot be asked about", async () => { throw new RunnerHttpError(503, null); }],
  ])("keeps a conversation that %s", async (_case, summary) => {
    const { loop, api, close } = stopping();
    vi.mocked(api.sessionSummary).mockImplementation(summary);
    loop.take(stop);
    await vi.waitFor(() => expect(api.sessionSummary).toHaveBeenCalledWith(SESSION));
    await new Promise((resolve) => setImmediate(resolve));
    expect(close).not.toHaveBeenCalled();
  });

  it("closes an idle one at its next heartbeat when the stop never came", async () => {
    vi.useFakeTimers();
    try {
      const { loop, api, close } = stopping();
      const session = { id: SESSION, projectId: PROJECT, status: "idle", heartbeatAt: at };
      const updateSession = vi.fn(async (_id: string, change: { heartbeat?: true }) => ({ session, mayRun: !change.heartbeat }));
      Object.assign(api, { updateSession, appendEvents: vi.fn(async () => 0), publishLive: vi.fn(async () => "off") });
      const recorders = loop.recorders as unknown as { deps: { bridge: { attach?: unknown } } };
      recorders.deps.bridge.attach = async () => ({ running: true, events: [] });
      await loop.recorders.adopt({ session, events: [] } as never);
      loop.recorders.peek(SESSION)!.receive({ sessionId: SESSION, ended: false, events: [
        { seq: 1, at, type: "tool_started", toolId: "t1", name: "shell", tool: { kind: "command", command: "npm run dev" } },
        { seq: 2, at, type: "background_command", toolId: "t1", state: "running" },
      ] } as never);
      await vi.advanceTimersByTimeAsync(59_000);
      expect(close).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(2_000);
      expect(updateSession).toHaveBeenCalledWith(SESSION, expect.objectContaining({ heartbeat: true }));
      expect(close).toHaveBeenCalledExactlyOnceWith(SESSION);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("runner requests from another device (MIN-1212)", () => {
  let root: string;
  beforeEach(() => {
    // The long name: Windows may hand out the temp folder by its 8.3 name (RUNNER~1), which git never answers.
    root = realpathSync.native(mkdtempSync(path.join(tmpdir(), "minddy-runner-requests-")));
    mkdirSync(path.join(root, "config"));
    mkdirSync(path.join(root, "Projets", "autokap", "src"), { recursive: true });
    mkdirSync(path.join(root, "Projets", "notes"));
    mkdirSync(path.join(root, "Projets", ".cache"));
    execFileSync("git", ["init", "-q", path.join(root, "Projets", "autokap")]);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("lists the folders of a folder, starting at home, without hidden ones", async () => {
    const { loop } = setup({ ids: [] }, { home: root });
    const home = await loop.answer({ kind: "browse", path: null, id: "r1", createdAt: at });
    expect(home).toMatchObject({ status: "done", listing: { path: root, repo: false } });

    const projects = await loop.answer({ kind: "browse", path: path.join(root, "Projets"), id: "r2", createdAt: at });
    if (!("listing" in projects)) throw new Error("expected a listing");
    expect(projects.listing.parent).toBe(root);
    expect(projects.listing.folders).toEqual([
      { name: "autokap", path: path.join(root, "Projets", "autokap"), repo: true },
      { name: "notes", path: path.join(root, "Projets", "notes"), repo: false },
    ]);
    expect(projects.listing.places[0]).toMatchObject({ kind: "home", path: root });
  });

  it("says a folder is gone rather than listing another one", async () => {
    const { loop } = setup({ ids: [] }, { home: root });
    expect(await loop.answer({ kind: "browse", path: path.join(root, "missing"), id: "r1", createdAt: at }))
      .toEqual({ status: "failed", reason: "not_found" });
  });

  it("links the repository's top for a folder inside it, and a folder outside git as it is (MIN-1291)", async () => {
    const config = path.join(root, "config");
    const { loop } = setup({ ids: [] }, { config, home: root });
    expect(await loop.answer({ kind: "link_repo", projectId: PROJECT, path: path.join(root, "Projets", "notes"), id: "r1", createdAt: at }))
      .toEqual({ status: "done", folderName: "notes" });
    const linked = () => (JSON.parse(readFileSync(path.join(config, "code-repos.json"), "utf8")) as { projects: Record<string, { path: string }> })
      .projects[PROJECT]?.path;
    expect(linked()).toBe(path.join(root, "Projets", "notes"));
    expect(await loop.answer({ kind: "link_repo", projectId: PROJECT, path: path.join(root, "Projets", "autokap", "src"), id: "r2", createdAt: at }))
      .toEqual({ status: "done", folderName: "autokap" });
    expect(linked()).toBe(path.join(root, "Projets", "autokap"));
  });
});
