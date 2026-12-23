// @vitest-environment jsdom
//
// A page section (one top-level heading, down to the next heading of the same
// or a higher rank) goes to an agent from the block menu, as a task does.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor, type JSONContent } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageExtensions } from "@/components/pages/page-extensions";
import { selectedSectionRange, takeSelectedSection } from "@/components/pages/block-actions";
import { TaskSurfaceProvider, type TaskSurface } from "@/components/scratchpad/task-surface";
import { BlockMenu } from "./block-menu";

const h = vi.hoisted(() => ({
  translate: (key: string) => key,
  deliver: vi.fn(),
  announce: vi.fn(),
}));
vi.mock("next-intl", () => ({ useTranslations: () => h.translate, useLocale: () => "en" }));
vi.mock("@/lib/use-ask-numo-about-selection", () => ({ useAskNumoAboutSelection: () => null }));
vi.mock("@/components/agent/custom-prompt-dialog", () => ({ CustomPromptDialog: () => null }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({
  useCodeAgentMachines: () => ({ available: false, machines: [], localId: null }),
}));
vi.mock("@/lib/prompt-delivery-context", () => ({
  usePromptDelivery: () => ({ short: false, targets: [], deliver: h.deliver }),
  usePromptAnnouncement: () => h.announce,
}));

const heading = (level: number, text: string): JSONContent =>
  ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
const tasks = (...texts: string[]): JSONContent => ({
  type: "taskList",
  content: texts.map((text) => ({
    type: "taskItem",
    attrs: { state: "pending" },
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  })),
});
const page: JSONContent = {
  type: "doc",
  content: [
    heading(1, "Launch"),
    tasks("Write the post"),
    heading(2, "Checks"),
    tasks("Run the tests"),
    heading(1, "Later"),
    tasks("Plan the next one"),
  ],
};

let editor: Editor | null = null;
let root: Root | undefined;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({
    matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  }));
  h.deliver.mockReset().mockResolvedValue({ sent: null });
  h.announce.mockReset();
  // Closing the menu puts the caret back in the editor, which measures it.
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getClientRects ??= rects;
  Range.prototype.getBoundingClientRect ??= () => new DOMRect();
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  // Let the menu's close hand the focus back before the editor goes.
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  editor?.destroy();
  editor = null;
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

function mount(content: JSONContent = page): Editor {
  const element = document.body.appendChild(document.createElement("div"));
  editor = new Editor({ element, content, extensions: pageExtensions({ headless: true, blocks: "page" }) });
  return editor;
}

/** The cursor in the `index`-th node named `name`, as a click before opening the menu leaves it. */
function caretIn(target: Editor, name: string, index = 0) {
  const found: number[] = [];
  target.state.doc.descendants((node, pos) => {
    if (node.type.name === name) found.push(pos);
  });
  const { state } = target;
  target.view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, found[index] + 1)));
}

describe("a page section", () => {
  it("runs from a top-level heading to the next heading of the same or a higher rank", () => {
    const target = mount();
    caretIn(target, "heading", 0);
    const range = selectedSectionRange(target)!;
    expect(target.state.doc.textBetween(range.from, range.to, "|")).toBe("Launch|Write the post|Checks|Run the tests");

    caretIn(target, "heading", 1);
    const sub = selectedSectionRange(target)!;
    expect(target.state.doc.textBetween(sub.from, sub.to, "|")).toBe("Checks|Run the tests");
  });

  it("is no section outside a single top-level heading", () => {
    const target = mount();
    caretIn(target, "paragraph", 0);
    expect(selectedSectionRange(target)).toBeNull();

    const quoted = mount({ type: "doc", content: [{ type: "blockquote", content: [heading(1, "Quoted")] }] });
    caretIn(quoted, "heading", 0);
    expect(selectedSectionRange(quoted)).toBeNull();
  });

  it("starts its tasks, then reads the Markdown with the new markers", () => {
    const target = mount();
    caretIn(target, "heading", 0);
    const section = takeSelectedSection(target, true)!;
    expect(section.moved).toBe(2);
    expect(section.markdown).toContain("# Launch");
    expect(section.markdown).toContain("[~] Write the post");
    expect(section.markdown).toContain("## Checks");
    expect(section.markdown).not.toContain("Later");

    caretIn(target, "heading", 2);
    expect(takeSelectedSection(target, false)).toMatchObject({ moved: 0 });
    expect(takeSelectedSection(target, false)!.markdown).toContain("[ ] Plan the next one");
  });
});

describe("the block menu's Agent submenu", () => {
  async function openMenu(target: Editor, surface: TaskSurface | null) {
    root = createRoot(document.body.appendChild(document.createElement("div")));
    const menu = createElement(BlockMenu, {
      editor: target, open: true, onOpenChange: () => {}, blockLinks: false,
      children: createElement("button", { type: "button" }, "handle"),
    });
    await act(async () => {
      root!.render(surface ? createElement(TaskSurfaceProvider, { value: surface, children: menu }) : menu);
    });
    // Radix gives the focus to the search field, then the menu does it again on
    // the next frame: landing later, that one would close a submenu opened
    // meanwhile.
    await act(async () => {
      await vi.waitFor(() => expect(document.activeElement?.tagName).toBe("INPUT"));
      await new Promise(requestAnimationFrame);
    });
  }
  /** Radix hands the focus back in a timer: under load it ran after the next
      menu had opened, and took the focus from its search field. */
  async function closeMenu() {
    await act(async () => root?.unmount());
    root = undefined;
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  }
  const agentTrigger = () => [...document.querySelectorAll('[role="menuitem"]')]
    .find((item) => item.textContent === "build");

  it("is offered on a section where the editor has a task surface", async () => {
    const target = mount();
    caretIn(target, "heading", 0);
    await openMenu(target, { copyPrompt: (markdown) => `PROMPT ${markdown}`, promote: vi.fn(), agent: null });
    const trigger = agentTrigger() as HTMLElement;
    expect(trigger).toBeDefined();

    // Without a computer for the agent, the section is copied as a prompt.
    await act(async () => {
      trigger.focus();
      trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    const copy = [...document.querySelectorAll('[role="menuitem"]')]
      .find((item) => item.textContent === "copyAsPrompt") as HTMLElement;
    await act(async () => copy.click());
    expect(h.deliver).toHaveBeenCalledOnce();
    const [prompt] = h.deliver.mock.calls[0];
    expect(prompt).toMatch(/^PROMPT # Launch/);
    expect(prompt).toContain("[~] Run the tests");
    expect(h.announce).toHaveBeenCalledWith({ sent: null }, "copiedSectionMovedToast", 2);
  });

  it("is hidden without a surface, and on a block that opens no section", async () => {
    const target = mount();
    caretIn(target, "heading", 0);
    await openMenu(target, null);
    expect(agentTrigger()).toBeUndefined();
    await closeMenu();

    caretIn(target, "paragraph", 0);
    await openMenu(target, { copyPrompt: (markdown) => markdown, promote: vi.fn(), agent: null });
    expect(agentTrigger()).toBeUndefined();
  });
});
