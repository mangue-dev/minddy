// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AssistantPanelProvider, useAssistantPanel, useAssistantPanelActions,
  type AssistantPanelActions, type AssistantPanelContextValue,
} from "./assistant-panel-context";
import { useBulkSelectionActions } from "./use-bulk-selection-actions";
import { CodeLaunchProvider, usePendingCodeLaunch, type CodeLaunchRequest } from "./code-launch-context";
import type { Issue } from "./types";

const chord = vi.hoisted(() => ({ current: null as string | null }));
// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/code-agent/use-code-projects", () => ({ useCodeOffered: () => false }));
const machines = vi.hoisted(() => ({ available: false }));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({ useCodeAgentMachines: () => machines }));
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);

vi.mock("next/navigation", () => ({ usePathname: () => "/all" }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/lib/keyboard/keyboard-context", () => ({
  useChordPrefixForEvents: () => chord,
  isTypingTarget: (target: HTMLElement) => target?.tagName === "INPUT",
}));

afterEach(() => { machines.available = false; chord.current = null; vi.unstubAllGlobals(); });

describe("bulk action subscriptions", () => {
  it("keeps board actions asleep during assistant updates", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const issue = { id: "issue", project_id: "project", number: 1, title: "Selected issue" } as Issue;
    let actions: AssistantPanelActions;
    let panel: AssistantPanelContextValue;
    const renderBoard = vi.fn();
    function Board() {
      renderBoard();
      useBulkSelectionActions({ selectedIssues: [issue], buildInput: () => ({ issue, projectId: "project", projectKey: "PERF" }) });
      return null;
    }
    function Panel() { actions = useAssistantPanelActions(); panel = useAssistantPanel(); return null; }
    const children = [createElement(Board, { key: "board" }), createElement(Panel, { key: "panel" })];
    const root = createRoot(document.createElement("div"));
    try {
      await act(() => root.render(createElement(AssistantPanelProvider, null, ...children)));
      expect(renderBoard).toHaveBeenCalledTimes(1);
      await act(() => actions.setAmbientContext({ issueId: "other" }, "other"));
      expect(renderBoard).toHaveBeenCalledTimes(1);
      // Without a computer to run the agent, ⇧A says so and opens nothing.
      await act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "a", shiftKey: true })));
      expect(panel!.isOpen).toBe(false);
      expect(renderBoard).toHaveBeenCalledTimes(1);
    } finally { await act(() => root.unmount()); }
  });

  it.each([
    { projects: ["a", "a"], context: ["one", "two"], chooseProject: false },
    // A conversation of one project never carries the issues of another.
    { projects: ["a", "b"], context: undefined, chooseProject: true },
  ])("launches the agent on the whole selection with ⇧A ($projects)", async ({ projects, context, chooseProject }) => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    machines.available = true;
    const issues = ["one", "two"].map((id, index) => (
      { id, project_id: projects[index], number: index + 1, title: id, status: "todo", plan: "" } as unknown as Issue));
    const onUpdateIssue = vi.fn();
    let pending: CodeLaunchRequest | null = null;
    let panel: AssistantPanelContextValue;
    function Board() {
      useBulkSelectionActions({
        selectedIssues: issues, onUpdateIssue,
        buildInput: (issue) => ({ issue, projectId: issue.project_id, projectKey: issue.project_id.toUpperCase() }),
      });
      return null;
    }
    function Panel() { panel = useAssistantPanel(); pending = usePendingCodeLaunch()?.request ?? null; return null; }
    const root = createRoot(document.createElement("div"));
    try {
      await act(() => root.render(createElement(AssistantPanelProvider, null,
        createElement(CodeLaunchProvider, null, createElement(Board), createElement(Panel)))));
      await act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "a", shiftKey: true })));
      expect(pending).toMatchObject({ projectId: "a", chooseProject, origin: "free" });
      expect(panel!.isOpen).toBe(false);
      expect(onUpdateIssue).not.toHaveBeenCalled();
      await act(() => pending!.launch({ projectId: "a", withoutFolder: false, instructions: "" }));
      expect(panel!.isOpen).toBe(true);
      expect(panel!.pendingOptions?.codeDraft?.message).toContain("-1");
      expect(panel!.pendingOptions?.codeDraft?.context?.issueIds).toEqual(context);
      expect(onUpdateIssue.mock.calls.map(([issue]) => issue.id)).toEqual(["one", "two"]);
    } finally { await act(() => root.unmount()); }
  });
});
