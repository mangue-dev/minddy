// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { Document } from "@tiptap/extension-document";
import { Text } from "@tiptap/extension-text";
import { TextSelection } from "@tiptap/pm/state";
import { EditorContent } from "@tiptap/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageResponse } from "@/components/ai-elements/message";
import { PAGE_CODE_COMPONENTS } from "@/components/assistant/page-code-renderer";
import { codeBlockEditorExtension } from "@/components/code-block-node-view";
import { Markdown } from "@/components/markdown";
import { diagramsSettled, EagerDiagrams } from "@/components/mermaid-diagram";
import { pageColorExtensions } from "@/components/pages/blocks";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";

const render = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mermaid-render", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/mermaid-render")>();
  render.mockImplementation(actual.renderMermaid);
  return { ...actual, renderMermaid: render };
});

const DIAGRAM = "graph TD\n  A[Ticket] --> B[Agent]";
const BROKEN = "graph TD\n  A --";
const fence = (code: string, language = "mermaid") => `\`\`\`${language}\n${code}\n\`\`\``;

let host: HTMLDivElement;
let root: Root;
let reveal: () => void;

beforeEach(() => {
  render.mockClear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // Nothing is on screen until a test says so.
  const watched = new Set<() => void>();
  reveal = () => watched.forEach((notify) => notify());
  vi.stubGlobal("IntersectionObserver", class {
    notify: () => void;
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      this.notify = () => callback([{ isIntersecting: true }]);
    }
    observe() { watched.add(this.notify); }
    disconnect() { watched.delete(this.notify); }
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const show = (node: ReactNode) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <TooltipProvider>{node}</TooltipProvider>
  </NextIntlClientProvider>,
));
const block = () => host.querySelector<HTMLElement>(".code-block-node-view")!;
const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const drawn = () => vi.waitFor(async () => {
  await act(async () => {});
  expect(host.querySelector(".code-block-diagram svg")).not.toBeNull();
}, 5000);

describe("a Mermaid block in rendered Markdown", () => {
  // First: once a diagram loaded the library, the others no longer wait.
  it("waits to be on screen before it draws", async () => {
    await show(<Markdown>{fence(DIAGRAM)}</Markdown>);
    expect(render).not.toHaveBeenCalled();
    expect(block().dataset.view).toBe("code");
    expect(block().querySelector("pre")?.textContent).toContain("A[Ticket]");

    await act(async () => reveal());
    await drawn();
    expect(block().dataset.view).toBe("diagram");
    expect(host.querySelector(".code-block-diagram svg")?.getAttribute("aria-label")).toBe(messages.Common.diagramAlt);
  });

  it("switches between the diagram and its code", async () => {
    await show(<EagerDiagrams.Provider value><Markdown>{fence(DIAGRAM)}</Markdown></EagerDiagrams.Provider>);
    await drawn();
    await act(async () => button("Show code")!.click());
    expect(block().dataset.view).toBe("code");
    expect(host.querySelector(".code-block-diagram")).toBeNull();
    await act(async () => button("Show diagram")!.click());
    expect(block().dataset.view).toBe("diagram");
  });

  it("keeps invalid code on screen and says which line is wrong", async () => {
    await show(<EagerDiagrams.Provider value><Markdown>{fence(BROKEN)}</Markdown></EagerDiagrams.Provider>);
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(host.querySelector('[role="status"].code-block-diagram-notice')?.textContent).toBe("This diagram has an error on line 2.");
    }, 5000);
    expect(block().dataset.view).toBe("code");
    expect(button("Show diagram")?.disabled).toBe(true);
  });

  it("leaves other languages alone", async () => {
    await show(<EagerDiagrams.Provider value><Markdown>{fence("const a = 1;", "ts")}</Markdown></EagerDiagrams.Provider>);
    expect(render).not.toHaveBeenCalled();
    expect(button("Show code")).toBeNull();
    expect(button("Show diagram")).toBeNull();
    expect(block().dataset.view).toBe("code");
  });
});

describe("a Mermaid block in an answer being written", () => {
  const answer = (text: string) => show(
    <EagerDiagrams.Provider value>
      <MessageResponse components={PAGE_CODE_COMPONENTS}>{text}</MessageResponse>
    </EagerDiagrams.Provider>,
  );

  it("shows the code until the fence closes, then the diagram", async () => {
    await answer(`Here it is:\n\n\`\`\`mermaid\n${DIAGRAM}`);
    expect(block().textContent).toContain("A[Ticket]");
    expect(render).not.toHaveBeenCalled();
    await answer(`Here it is:\n\n${fence(DIAGRAM)}\n\nDone.`);
    await drawn();
  });
});

describe("a Mermaid block in the editor", () => {
  let editor: Editor;
  afterEach(() => editor.destroy());

  async function edit(code: string) {
    editor = new Editor({
      content: { type: "doc", content: [{
        type: "codeBlock",
        attrs: { language: "mermaid" },
        ...(code ? { content: [{ type: "text", text: code }] } : {}),
      }] },
      extensions: [Document, Text, codeBlockEditorExtension(), ...pageColorExtensions()] as never,
    });
    await show(<EagerDiagrams.Provider value><EditorContent editor={editor} /></EagerDiagrams.Provider>);
    await vi.waitFor(() => expect(block()).not.toBeNull());
  }

  it("shows the code of an empty block", async () => {
    await edit("");
    expect(block().dataset.view).toBe("code");
    expect(render).not.toHaveBeenCalled();
  });

  it("draws without touching the document, and keeps the code mounted", async () => {
    await edit(DIAGRAM);
    const before = editor.getJSON();
    await drawn();
    expect(editor.getJSON()).toEqual(before);
    expect(block().querySelector("pre code")?.textContent).toBe(DIAGRAM);
  });

  it("returns to the code when the cursor enters it, and stays there while typing", async () => {
    await edit(DIAGRAM);
    await drawn();
    await act(async () => {
      editor.view.focus();
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 3)));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(block().dataset.view).toBe("code");

    render.mockClear();
    await act(async () => {
      for (const letter of ["x", "y", "z"]) {
        editor.view.dispatch(editor.state.tr.insertText(letter, editor.state.doc.content.size - 2));
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    });
    expect(render).not.toHaveBeenCalled();
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(render).toHaveBeenCalledTimes(1);
    }, 3000);
    expect(block().dataset.view).toBe("code");

    await vi.waitFor(() => expect(button("Show diagram")?.disabled).toBe(false), 3000);
    await act(async () => button("Show diagram")!.click());
    expect(block().dataset.view).toBe("diagram");
  });
});

describe("diagramsSettled", () => {
  it("waits for every diagram of a print, drawn or refused", async () => {
    const page = document.createElement("div");
    let printed = false;
    const waiting = diagramsSettled(page, 2).then(() => { printed = true; });
    page.innerHTML = '<div data-diagram="settled"></div><div class="second"></div>';
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(printed).toBe(false);
    page.querySelector<HTMLElement>(".second")!.dataset.diagram = "settled";
    await waiting;
    expect(printed).toBe(true);
  });

  it("prints anyway when a diagram never comes, and at once without any", async () => {
    await diagramsSettled(document.createElement("div"), 0);
    await diagramsSettled(document.createElement("div"), 1, 5);
  });
});
