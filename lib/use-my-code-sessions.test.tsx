// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodePullRequestTarget } from "./code-agent/pull-request-target";
import { useMyCodeSessions, type MyCodeSessionsState } from "./use-my-code-sessions";

const h = vi.hoisted(() => ({
  bridge: null as null | object, list: vi.fn(), issueList: vi.fn(), start: vi.fn(), projects: [] as object[],
}));
vi.mock("./code-sessions-api", () => ({ fetchMyCodeSessions: h.list, fetchIssueCodeSessions: h.issueList }));
vi.mock("./code-agent/start-session", () => ({ startCodeSession: h.start }));
vi.mock("./auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("./code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("./desktop/bridge", () => ({ getDesktopBridge: () => (h.bridge ? { code: h.bridge } : null) }));
vi.mock("./projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("./use-project-capabilities", () => ({
  capabilitiesForProject: (project: { role: string }) => ({ canWrite: project.role === "owner" }),
}));

let root: Root;
let current: MyCodeSessionsState;
function Probe() {
  current = useMyCodeSessions({ open: true });
  return null;
}
async function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => root.render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.bridge = null;
  h.projects = [{ id: "p1", role: "owner" }, { id: "p2", role: "reader" }];
  h.list.mockReset().mockResolvedValue([]);
  h.issueList.mockReset().mockResolvedValue([]);
  h.start.mockReset().mockResolvedValue({ ok: true, sessionId: "new" });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("useMyCodeSessions", () => {
  it("shows on the web only with a conversation to read, listed or linked", async () => {
    await mount();
    expect(current).toMatchObject({ visible: false, canStart: false, view: { kind: "list" } });
    await act(async () => current.setView({ kind: "chat", sessionId: "8b1e04aa" }));
    expect(current).toMatchObject({ visible: true, listed: false });
  });

  it("lists existing conversations on the web", async () => {
    h.list.mockResolvedValue([{ id: "s1" }]);
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: false, view: { kind: "list" } });
  });

  it("opens on the composer in the desktop app when nothing is listed", async () => {
    h.bridge = {};
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: true, view: { kind: "new" } });
    expect(current.projects.map((project) => project.id)).toEqual(["p1"]);
  });

  it("starts nothing for someone who only reads their projects", async () => {
    h.bridge = {};
    h.projects = [{ id: "p2", role: "reader" }];
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: false, view: { kind: "list" } });
  });
});

describe("starting on a pull request", () => {
  const ready = () => ({
    clis: vi.fn(async () => [{ cli: "codex", installed: true, version: "1.0", signedIn: true }]),
    repo: vi.fn(async (): Promise<{ folderName: string } | null> => ({ folderName: "repo" })),
  });
  const target = (change: Partial<CodePullRequestTarget> = {}): CodePullRequestTarget => ({
    id: "pr1", projectId: "p1", reference: "#12", url: "https://forge.example/pull/12", branch: "feature/x",
    fromFork: false, issue: null, ...change,
  });
  const working = (change: { id?: string; pullRequestId?: string }) => ({
    id: "busy", pullRequestId: "pr1", status: "running", updatedAt: new Date().toISOString(), heartbeatAt: null,
    owner: { id: "me" }, ...change,
  });
  const run = (pullRequest: CodePullRequestTarget) => act(() => current.startOnPullRequest(pullRequest));

  it("starts on the head branch, linked to its issue, and shows the conversation", async () => {
    h.bridge = ready();
    await mount();
    await run(target({ issue: { id: "i1", identifier: "MIN-42" } }));
    expect(h.issueList).toHaveBeenCalledWith("i1");
    expect(h.start).toHaveBeenCalledWith(h.bridge, expect.objectContaining({
      projectId: "p1", origin: "pull_request", pullRequestId: "pr1", issueId: "i1", branch: "feature/x",
      fromFork: false, cli: "codex", message: expect.stringContaining('with issue "MIN-42"'),
    }));
    expect(current.view).toEqual({ kind: "chat", sessionId: "new" });
  });

  it("shows this account's agent already at work on it, not one on another pull request", async () => {
    h.bridge = ready();
    h.list.mockResolvedValue([working({ id: "elsewhere", pullRequestId: "pr2" }), working({})]);
    await mount();
    await run(target());
    expect(h.start).not.toHaveBeenCalled();
    expect(current.view).toEqual({ kind: "chat", sessionId: "busy" });
    h.list.mockResolvedValue([working({ id: "elsewhere", pullRequestId: "pr2" })]);
    await run(target());
    expect(h.start).toHaveBeenCalledTimes(1);
  });

  it("hands the message to the composer when the start cannot finish alone", async () => {
    const bridge = ready();
    h.bridge = bridge;
    bridge.repo.mockResolvedValue(null);
    await mount();
    await run(target());
    expect(current.view).toMatchObject({ kind: "new", pullRequest: { target: { id: "pr1" }, message: expect.stringContaining("#12") } });
    await run(target({ fromFork: true }));
    expect(current.view).toMatchObject({ kind: "new", pullRequest: { problem: { reason: "fork" } } });
    expect(h.start).not.toHaveBeenCalled();
  });

  it("starts once for two clicks, and leaves alone the conversation opened meanwhile", async () => {
    h.bridge = ready();
    let finish = (_result: unknown) => {};
    h.start.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await mount();
    let first: Promise<void> = Promise.resolve();
    await act(async () => { first = current.startOnPullRequest(target()); void current.startOnPullRequest(target()); });
    expect(current.view).toEqual({ kind: "starting", pullRequestId: "pr1" });
    await act(async () => current.setView({ kind: "chat", sessionId: "other" }));
    await act(async () => { finish({ ok: true, sessionId: "new" }); await first; });
    expect(h.start).toHaveBeenCalledTimes(1);
    expect(current.view).toEqual({ kind: "chat", sessionId: "other" });
  });
});
