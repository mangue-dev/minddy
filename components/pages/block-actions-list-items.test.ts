// @vitest-environment jsdom
//
// List items are blocks of their own in the gutter (block-gutter.tsx): the
// handle's `+` on an item adds an item to its list, never a paragraph between
// two items.
import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { pageExtensions } from "@/components/pages/page-extensions";
import type { JSONContent } from "@tiptap/core";
import {
  blockAnchorAt,
  insertBlockAround,
  selectBlockFromHandle,
  selectedBlockCount,
  selectedBlockId,
} from "@/components/pages/block-actions";
import { commentSpotAt } from "@/components/pages/block-gutter";

let editor: Editor | null = null;
afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = "";
});

function mount(content: string | JSONContent): Editor {
  const element = document.body.appendChild(document.createElement("div"));
  editor = new Editor({ element, content, extensions: pageExtensions({ headless: true, blocks: "page" }) });
  return editor;
}

function posOf(target: Editor, name: string, index = 0): number {
  const found: number[] = [];
  target.state.doc.descendants((node, pos) => {
    if (node.type.name === name) found.push(pos);
  });
  return found[index];
}

describe("list items as gutter blocks", () => {
  it("adds a bullet below the hovered item, with the slash menu typed in it", () => {
    const target = mount("<ul><li><p>one</p></li><li><p>two</p></li></ul>");
    expect(insertBlockAround(target, posOf(target, "listItem", 0), "below")).toBe(true);
    const list = target.state.doc.firstChild!;
    expect(list.type.name).toBe("bulletList");
    expect(list.childCount).toBe(3);
    expect(list.child(1).textContent).toBe("/");
    expect(list.child(2).textContent).toBe("two");
  });

  it("adds an unchecked task above a task", () => {
    const target = mount('<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>done</p></li></ul>');
    expect(insertBlockAround(target, posOf(target, "taskItem", 0), "above")).toBe(true);
    const list = target.state.doc.firstChild!;
    expect(list.childCount).toBe(2);
    expect(list.child(0).attrs.checked).toBe(false);
    expect(list.child(1).textContent).toBe("done");
  });

  it("selects one item from its handle, not the whole list", () => {
    const target = mount("<ol><li><p>a</p></li><li><p>b</p></li><li><p>c</p></li></ol>");
    expect(selectBlockFromHandle(target, posOf(target, "listItem", 1), false)).toBe(true);
    expect(selectedBlockCount(target)).toBe(1);
    expect(target.state.doc.textBetween(target.state.selection.from, target.state.selection.to)).toBe("b");
  });
});

const task = (text: string, ...subtasks: JSONContent[]): JSONContent => ({
  type: "taskItem",
  content: [
    { type: "paragraph", content: [{ type: "text", text }] },
    ...(subtasks.length ? [{ type: "taskList", content: subtasks }] : []),
  ],
});

// Comments and block links anchor to first-level blocks only; a list item
// carries no id of its own (MIN-1152).
describe("comments on a list item", () => {
  const doc: JSONContent = {
    type: "doc",
    content: [
      { type: "paragraph", attrs: { blockId: "intro" }, content: [{ type: "text", text: "Intro" }] },
      { type: "taskList", attrs: { blockId: "tasks" }, content: [task("Write the spec"), task("Ship it", task("Tag the release"))] },
    ],
  };

  it("anchors a task to its list and quotes the task's own line", () => {
    const target = mount(doc);
    expect(blockAnchorAt(target.state.doc, posOf(target, "taskItem", 0))).toEqual({ blockId: "tasks", quote: "Write the spec" });
    // The sub-task is a line of its own, out of its parent's quote.
    expect(blockAnchorAt(target.state.doc, posOf(target, "taskItem", 1))).toEqual({ blockId: "tasks", quote: "Ship it" });
    expect(blockAnchorAt(target.state.doc, posOf(target, "taskItem", 2))).toEqual({ blockId: "tasks", quote: "Tag the release" });
  });

  it("anchors a first-level block to itself, without a quote", () => {
    const target = mount(doc);
    expect(blockAnchorAt(target.state.doc, posOf(target, "paragraph", 0))).toEqual({ blockId: "intro" });
    expect(blockAnchorAt(target.state.doc, posOf(target, "taskList", 0))).toEqual({ blockId: "tasks" });
  });

  it("gives a task selected from its handle the id of its list", () => {
    const target = mount(doc);
    expect(selectBlockFromHandle(target, posOf(target, "taskItem", 1), false)).toBe(true);
    expect(selectedBlockCount(target)).toBe(1);
    expect(selectedBlockId(target)).toBe("tasks");
  });
});

describe("the comment button over a list item", () => {
  const doc: JSONContent = {
    type: "doc",
    content: [{ type: "taskList", attrs: { blockId: "tasks" }, content: [task("First"), task("Second")] }],
  };
  const inside = (target: Editor, index: number) => posOf(target, "taskItem", index) + 2;

  it("answers for the hovered task, on its own line", () => {
    const target = mount(doc);
    const second = commentSpotAt(target, inside(target, 1));
    expect(second?.spot.anchor).toEqual({ blockId: "tasks", quote: "Second" });
    expect(second?.dom.textContent).toBe("Second");
    // Only the list's first line holds the list's badge.
    expect(second?.spot.badgeHost).toBeNull();
    expect(commentSpotAt(target, inside(target, 0))?.spot.badgeHost?.textContent).toBe("FirstSecond");
  });
});
