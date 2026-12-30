import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AssistantPageContext } from "@/lib/assistant-types";
import type { CodeEvent } from "./events";
import { CODE_QUEUE_MAX, queuedCodeMessages, takeQueuedCodeMessage } from "./message-queue";
import type { CodeCommand } from "./remote";
import { runCodeCommand, type CodeCommandDeps } from "./remote-commands";
import type { CodeSession, CodeSessionDetail } from "./sessions";

vi.mock("./send-files", () => ({ codeSendAttachments: async (files: unknown[]) => files }));
vi.mock("./use-code-desktop", () => ({ rememberCodeCapabilities: () => {} }));

const at = (seq: number) => new Date(Date.UTC(2026, 11, 17, 10, 0, seq)).toISOString();
const SESSION: CodeSession = {
  id: "s1", projectId: "p1", withoutFolder: false, sideChatOf: null, routineId: null, issueId: null, issueRef: null, pullRequestId: null, pullRequestRef: null, pullRequestState: null, pullRequests: [], pinnedAt: null, unread: false, origin: "free", cli: "claude",
  cliVersion: null, nativeSessionId: "native-1", deviceId: "device-1", deviceUserId: "owner-1", title: null, branch: null, model: "opus",
  effort: "high", fastMode: false, permissionMode: "default", accountId: null, turnKind: null, status: "idle", heartbeatAt: null, createdAt: at(0), updatedAt: at(0),
  owner: { id: "owner", name: "Camille", avatarSeed: null },
};
const idle: CodeEvent[] = [
  { seq: 0, at: at(0), type: "user_message", text: "Hi" },
  { seq: 1, at: at(1), type: "turn_started", turnId: "t1" },
  { seq: 2, at: at(2), type: "turn_finished", turnId: "t1", reason: "done" },
];
const working: CodeEvent[] = [...idle,
  { seq: 3, at: at(3), type: "user_message", text: "Again" },
  { seq: 4, at: at(4), type: "turn_started", turnId: "t2" },
];

/** A recorder as the session recorders hand it out, over a held state. */
function fakeRecorder(state: { session: CodeSession; events: CodeEvent[]; running: boolean }) {
  return {
    attach: vi.fn(async () => {}),
    state: () => state,
    preview: vi.fn((change: Partial<CodeSession>) => { state.session = { ...state.session, ...change }; }),
    absorb: vi.fn(),
    settle: vi.fn(async () => {}),
    started: vi.fn(() => { state.running = true; }),
    get nextSeq() { return state.events.length; },
  };
}

let recorder: ReturnType<typeof fakeRecorder>;
let release: ReturnType<typeof vi.fn>;
let bridge: Record<"start" | "send" | "interrupt" | "respond" | "setPermissionMode" | "stopCommand" | "capabilities", ReturnType<typeof vi.fn>>;
let deps: CodeCommandDeps;

function setUp(events: CodeEvent[], running: boolean, steer = false) {
  recorder = fakeRecorder({ session: { ...SESSION }, events, running });
  release = vi.fn();
  bridge = {
    start: vi.fn(async () => ({ ok: true, capabilities: null })),
    send: vi.fn(async () => true),
    interrupt: vi.fn(async () => true),
    respond: vi.fn(async () => true),
    setPermissionMode: vi.fn(async () => "applied"),
    stopCommand: vi.fn(async () => true),
    capabilities: vi.fn(async () => ({ steer })),
  };
  deps = {
    bridge: bridge as never,
    recorders: { hold: vi.fn(() => ({ recorder, release })) as never },
    read: vi.fn(async (): Promise<CodeSessionDetail> => ({ session: SESSION, events })),
  } as never;
}

const command = (input: Record<string, unknown>): CodeCommand =>
  ({ id: "c1", sessionId: "s1", createdAt: at(9), ...input }) as CodeCommand;
const message = (extra: Record<string, unknown> = {}) => command({
  kind: "send", text: "Run the tests", model: "sonnet", effort: "low", permissionMode: "acceptEdits", ...extra,
});

beforeEach(() => {
  while (takeQueuedCodeMessage("s1")) { /* empty the queue */ }
});

describe("runCodeCommand", () => {
  it("starts the CLI from the saved session and sends the message with the other device's choices", async () => {
    setUp(idle, false);
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "done" });
    expect(bridge.start).toHaveBeenCalledWith(expect.objectContaining({ sessionId: "s1", resumeId: "native-1", nextSeq: 3 }));
    expect(bridge.send).toHaveBeenCalledWith({ sessionId: "s1", text: "Run the tests", model: "sonnet", effort: "low",
      permissionMode: "acceptEdits", fast: false });
    expect(recorder.preview).toHaveBeenCalledWith({ model: "sonnet", effort: "low", permissionMode: "acceptEdits", accountId: null });
    expect(release).toHaveBeenCalledOnce();
  });

  it("starts a new conversation where the other device asked: the folder, or a worktree (MIN-1233)", async () => {
    for (const worktree of [undefined, true]) {
      setUp([], false);
      expect(await runCodeCommand(message({ kind: "start", branch: "min-42", worktree }), deps)).toEqual({ status: "done" });
      const [{ workspace }] = bridge.start.mock.calls[0];
      expect(workspace.worktree === true).toBe(worktree === true);
    }
  });

  it("starts it with the context of its first message, and keeps an issue left out of it hidden afterwards (MIN-1290)", async () => {
    const session = { ...SESSION, origin: "issue" as const, issueId: "i1" };
    const workspaceOf = async (events: CodeEvent[], input: CodeCommand) => {
      setUp(events, false);
      recorder.state().session = session;
      await runCodeCommand(input, deps);
      return bridge.start.mock.calls[0][0].workspace as { issueHidden?: boolean };
    };
    const context = { projectId: "p1" };
    expect(await workspaceOf([], message({ kind: "start", context }))).toMatchObject({ issueHidden: true });
    expect(bridge.send).toHaveBeenCalledWith(expect.objectContaining({ context }));

    const opened = (sent?: AssistantPageContext): CodeEvent[] => [{ ...idle[0], ...(sent ? { context: sent } : {}) } as CodeEvent, ...idle.slice(1)];
    expect(await workspaceOf(opened(context), message())).toMatchObject({ issueHidden: true });
    expect(await workspaceOf(opened({ issueId: "i1" }), message())).not.toHaveProperty("issueHidden");
    // Started before the pills existed: the issue is still named.
    expect(await workspaceOf(opened(), message())).not.toHaveProperty("issueHidden");
  });

  it("joins the running turn when the CLI takes it", async () => {
    setUp(working, true, true);
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "done" });
    expect(bridge.start).not.toHaveBeenCalled();
    expect(bridge.send).toHaveBeenCalledOnce();
    expect(bridge.interrupt).not.toHaveBeenCalled();
  });

  it("stops the running turn and goes first in the queue when the CLI cannot take it", async () => {
    setUp(working, true);
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "done" });
    expect(bridge.send).not.toHaveBeenCalled();
    expect(bridge.interrupt).toHaveBeenCalledWith("s1");
    expect(queuedCodeMessages("s1").map((queued) => queued.text)).toEqual(["Run the tests"]);
  });

  it("waits for the end of the turn when asked", async () => {
    setUp(working, true, true);
    expect(await runCodeCommand(message({ afterTurn: true }), deps)).toEqual({ status: "done" });
    expect(bridge.send).not.toHaveBeenCalled();
    expect(bridge.interrupt).not.toHaveBeenCalled();
    expect(queuedCodeMessages("s1").map((queued) => queued.text)).toEqual(["Run the tests"]);
  });

  it("queues no more than a person would write (MIN-1275)", async () => {
    setUp(working, true);
    for (let index = 0; index < CODE_QUEUE_MAX; index++) {
      expect(await runCodeCommand(message({ afterTurn: true }), deps)).toEqual({ status: "done" });
    }
    expect(await runCodeCommand(message({ afterTurn: true }), deps)).toEqual({ status: "failed", reason: "busy" });
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "failed", reason: "busy" });
    expect(bridge.interrupt).not.toHaveBeenCalled();
    expect(queuedCodeMessages("s1")).toHaveLength(CODE_QUEUE_MAX);
  });

  it("runs with the account the server holds, whatever this app last knew of it (MIN-1280)", async () => {
    setUp(idle, false);
    Object.assign(bridge, { accounts: {} });
    const saved = { ...SESSION, accountId: "aaaaaaaaaaaa" };
    vi.mocked(deps.read).mockResolvedValue({ session: saved, events: idle } as CodeSessionDetail);
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "done" });
    expect(bridge.start).toHaveBeenCalledWith(expect.objectContaining({ accountId: "aaaaaaaaaaaa" }));
    expect(bridge.send).toHaveBeenCalledWith(expect.objectContaining({ accountId: "aaaaaaaaaaaa" }));

    // An app that knows one account per CLI would run it with the wrong one.
    setUp(idle, false);
    vi.mocked(deps.read).mockResolvedValue({ session: saved, events: idle } as CodeSessionDetail);
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "failed", reason: "unsupported" });
    expect(bridge.start).not.toHaveBeenCalled();
  });

  it("reports why the CLI did not start", async () => {
    setUp(idle, false);
    bridge.start.mockResolvedValue({ ok: false, reason: "repo_missing" });
    expect(await runCodeCommand(message(), deps)).toEqual({ status: "failed", reason: "repo_missing" });
    expect(release).toHaveBeenCalledOnce();
  });

  it("answers the CLI that asked, and fails when it no longer runs", async () => {
    setUp(working, true);
    const answer = command({ kind: "respond", requestId: "q1", answer: { kind: "approval", decision: "allow" } });
    expect(await runCodeCommand(answer, deps)).toEqual({ status: "done" });
    expect(bridge.respond).toHaveBeenCalledWith({ sessionId: "s1", requestId: "q1",
      answer: { kind: "approval", decision: "allow" } });

    setUp(working, false);
    expect(await runCodeCommand(answer, deps)).toEqual({ status: "failed", reason: "not_running" });
    expect(bridge.respond).not.toHaveBeenCalled();
  });

  it("changes the permission mode of the running turn, and puts it back when the CLI refuses it (MIN-1317)", async () => {
    const change = command({ kind: "permission_mode", mode: "bypassPermissions" });
    setUp(working, true);
    expect(await runCodeCommand(change, deps)).toEqual({ status: "done" });
    expect(bridge.setPermissionMode).toHaveBeenCalledWith({ sessionId: "s1", mode: "bypassPermissions" });
    expect(recorder.state().session.permissionMode).toBe("bypassPermissions");
    expect(bridge.send).not.toHaveBeenCalled();

    setUp(working, true);
    bridge.setPermissionMode.mockResolvedValue("refused");
    expect(await runCodeCommand(change, deps)).toEqual({ status: "failed", reason: "failed" });
    expect(recorder.state().session.permissionMode).toBe("default");

    // The CLI stopped meanwhile: the next message starts it in that mode.
    setUp(working, false);
    expect(await runCodeCommand(change, deps)).toEqual({ status: "done" });
    expect(bridge.setPermissionMode).not.toHaveBeenCalled();
    expect(bridge.start).not.toHaveBeenCalled();
  });

  it("stops one background command, the turn left alone (MIN-1334)", async () => {
    setUp(working, true);
    const stop = command({ kind: "stop_command", toolId: "dev" });
    expect(await runCodeCommand(stop, deps)).toEqual({ status: "done" });
    expect(bridge.stopCommand).toHaveBeenCalledWith({ sessionId: "s1", toolId: "dev" });
    expect(bridge.interrupt).not.toHaveBeenCalled();
    bridge.stopCommand.mockResolvedValue(false);
    expect(await runCodeCommand(stop, deps)).toEqual({ status: "failed", reason: "not_running" });
  });

  it("stops the turn without holding the session", async () => {
    setUp(working, true);
    expect(await runCodeCommand(command({ kind: "interrupt" }), deps)).toEqual({ status: "done" });
    expect(bridge.interrupt).toHaveBeenCalledWith("s1");
    expect(deps.recorders.hold).not.toHaveBeenCalled();
  });
});
