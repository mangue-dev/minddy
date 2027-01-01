import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CodeDevice } from "@/lib/code-agent/remote";
import { readMinddyPrompt } from "@/lib/minddy-prompt";
import { launchCodeAgent, type CodeLaunch } from "./launch";

/**
 * Numo starts the user's code agent (MIN-1435): which computer, agent and
 * settings it takes, what it sends, and what is left behind when the computer
 * refuses. The session and command stores have their own suites.
 */

const h = vi.hoisted(() => ({
  devices: vi.fn(), command: vi.fn(), read: vi.fn(), create: vi.fn(), sessions: vi.fn(), archive: vi.fn(), title: vi.fn(),
  issue: vi.fn(), update: vi.fn(), metadata: {} as Record<string, unknown>,
}));
vi.mock("./remote", () => ({ listCodeDevices: h.devices, createCodeCommand: h.command, readCodeCommand: h.read }));
vi.mock("./repository", () => ({ createCodeSession: h.create, listCodeSessions: h.sessions, archiveCodeSession: h.archive }));
vi.mock("./title", () => ({ titleCodeSession: h.title, writesOwnCodeTitle: (cli: string) => cli === "opencode" }));
vi.mock("@/lib/server/agent/issue-operations", () => ({ updateIssueForAgent: h.update }));
vi.mock("@/lib/server/session-rate-limit", () => ({ checkSessionRateLimit: () => ({ allowed: true, retryAfter: 0 }) }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({ auth: { admin: { getUserById: async () => ({ data: { user: { user_metadata: h.metadata } }, error: null }) } } }),
}));
vi.mock("@/lib/server/issue-store", () => ({
  issueStore: () => {
    const query = { select: () => query, eq: () => query, is: () => query, maybeSingle: async () => ({ data: h.issue(), error: null }) };
    return query;
  },
}));

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ISSUE = "22222222-2222-4222-8222-222222222222";

const capabilities = (over: Record<string, unknown> = {}) => ({
  models: [
    { id: "opus", label: "Opus", resolvedId: "claude-opus-5-6", efforts: ["medium", "high"] },
    { id: "sonnet", label: "Sonnet", resolvedId: "claude-sonnet-5-6", efforts: ["medium", "high"] },
  ],
  permissionModes: [{ id: "default", kind: "ask" }, { id: "acceptEdits", kind: "auto" }, { id: "bypass", kind: "full_access" }],
  defaultModel: "opus", interrupt: true, resume: true, questions: true, approvals: true, subagents: true, workflows: true, ...over,
});
const device = (id: string, over: Record<string, unknown> = {}) => ({
  id, name: id, kind: "desktop", platform: "darwin", icon: null, version: "0.60.3", clis: ["claude", "codex"],
  capabilities: { claude: capabilities(), codex: capabilities({ models: [], defaultModel: null }) },
  repoProjects: [PROJECT], repoFolders: {}, repoPaths: {}, clones: false, seenAt: new Date().toISOString(), offlineAt: null,
  owner: null, sharedProjectIds: [], ...over,
}) as unknown as CodeDevice;
const conversation = (over: Record<string, unknown> = {}) => ({
  id: "old", issueId: null, deviceId: "laptop", cli: "claude", accountId: null, status: "idle",
  heartbeatAt: null, updatedAt: new Date().toISOString(), ...over,
});
const launch = (over: Partial<CodeLaunch> = {}) => launchCodeAgent({
  userId: "user-1", project: { id: PROJECT, key: "MIN" }, issueId: null, task: "implement", instructions: "Fix the flaky test",
  computer: null, agent: null, another: false, locale: "fr", ...over,
}, { pollMs: 0 });
const onIssue = (over: Partial<CodeLaunch> = {}) => launch({ issueId: ISSUE, instructions: null, ...over });
const sent = () => h.command.mock.calls[0]![1];

beforeEach(() => {
  vi.resetAllMocks();
  h.metadata = {};
  h.devices.mockResolvedValue([device("laptop")]);
  h.sessions.mockResolvedValue([]);
  h.create.mockResolvedValue({ ok: true, row: { id: "session-1", user_id: "user-1" } });
  h.command.mockResolvedValue({ ok: true, command: { id: "command-1", status: "pending", reason: null } });
  h.read.mockResolvedValue({ id: "command-1", status: "done", reason: null });
  h.issue.mockReturnValue({ id: ISSUE, number: 42, title: "Login fails", status: "todo", plan: null, project_id: PROJECT });
  h.update.mockResolvedValue({ result: { ok: true }, statusKept: null });
});

describe("what the agent is asked", () => {
  it("sends the instructions alone on a project, as a free conversation", async () => {
    expect(await launch()).toEqual({
      ok: true, sessionId: "session-1", state: "started", agent: "Claude Code", model: "Claude Opus 5.6", computer: "laptop", issueStarted: false,
    });
    expect(h.create).toHaveBeenCalledWith("user-1", expect.objectContaining({
      projectId: PROJECT, origin: "free", issueId: null, title: "Fix the flaky test", turnKind: null, deviceId: "laptop",
    }));
    expect(sent()).toMatchObject({ kind: "start", text: "Fix the flaky test", branch: null, worktree: false, context: { projectId: PROJECT } });
    expect(h.title).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1", locale: "fr" }));
    expect(h.update).not.toHaveBeenCalled();
  });

  it("sends the Agent button's prompt on an issue, and starts the issue", async () => {
    expect(await onIssue()).toMatchObject({ ok: true, issueStarted: true });
    expect(readMinddyPrompt(sent().text)).toEqual({ kind: "issue", action: "implement", identifier: "MIN-42" });
    expect(sent()).toMatchObject({ branch: "min-42-login-fails", context: { issueId: ISSUE, issueIdentifier: "MIN-42" } });
    expect(h.create).toHaveBeenCalledWith("user-1", expect.objectContaining({ origin: "issue", issueId: ISSUE, title: "Login fails", turnKind: "work" }));
    expect(h.update).toHaveBeenCalledWith({ issueId: ISSUE, actorId: "user-1", input: { status: "in_progress" }, viaAssistant: true });
  });

  it("reviews a plan the issue already has, without starting the issue", async () => {
    h.issue.mockReturnValue({ id: ISSUE, number: 42, title: "Login fails", status: "todo", plan: "- [ ] Fix it", project_id: PROJECT });
    expect(await onIssue({ task: "plan" })).toMatchObject({ ok: true, issueStarted: false });
    expect(readMinddyPrompt(sent().text)).toMatchObject({ action: "review_plan" });
    expect(h.create).toHaveBeenCalledWith("user-1", expect.objectContaining({ turnKind: "review" }));
    expect(h.update).not.toHaveBeenCalled();
  });

  it("carries the user's own request on an issue in place of the task", async () => {
    await onIssue({ instructions: "Only write the failing test" });
    expect(readMinddyPrompt(sent().text)).toEqual({ kind: "issue_request", identifier: "MIN-42", request: "Only write the failing test" });
    expect(h.update).not.toHaveBeenCalled();
  });

  it("leaves the issue's status to a user who turned that off, and to one already further", async () => {
    h.metadata = { prompt_copy_auto_start: false };
    await onIssue();
    h.metadata = {};
    h.issue.mockReturnValue({ id: ISSUE, number: 42, title: "Login fails", status: "in_review", plan: null, project_id: PROJECT });
    await onIssue();
    expect(h.update).not.toHaveBeenCalled();
  });

  it("starts nothing with nothing to do, or on an issue of another project", async () => {
    expect(await launch({ instructions: "  " })).toMatchObject({ ok: false, code: "nothing_to_do" });
    h.issue.mockReturnValue(null);
    expect(await onIssue()).toMatchObject({ ok: false, code: "issue_not_found" });
    expect(h.create).not.toHaveBeenCalled();
  });

  it("does not put a second agent of the user's on an issue unless they want one", async () => {
    h.sessions.mockResolvedValue([conversation({ issueId: ISSUE, status: "running" })]);
    expect(await onIssue()).toMatchObject({ ok: false, code: "already_working", details: { conversation_id: "old" } });
    expect(h.create).not.toHaveBeenCalled();
    expect(await onIssue({ another: true })).toMatchObject({ ok: true });
  });
});

describe("the settings it runs with", () => {
  it("are the user's last choices", async () => {
    h.metadata = { code_agent_preferences: {
      cli: "claude", models: { claude: { model: "sonnet", effort: "high", fast: true } }, permission: "auto", worktree: true,
    } };
    expect(await launch()).toMatchObject({ ok: true, model: "Claude Sonnet 5.6" });
    const choices = { model: "sonnet", effort: "high", fastMode: true, permissionMode: "acceptEdits" };
    expect(h.create).toHaveBeenCalledWith("user-1", expect.objectContaining({ cli: "claude", ...choices }));
    expect(sent()).toMatchObject({ ...choices, worktree: true });
  });

  it("never give more permissions than the user chose: the agent's own mode applies without a choice", async () => {
    await launch();
    expect(sent().permissionMode).toBeNull();
  });

  it("take the agent the user named, by its id, its name or the name they gave it", async () => {
    h.devices.mockResolvedValue([device("laptop", {
      clis: ["claude", "codex", "acp"], accounts: { acp: [{ id: "aaaaaaaaaaaa", name: "Qwen" }, { id: "bbbbbbbbbbbb", name: "Goose" }] },
    })]);
    for (const [agent, cli, accountId] of [["codex", "codex", null], ["claude code", "claude", null], ["goose", "acp", "bbbbbbbbbbbb"]]) {
      expect(await launch({ agent })).toMatchObject({ ok: true });
      expect(h.create).toHaveBeenLastCalledWith("user-1", expect.objectContaining({ cli, accountId }));
    }
    expect(await launch({ agent: "kimi" })).toMatchObject({ ok: false, code: "agent_missing", details: { agents: ["Claude Code", "Codex", "Qwen", "Goose"] } });
  });

  it("keep the account last used with that agent on that computer", async () => {
    h.devices.mockResolvedValue([device("laptop", { accounts: { claude: [{ id: null, name: null }, { id: "cccccccccccc", name: "Work" }] } })]);
    h.sessions.mockResolvedValue([conversation({ accountId: "cccccccccccc" })]);
    await launch();
    expect(h.create).toHaveBeenCalledWith("user-1", expect.objectContaining({ accountId: "cccccccccccc" }));
  });

  it("ask for a model when the agent has no default", async () => {
    h.devices.mockResolvedValue([device("laptop", { clis: ["claude"], capabilities: { claude: capabilities({ defaultModel: null }) } })]);
    expect(await launch()).toMatchObject({ ok: false, code: "no_model" });
    expect(h.create).not.toHaveBeenCalled();
  });
});

describe("the computer", () => {
  it("is the only one that can run it", async () => {
    h.devices.mockResolvedValue([
      device("off", { offlineAt: new Date().toISOString() }), device("bare", { clis: [] }), device("elsewhere", { repoProjects: [] }),
      device("server", { repoProjects: [], clones: true }),
      device("other-team", { owner: { id: "user-2", name: "Léa", avatarSeed: null }, sharedProjectIds: ["another"] }),
    ]);
    expect(await launch()).toMatchObject({ ok: true, computer: "server" });
  });

  it("is the one of the user's latest conversation in the project, else one they choose", async () => {
    h.devices.mockResolvedValue([device("laptop"), device("server")]);
    expect(await launch()).toMatchObject({ ok: false, code: "several_computers", details: { computers: [{ computer_id: "laptop" }, { computer_id: "server" }] } });
    expect(await launch({ computer: "Server" })).toMatchObject({ ok: true, computer: "server" });
    h.sessions.mockResolvedValue([conversation({ deviceId: "gone" }), conversation({ deviceId: "server" })]);
    expect(await launch()).toMatchObject({ ok: true, computer: "server" });
  });

  it("is the user's own before one a teammate shares", async () => {
    const shared = device("shared", { name: null, kind: "runner", owner: { id: "user-2", name: "Léa", avatarSeed: null }, sharedProjectIds: [PROJECT] });
    h.devices.mockResolvedValue([shared, device("laptop")]);
    expect(await launch()).toMatchObject({ ok: true, computer: "laptop" });
    h.devices.mockResolvedValue([shared]);
    expect(await launch()).toMatchObject({ ok: true, computer: "Léa's computer" });
  });

  it("says what stands in the way", async () => {
    const cases: Array<[CodeDevice[], string]> = [
      [[], "no_computer"],
      [[device("laptop", { seenAt: "2026-01-01T00:00:00Z" })], "computer_offline"],
      [[device("laptop", { clis: [] })], "no_agent"],
      [[device("laptop", { repoProjects: [] })], "no_folder"],
    ];
    for (const [devices, code] of cases) {
      h.devices.mockResolvedValue(devices);
      expect(await launch()).toMatchObject({ ok: false, code });
    }
    h.devices.mockResolvedValue([device("laptop")]);
    expect(await launch({ computer: "iMac" })).toMatchObject({ ok: false, code: "unknown_computer" });
    expect(h.create).not.toHaveBeenCalled();
  });
});

describe("the computer's answer", () => {
  it("removes the empty conversation when the agent did not start, and leaves the issue alone", async () => {
    h.read.mockResolvedValueOnce({ id: "command-1", status: "taken", reason: null })
      .mockResolvedValueOnce({ id: "command-1", status: "failed", reason: "no_repo" });
    expect(await onIssue()).toMatchObject({ ok: false, code: "no_folder" });
    expect(h.archive).toHaveBeenCalledWith({ id: "session-1", user_id: "user-1" });
    expect(h.update).not.toHaveBeenCalled();
    expect(h.title).not.toHaveBeenCalled();
  });

  it("removes it too when the computer left, or the command could not be stored", async () => {
    h.command.mockResolvedValueOnce({ ok: false, status: 409, reason: "device_offline" });
    expect(await launch()).toMatchObject({ ok: false, code: "computer_offline" });
    h.command.mockRejectedValueOnce(new Error("database"));
    await expect(launch()).rejects.toThrow("database");
    expect(h.archive).toHaveBeenCalledTimes(2);
  });

  it("does not wait for a clone to end", async () => {
    h.read.mockResolvedValue({ id: "command-1", status: "taken", reason: null, cloning: true });
    expect(await launch()).toMatchObject({ ok: true, state: "cloning" });
  });

  it("keeps an agent that may run when its state cannot be read for a while", async () => {
    h.read.mockRejectedValueOnce(new Error("database"));
    expect(await launch()).toMatchObject({ ok: true, state: "started" });
    expect(h.archive).not.toHaveBeenCalled();
  });

  it("counts an agent still starting after the wait as started", async () => {
    vi.useFakeTimers();
    try {
      h.devices.mockResolvedValue([device("laptop")]);
      h.read.mockResolvedValue({ id: "command-1", status: "taken", reason: null });
      const result = launch();
      await vi.advanceTimersByTimeAsync(70_000);
      expect(await result).toMatchObject({ ok: true, state: "starting" });
      expect(h.archive).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
