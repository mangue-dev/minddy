// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { Document } from "@tiptap/extension-document";
import { Text } from "@tiptap/extension-text";
import { EditorContent } from "@tiptap/react";
import { codeBlockEditorExtension } from "@/components/code-block-node-view";
import { loadFullCodeLanguageCatalog } from "@/components/code-block-language-catalog";
import { pageColorExtensions } from "@/components/pages/blocks";

/**
 * The editor starts with the common grammars (MIN-910): the complete catalog
 * is a separate chunk. This file never imports it statically, so the module
 * state is the one a Page opens with.
 */

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/components/search-select", async () => {
  const { cloneElement } = await import("react");
  return {
    SearchSelect: ({ trigger }: { trigger: React.ReactElement }) => cloneElement(trigger),
  };
});

vi.mock("@/components/ui/tooltip", async () => {
  const { createElement, Fragment } = await import("react");
  const Pass = ({ children }: { children: React.ReactNode }) => createElement(Fragment, null, children);
  return {
    Tooltip: Pass,
    TooltipContent: Pass,
    TooltipTrigger: Pass,
    useTooltipScope: () => ({ provided: false, insideTrigger: false }),
  };
});

afterEach(() => vi.unstubAllGlobals());

function liveEditor(language: string, text: string) {
  const editor = new Editor({
    editable: true,
    content: { type: "doc", content: [{ type: "codeBlock", attrs: { language }, content: [{ type: "text", text }] }] },
    extensions: [Document, Text, codeBlockEditorExtension(), ...pageColorExtensions()] as never,
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(createElement(EditorContent, { editor })));
  return {
    editor,
    destroy: () => {
      flushSync(() => root.unmount());
      editor.destroy();
      host.remove();
    },
  };
}

describe("editor code grammars", () => {
  it("highlights a common language without the complete catalog", () => {
    const live = liveEditor("typescript", "const answer = 42");
    expect(live.editor.view.dom.querySelector(".hljs-keyword")).not.toBeNull();
    live.destroy();
  });

  it("shows another language plain, then colors it once every grammar is loaded, without an edit", async () => {
    const live = liveEditor("elixir", "defmodule Greeter do\n  def hello, do: :world\nend");
    const updates = vi.fn();
    live.editor.on("update", updates);
    const before = JSON.stringify(live.editor.getJSON());
    expect(live.editor.view.dom.querySelector("[class*=hljs-]")).toBeNull();

    await loadFullCodeLanguageCatalog();
    await vi.waitFor(() => expect(live.editor.view.dom.querySelector(".hljs-keyword")).not.toBeNull());
    expect(JSON.stringify(live.editor.getJSON())).toBe(before);
    expect(updates).not.toHaveBeenCalled();
    live.destroy();
  });
});
