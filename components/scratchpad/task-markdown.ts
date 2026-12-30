// Markdown round-trip for the scratchpad's 4-state tasks. The note's storage is
// the plan format (lib/plan.ts): `- [ ]` pending, `- [~]` in progress, `- [x]`
// completed, `- [-]` cancelled. markdown-it-task-lists (what tiptap-markdown
// ships) only knows `[ ]`/`[x]`, so we fork a tiny markdown-it rule that maps
// all four markers onto a `data-state` on the list item — the WYSIWYG TaskItem
// then reads that attribute. Serialization back to markers lives on the node.

import type { PlanTaskState } from "@/lib/plan";

const STATE_BY_MARKER: Record<string, PlanTaskState> = {
  "[ ]": "pending",
  "[~]": "in_progress",
  "[x]": "completed",
  "[X]": "completed",
  "[-]": "cancelled",
};

/** State for a leading `[m]` marker, with an optional following space. */
function markerState(content: string): PlanTaskState | null {
  const marker = content.slice(0, 3);
  if (content.length > 3 && content[3] !== " ") return null;
  return STATE_BY_MARKER[marker] ?? null;
}

// Minimal shape of the markdown-it pieces we touch — avoids a hard dep on
// markdown-it's types (it's a transitive dep of tiptap-markdown).
interface MdToken {
  type: string;
  tag: string;
  content: string;
  level: number;
  children: MdToken[] | null;
  attrIndex(name: string): number;
  attrPush(attr: [string, string]): void;
  attrs: [string, string][] | null;
  markup?: string;
}
interface MdTokenConstructor {
  new (type: string, tag: string, nesting: number): MdToken & {
    markup: string;
    block: boolean;
    map: [number, number] | null;
  };
}
interface MdState {
  tokens: MdToken[];
  Token: MdTokenConstructor;
}
interface MarkdownIt {
  core: {
    ruler: {
      after(after: string, name: string, fn: (state: MdState) => void): void;
    };
  };
}

function attrSet(token: MdToken, name: string, value: string): void {
  const index = token.attrIndex(name);
  if (index < 0) token.attrPush([name, value]);
  else if (token.attrs) token.attrs[index] = [name, value];
}

// tiptap-markdown runs every `setup` before each parse, on the same instance. A
// second copy of the rule would take the text “[x]” of a task for its marker.
const installed = new WeakSet<object>();

/**
 * markdown-it plugin: any list item whose text starts with one of the four task
 * markers becomes `<li data-type="taskItem" data-state="…">` inside
 * `<ul data-type="taskList">`, with the marker stripped from the text. A
 * numbered item is a task too (`1. [ ] a`), and loses its number: minddy has
 * no numbered task list.
 */
export function scratchpadTaskMarkdownIt(md: MarkdownIt): void {
  if (installed.has(md)) return;
  installed.add(md);
  md.core.ruler.after("inline", "scratchpad-tasks", (state) => {
    const tokens = state.tokens;
    for (let i = 2; i < tokens.length; i++) {
      const inline = tokens[i];
      if (
        inline.type !== "inline" ||
        tokens[i - 1].type !== "paragraph_open" ||
        tokens[i - 2].type !== "list_item_open"
      ) {
        continue;
      }
      const taskState = markerState(inline.content);
      if (!taskState) continue;

      // Strip the "[m] " marker (4 chars) from the raw content and its first
      // text child (what the renderer emits).
      inline.content = inline.content.slice(4);
      const first = inline.children?.[0];
      if (first && first.type === "text") first.content = first.content.slice(4);

      attrSet(tokens[i - 2], "data-type", "taskItem");
      attrSet(tokens[i - 2], "data-state", taskState);
    }
    markTaskLists(state);
  });
}

const isTaskItem = (token: MdToken) =>
  token.attrs?.some(([name, value]) => name === "data-type" && value === "taskItem") ?? false;

const LIST_OPEN = /^(bullet|ordered)_list_open$/;

/**
 * Marks the lists that hold tasks. A list whose items are only partly tasks —
 * a task followed by plain bullets, as plans write sub-steps — is split into
 * consecutive runs of the same kind. Marked whole as a task list, its plain
 * items would not fit the schema, and the parser opened an empty task for them
 * (MIN-728). Adjacent runs of bullets serialize as one Markdown list again, so
 * the split is stable.
 *
 * A run of tasks is always a `<ul>`, the only list the task node reads: left
 * in an `<ol>`, tasks gave an empty “1.” before the list (MIN-1421). A plain
 * run of a numbered list stays numbered, and keeps the numbers it had.
 */
function markTaskLists(state: MdState): void {
  const { tokens } = state;
  for (let open = tokens.length - 1; open >= 0; open--) {
    const list = tokens[open];
    if (!LIST_OPEN.test(list.type)) continue;
    const { level } = list;
    const items: number[] = [];
    let close = open + 1;
    for (; close < tokens.length; close++) {
      if (tokens[close].level === level) break;
      if (tokens[close].type === "list_item_open" && tokens[close].level === level + 1) items.push(close);
    }
    const kinds = items.map((index) => isTaskItem(tokens[index]));
    if (!kinds.includes(true)) continue;

    const ordered = list.type === "ordered_list_open";
    const markup = list.markup ?? "-";
    const start = Number(list.attrs?.find(([name]) => name === "start")?.[1] ?? 1);
    /** Makes `token` open or close the run of items that starts at `first`. */
    const setRun = (token: MdToken, side: "open" | "close", first: number) => {
      const numbered = ordered && !kinds[first];
      token.type = `${numbered ? "ordered" : "bullet"}_list_${side}`;
      token.tag = numbered ? "ol" : "ul";
      token.markup = ordered && !numbered ? "-" : markup;
      if (side === "close") return;
      token.attrs = null;
      if (kinds[first]) token.attrPush(["data-type", "taskList"]);
      else if (numbered && start + first !== 1) token.attrPush(["start", String(start + first)]);
    };
    const newToken = (side: "open" | "close", first: number) => {
      const token = new state.Token("", "", side === "open" ? 1 : -1);
      token.level = level;
      token.block = true;
      setRun(token, side, first);
      return token;
    };

    // The first item of each run, last run first: a splice leaves the earlier
    // indexes as they are.
    const runs = kinds.flatMap((kind, k) => (k === 0 || kind !== kinds[k - 1] ? [k] : []));
    setRun(tokens[close], "close", runs[runs.length - 1]);
    for (let r = runs.length - 1; r > 0; r--) {
      tokens.splice(items[runs[r]], 0, newToken("close", runs[r - 1]), newToken("open", runs[r]));
    }
    setRun(list, "open", 0);
  }
}
