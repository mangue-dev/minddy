// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { usePalettePickerStore } from "@/lib/palette-picker";
import type { IssueCodeSessionsState } from "@/lib/use-issue-code-sessions";
import messages from "@/messages/en.json";
import { useCodeSessionActions } from "./code-session-actions";
import IssueCodeSessions from "./issue-code-sessions";

const h = vi.hoisted(() => ({ mine: [] as object[], setIssue: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("sonner", () => ({ toast: h.toast }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/assistant-panel-context", () => ({ useOptionalAssistantPanelActions: () => null }));
vi.mock("@/lib/issue-panel-context", () => ({ useIssuePanelActions: () => ({ openIssue: vi.fn() }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: [{ id: "p1", key: "WEB" }] }) }));
vi.mock("@/lib/global-board-api", () => ({ globalBoardQueryFn: async () => ({ issues: [
  { id: "i1", number: 1, title: "Fix the login page", status: "todo", project_id: "p1" },
  { id: "i9", number: 9, title: "Another project's", status: "todo", project_id: "p2" },
] }) }));
vi.mock("@/lib/code-sessions-api", () => ({
  codeSessionQueryKey: (id: string) => ["code-session", id],
  fetchMyCodeSessions: async () => h.mine,
  fetchCodeActivity: async () => [],
  fetchSideChats: async () => [],
  setCodeSessionIssueApi: h.setIssue,
  updateCodeSessionApi: vi.fn(),
  deleteCodeSessionApi: vi.fn(),
}));
vi.mock("./code-new-session", () => ({
  CodeNewSession: ({ children }: { children: (folderMissing: boolean) => React.ReactNode }) => <div data-composer>{children(false)}</div>,
}));
vi.mock("./code-session-row", () => ({ CodeSessionRow: ({ session }: { session: CodeSession }) => <span>{session.title}</span> }));

const session = (change: Partial<CodeSession> = {}) => ({
  id: "s1", projectId: "p1", sideChatOf: null, routineId: null, issueId: null, issueRef: null, pullRequests: [], pinnedAt: null,
  cli: "claude", title: "Login loop", status: "idle", heartbeatAt: null, updatedAt: "2026-12-20T10:00:00Z",
  owner: { id: "me", name: "Camille", avatarSeed: null }, ...change,
}) as unknown as CodeSession;
const linked = { issueId: "i1", issueRef: "WEB-1" };

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let actions: ReturnType<typeof useCodeSessionActions>["actionsFor"];

function Actions() {
  const { actionsFor, dialogs } = useCodeSessionActions({ onDeleted: vi.fn() });
  actions = actionsFor;
  return dialogs;
}
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));
async function render(node: React.ReactNode) {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={messages}><TooltipProvider>{node}</TooltipProvider></NextIntlClientProvider>
    </QueryClientProvider>,
  ));
  await settle();
}
const tab = (sessions: CodeSession[], canWrite = true) => render(
  <IssueCodeSessions
    state={{ sessions, canWrite, openSession: vi.fn() } as unknown as IssueCodeSessionsState}
    projectId="p1" issueId="i1" identifier="WEB-1" title="Fix the login page" branch="web-1"
  />,
);
const button = (name: string) => [...document.querySelectorAll("button")]
  .find((candidate) => candidate.getAttribute("aria-label") === name || candidate.textContent === name);
async function click(name: string) {
  await act(async () => button(name)!.click());
  await settle();
}
const linkActions = (of: CodeSession) => actions(of).map((action) => action.id).filter((id) => id.endsWith("link-issue"));
async function pick(index: number) {
  const request = usePalettePickerStore.getState().request!;
  await act(async () => {
    void request.items[index].execute?.();
    request.onClose?.();
  });
  await settle();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.mine = [];
  h.setIssue.mockImplementation(async (id: string, issueId: string, link: boolean) =>
    session({ id, issueId: link ? issueId : null, issueRef: link ? "WEB-1" : null }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("offers one of linking and unlinking, to the conversation's owner alone", async () => {
  await render(<Actions />);
  expect(linkActions(session())).toEqual(["code-session-link-issue"]);
  expect(linkActions(session(linked))).toEqual(["code-session-unlink-issue"]);
  const other = { owner: { id: "them", name: "Alex", avatarSeed: null } };
  expect(linkActions(session(other))).toEqual([]);
  expect(linkActions(session({ ...linked, ...other }))).toEqual([]);
  expect(linkActions(session({ projectId: null }))).toEqual([]);
  expect(linkActions(session({ routineId: "r1" }))).toEqual([]);
  expect(linkActions(session({ ...linked, sideChatOf: { sessionId: "s0", nativeSessionId: null, deleted: false } }))).toEqual([]);
});

it("links from the menu to an issue of the conversation's project, once confirmed", async () => {
  await render(<Actions />);
  await act(async () => actions(session()).find((action) => action.id === "code-session-link-issue")!.onSelect!());
  await settle();
  expect(usePalettePickerStore.getState().request!.items).toHaveLength(1);
  await pick(0);
  expect(h.setIssue).not.toHaveBeenCalled();
  await click(messages.AgentsPage.linkIssueConfirm);
  expect(h.setIssue).toHaveBeenCalledWith("s1", "i1", true);
  expect(h.toast.success).toHaveBeenCalledOnce();
});

it("unlinks the viewer's own conversation from the Code tab, once confirmed", async () => {
  await tab([session({ id: "theirs", ...linked, owner: { id: "them", name: "Alex", avatarSeed: null } })]);
  expect(button(messages.AgentsPage.unlinkIssue)).toBeUndefined();
  // Listed by its pull request alone: it is taken off this issue all the same.
  await tab([session()]);
  await click(messages.AgentsPage.unlinkIssue);
  expect(h.setIssue).not.toHaveBeenCalled();
  await click(messages.AgentsPage.unlinkIssueConfirm);
  expect(h.setIssue).toHaveBeenCalledWith("s1", "i1", false);
});

it("lists in the Code tab the conversations that can be linked, the latest first", async () => {
  h.mine = [
    session({ id: "old", title: "Old" }), session({ id: "new", title: "New", updatedAt: "2026-12-26T10:00:00Z" }),
    session({ id: "listed" }), session({ id: "elsewhere", projectId: "p2" }), session({ id: "taken", ...linked }),
  ];
  await tab([session({ id: "listed" })]);
  await click(messages.AgentsPage.linkConversation);
  expect(usePalettePickerStore.getState().request!.items.map((item) => item.title)).toEqual(["New", "Old"]);
  await pick(0);
  await click(messages.AgentsPage.linkIssueConfirm);
  expect(h.setIssue).toHaveBeenCalledWith("new", "i1", true);
});

it("keeps the confirmation open when the request fails", async () => {
  h.setIssue.mockRejectedValue(new Error("offline"));
  await tab([session(linked)]);
  await click(messages.AgentsPage.unlinkIssue);
  await click(messages.AgentsPage.unlinkIssueConfirm);
  expect(h.toast.error).toHaveBeenCalledWith(messages.AgentsPage.unlinkIssueFailed);
  expect(button(messages.AgentsPage.unlinkIssueConfirm)).toBeDefined();
});

it("offers neither to a reader of the project", async () => {
  await tab([session(linked)], false);
  expect(button(messages.AgentsPage.unlinkIssue)).toBeUndefined();
  expect(button(messages.AgentsPage.linkConversation)).toBeUndefined();
  expect(host.querySelector("[data-composer]")).toBeNull();
  expect(host.textContent).toContain("Login loop");
});
