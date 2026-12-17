// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeSession } from "./code-agent/sessions";
import { useIssueCodeSessions, type IssueCodeSessionsState } from "./use-issue-code-sessions";

const h = vi.hoisted(() => ({
  bridge: null as null | Record<string, ReturnType<typeof vi.fn>>,
  list: vi.fn(),
  start: vi.fn(),
  openAssistant: vi.fn(),
  machine: false,
}));

vi.mock("./code-sessions-api", () => ({
  fetchIssueCodeSessions: h.list, codeSessionQueryKey: (id: string) => ["code-session", id],
}));
vi.mock("./code-agent/start-session", () => ({ startCodeSession: h.start }));
vi.mock("./auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("./code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("./code-agent/use-code-machines", () => ({
  useCodeMachines: ({ enabled }: { enabled?: boolean }) => ({ devices: [], available: Boolean(enabled) && h.machine,
    loaded: true, online: () => null }),
}));
vi.mock("./assistant-panel-context", () => ({ useOptionalAssistantPanelActions: () => ({ open: h.openAssistant }) }));

const session = (change: Partial<CodeSession> = {}): CodeSession => ({
  id: "8b1e04aa-0000-4000-8000-000000000001", projectId: "p1", issueId: "i1", pullRequestId: null, pullRequestRef: null, origin: "issue",
  cli: "claude", cliVersion: null, nativeSessionId: null, deviceId: "d1", title: null, branch: null, model: null,
  effort: null, permissionMode: null, status: "idle", heartbeatAt: null, createdAt: "2026-12-17T10:00:00Z",
  updatedAt: new Date().toISOString(), owner: { id: "me", name: "Camille", avatarSeed: null }, ...change,
});
const onStarted = vi.fn();
const target = { issueId: "i1", projectId: "p1", branch: "min-42-slug", prompt: "Implement MIN-42.", onStarted };

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let client: QueryClient;
let current: IssueCodeSessionsState;

type Props = Parameters<typeof useIssueCodeSessions>[0];
function Probe(props: Props) {
  current = useIssueCodeSessions(props);
  return null;
}
async function mount(props: Partial<Props> = {}) {
  await act(async () => root.render(
    <QueryClientProvider client={client}><Probe issueId="i1" open canWrite {...props} /></QueryClientProvider>,
  ));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}
const build = () => act(() => current.build(target));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.machine = false;
  h.list.mockResolvedValue([]);
  h.start.mockResolvedValue({ ok: true, sessionId: "new", session: session({ id: "new" }) });
  h.bridge = {
    clis: vi.fn(async () => [{ cli: "claude", installed: true, version: "2.1", signedIn: true }]),
    repo: vi.fn(async () => ({ folderName: "repo" })),
    capabilities: vi.fn(async () => null),
  };
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("useIssueCodeSessions", () => {
  it("shows the tab on the web only to read existing conversations", async () => {
    h.bridge = null;
    await mount();
    expect(current).toMatchObject({ visible: false, canStart: false });
    h.list.mockResolvedValue([session()]);
    await act(() => client.invalidateQueries());
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: false });
  });

  it("shows the tab on the web while a computer of the account can run an agent, to say where to start", async () => {
    h.bridge = null;
    h.machine = true;
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: false, machineAvailable: true });
    await mount({ canWrite: false });
    expect(current).toMatchObject({ visible: false, machineAvailable: false });
  });

  it("offers nothing to start to a project reader", async () => {
    await mount({ canWrite: false });
    expect(current).toMatchObject({ visible: false, canStart: false });
  });

  it("builds in one go, then opens the conversation in the assistant", async () => {
    await mount();
    await build();
    expect(h.start).toHaveBeenCalledWith(h.bridge, {
      projectId: "p1", origin: "issue", issueId: "i1", branch: "min-42-slug", cli: "claude", cliVersion: "2.1",
      model: null, effort: null, permissionMode: null, message: "Implement MIN-42.",
    });
    expect(onStarted).toHaveBeenCalledTimes(1);
    // The tab goes back to its list; the assistant opens the chat on the prompt, and on the session it already knows.
    expect(current.view).toEqual({ kind: "list" });
    expect(h.openAssistant).toHaveBeenCalledWith({
      codeSessionId: "new", codePending: expect.objectContaining({ text: "Implement MIN-42." }),
    });
    expect(client.getQueryData(["code-session", "new"])).toMatchObject({ session: { id: "new" }, events: [] });
  });

  it("hands the prompt to the composer when this computer is not ready, or the start failed", async () => {
    await mount();
    h.bridge!.repo.mockResolvedValue(null);
    await build();
    expect(h.start).not.toHaveBeenCalled();
    expect(current.view).toEqual({ kind: "new", build: true, message: "Implement MIN-42." });

    h.bridge!.repo.mockResolvedValue({ folderName: "repo" });
    h.start.mockResolvedValue({ ok: false, reason: "worktree_failed", message: "fatal: locked" });
    await build();
    expect(current.view).toMatchObject({ kind: "new", problem: { reason: "worktree_failed", message: "fatal: locked" } });
    expect(onStarted).not.toHaveBeenCalled();
  });

  it("shows this account's agent already at work instead of starting a second one", async () => {
    const other = session({ id: "other", status: "running", owner: { id: "noor", name: "Noor", avatarSeed: null } });
    const mine = session({ id: "mine", status: "running" });
    h.list.mockResolvedValue([other, mine]);
    await mount();
    await build();
    expect(h.start).not.toHaveBeenCalled();
    expect(h.openAssistant).toHaveBeenCalledWith({ codeSessionId: "mine" });

    h.list.mockResolvedValue([other, { ...mine, status: "idle" }]);
    await build();
    expect(h.start).toHaveBeenCalledTimes(1);
  });

  it("leaves another issue's tab alone when a build ends after the panel moved on", async () => {
    let finish = (_result: unknown) => {};
    h.start.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await mount();
    let building: Promise<void> = Promise.resolve();
    await act(async () => { building = current.build(target); });
    expect(current.view.kind).toBe("starting");
    await mount({ issueId: "i2" });
    expect(current.view.kind).toBe("list");
    await act(async () => { finish({ ok: true, sessionId: "new", session: session({ id: "new" }) }); await building; });
    expect(current.view.kind).toBe("list");
    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it("opens the conversation a link names by its short code in the assistant, once", async () => {
    h.list.mockResolvedValue([session()]);
    await mount({ requested: "8b1e04aa" });
    expect(h.openAssistant).toHaveBeenCalledWith({ codeSessionId: session().id });
    await mount({ requested: "8b1e04aa" });
    expect(h.openAssistant).toHaveBeenCalledOnce();
    expect(current.view.kind).toBe("list");
  });
});
