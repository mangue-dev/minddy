// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CodeSession } from "@/lib/code-agent/sessions";
import messages from "@/messages/en.json";
import { useCodeSessionActions } from "./code-session-actions";

const h = vi.hoisted(() => ({
  bridge: null as { openTerminal?: ReturnType<typeof vi.fn> } | null,
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("sonner", () => ({ toast: h.toast }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/issue-panel-context", () => ({ useIssuePanelActions: () => ({ openIssue: vi.fn() }) }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge, useCodeDeviceId: () => "here" }));
vi.mock("@/lib/code-agent/code-activity", () => ({ useSideChatsAtWork: () => new Set() }));
vi.mock("@/lib/code-agent/use-code-side-chats", () => ({ useCodeSideChats: () => ({ data: [] }) }));
vi.mock("./code-session-issue-link", () => ({
  useCodeSessionIssueLink: () => ({ requestLink: vi.fn(), requestUnlink: vi.fn(), dialogs: null }),
}));

const session = (change: Partial<CodeSession> = {}) => ({
  id: "s1", projectId: "p1", withoutFolder: false, sideChatOf: null, routineId: null, issueId: null, issueRef: null, pullRequests: [],
  pinnedAt: null, cli: "claude", title: "Login loop", status: "idle", heartbeatAt: null, updatedAt: "2026-12-20T10:00:00Z",
  deviceId: "here", owner: { id: "me", name: "Camille", avatarSeed: null }, ...change,
}) as unknown as CodeSession;

let root: ReturnType<typeof createRoot>;
let actions: ReturnType<typeof useCodeSessionActions>["actionsFor"];
function Actions() {
  const { actionsFor, dialogs } = useCodeSessionActions({ onDeleted: vi.fn() });
  actions = actionsFor;
  return dialogs;
}
const render = () => act(async () => root.render(
  <QueryClientProvider client={new QueryClient()}>
    <NextIntlClientProvider locale="en" messages={messages}><Actions /></NextIntlClientProvider>
  </QueryClientProvider>,
));
const terminal = (of: CodeSession) => actions(of).find((action) => action.id === "code-session-terminal");

beforeEach(() => {
  h.toast.error.mockClear();
  h.bridge = { openTerminal: vi.fn(async () => "opened") };
  root = createRoot(document.createElement("div"));
});
afterEach(() => act(async () => root.unmount()));

it("offers a terminal only for one's own conversation, on the computer that runs it (MIN-1278)", async () => {
  await render();
  expect(terminal(session())?.label).toBe("Open in terminal");
  expect(terminal(session({ deviceId: "elsewhere" }))).toBeUndefined();
  expect(terminal(session({ owner: { id: "ada", name: "Ada", avatarSeed: null } as CodeSession["owner"] }))).toBeUndefined();
  h.bridge = {};
  await render();
  expect(terminal(session())).toBeUndefined();
  h.bridge = null;
  await render();
  expect(terminal(session())).toBeUndefined();
});

it("says why no terminal opened", async () => {
  await render();
  const open = async () => act(async () => { terminal(session())!.onSelect!(); });
  await open();
  expect(h.bridge!.openTerminal).toHaveBeenCalledExactlyOnceWith({ sessionId: "s1", projectId: "p1", withoutFolder: false, sideChatOf: null });
  expect(h.toast.error).not.toHaveBeenCalled();
  h.bridge!.openTerminal!.mockResolvedValueOnce("no_folder");
  await open();
  expect(h.toast.error).toHaveBeenLastCalledWith(messages.AgentsPage.openTerminalNoFolder);
  h.bridge!.openTerminal!.mockRejectedValueOnce(new Error("gone"));
  await open();
  expect(h.toast.error).toHaveBeenLastCalledWith(messages.AgentsPage.openTerminalFailed);
});
