// @vitest-environment jsdom
import { act, forwardRef } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey } from "@/lib/code-sessions-api";
import { CodeSideChatPanel } from "./code-side-chat-panel";

const h = vi.hoisted(() => ({
  sideChats: [] as unknown[],
  online: true,
  start: vi.fn(async (_deviceId: string, _request: unknown): Promise<unknown> => ({ ok: false, reason: "unsupported" })),
}));
vi.mock("@/lib/code-sessions-api", async (original) => ({
  ...(await original<typeof import("@/lib/code-sessions-api")>()), fetchCodeSideChats: async () => h.sideChats,
}));
vi.mock("@/lib/code-agent/start-session", () => ({ startCodeSessionOn: h.start, startCodeSession: vi.fn() }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => null, useCodeDeviceId: () => null, useCodeRepo: () => ({}), useCodeClis: () => ({ statuses: null }) }));
vi.mock("@/lib/code-agent/use-code-machines", () => ({
  useCodeMachines: () => ({ loaded: true, online: (id: string) => (h.online ? { id } : null) }),
}));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => null }));
vi.mock("@/lib/issue-panel-context", () => ({ useIssuePanelActions: () => ({ openIssue: vi.fn() }) }));
vi.mock("./code-chat", () => ({
  CodeChat: ({ sessionId, main }: { sessionId: string; main: CodeSession }) => <p>{`chat ${sessionId} of ${main.id}`}</p>,
}));
vi.mock("./code-composer", () => ({ CodePendingThread: () => <p>sending</p>, useCodeAttachProps: () => ({}) }));
vi.mock("@/components/assistant/chat-input", () => ({
  ChatInput: forwardRef(function ChatInput({ onSend, disabled, placeholder }: {
    onSend: (text: string, files: never[]) => void; disabled?: boolean; placeholder?: string;
  }, _ref) {
    return <button type="button" disabled={disabled} aria-description={placeholder} onClick={() => onSend("Why?", [])}>Send</button>;
  }),
}));

const MAIN = { id: "main", projectId: "p1", withoutFolder: false, origin: "free", issueId: null, pullRequestId: null, cli: "codex",
  cliVersion: null, branch: "b", model: "luna", effort: "high", fastMode: true, permissionMode: "auto", deviceId: "d1", status: "idle",
  nativeSessionId: "n1", sideChatOf: null, title: "Main", updatedAt: "2026-12-17T10:00:00.000Z", owner: { id: "owner" } } as unknown as CodeSession;
const SIDE = { ...MAIN, id: "side", title: "Why this way?", sideChatOf: { sessionId: "main", nativeSessionId: null, deleted: false } } as CodeSession;

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const onShow = vi.fn();
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
const click = async (name: string) => {
  const target = [...document.querySelectorAll("button")].find((button) => (button.textContent ?? "").includes(name) || button.ariaLabel === name);
  await act(async () => target!.click());
  await settle();
};
async function render(sessionId: string | null) {
  const client = new QueryClient();
  client.setQueryData(codeSessionQueryKey("main"), { session: MAIN, events: [] });
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
        <TooltipProvider><CodeSideChatPanel mainId="main" shown={{ sessionId }} onShow={onShow} onClose={vi.fn()} /></TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>));
  await settle();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.sideChats = [];
  h.online = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("lists the side chats of the conversation, and opens the one picked", async () => {
  h.sideChats = [SIDE];
  await render(null);
  expect(document.body.textContent).toContain("Side chats");
  await click("Why this way?");
  expect(onShow).toHaveBeenCalledWith("main", "side");
  await render("side");
  expect(document.body.textContent).toContain("chat side of main");
  await click("Back");
  expect(onShow).toHaveBeenLastCalledWith("main", null);
});

it("starts one with its first message, on the main conversation's computer and settings", async () => {
  h.start.mockResolvedValueOnce({ ok: true, session: SIDE });
  await render(null);
  await click("Send");
  expect(h.start).toHaveBeenCalledWith("d1", expect.objectContaining({ sideChatOf: "main", cli: "codex", model: "luna", effort: "high",
    fastMode: true, permissionMode: "auto", message: "Why?" }), expect.any(Function));
  expect(onShow).toHaveBeenCalledWith("main", "side");
});

it("says when that computer is too old for side chats", async () => {
  await render(null);
  await click("Send");
  expect(document.body.textContent).toContain("Update minddy on this conversation's computer to open a side chat.");
  expect(onShow).not.toHaveBeenCalled();
});

it("blocks the composer while that computer is offline, and frees it once it is back", async () => {
  h.online = false;
  await render(null);
  const composer = () => [...document.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent === "Send")!;
  expect(composer().disabled).toBe(true);
  expect(composer().getAttribute("aria-description")).toBe(messages.CodeAgent.readOnlyDeviceOffline);
  h.online = true;
  await render(null);
  expect(composer().disabled).toBe(false);
});
