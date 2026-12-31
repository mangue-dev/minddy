// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { codeSessionQueryKey } from "@/lib/code-sessions-api";
import type { MyCodeSessionsState } from "@/lib/use-my-code-sessions";
import CodeSessionsPane from "./code-sessions-pane";

const h = vi.hoisted(() => ({ visible: true, openTerminal: vi.fn(async (_input: unknown) => "opened") }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/visible-overlays", () => ({ isVisibleOverlay: () => h.visible }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeBridge: () => ({ openTerminal: h.openTerminal }), useCodeDeviceId: () => "here",
}));
vi.mock("./code-chat", () => ({ CodeChat: () => <textarea /> }));
vi.mock("./code-new-session", () => ({ CodeNewSession: () => null }));
vi.mock("./code-side-chat-panel", () => ({ CodeSideChatPanel: () => null }));

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

async function render(deviceId = "here") {
  const client = new QueryClient();
  client.setQueryData(codeSessionQueryKey(SESSION), { events: [], session: {
    id: SESSION, projectId: "p1", withoutFolder: false, sideChatOf: null, cli: "claude", nativeSessionId: null, deviceId, owner: { id: "me" },
  } });
  const state = { view: { kind: "chat", sessionId: SESSION }, canStart: true } as unknown as MyCodeSessionsState;
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}><CodeSessionsPane state={state} projectId={null} /></NextIntlClientProvider>
    </QueryClientProvider>));
}
async function press() {
  const event = new KeyboardEvent("keydown", { key: "`", code: "Backquote", ctrlKey: true, bubbles: true, cancelable: true });
  await act(async () => { host.querySelector("textarea")!.dispatchEvent(event); });
  return event.defaultPrevented;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.openTerminal.mockClear();
  h.visible = true;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("opens a terminal in the conversation on screen, from its composer too (MIN-1278)", async () => {
  await render();
  expect(await press()).toBe(true);
  expect(h.openTerminal).toHaveBeenCalledExactlyOnceWith({ sessionId: SESSION, projectId: "p1", withoutFolder: false, sideChatOf: null });
});

it("leaves the key alone behind another tab, and for a conversation of another computer", async () => {
  h.visible = false;
  await render();
  expect(await press()).toBe(false);
  h.visible = true;
  await render("elsewhere");
  expect(await press()).toBe(false);
  expect(h.openTerminal).not.toHaveBeenCalled();
});
