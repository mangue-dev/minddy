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
  openAssistant: vi.fn(),
  machine: false,
}));

vi.mock("./code-sessions-api", () => ({
  fetchIssueCodeSessions: h.list, codeSessionQueryKey: (id: string) => ["code-session", id],
}));
vi.mock("./code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("./code-agent/use-code-machines", () => ({
  useCodeMachines: ({ enabled }: { enabled?: boolean }) => ({ devices: [], available: Boolean(enabled) && h.machine,
    loaded: true, online: () => null }),
}));
vi.mock("./assistant-panel-context", () => ({ useOptionalAssistantPanelActions: () => ({ open: h.openAssistant }) }));

const session = (change: Partial<CodeSession> = {}): CodeSession => ({
  id: "8b1e04aa-0000-4000-8000-000000000001", projectId: "p1", withoutFolder: false, sideChatOf: null, routineId: null, issueId: "i1", issueRef: "WEB-1", pullRequestId: null, pullRequestRef: null, pullRequestState: null, pullRequests: [], pinnedAt: null, unread: false, origin: "issue",
  cli: "claude", cliVersion: null, nativeSessionId: null, deviceId: "d1", deviceUserId: "u1", title: null, branch: null, model: null,
  effort: null, fastMode: false, permissionMode: null, turnKind: null, status: "idle", heartbeatAt: null, createdAt: "2026-12-17T10:00:00Z",
  updatedAt: new Date().toISOString(), owner: { id: "me", name: "Camille", avatarSeed: null }, ...change,
});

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

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.machine = false;
  h.list.mockResolvedValue([]);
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

  it("starts from the web while a computer of the account can run an agent (MIN-1212)", async () => {
    h.bridge = null;
    h.machine = true;
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: true });
    await mount({ canWrite: false });
    expect(current).toMatchObject({ visible: false, canStart: false });
  });

  it("offers nothing to start to a project reader", async () => {
    await mount({ canWrite: false });
    expect(current).toMatchObject({ visible: false, canStart: false });
  });

  it("opens the conversation a link names by its short code in the assistant, once", async () => {
    h.list.mockResolvedValue([session()]);
    await mount({ requested: "8b1e04aa" });
    expect(h.openAssistant).toHaveBeenCalledWith({ codeSessionId: session().id });
    await mount({ requested: "8b1e04aa" });
    expect(h.openAssistant).toHaveBeenCalledOnce();
  });
});
