// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { freeCodeDraft, issueCodeDraft, pullRequestCodeDraft } from "./code-agent/code-draft";
import type { CodeSession } from "./code-agent/sessions";
import type { CodePullRequestTarget } from "./code-agent/pull-request-target";
import { useMyCodeSessions, type MyCodeSessionsState } from "./use-my-code-sessions";

const h = vi.hoisted(() => ({
  bridge: null as null | object, list: vi.fn(), issueList: vi.fn(), start: vi.fn(), projects: [] as object[],
  hidden: new Set<string>(), loading: false,
}));
vi.mock("./code-sessions-api", () => ({
  fetchMyCodeSessions: h.list, fetchIssueCodeSessions: h.issueList, codeSessionQueryKey: (id: string) => ["code-session", id],
  fetchCodeActivity: async () => [],
}));
vi.mock("./code-agent/start-session", () => ({ startCodeSession: h.start }));
vi.mock("./auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("./code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("./desktop/bridge", () => ({ getDesktopBridge: () => (h.bridge ? { code: h.bridge } : null) }));
vi.mock("./projects-context", () => ({
  useProjects: () => ({ projects: h.projects, loading: h.loading }), useOptionalProjects: () => ({ projects: h.projects }),
}));
vi.mock("./use-hidden-projects", () => ({ useHiddenProjects: () => ({ hiddenProjectIds: h.hidden }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/agents" }));
vi.mock("./use-project-capabilities", () => ({
  capabilitiesForProject: (project: { role: string }) => ({ canWrite: project.role === "owner" }),
}));

let root: Root;
let current: MyCodeSessionsState;
let resumeWorking = false;
function Probe() {
  current = useMyCodeSessions({ open: true, resumeWorking });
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
  h.hidden = new Set();
  h.loading = false;
  resumeWorking = false;
  h.list.mockReset().mockResolvedValue([]);
  h.issueList.mockReset().mockResolvedValue([]);
  h.start.mockReset().mockResolvedValue({ ok: true, sessionId: "new", session: { id: "new" } });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("useMyCodeSessions", () => {
  it("reads the list again while a conversation works, whose heartbeat is not broadcast", async () => {
    vi.useFakeTimers();
    try {
      h.list.mockResolvedValue([{ id: "s1", status: "running" }]);
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => root.render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>));
      await act(() => vi.advanceTimersByTimeAsync(10));
      expect(h.list).toHaveBeenCalledTimes(1);
      h.list.mockResolvedValue([{ id: "s1", status: "idle" }]);
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      expect(h.list).toHaveBeenCalledTimes(2);
      await act(() => vi.advanceTimersByTimeAsync(180_000));
      expect(h.list).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens on the composer with no computer online, for a project to write to (MIN-1214)", async () => {
    await mount();
    expect(current).toMatchObject({ visible: true, listed: true, canStart: true, view: { kind: "new" } });
    expect(current.projects.map((project) => project.id)).toEqual(["p1"]);
  });

  it("does not offer a hidden project, but keeps it for a conversation prepared on it", async () => {
    h.projects = [{ id: "p1", role: "owner" }, { id: "p3", role: "owner" }];
    h.hidden = new Set(["p3"]);
    await mount();
    expect(current.projects.map((project) => project.id)).toEqual(["p1"]);
    expect(current.writableProjects.map((project) => project.id)).toEqual(["p1", "p3"]);
  });

  it("offers the hidden projects when there is nothing else to code in", async () => {
    h.hidden = new Set(["p1"]);
    await mount();
    expect(current.canStart).toBe(true);
    expect(current.projects.map((project) => project.id)).toEqual(["p1"]);
  });

  it("keeps the composer with conversations to read, so it can say no computer is online", async () => {
    h.list.mockResolvedValue([{ id: "s1" }, { id: "s0" }]);
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: true, view: { kind: "new" } });
  });

  it("opens the side chats beside the conversation on screen, or beside the one a link leads to (MIN-1279)", async () => {
    await mount();
    await act(async () => current.setView({ kind: "chat", sessionId: "main", focus: true }));
    await act(async () => current.openSideChats("main"));
    expect(current.view).toEqual({ kind: "chat", sessionId: "main", focus: true, sideChats: { sessionId: null } });
    await act(async () => current.openSideChats("other", "side"));
    expect(current.view).toEqual({ kind: "chat", sessionId: "other", sideChats: { sessionId: "side" } });
    await act(async () => current.closeSideChats());
    expect(current.view).toEqual({ kind: "chat", sessionId: "other" });
  });

  it("follows a start only where the person still is, and leaves a conversation that could not start (MIN-1344)", async () => {
    await mount();
    const composer = current.view;
    const session = { id: "new" } as CodeSession;
    const pending = { text: "Fix it", at: "2026-12-26T10:00:00.000Z" };
    await act(async () => current.setView({ kind: "chat", sessionId: "other" }));
    await act(async () => current.started(session, pending));
    expect(current.view).toMatchObject({ kind: "chat", sessionId: "other" });
    let left: boolean | undefined;
    await act(async () => { left = current.startFailed("new", composer); });
    expect(left).toBe(false);
    expect(current.view).toMatchObject({ sessionId: "other" });

    await act(async () => current.setView({ kind: "chat", sessionId: "new" }));
    await act(async () => { left = current.startFailed("new", composer); });
    expect(left).toBe(true);
    expect(current.view).toEqual({ kind: "new" });
    await act(async () => current.started(session, pending));
    expect(current.view).toEqual({ kind: "chat", sessionId: "new", pending });
  });

  it("shows the latest of two launches, whichever starts first", async () => {
    await mount();
    const launch = (issueId: string) => act(() => current.openDraft(
      issueCodeDraft({ issueId, projectId: "p1", branch: issueId, identifier: issueId, title: issueId }, `Implement ${issueId}.`)));
    const seedOf = () => (current.view.kind === "new" ? current.view.draft?.seed : undefined);
    const pending = { text: "Fix it", at: "2026-12-26T10:00:00.000Z" };
    await launch("i1");
    const first = seedOf();
    await launch("i2");
    const second = seedOf();
    await act(async () => current.started({ id: "one" } as CodeSession, pending, first));
    expect(current.view).toMatchObject({ kind: "new", draft: { seed: second } });
    await act(async () => current.started({ id: "two" } as CodeSession, pending, second));
    expect(current.view).toMatchObject({ kind: "chat", sessionId: "two" });
  });

  it("opens on the conversation at work when asked to, and never takes over later", async () => {
    resumeWorking = true;
    h.list.mockResolvedValue([{ id: "s1", status: "running", owner: { id: "me" }, updatedAt: new Date().toISOString(), heartbeatAt: new Date().toISOString() }]);
    await mount();
    expect(current.view).toEqual({ kind: "chat", sessionId: "s1" });
    await act(async () => current.setView({ kind: "new" }));
    expect(current.view).toEqual({ kind: "new" });
  });

  it("lets someone without a project to write in start one without any (MIN-1308)", async () => {
    h.projects = [{ id: "p2", role: "reader" }];
    h.list.mockResolvedValue([{ id: "s1" }]);
    await mount();
    expect(current).toMatchObject({ visible: true, listed: true, canStart: true, view: { kind: "new" }, projects: [] });
  });

  it("waits for the projects before it opens a composer", async () => {
    h.projects = [];
    h.loading = true;
    await mount();
    expect(current.canStart).toBe(false);
    h.loading = false;
    await mount();
    expect(current.canStart).toBe(true);
  });
});

describe("a conversation Build prepares (MIN-1206)", () => {
  const target = (change: Partial<CodePullRequestTarget> = {}): CodePullRequestTarget => ({
    id: "pr1", projectId: "p1", reference: "#12", number: 12, url: "https://forge.example/pull/12", branch: "feature/x",
    fromFork: false, issue: null, ...change,
  });
  // On the pull request without leading with it (MIN-1307).
  const working = ({ id = "busy", on = ["pr3", "pr1"] }: { id?: string; on?: string[] }) => ({
    id, pullRequestId: on[0], pullRequests: on.map((pullRequest) => ({ id: pullRequest })),
    status: "running", updatedAt: new Date().toISOString(), heartbeatAt: null, owner: { id: "me" },
  });
  const run = (draft: Parameters<MyCodeSessionsState["openDraft"]>[0]) => act(() => current.openDraft(draft));

  it("prepares the composer with its message and sends nothing", async () => {
    h.bridge = {};
    await mount();
    await run(pullRequestCodeDraft(target({ issue: { id: "i1", identifier: "MIN-42", title: "Dark theme" } }), "Fix the checks."));
    expect(h.issueList).toHaveBeenCalledWith("i1");
    expect(h.start).not.toHaveBeenCalled();
    expect(current.view).toMatchObject({
      kind: "new",
      draft: { draft: { key: "pr:pr1", pullRequestId: "pr1", issueId: "i1", branch: "feature/x", message: "Fix the checks." } },
    });
  });

  it("prepares it on the web too (MIN-1212)", async () => {
    await mount();
    await run(issueCodeDraft({ issueId: "i1", projectId: "p1", branch: "min-42", identifier: "MIN-42", title: "Dark theme" }, "Implement MIN-42."));
    expect(current.view).toMatchObject({ kind: "new", draft: { draft: { issueId: "i1", message: "Implement MIN-42." } } });
  });

  it("shows this account's agent already at work on it, the message in its composer", async () => {
    h.bridge = {};
    h.list.mockResolvedValue([working({ id: "elsewhere", on: ["pr2"] }), working({})]);
    await mount();
    await run(pullRequestCodeDraft(target(), "Fix the checks."));
    expect(current.view).toMatchObject({ kind: "chat", sessionId: "busy", draft: { message: "Fix the checks." } });
    h.list.mockResolvedValue([working({ id: "elsewhere", on: ["pr2"] })]);
    await run(pullRequestCodeDraft(target(), ""));
    expect(current.view).toMatchObject({ kind: "new", draft: { draft: { pullRequestId: "pr1" } } });
  });

  it("opens a free conversation in the draft's project without looking for one at work", async () => {
    h.bridge = {};
    await mount();
    const looked = h.list.mock.calls.length;
    await run(freeCodeDraft("p1", "Set up the feedback board."));
    expect(current).toMatchObject({ newProjectId: "p1", view: { kind: "new", draft: { draft: { origin: "free" } } } });
    expect(h.list).toHaveBeenCalledTimes(looked);
  });

  it("follows the launch dialog's choice of no project, and of no folder, over what the composer kept (MIN-1331)", async () => {
    await mount();
    current.composerMemory.withoutFolder.set("new:free", "p1");
    await run({ ...freeCodeDraft(null, "Compare two libraries."), withoutFolder: true });
    expect(current).toMatchObject({ newProjectId: null, view: { kind: "new", draft: { draft: { projectId: null, withoutFolder: true } } } });
    expect(current.composerMemory.withoutFolder.has("new:free")).toBe(false);
  });

  it("prepares a fork's pull request like any other: the composer knows whether it can start (MIN-1233)", async () => {
    h.bridge = {};
    await mount();
    await run({ ...pullRequestCodeDraft(target({ fromFork: true }), "Fix the checks."), autoSend: true });
    expect(current.view).toMatchObject({ kind: "new", draft: { autoSend: true, draft: { fromFork: true } } });
  });

  it("says a message is about to leave while it looks for an agent at work, and nothing of one to review (MIN-1405)", async () => {
    let answer = (_sessions: unknown) => {};
    h.list.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    await mount();
    let opened: Promise<void> = Promise.resolve();
    await act(async () => { opened = current.openDraft(pullRequestCodeDraft(target(), "Fix the checks.")); });
    expect(current.view).toMatchObject({ kind: "new", draft: { autoSend: "checking" } });
    await act(async () => { answer([]); await opened; });
    expect(current.view).toMatchObject({ kind: "new", draft: { autoSend: true } });
    await run({ ...freeCodeDraft("p1", "Set up the feedback board."), autoSend: false });
    expect(current.view.kind === "new" && current.view.draft?.autoSend).toBeUndefined();
  });

  it("leaves alone the conversation opened while it looked for one at work", async () => {
    h.bridge = {};
    let answer = (_sessions: unknown) => {};
    h.list.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    await mount();
    let first: Promise<void> = Promise.resolve();
    await act(async () => { first = current.openDraft(pullRequestCodeDraft(target(), "")); });
    await act(async () => current.setView({ kind: "chat", sessionId: "other" }));
    await act(async () => { answer([working({})]); await first; });
    expect(current.view).toEqual({ kind: "chat", sessionId: "other" });
  });
});
