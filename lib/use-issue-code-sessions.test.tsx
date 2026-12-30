// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeSession } from "./code-agent/sessions";
import { useIssueCodeSessions, type IssueCodeSessionsState } from "./use-issue-code-sessions";

const h = vi.hoisted(() => ({
  list: vi.fn(),
  openAssistant: vi.fn(),
}));

vi.mock("./code-sessions-api", () => ({
  fetchIssueCodeSessions: h.list, codeSessionQueryKey: (id: string) => ["code-session", id],
}));
vi.mock("./assistant-panel-context", () => ({ useOptionalAssistantPanelActions: () => ({ open: h.openAssistant }) }));

const session = (change: Partial<CodeSession> = {}): CodeSession => ({
  id: "8b1e04aa-0000-4000-8000-000000000001", projectId: "p1", withoutFolder: false, sideChatOf: null, routineId: null, issueId: "i1", issueRef: "WEB-1", pullRequestId: null, pullRequestRef: null, pullRequestState: null, pullRequests: [], pinnedAt: null, unread: false, origin: "issue",
  cli: "claude", cliVersion: null, nativeSessionId: null, deviceId: "d1", deviceUserId: "u1", title: null, branch: null, model: null,
  effort: null, fastMode: false, permissionMode: null, accountId: null, turnKind: null, status: "idle", heartbeatAt: null, createdAt: "2026-12-17T10:00:00Z",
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
  h.list.mockResolvedValue([]);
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
  it("always shows the tab to whoever writes in the project (MIN-1355)", async () => {
    await mount();
    expect(current).toMatchObject({ visible: true, canWrite: true });
  });

  it("shows it to a project reader once there is a conversation to read", async () => {
    await mount({ canWrite: false });
    expect(current).toMatchObject({ visible: false, canWrite: false });
    h.list.mockResolvedValue([session()]);
    await act(() => client.invalidateQueries());
    await mount({ canWrite: false });
    expect(current).toMatchObject({ visible: true, canWrite: false });
  });

  it("has no tab for a viewer who may not read conversations", async () => {
    await mount({ issueId: null });
    expect(current).toMatchObject({ visible: false, canWrite: false });
  });

  it("opens the conversation a link names by its short code in the assistant, once", async () => {
    h.list.mockResolvedValue([session()]);
    await mount({ requested: "8b1e04aa" });
    expect(h.openAssistant).toHaveBeenCalledWith({ codeSessionId: session().id });
    await mount({ requested: "8b1e04aa" });
    expect(h.openAssistant).toHaveBeenCalledOnce();
  });
});
