// @vitest-environment jsdom
import { pullRequestCodeDraft } from "@/lib/code-agent/code-draft";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AssistantFab } from "@/components/assistant-fab";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AssistantPanelProvider, useAssistantPanel, type AssistantPanelContextValue } from "./assistant-panel-context";

const h = vi.hoisted(() => ({ ai: false, loading: false, bridge: null as null | object, projects: false }));
vi.mock("@/lib/code-agent/code-activity", () => ({
  useCodeActivitySignals: () => ({ busy: false, unreadSessionId: null, awaitsAnswer: false }),
}));
vi.mock("@/lib/code-agent/use-code-projects", () => ({ useHasCodeProjects: () => h.projects }));
vi.mock("@/lib/use-ai-availability", () => ({
  useAiAvailability: () => ({ loading: h.loading, runs: () => h.ai }),
}));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("next/navigation", () => ({ usePathname: () => "/all" }));
vi.mock("next-intl", () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock("@/lib/assistant-chat-context", () => ({
  useAssistantBusy: () => false, useAssistantUnreadAwaitsAnswer: () => false,
  useAssistantUnreadResponseConversationId: () => null,
}));
vi.mock("@/components/agent-beam", () => ({ AgentBeam: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/drafts-tray", () => ({ DraftsTray: () => null }));
vi.mock("@/components/scratchpad/scratchpad-trigger", () => ({ ScratchpadTrigger: () => null }));
vi.mock("@/lib/keyboard/keyboard-context", () => ({ CHORD_PREFIX: "g", useChordPrefix: () => null }));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

let root: Root;
let container: HTMLElement;
let panel: AssistantPanelContextValue;
function Probe() {
  panel = useAssistantPanel();
  return null;
}
const mount = () => act(async () => root.render(
  <TooltipProvider><AssistantPanelProvider><Probe /><AssistantFab /></AssistantPanelProvider></TooltipProvider>,
));
const launcher = () => container.querySelector("button")?.getAttribute("aria-label") ?? null;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.assign(h, { ai: false, loading: false, bridge: null, projects: false });
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("the assistant panel without AI for Numo", () => {
  it("stays closed on the web without a project to code in, except on a conversation to read", async () => {
    await mount();
    expect(launcher()).toBeNull();
    await act(async () => panel.toggle());
    expect(panel.isOpen).toBe(false);
    await act(async () => panel.open({ prompt: "Hello" }));
    expect(panel.isOpen).toBe(false);
    await act(async () => panel.open({ codeSessionId: "8b1e04aa" }));
    expect(panel).toMatchObject({ isOpen: true, pendingOptions: { codeSessionId: "8b1e04aa" } });
    await act(async () => panel.close());
    await act(async () => panel.toggle());
    expect(panel.isOpen).toBe(false);
  });

  it("opens on Code on the web for a person with a project to code in, computer online or not (MIN-1214)", async () => {
    h.projects = true;
    await mount();
    expect(launcher()).toBe("CodeAgent.tab");
    await act(async () => panel.toggle());
    expect(panel.isOpen).toBe(true);
    await act(async () => panel.close());
    await act(async () => panel.open({ prompt: "Hello" }));
    expect(panel.isOpen).toBe(false);
  });

  it("opens on Code in the desktop app, and still refuses a request to Numo", async () => {
    h.bridge = {};
    await mount();
    expect(launcher()).toBe("CodeAgent.tab");
    await act(async () => panel.open({ prompt: "Hello" }));
    expect(panel.isOpen).toBe(false);
    const codeDraft = pullRequestCodeDraft({
      id: "pr1", projectId: "p1", reference: "#12", number: 12, url: null, branch: "feature/x", fromFork: false, issue: null,
    }, "");
    await act(async () => panel.open({ codeDraft }));
    expect(panel).toMatchObject({ isOpen: true, pendingOptions: { codeDraft } });
    await act(async () => panel.close());
    await act(async () => panel.toggle());
    expect(panel.isOpen).toBe(true);
  });
});
