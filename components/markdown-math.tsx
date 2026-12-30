"use client";

import { useSyncExternalStore, type ComponentType } from "react";
import { loadMath, mathHtml, mathReady } from "@/lib/math-render";
import { matchInlineMath, matchParenMath, readMathBlock } from "@/lib/math-syntax";

/**
 * Equations in Markdown that is only read: comments, pull requests, files, the
 * messages sent to Numo and its answers (MIN-1425). They follow the rules of
 * the editor (lib/math-syntax.ts), which `remark-math` does not: it reads two
 * prices as an equation, and neither `\(…\)` nor `\[`.
 *
 * `remarkMath` reads them into `<code class="language-minddy-math-…">`, a shape
 * every sanitizer lets through, and `rehypeMath`, which must run after it,
 * hands them to `MATH_COMPONENTS`.
 */

/* ── Micromark: finding the equations ───────────────────────────────────── */

// Minimal form of the micromark pieces this touches, a transitive dependency
// of react-markdown and Streamdown: nothing here relies on its types.
type Code = number | null;
type State = (code: Code) => State | undefined;
interface Token {
  type: string;
}
interface Place {
  line: number;
  column: number;
}
interface Effects {
  enter(type: string): Token;
  exit(type: string): Token;
  consume(code: Code): void;
}
interface TokenizeContext {
  interrupt?: boolean;
  parser: { lazy: Record<number, boolean> };
  now(): Place;
}
interface Construct {
  name: string;
  concrete?: boolean;
  tokenize(this: TokenizeContext, effects: Effects, ok: State, nok: State): State;
}

const INLINE = "minddyMathInline";
const BLOCK = "minddyMathBlock";
const TEXT = "minddyMathText";
const DOLLAR = 36;
const BACKSLASH = 92;

const isLineEnding = (code: Code): boolean => code !== null && code < -2;

/** The character of a code. Below zero, micromark has its own: line endings, a
    tab, and the spaces that fill one up, which are not in the source. */
function charOf(code: Code): string {
  if (code === null || code === -1) return "";
  if (code < -2) return "\n";
  return code === -2 ? "\t" : String.fromCharCode(code);
}

/** Consumes a character inside an equation, whose lines are tokens of their
    own. `open` says whether the current one is; returns whether it still is. */
function consumeIn(effects: Effects, code: Code, open: boolean): boolean {
  if (isLineEnding(code)) {
    if (open) effects.exit(TEXT);
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return false;
  }
  if (!open) effects.enter(TEXT);
  effects.consume(code);
  return true;
}

/** `$…$`, `$$…$$` and `\(…\)` in a line. The text is read up to each delimiter
    that may close it, where the shared rule decides. */
const inlineMath: Construct = {
  name: INLINE,
  tokenize(effects, ok, nok) {
    let source = "";
    // The character before is a backslash that escapes the next one.
    let escaped = false;
    // The text read so far ends with a possible closing delimiter.
    let closing = false;
    let open = false;

    const next: State = (code) => {
      if (closing) {
        const read = source + charOf(code);
        const match = matchInlineMath(read, 0) ?? matchParenMath(source, 0);
        if (!match) return nok(code);
        if (match.end === source.length) {
          effects.exit(TEXT);
          effects.exit(INLINE);
          return ok(code);
        }
        // The first dollar of a closing `$$`: the second one follows.
      }
      if (code === null) return nok(code);
      const char = charOf(code);
      const parens = source.startsWith("\\");
      if (source === "\\" && char !== "(") return nok(code);
      // A second opener: the first `\(` is never closed.
      if (parens && source.length > 1 && escaped && char === "(") return nok(code);
      closing = parens
        ? source.length > 1 && escaped && char === ")"
        : char === "$" && !escaped && source.length > 1;
      escaped = char === "\\" && !escaped;
      source += char;
      open = consumeIn(effects, code, open);
      return next;
    };
    return (code) => {
      effects.enter(INLINE);
      return next(code);
    };
  },
};

/** The column a piece of a line ends on, tabs included. */
function widthOf(text: string): number {
  let width = 0;
  for (const char of text) width += char === "\t" ? 4 - (width % 4) : 1;
  return width;
}

/**
 * The last line of the block equation that opens at this place of the source
 * (line and column from 1), or `null`.
 *
 * Micromark gives a construct one line at a time, and a block equation must be
 * known from its first one: its lines are not Markdown (`- b` is a term, not a
 * list), unless it is never closed. So the source is read ahead, without the
 * `>` and the indent of the containers the equation is in. An indent it cannot
 * tell is left to the tokenizer, which gives up when the container ends.
 */
function lastLineOfBlock(lines: string[], { line, column }: Place): number | null {
  const opening = lines[line - 1] ?? "";
  const at = column - 1;
  const quotes = opening.slice(0, at).split(">");
  const depth = quotes.length - 1;
  const inner = quotes[depth];
  // On the line of a list marker, the text starts where the item does.
  const indent = /\S/.test(inner) ? widthOf(inner) : 0;
  const block = readMathBlock((index) => {
    if (index === line - 1) return opening.slice(at);
    let text = lines[index];
    if (text === undefined) return null;
    for (let quote = 0; quote < depth; quote += 1) {
      const marker = /^\s*> ?/.exec(text);
      if (!marker) return null;
      text = text.slice(marker[0].length);
    }
    if (indent && text.trim() && widthOf(/^\s*/.exec(text)?.[0] ?? "") < indent) return null;
    return text;
  }, line - 1);
  return block && block.last + 1;
}

/** A `$$` or `\[` block, from its first line to its last. */
const blockMath = (source: { lines: string[] }): Construct => ({
  name: BLOCK,
  // Its lines open no list and no quote.
  concrete: true,
  tokenize(effects, ok, nok) {
    const last = lastLineOfBlock(source.lines, this.now());
    let open = false;

    const inLine: State = (code) => {
      const ending = isLineEnding(code);
      if ((ending || code === null) && this.now().line === last) {
        if (open) effects.exit(TEXT);
        effects.exit(BLOCK);
        return ok(code);
      }
      // The container ends before the equation does.
      if (code === null) return nok(code);
      open = consumeIn(effects, code, open);
      return ending ? lineStart : inLine;
    };
    const lineStart: State = (code) => (this.parser.lazy[this.now().line] ? nok(code) : inLine(code));

    return (code) => {
      if (last === null) return nok(code);
      // Only asked whether an equation ends the paragraph above.
      if (this.interrupt) return ok(code);
      effects.enter(BLOCK);
      return inLine(code);
    };
  },
});

/* ── Markdown to HTML ───────────────────────────────────────────────────── */

interface CompileContext {
  data: { inTable?: boolean };
  enter(node: unknown, token: Token): void;
  exit(token: Token): void;
  sliceSerialize(token: Token): string;
}

const CLASS = { inline: "language-minddy-math-inline", block: "language-minddy-math-block" };

function mathNode(context: CompileContext, token: Token, kind: keyof typeof CLASS, latex: string) {
  context.enter({
    type: "minddyMath",
    data: {
      hName: "code",
      hProperties: { className: [CLASS[kind]] },
      hChildren: [{ type: "text", value: latex }],
    },
  }, token);
}

const fromMarkdown = {
  enter: {
    [INLINE](this: CompileContext, token: Token) {
      const text = this.sliceSerialize(token);
      const latex = (matchInlineMath(text, 0) ?? matchParenMath(text, 0))?.latex ?? text;
      // A cell escapes its pipes, for the table and not for the equation.
      mathNode(this, token, "inline", this.data.inTable ? latex.replace(/\\\|/g, "|") : latex);
    },
    [BLOCK](this: CompileContext, token: Token) {
      const lines = this.sliceSerialize(token).split(/\r\n|\n|\r/);
      mathNode(this, token, "block", readMathBlock((index) => lines[index] ?? null, 0)?.latex ?? "");
    },
  },
  exit: {
    [INLINE](this: CompileContext, token: Token) { this.exit(token); },
    [BLOCK](this: CompileContext, token: Token) { this.exit(token); },
  },
};

interface MarkdownProcessor {
  data(): Record<string, unknown>;
  parser?: (document: string, file: never) => unknown;
}

/** Remark plugin: reads the equations of a text. */
export function remarkMath(this: unknown) {
  const processor = this as MarkdownProcessor;
  const source: { lines: string[] } = { lines: [] };
  const parse = processor.parser;
  processor.parser = (document, file) => {
    source.lines = document.split(/\r\n|\n|\r/);
    return parse?.(document, file);
  };
  const data = processor.data();
  const add = (field: string, extension: unknown) => {
    data[field] = [...((data[field] as unknown[] | undefined) ?? []), extension];
  };
  const block = blockMath(source);
  add("micromarkExtensions", {
    text: { [DOLLAR]: inlineMath, [BACKSLASH]: inlineMath },
    flow: { [DOLLAR]: block, [BACKSLASH]: block },
  });
  add("fromMarkdownExtensions", fromMarkdown);
}

/* ── HTML to KaTeX ──────────────────────────────────────────────────────── */

const ELEMENT = "minddy-math";

type HastNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

/** Rehype plugin, after the sanitizer and whatever scans the text: an equation
    is not searched for mentions. */
export function rehypeMath() {
  const visit = (node: HastNode) => {
    // A fenced block may name any language, this one included.
    if (node.tagName === "pre") return;
    node.children?.forEach((child, index, children) => {
      const className = child.tagName === "code" ? child.properties?.className : undefined;
      const classes = Array.isArray(className) ? className : [];
      const display = classes.includes(CLASS.block);
      if (!display && !classes.includes(CLASS.inline)) return visit(child);
      const latex = child.children?.map((text) => text.value ?? "").join("") ?? "";
      children[index] = {
        type: "element",
        tagName: ELEMENT,
        properties: { dataLatex: latex, dataDisplay: String(display) },
        children: [],
      };
    });
  };
  return visit;
}

const subscribe = (notify: () => void) => {
  // The LaTeX stays readable when KaTeX does not load (offline).
  loadMath().then(notify, () => {});
  return () => {};
};

/** An equation, drawn as in the editor (components/pages/blocks/math.ts). Its
    attributes are the ones the editor reads back from pasted HTML. */
function MarkdownMath({ node }: { node?: { properties?: Record<string, unknown> } }) {
  const latex = String(node?.properties?.dataLatex ?? "");
  const display = node?.properties?.dataDisplay === "true";
  const ready = useSyncExternalStore(subscribe, mathReady, () => false);
  const html = ready ? mathHtml(latex, display) : null;
  const content = html === null
    ? { children: latex }
    : { dangerouslySetInnerHTML: { __html: html } };
  if (!display) {
    return <span className="page-math page-math-inline" data-type="inline-math" data-latex={latex} {...content} />;
  }
  return (
    <div className="page-math page-math-block" data-type="block-math" data-latex={latex}>
      <div className="page-math-scroll" {...content} />
    </div>
  );
}

export const MATH_COMPONENTS: Record<typeof ELEMENT, ComponentType<Record<string, unknown>>> = { [ELEMENT]: MarkdownMath };
