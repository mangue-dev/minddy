import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { buildShortIssuePrompt } from "@/lib/issue-prompt";
import type { CodeSession } from "./sessions";

const api = vi.hoisted(() => ({
  create: vi.fn(),
  remove: vi.fn(async () => {}),
  send: vi.fn(async (_sessionId: string, _command: { worktree?: boolean }) => ({ id: "c1" })),
  wait: vi.fn(async (_id: string, _options?: { onCloning?: (cloning: boolean) => void }) => ({ status: "done" })),
}));
vi.mock("@/lib/code-sessions-api", () => ({ createCodeSessionApi: api.create, deleteCodeSessionApi: api.remove,
  sendCodeCommandApi: api.send, waitForCodeCommandApi: api.wait, CodeDeviceOfflineError: class extends Error {} }));
vi.mock("./cli-preference", () => ({ writeCodeCliPreference: vi.fn(), writeCodeModelPreference: vi.fn() }));

const { startCodeSession, startCodeSessionOn } = await import("./start-session");
const { codeStartMessage, forgetCodeStart } = await import("./pending-message");

const SESSION = { id: "s1", projectId: "p1", origin: "free", issueId: null, pullRequestId: null, branch: null } as CodeSession;

function bridge() {
  return {
    deviceId: vi.fn(async () => "device-1"),
    start: vi.fn(async () => ({ ok: true, capabilities: { models: [], defaultModel: null, interrupt: true, resume: true,
      questions: true, approvals: true, subagents: true, workflows: false } })),
    send: vi.fn(async () => true),
    close: vi.fn(async () => {}),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  api.create.mockResolvedValue(SESSION);
});

describe("startCodeSession", () => {
  it("shares the first message while the CLI starts, and takes it back when it cannot (MIN-1316)", async () => {
    const request = { projectId: "p1", origin: "free" as const, cli: "claude" as const, cliVersion: null, model: null,
      effort: null, message: "Fix it", sentAt: "2026-12-25T10:00:00.000Z" };
    const desktop = bridge();
    desktop.start.mockImplementation(async () => {
      expect(codeStartMessage("s1")).toEqual({ text: "Fix it", at: "2026-12-25T10:00:00.000Z" });
      throw new Error("no CLI");
    });
    expect(await startCodeSession(desktop as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: false });
    expect(codeStartMessage("s1")).toBeNull();
    expect(await startCodeSessionOn("mini", request)).toMatchObject({ ok: true });
    // Its echo, saved by the other computer, may still be on its way.
    expect(codeStartMessage("s1")?.text).toBe("Fix it");
    forgetCodeStart("s1");
  });

  it("says the other computer clones the repository, to its composer and to a chat opened on it (MIN-1344)", async () => {
    const request = { projectId: "p1", origin: "free" as const, cli: "claude" as const, cliVersion: null, model: null,
      effort: null, message: "Fix it" };
    const heard: Array<[boolean, boolean | undefined]> = [];
    api.wait.mockImplementationOnce(async (_id, options) => {
      options?.onCloning?.(true);
      options?.onCloning?.(false);
      return { status: "failed", reason: "clone_failed" };
    });
    expect(await startCodeSessionOn("mini", request, (cloning) => heard.push([cloning, codeStartMessage("s1")?.cloning])))
      .toEqual({ ok: false, reason: "clone_failed", sessionId: "s1" });
    expect(heard).toEqual([[true, true], [false, false]]);
    expect(codeStartMessage("s1")).toBeNull();
  });

  it("starts with the account picked, and not in an app that knows one per CLI (MIN-1280)", async () => {
    const accountId = "aaaaaaaaaaaa";
    const request = { projectId: "p1", origin: "free" as const, cli: "claude" as const, cliVersion: null, model: null,
      effort: null, message: "Fix it", accountId };
    const old = bridge();
    expect(await startCodeSession(old as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: false, reason: "unsupported" });
    expect(api.create).not.toHaveBeenCalled();

    api.create.mockResolvedValue({ ...SESSION, accountId });
    const desktop = { ...bridge(), accounts: {} };
    expect(await startCodeSession(desktop as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: true });
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ accountId }));
    expect(desktop.start).toHaveBeenCalledWith(expect.objectContaining({ accountId }));
    expect(desktop.send).toHaveBeenCalledWith(expect.objectContaining({ accountId }));
  });

  it("starts the conversation in the permission mode picked for it", async () => {
    const desktop = bridge();
    const result = await startCodeSession(desktop as unknown as DesktopCodeBridge, { projectId: "p1", origin: "free",
      cli: "claude", cliVersion: null, model: null, effort: null, permissionMode: "acceptEdits", message: "Fix it" });
    expect(result).toMatchObject({ ok: true, sessionId: "s1" });
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ permissionMode: "acceptEdits" }));
    expect(desktop.send).toHaveBeenCalledWith({ sessionId: "s1", text: "Fix it", model: null, effort: null,
      permissionMode: "acceptEdits", fast: false });
  });

  it("leaves the person's own CLI settings when no mode was picked", async () => {
    const desktop = bridge();
    await startCodeSession(desktop as unknown as DesktopCodeBridge, { projectId: "p1", origin: "free",
      cli: "codex", cliVersion: null, model: null, effort: null, message: "Fix it" });
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ permissionMode: null }));
    expect(desktop.send).toHaveBeenCalledWith(expect.objectContaining({ permissionMode: null }));
  });

  it("names a conversation on an issue by its title or the person's request until the server titles it (MIN-1409)", async () => {
    const request = { projectId: "p1", origin: "issue" as const, issueId: "i1", cli: "claude" as const, cliVersion: null,
      model: null, effort: null, context: { projectId: "p1", issueId: "i1", issueTitle: "The sidebar flickers" } };
    const titleOf = async (message: string, context = request.context as object) => {
      await startCodeSessionOn("mini", { ...request, message, context });
      return api.create.mock.lastCall?.[0].title;
    };
    const implement = buildShortIssuePrompt({ identifier: "MIN-42" }, "implement");
    expect(await titleOf(implement)).toBe("The sidebar flickers");
    expect(api.create.mock.lastCall?.[0].firstMessage).toBe(implement);
    expect(await titleOf(implement, {})).toBe("Implement minddy issue MIN-42.");
    expect(await titleOf(buildShortIssuePrompt({ identifier: "MIN-42" }, "custom", { request: "Only write the tests\nThen stop" })))
      .toBe("Only write the tests");
    expect(await titleOf("Why does it flicker?")).toBe("Why does it flicker?");
  });

  it("asks this computer or another one for a worktree only when the switch is on (MIN-1233)", async () => {
    const request = { projectId: "p1", origin: "free" as const, cli: "claude" as const, cliVersion: null, model: null,
      effort: null, message: "Fix it" };
    for (const worktree of [true, false]) {
      const desktop = bridge();
      await startCodeSession(desktop as unknown as DesktopCodeBridge, { ...request, worktree });
      const [[started]] = desktop.start.mock.calls as unknown as [[{ workspace: { worktree?: boolean } }]];
      expect(started.workspace.worktree === true).toBe(worktree);
      expect(await startCodeSessionOn("mini", { ...request, worktree })).toMatchObject({ ok: true });
      expect(api.send.mock.lastCall?.[1]).toMatchObject({ kind: "start", worktree });
    }
  });

  it("starts without a project or its folder where the app can, and refuses where it would use the folder (MIN-1308)", async () => {
    const request = { projectId: null, withoutFolder: true, origin: "free" as const, cli: "claude" as const, cliVersion: null,
      model: null, effort: null, message: "Plan a trip" };
    const old = bridge();
    expect(await startCodeSession(old as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: false, reason: "unsupported" });
    expect(api.create).not.toHaveBeenCalled();
    expect(old.start).not.toHaveBeenCalled();

    const desktop = { ...bridge(), withoutFolder: true };
    expect(await startCodeSession(desktop as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: true });
    expect(api.create).toHaveBeenLastCalledWith(expect.objectContaining({ projectId: null, withoutFolder: true }));
    expect(desktop.start).toHaveBeenCalledWith(expect.objectContaining({ projectId: null, withoutFolder: true }));
    await startCodeSessionOn("mini", request);
    expect(api.create).toHaveBeenLastCalledWith(expect.objectContaining({ projectId: null, withoutFolder: true, deviceId: "mini" }));
  });

  it("opens a side chat from the main conversation's CLI session, and not in an app too old for it (MIN-1279)", async () => {
    const request = { projectId: "p1", origin: "free" as const, cli: "claude" as const, cliVersion: null, model: null, effort: null,
      message: "Why this approach?", sideChatOf: "main" };
    const old = bridge();
    expect(await startCodeSession(old as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: false, reason: "unsupported" });
    expect(api.create).not.toHaveBeenCalled();

    api.create.mockResolvedValue({ ...SESSION, sideChatOf: { sessionId: "main", nativeSessionId: "native-main", deleted: false } });
    const desktop = { ...bridge(), sideChat: true };
    expect(await startCodeSession(desktop as unknown as DesktopCodeBridge, request)).toMatchObject({ ok: true });
    expect(api.create).toHaveBeenLastCalledWith(expect.objectContaining({ sideChatOf: "main" }));
    expect(desktop.start).toHaveBeenCalledWith(expect.objectContaining({ resumeId: null,
      sideChat: { sessionId: "main", nativeSessionId: "native-main" } }));
    await startCodeSessionOn("mini", request);
    expect(api.create).toHaveBeenLastCalledWith(expect.objectContaining({ sideChatOf: "main", deviceId: "mini" }));
  });

  it("hands the message's context over, here and elsewhere, and hides the issue left out of it (MIN-1290)", async () => {
    api.create.mockResolvedValue({ ...SESSION, origin: "issue", issueId: "i1" });
    const request = { projectId: "p1", origin: "issue" as const, issueId: "i1", cli: "claude" as const, cliVersion: null,
      model: null, effort: null, message: "Fix it" };
    for (const [context, hidden] of [[{ projectId: "p1", issueId: "i1" }, false], [{ projectId: "p1" }, true], [{}, true]] as const) {
      const desktop = bridge();
      await startCodeSession(desktop as unknown as DesktopCodeBridge, { ...request, context });
      const [[started]] = desktop.start.mock.calls as unknown as [[{ workspace: { issueHidden?: boolean } }]];
      expect(started.workspace.issueHidden === true).toBe(hidden);
      expect(desktop.send).toHaveBeenCalledWith(expect.objectContaining({ context }));
      await startCodeSessionOn("mini", { ...request, context });
      expect(api.send.mock.lastCall?.[1]).toMatchObject({ kind: "start", context });
    }
  });
});
