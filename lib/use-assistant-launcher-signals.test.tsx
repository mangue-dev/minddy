// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reportCodeStatus, resetCodeActivity } from "./code-agent/code-activity";

/**
 * Numo's launchers also signal the code agent's conversations (MIN-1132):
 * the beam while one works, then a dot that opens it, unless the panel shows.
 */

const h = vi.hoisted(() => ({
  panel: { isOpen: false, fabSuppressed: false },
  chatBusy: false,
  chatUnread: null as string | null,
  open: vi.fn(),
  toggle: vi.fn(),
  pathname: "/home",
}));

vi.mock("next/navigation", () => ({ usePathname: () => h.pathname }));

vi.mock("./assistant-panel-context", () => ({
  useAssistantPanel: () => h.panel,
  useAssistantPanelActions: () => ({ toggle: h.toggle, open: h.open }),
}));
vi.mock("./assistant-chat-context", () => ({
  useAssistantBusy: () => h.chatBusy,
  useAssistantUnreadAwaitsAnswer: () => false,
  useAssistantUnreadResponseConversationId: () => h.chatUnread,
}));

import { useAssistantLauncherSignals } from "./use-assistant-launcher-signals";

let signals: ReturnType<typeof useAssistantLauncherSignals>;
function Probe() {
  signals = useAssistantLauncherSignals();
  return null;
}
let root: ReturnType<typeof createRoot>;
const render = () => act(async () => root.render(<Probe />));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  resetCodeActivity();
  Object.assign(h, { panel: { isOpen: false, fabSuppressed: false }, chatBusy: false, chatUnread: null, pathname: "/home" });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it("beams while a code turn runs, then opens the conversation it ended in", async () => {
  await render();
  await act(async () => reportCodeStatus("s1", "running"));
  expect(signals).toMatchObject({ busy: true, unread: false });
  await act(async () => reportCodeStatus("s1", "idle"));
  expect(signals).toMatchObject({ busy: false, unread: true, question: false });
  act(() => signals.activate());
  expect(h.open).toHaveBeenCalledWith({ codeSessionId: "s1" });
});

it("leaves the code signals to the panel while it is open, but not to Home", async () => {
  await render();
  await act(async () => reportCodeStatus("s1", "running"));
  h.panel = { isOpen: true, fabSuppressed: false };
  await render();
  expect(signals.busy).toBe(false);
  h.panel = { isOpen: false, fabSuppressed: true };
  await render();
  expect(signals.busy).toBe(true);
});

it("beams on the Agents page for Numo only", async () => {
  h.pathname = "/agents";
  await render();
  await act(async () => reportCodeStatus("s1", "running"));
  expect(signals.busy).toBe(false);
  h.chatBusy = true;
  await render();
  expect(signals.busy).toBe(true);
});

it("opens Numo's unread conversation first", async () => {
  h.chatUnread = "conv-1";
  await render();
  await act(async () => {
    reportCodeStatus("s1", "running");
    reportCodeStatus("s1", "idle");
  });
  act(() => signals.activate());
  expect(h.open).toHaveBeenCalledWith({ conversationId: "conv-1" });
});
