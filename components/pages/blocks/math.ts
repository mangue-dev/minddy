import { InputRule, Node, mergeAttributes, type Editor, type NodeViewRenderer } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { SigmaIcon } from "@hugeicons/core-free-icons";
import { outsideTables } from "@/components/pages/table-editing";
import type {
  MarkdownNode,
  MarkdownState,
  PageBlock,
} from "@/components/pages/blocks/types";

/**
 * EQUATIONS, inline and as a block, rendered with KaTeX.
 *
 * The schema (`latex` attribute, `span[data-type="inline-math"]` and
 * `div[data-type="block-math"]`) and the input rules (`$$x$$` typed in a line,
 * `$$$x$$$` alone on one) are those of `@tiptap/extension-mathematics` (MIT).
 * They are written here because that package imports KaTeX statically, and
 * KaTeX (76 KB of gzip) then loads with every page: here it loads with the
 * first equation shown. Around the nodes:
 *
 * - the MARKDOWN in both directions, for tiptap-markdown. Inline math is `$latex$`, block math a `$$` fence on its
 *   own lines. Reading follows Pandoc's `tex_math_dollars`: no whitespace just
 *   inside the delimiters and no digit right after the closing `$`, so
 *   “costs $5 and $10” stays text. The LaTeX delimiters agents write are read
 *   too: `\(…\)` in a line, `\[` and `\]` each alone on theirs (MIN-1421);
 * - a node view that renders with `throwOnError: false` (invalid LaTeX shows
 *   KaTeX's red source instead of breaking the line), says when an equation is
 *   empty, and lets a wide block scroll;
 * - the hook that opens the LaTeX editor on click or ↵
 *   (components/editor/math-edit-menu.tsx): the registry is headless, so the
 *   surface sets `storage.blockMath.edit`, like the image picker.
 */

declare module "@tiptap/core" {
  interface Storage {
    blockMath: MathEditStorage;
  }
}

export interface MathEditStorage {
  /** Opens the LaTeX editor for the equation at `pos`. Set by the surface. */
  edit: ((pos: number) => void) | null;
  markdown?: unknown;
}

export const INLINE_MATH_NODE = "inlineMath";
export const BLOCK_MATH_NODE = "blockMath";

/** The icon of equations, shared with the selection toolbar. */
export const MATH_ICON = SigmaIcon;

export function isMathNode(node: PMNode | null | undefined): boolean {
  const name = node?.type.name;
  return name === INLINE_MATH_NODE || name === BLOCK_MATH_NODE;
}

/* ── Labels of the node view ────────────────────────────────────────────── */

/** Set by the editor from the catalog (the registry has no translator). */
const labels = { empty: "Empty equation" };

export function setMathLabels(next: { empty: string }): void {
  labels.empty = next.empty;
}

/* ── Rendering ──────────────────────────────────────────────────────────── */

type Katex = typeof import("katex").default;

let katex: Katex | null = null;
let loading: Promise<void> | null = null;

/** Whether KaTeX is there: before, an equation shows its LaTeX as text. */
export const mathReady = (): boolean => katex !== null;

/** Loads KaTeX once. A load that failed (offline) is tried again next time. */
export function loadMath(): Promise<void> {
  loading ??= import("katex").then(
    (module) => {
      katex = module.default;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    }
  );
  return loading;
}

/** Renders `latex` into `target`. Never throws: a parse error is drawn by
    KaTeX itself (`throwOnError: false`), anything else falls back to text. */
export function renderMath(latex: string, target: HTMLElement, displayMode: boolean): void {
  if (!katex) {
    target.textContent = latex;
    return;
  }
  try {
    katex.render(latex, target, { throwOnError: false, displayMode });
  } catch {
    target.textContent = latex;
  }
}

/** The KaTeX error for `latex`, or `null` when it renders (or cannot be
    checked yet). */
export function mathError(latex: string, displayMode: boolean): string | null {
  if (!katex) return null;
  try {
    katex.renderToString(latex, { throwOnError: true, displayMode });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

function mathNodeView(displayMode: boolean): NodeViewRenderer {
  return ({ node }) => {
    const dom = document.createElement(displayMode ? "div" : "span");
    dom.dataset.type = displayMode ? "block-math" : "inline-math";
    dom.className = displayMode ? "page-math page-math-block" : "page-math page-math-inline";
    // A wide display equation scrolls inside its block rather than widening
    // the page column.
    const target = displayMode ? document.createElement("div") : dom;
    if (displayMode) {
      target.className = "page-math-scroll";
      dom.append(target);
    }
    let current = node;
    let destroyed = false;
    const render = () => {
      const latex = String(current.attrs.latex ?? "");
      dom.setAttribute("data-latex", latex);
      if (!latex.trim()) {
        dom.classList.add("is-empty");
        target.textContent = labels.empty;
        return;
      }
      dom.classList.remove("is-empty");
      renderMath(latex, target, displayMode);
      if (mathReady()) return;
      loadMath().then(
        () => {
          if (!destroyed) render();
        },
        // The LaTeX stays readable; the next change asks for KaTeX again.
        () => {}
      );
    };
    render();
    return {
      dom,
      update(next) {
        if (next.type !== current.type) return false;
        const changed = next.attrs.latex !== current.attrs.latex;
        current = next;
        if (changed) render();
        return true;
      },
      // KaTeX owns the subtree; nothing in it is document content.
      ignoreMutation: () => true,
      destroy() {
        destroyed = true;
      },
    };
  };
}

/* ── Markdown: writing ──────────────────────────────────────────────────── */

function latexOf(node: MarkdownNode): string {
  return typeof node.attrs.latex === "string" ? node.attrs.latex.trim() : "";
}

function inlineMathToMarkdown(
  state: MarkdownState,
  node: MarkdownNode,
  parent: MarkdownNode,
  index: number
): void {
  const latex = latexOf(node);
  // An empty equation is not content: it writes nothing.
  if (!latex) return;
  // `$…$` does not read back when the LaTeX holds a dollar (`\text{if $x$}`)
  // or a digit follows. `\(…\)` has neither limit.
  const dollars = `$${latex}$`;
  const next = index + 1 < parent.childCount ? parent.child(index + 1).textContent : "";
  const readsBack = matchInlineMath(dollars + next, 0)?.end === dollars.length;
  const parens = `\\(${latex}\\)`;
  const useParens = !readsBack && matchParenMath(parens, 0)?.end === parens.length;
  state.write(useParens ? parens : dollars);
}

function blockMathToMarkdown(state: MarkdownState, node: MarkdownNode): void {
  const latex = latexOf(node);
  if (!latex) return;
  // The code block's pattern: each line goes through `text`, so a fence in a
  // list item or a quote keeps that container's prefix on every line.
  state.write("$$\n");
  state.text(latex, false);
  state.write("\n");
  state.write("$$");
  state.closeBlock(node);
}

/* ── Markdown: the inline delimiter rule ────────────────────────────────── */

const SPACE = /\s/;
const DIGIT = /[0-9]/;

/**
 * The inline equation that starts at `pos` in `src`, or `null`.
 *
 * `$$latex$$` inside a line is read as an inline equation too (agents write
 * it); `$latex$` follows Pandoc's rule: a non-space right after the opening
 * `$`, a non-space right before the closing one, and no digit after it. The
 * closing `$` is the NEXT unescaped one: when it does not qualify the opening
 * `$` is plain text, which is what keeps “$5 and $10 or $x$” two prices and
 * one equation.
 */
export function matchInlineMath(
  src: string,
  pos: number,
  max = src.length
): { end: number; latex: string } | null {
  if (src[pos] !== "$") return null;
  if (src[pos + 1] === "$") {
    for (let i = pos + 2; i < max - 1; i += 1) {
      if (src[i] === "\\") {
        i += 1;
        continue;
      }
      if (src[i] === "$") {
        if (src[i + 1] !== "$") return null;
        const latex = src.slice(pos + 2, i).trim();
        return latex ? { end: i + 2, latex } : null;
      }
    }
    return null;
  }
  const first = src[pos + 1];
  if (first === undefined || pos + 1 >= max || SPACE.test(first)) return null;
  for (let i = pos + 1; i < max; i += 1) {
    if (src[i] === "\\") {
      i += 1;
      continue;
    }
    if (src[i] !== "$") continue;
    if (SPACE.test(src[i - 1])) return null;
    if (i + 1 < max && DIGIT.test(src[i + 1])) return null;
    return { end: i + 1, latex: src.slice(pos + 1, i) };
  }
  return null;
}

/**
 * The `\(latex\)` equation that starts at `pos` in `src`, or `null`. Text
 * never takes this form by itself: the serializer escapes a backslash someone
 * typed, and never writes one before a parenthesis.
 */
export function matchParenMath(
  src: string,
  pos: number,
  max = src.length
): { end: number; latex: string } | null {
  if (src[pos] !== "\\" || src[pos + 1] !== "(") return null;
  for (let i = pos + 2; i < max - 1; i += 1) {
    if (src[i] !== "\\") continue;
    if (src[i + 1] === ")") {
      const latex = src.slice(pos + 2, i).trim();
      return latex ? { end: i + 2, latex } : null;
    }
    // A second opener: the first one is never closed. Stopping here also keeps
    // a run of them from being scanned to the end once each.
    if (src[i + 1] === "(") return null;
    // `\\` is a line break in LaTeX: the `)` after it closes nothing.
    i += 1;
  }
  return null;
}

/**
 * Markdown text in which no `$` opens an equation any more: each `$` that
 * would is written `\$`. A text node that says “$x$” literally (typed, not an
 * equation) must read back as text, and an escaped dollar reads back as a
 * dollar. Prices are left alone, since they never match.
 *
 * Escaping one opener can turn a later `$` into the closer of an earlier one,
 * so the scan starts over after each escape until nothing matches.
 */
export function escapeMathDelimiters(markdown: string): string {
  if (!markdown.includes("$")) return markdown;
  let out = markdown;
  for (;;) {
    let escaped = false;
    for (let i = 0; i < out.length; i += 1) {
      if (out[i] === "\\") {
        i += 1;
        continue;
      }
      if (out[i] === "$" && matchInlineMath(out, i)) {
        out = `${out.slice(0, i)}\\${out.slice(i)}`;
        escaped = true;
        break;
      }
    }
    if (!escaped) return out;
  }
}

/**
 * Serializes one text node through `write`, then escapes the dollars of what
 * it wrote (see `escapeMathDelimiters`). It runs on the Markdown the text
 * produced, after the serializer's own escaping, so the backslashes it reads
 * are the ones a parser will see.
 */
export function writeTextEscapingMath(state: MarkdownState, write: () => void): void {
  const writer = state as MarkdownState & { out: string };
  // Flush what is pending (a closed block, a container prefix) first, so the
  // slice below holds this text alone.
  writer.write("");
  const start = writer.out.length;
  write();
  const written = writer.out.slice(start);
  if (written.includes("$")) {
    writer.out = writer.out.slice(0, start) + escapeMathDelimiters(written);
  }
}

/* ── Markdown: reading (markdown-it) ────────────────────────────────────── */

// Minimal form of the markdown-it pieces this touches — same bias as
// components/scratchpad/task-markdown.ts: the package is a transitive
// dependency of tiptap-markdown, and nothing here relies on its types.
interface MdToken {
  content: string;
  markup: string;
  block: boolean;
  map: [number, number] | null;
}
interface MdInlineState {
  src: string;
  pos: number;
  posMax: number;
  push(type: string, tag: string, nesting: number): MdToken;
}
interface MdBlockState {
  src: string;
  bMarks: number[];
  eMarks: number[];
  tShift: number[];
  sCount: number[];
  blkIndent: number;
  line: number;
  push(type: string, tag: string, nesting: number): MdToken;
}
interface MarkdownIt {
  inline: {
    ruler: {
      before(
        before: string,
        name: string,
        fn: (state: MdInlineState, silent: boolean) => boolean
      ): void;
    };
  };
  block: {
    ruler: {
      before(
        before: string,
        name: string,
        fn: (state: MdBlockState, startLine: number, endLine: number, silent: boolean) => boolean,
        options?: { alt: string[] }
      ): void;
    };
  };
  renderer: { rules: Record<string, (tokens: MdToken[], index: number) => string> };
}

const INLINE_TOKEN = "minddy_math_inline";
const BLOCK_TOKEN = "minddy_math_block";

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inlineMathRule(state: MdInlineState, silent: boolean): boolean {
  const match =
    matchInlineMath(state.src, state.pos, state.posMax) ??
    matchParenMath(state.src, state.pos, state.posMax);
  if (!match) return false;
  if (!silent) {
    const token = state.push(INLINE_TOKEN, "span", 0);
    token.content = match.latex;
    token.markup = state.src[state.pos];
  }
  state.pos = match.end;
  return true;
}

/**
 * A `$$` fence: `$$` opens a line, and the block ends on the first line that
 * ends with `$$` (`$$ x $$` on one line works too). An unclosed fence is not
 * an equation, and the lines stay a paragraph.
 */
function blockMathRule(
  state: MdBlockState,
  startLine: number,
  endLine: number,
  silent: boolean
): boolean {
  if (state.sCount[startLine] - state.blkIndent >= 4) return false;
  const start = state.bMarks[startLine] + state.tShift[startLine];
  const end = state.eMarks[startLine];
  if (state.src.slice(start, start + 2) !== "$$") return false;
  const rest = state.src.slice(start + 2, end).trim();

  const lines: string[] = [];
  let last = startLine;
  let closed = false;
  if (rest.length >= 2 && rest.endsWith("$$")) {
    lines.push(rest.slice(0, -2));
    closed = true;
  } else {
    if (rest) lines.push(rest);
    for (let line = startLine + 1; line < endLine; line += 1) {
      // A line outdented out of the container (a list item) ends the search.
      if (state.sCount[line] < state.blkIndent) break;
      const from = state.bMarks[line] + Math.min(state.tShift[line], state.blkIndent);
      const text = state.src.slice(from, state.eMarks[line]);
      if (text.trimEnd().endsWith("$$")) {
        lines.push(text.trimEnd().slice(0, -2));
        last = line;
        closed = true;
        break;
      }
      lines.push(text);
    }
  }
  const latex = lines.join("\n").trim();
  if (!closed || !latex) return false;
  if (silent) return true;
  state.line = last + 1;
  const token = state.push(BLOCK_TOKEN, "div", 0);
  token.block = true;
  token.content = latex;
  token.markup = "$$";
  token.map = [startLine, state.line];
  return true;
}

/**
 * A `\[` … `\]` block, each delimiter alone on its line. `\[x\]` on one line
 * is NOT an equation: that is how minddy writes a plain “[x]”. For the same
 * reason a blank line ends the search: paragraphs that say “[”, some text and
 * “]” are written with blank lines between them.
 */
function bracketMathRule(
  state: MdBlockState,
  startLine: number,
  endLine: number,
  silent: boolean
): boolean {
  if (state.sCount[startLine] - state.blkIndent >= 4) return false;
  const lineText = (line: number) =>
    state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]).trimEnd();
  if (lineText(startLine) !== "\\[") return false;

  const lines: string[] = [];
  for (let line = startLine + 1; line < endLine; line += 1) {
    const text = lineText(line);
    if (!text || text === "\\[" || state.sCount[line] < state.blkIndent) return false;
    if (text !== "\\]") {
      const from = state.bMarks[line] + Math.min(state.tShift[line], state.blkIndent);
      lines.push(state.src.slice(from, state.eMarks[line]));
      continue;
    }
    if (lines.length === 0) return false;
    if (silent) return true;
    state.line = line + 1;
    const token = state.push(BLOCK_TOKEN, "div", 0);
    token.block = true;
    token.content = lines.join("\n").trim();
    token.markup = "\\[";
    token.map = [startLine, state.line];
    return true;
  }
  return false;
}

// tiptap-markdown runs every `setup` before each parse, on the same instance.
const installed = new WeakSet<object>();

function mathMarkdownIt(md: MarkdownIt): void {
  if (installed.has(md)) return;
  installed.add(md);
  // Before `escape`, which would read `\(` as a parenthesis. `\$` still stays
  // a dollar: the rule is tried on the backslash first, does not match there,
  // and `escape` then takes both characters. A code span is consumed from its
  // opening backtick, so its content never reaches this rule.
  md.inline.ruler.before("escape", INLINE_TOKEN, inlineMathRule);
  const interrupts = { alt: ["paragraph", "reference", "blockquote", "list"] };
  md.block.ruler.before("fence", BLOCK_TOKEN, blockMathRule, interrupts);
  md.block.ruler.before("fence", `${BLOCK_TOKEN}_brackets`, bracketMathRule, interrupts);
  // The reading path is markdown-it → HTML → the nodes' `parseHTML`.
  md.renderer.rules[INLINE_TOKEN] = (tokens, index) =>
    `<span data-type="inline-math" data-latex="${escapeAttribute(tokens[index].content)}"></span>`;
  md.renderer.rules[BLOCK_TOKEN] = (tokens, index) =>
    `<div data-type="block-math" data-latex="${escapeAttribute(tokens[index].content)}"></div>\n`;
}

/* ── The nodes ──────────────────────────────────────────────────────────── */

const latexAttribute = () => ({
  latex: {
    default: "",
    parseHTML: (element: HTMLElement) => element.getAttribute("data-latex"),
    renderHTML: (attributes: Record<string, unknown>) => ({ "data-latex": attributes.latex }),
  },
});

/** The first `$$x$$` of the typed text that no other dollar touches. */
function typedInlineMath(text: string) {
  const pattern = /\$\$([^$\n]+?)\$\$(?!\$)/g;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (text[match.index - 1] !== "$") {
      return { index: match.index, text: match[0], data: { latex: match[1] } };
    }
    pattern.lastIndex = match.index + 1;
  }
  return null;
}

const PageInlineMath = Node.create({
  name: INLINE_MATH_NODE,
  group: "inline",
  inline: true,
  atom: true,
  addAttributes: latexAttribute,
  parseHTML() {
    return [{ tag: 'span[data-type="inline-math"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-type": "inline-math" })];
  },
  addStorage() {
    return { markdown: { serialize: inlineMathToMarkdown, parse: {} } };
  },
  addInputRules() {
    return [
      new InputRule({
        find: typedInlineMath,
        handler: ({ state, range, match }) => {
          state.tr.replaceWith(range.from, range.to, this.type.create({ latex: match.data?.latex }));
        },
      }),
    ];
  },
  addNodeView() {
    return mathNodeView(false);
  },
});

const PageBlockMath = Node.create({
  name: BLOCK_MATH_NODE,
  group: "block",
  atom: true,
  addAttributes: latexAttribute,
  parseHTML() {
    return [{ tag: 'div[data-type="block-math"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-type": "block-math" })];
  },
  addStorage(): MathEditStorage {
    return { edit: null };
  },

  addInputRules() {
    return outsideTables([
      new InputRule({
        find: /^\$\$\$([^$]+)\$\$\$$/,
        handler: ({ state, range, match }) => {
          const $from = state.doc.resolve(range.from);
          // Alone on its line, the equation takes the paragraph's place.
          const alone =
            $from.depth > 0 &&
            $from.parent.isTextblock &&
            range.from === $from.start() &&
            range.to === $from.end() &&
            $from.node(-1).canReplaceWith($from.index(-1), $from.indexAfter(-1), this.type);
          state.tr.replaceWith(
            alone ? $from.before() : range.from,
            alone ? $from.after() : range.to,
            this.type.create({ latex: match[1] })
          );
        },
      }),
    ]);
  },

  addNodeView() {
    return mathNodeView(true);
  },

  addKeyboardShortcuts() {
    return {
      // ↵ on a selected equation edits it, as a click does.
      Enter: () => {
        const { selection } = this.editor.state;
        const edit = this.editor.storage.blockMath?.edit;
        if (!edit || !(selection instanceof NodeSelection) || !isMathNode(selection.node)) {
          return false;
        }
        edit(selection.from);
        return true;
      },
    };
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("pageMathEdit"),
        props: {
          handleClickOn(view, _pos, node, nodePos, _event, direct) {
            if (!direct || !view.editable || !isMathNode(node)) return false;
            const edit = editor.storage.blockMath?.edit;
            if (!edit) return false;
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos)));
            edit(nodePos);
            return true;
          },
        },
      }),
    ];
  },
});

/* ── Selection helpers (the selection toolbar) ──────────────────────────── */

/** Whether the selection is an inline equation. */
export function inlineMathActive(editor: Editor): boolean {
  const { selection } = editor.state;
  return selection instanceof NodeSelection && selection.node.type.name === INLINE_MATH_NODE;
}

/**
 * Turns the selected text into an inline equation whose LaTeX is that text,
 * or a selected inline equation back into its LaTeX as text (selected).
 *
 * `false`, changing nothing, when there is nothing to turn: an empty or
 * whitespace-only selection, one spanning several blocks, or a schema without
 * inline equations.
 */
export function toggleInlineMath(editor: Editor): boolean {
  const type = editor.schema.nodes[INLINE_MATH_NODE];
  if (!type || !editor.isEditable) return false;
  const { state } = editor;
  const { selection } = state;

  if (selection instanceof NodeSelection && selection.node.type === type) {
    const latex = String(selection.node.attrs.latex ?? "");
    if (!latex) {
      return editor.chain().focus().deleteSelection().run();
    }
    const from = selection.from;
    const tr = state.tr.replaceWith(from, selection.to, state.schema.text(latex, selection.$from.marks()));
    tr.setSelection(TextSelection.create(tr.doc, from, from + latex.length));
    editor.view.dispatch(tr.scrollIntoView());
    editor.commands.focus();
    return true;
  }

  const { from, to, $from, $to, empty } = selection;
  if (empty || !$from.sameParent($to) || !$from.parent.inlineContent) return false;
  // A code block holds text only.
  if (!$from.parent.canReplaceWith($from.index(), $from.index(), type)) return false;
  const latex = state.doc
    .textBetween(from, to, "", (leaf) => (leaf.type === type ? String(leaf.attrs.latex ?? "") : ""))
    .trim();
  if (!latex) return false;
  const node = type.create({ latex });
  const tr = state.tr.replaceRangeWith(from, to, node);
  tr.setSelection(NodeSelection.create(tr.doc, from));
  editor.view.dispatch(tr.scrollIntoView());
  editor.commands.focus();
  return true;
}

/** Position of the empty block equation closest before `pos`, if any. */
function emptyBlockMathBefore(editor: Editor, pos: number): number | null {
  let found: number | null = null;
  editor.state.doc.descendants((node, at) => {
    if (at > pos) return false;
    if (node.type.name === BLOCK_MATH_NODE && !String(node.attrs.latex ?? "").trim()) found = at;
    return true;
  });
  return found;
}

/* ── The descriptor ─────────────────────────────────────────────────────── */

export const mathBlock: PageBlock = {
  id: "equation",
  nodeName: BLOCK_MATH_NODE,
  // Both nodes ride with the block: inline equations exist wherever the block
  // set is mounted, which is everywhere text formatting is.
  extensions: [PageBlockMath, PageInlineMath],
  icon: MATH_ICON,
  labelKey: "blockEquation",
  slash: {
    group: "advanced",
    order: 2.5,
    keywords: [
      "equation",
      "math",
      "latex",
      "katex",
      "tex",
      "formula",
      "$$",
      "équation",
      "formule",
      "mathématiques",
      "gleichung",
      "formel",
      "ecuación",
      "fórmula",
      "equazione",
      "equação",
    ],
  },
  // An equation is not a reading of the current text; it is inserted, then
  // written in its own editor.
  turnInto: false,
  insert: (editor, range) => {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertContent({ type: BLOCK_MATH_NODE, attrs: { latex: "" } })
      .run();
    const pos = emptyBlockMathBefore(editor, editor.state.selection.from);
    if (pos === null) return;
    editor.commands.setNodeSelection(pos);
    editor.storage.blockMath?.edit?.(pos);
  },
  isActive: (editor) => editor.isActive(BLOCK_MATH_NODE),
  markdown: {
    sample: "$$\n\\int_0^1 x^2 \\, dx = \\frac{1}{3}\n$$",
    toMarkdown: blockMathToMarkdown,
    fromMarkdown: (markdownit) => mathMarkdownIt(markdownit as MarkdownIt),
  },
};
