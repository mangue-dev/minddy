// @vitest-environment jsdom
//
// A task's ⋯ menu and right click hand it to an agent through one “Agent”
// submenu, the destinations of the Agent button (components/agent/build-actions.tsx),
// and ⇧A / ⇧P run the first agent and the first other destination on hover.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Editor } from "@tiptap/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import type { CodeLaunchRequest } from "@/lib/code-launch-context";
import { PageEditor } from "@/components/pages/page-editor";
import { TaskSurfaceProvider, type TaskSurface } from "./task-surface";

const h = vi.hoisted(() => ({
  translate: (key: string) => key,
  targets: [] as string[],
  deliver: vi.fn(),
  announce: vi.fn(),
  toastError: vi.fn(),
  request: vi.fn<(request: CodeLaunchRequest) => void>(),
  actions: [] as ContextMenuAction[],
}));
vi.mock("next-intl", () => ({ useTranslations: () => h.translate, useLocale: () => "en" }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { error: h.toastError, success: vi.fn() }) }));
vi.mock("@/components/pages/block-gutter", () => ({ BlockGutter: () => null }));
vi.mock("@/components/pages/page-comment-bubble", () => ({ PageCommentBubble: () => null }));
vi.mock("@/components/markdown-link-menu", () => ({ MarkdownLinkMenu: () => null }));
vi.mock("@/components/agent/custom-prompt-dialog", () => ({ CustomPromptDialog: () => null }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));
vi.mock("@/lib/use-ai-availability", () => ({ useNumoAvailable: () => false, useDictationAvailable: () => false }));
vi.mock("@/lib/code-launch-context", () => ({ useRequestCodeLaunch: () => h.request }));
vi.mock("@/lib/prompt-delivery-context", () => ({
  usePromptDelivery: () => ({ short: false, targets: h.targets, deliver: h.deliver }),
  usePromptAnnouncement: () => h.announce,
}));
vi.mock("@/components/issue-context-menu", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/issue-context-menu")>()),
  IssueActionsMenu: ({ actions }: { actions: ContextMenuAction[] }) => {
    h.actions = actions;
    return null;
  },
  IssueContextMenu: () => null,
}));

const task = {
  type: "doc",
  content: [{
    type: "taskList",
    content: [{
      type: "taskItem",
      attrs: { state: "pending" },
      content: [{ type: "paragraph", content: [{ type: "text", text: "Ship it" }] }],
    }],
  }],
};

let root: Root | undefined;
const editorRef = { current: null as Editor | null };
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.targets = [];
  h.deliver.mockReset().mockResolvedValue({ sent: null });
  h.announce.mockReset();
  h.toastError.mockReset();
  h.request.mockReset();
  h.actions = [];
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

async function mount(agent: TaskSurface["agent"]) {
  const surface: TaskSurface = { copyPrompt: (markdown) => `PROMPT ${markdown}`, promote: vi.fn(), agent };
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () => {
    root!.render(createElement(TaskSurfaceProvider, {
      value: surface,
      children: createElement(PageEditor, { initialContent: task, onChange: () => {}, editorRef, editable: true }),
    }));
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}

const agentEntry = () => h.actions.find((action) => action.id === "agent");
const taskState = () => {
  let state: unknown;
  editorRef.current!.state.doc.descendants((node) => {
    if (node.type.name === "taskItem") state = node.attrs.state;
  });
  return state;
};

/** The task under the pointer, then a key typed over it. */
async function pressOverTask(key: string) {
  const item = document.querySelector('li[data-type="taskItem"]')!;
  const matches = Element.prototype.matches;
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
    return selector === ":hover" ? this === item || this.contains(item) : matches.call(this, selector);
  });
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey: true, bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("a task's Agent submenu", () => {
  it("replaces the copy entry with the agent's destinations, ⇧A and ⇧P on the first of each", async () => {
    h.targets = ["claude"];
    const start = vi.fn();
    await mount({ target: { projectId: "p1", origin: "free" }, start });

    expect(h.actions.some((action) => action.id === "copy")).toBe(false);
    const entry = agentEntry()!;
    expect(entry.label).toBe("build");
    expect(entry.children?.map((child) => [child.id, child.shortcut])).toEqual([
      ["build-agent", "⇧A"],
      ["build-app-claude", "⇧P"],
      ["build-copy", undefined],
    ]);

    // The launch dialog comes first. Confirmed, the agent gets the started task (the account option is on by default).
    await act(async () => entry.children![0].onSelect?.());
    const choice = { projectId: "p1", withoutFolder: false, instructions: "" };
    expect(taskState()).toBe("pending");
    await act(async () => h.request.mock.lastCall![0].launch(choice));
    expect(start).toHaveBeenCalledExactlyOnceWith("PROMPT - [~] Ship it", "implement", choice);
    expect(taskState()).toBe("in_progress");
  });

  it("offers only the clipboard without an agent, ⇧P on it", async () => {
    await mount(null);
    const entry = agentEntry()!;
    expect(entry.children?.map((child) => [child.id, child.shortcut])).toEqual([["build-copy", "⇧P"]]);

    await act(async () => entry.children![0].onSelect?.());
    expect(h.deliver).toHaveBeenCalledExactlyOnceWith("PROMPT - [~] Ship it", null);
    expect(h.announce).toHaveBeenCalledWith({ sent: null }, "copiedLineMovedToast", 1);
  });

  it("runs ⇧P and ⇧A over the hovered task", async () => {
    const start = vi.fn();
    await mount({ target: { projectId: "p1", origin: "free" }, start });

    await pressOverTask("P");
    expect(h.deliver).toHaveBeenCalledOnce();
    expect(h.request).not.toHaveBeenCalled();

    await pressOverTask("A");
    expect(h.request).toHaveBeenCalledOnce();
  });

  it("says no computer can run the agent on ⇧A without one", async () => {
    await mount(null);
    await pressOverTask("A");
    expect(h.toastError).toHaveBeenCalledWith("noComputerToLaunch");
    expect(h.deliver).not.toHaveBeenCalled();
  });
});
