// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CodeActivitySignals } from "./code-agent/code-activity";

/**
 * Numo's launchers also signal the code agent's conversations (MIN-1132):
 * the beam while one works, then a dot that opens it, unless the panel shows.
 */

const QUIET: CodeActivitySignals = { busy: false, unreadSessionId: null, awaitsAnswer: false };
const h = vi.hoisted(() => ({
  code: { busy: false, unreadSessionId: null, awaitsAnswer: false } as CodeActivitySignals,
  panel: { isOpen: false, fabSuppressed: false },
  chatBusy: false,
  chatUnread: null as string | null,
  open: vi.fn(),
  toggle: vi.fn(),
  pathname: "/home",
}));

vi.mock("next/navigation", () => ({ usePathname: () => h.pathname }));

vi.mock("./code-agent/code-activity", () => ({ useCodeActivitySignals: () => h.code }));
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
const code = (signals: Partial<CodeActivitySignals>) => {
  h.code = { ...QUIET, ...signals };
  return render();
};

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  Object.assign(h, { code: QUIET, panel: { isOpen: false, fabSuppressed: false }, chatBusy: false, chatUnread: null, pathname: "/home" });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it("beams while a code turn runs, then opens the conversation it ended in", async () => {
  await code({ busy: true });
  expect(signals).toMatchObject({ busy: true, unread: false });
  await code({ unreadSessionId: "s1" });
  expect(signals).toMatchObject({ busy: false, unread: true, question: false });
  act(() => signals.activate());
  expect(h.open).toHaveBeenCalledWith({ codeSessionId: "s1" });
});

it("leaves the code signals to the panel while it is open, but not to Home", async () => {
  h.code = { ...QUIET, busy: true };
  h.panel = { isOpen: true, fabSuppressed: false };
  await render();
  expect(signals.busy).toBe(false);
  h.panel = { isOpen: false, fabSuppressed: true };
  await render();
  expect(signals.busy).toBe(true);
});

it("beams on the Agents page for Numo only", async () => {
  h.pathname = "/agents";
  await code({ busy: true });
  expect(signals.busy).toBe(false);
  h.chatBusy = true;
  await render();
  expect(signals.busy).toBe(true);
});

it("leaves an ending to the Agents page, where the conversation is read", async () => {
  h.pathname = "/agents";
  await code({ unreadSessionId: "s1" });
  expect(signals.unread).toBe(false);
});

it("opens Numo's unread conversation first", async () => {
  h.chatUnread = "conv-1";
  await code({ unreadSessionId: "s1" });
  act(() => signals.activate());
  expect(h.open).toHaveBeenCalledWith({ conversationId: "conv-1" });
});
