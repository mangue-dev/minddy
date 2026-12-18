import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { CodeSession } from "./sessions";

const api = vi.hoisted(() => ({
  create: vi.fn(),
  remove: vi.fn(async () => {}),
}));
vi.mock("@/lib/code-sessions-api", () => ({ createCodeSessionApi: api.create, deleteCodeSessionApi: api.remove }));
vi.mock("./cli-preference", () => ({ writeCodeCliPreference: vi.fn(), writeCodeModelPreference: vi.fn() }));

const { startCodeSession } = await import("./start-session");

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
});
