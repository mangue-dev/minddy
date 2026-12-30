import type { Editor } from "@tiptap/core";
import type { Mark, Node } from "@tiptap/pm/model";
import { MarkdownSerializerState } from "prosemirror-markdown";

/** The marks CommonMark says with delimiters, and the tag that says the same. */
const TAGS: Record<string, string> = { bold: "strong", italic: "em", strike: "s" };

/** A mark written with delimiters: where each one starts in the output. */
interface DelimitedRun {
  tag: string;
  delimiter: string;
  open: number;
  close: number;
}

const isBlank = (char: string | undefined) => !char || /\s/u.test(char);
const isPunctuation = (char: string | undefined) => !!char && /[\p{P}\p{S}]/u.test(char);

const State = MarkdownSerializerState as unknown as new (
  nodes: unknown,
  marks: unknown,
  options: { hardBreakNodeName: string }
) => MarkdownSerializerState;

/**
 * How bold, italic and strikethrough are written (MIN-1426).
 *
 * CommonMark does not read every `**` as bold: between a letter and a
 * punctuation sign, as in `a**<u>b</u>**c`, it is plain text. tiptap-markdown
 * repairs that by moving the delimiter one character at a time until it
 * counts, straight into whatever comes next: a tag (`a<**u>b</u**>c`), an
 * equation, a mention, another delimiter. The text was damaged for every
 * reader of the Markdown, and for the next editor that opened it.
 *
 * Here a delimiter never moves. A mark that delimiters cannot say where it
 * stands is written as its tag, which every reader of ours and every forge
 * understands: `a<strong><u>b</u></strong>c`. All others are written as before.
 */
class TaggingState extends State {
  declare out: string;
  /** Set by a table while it writes its cells; read by the line break. */
  inTable = false;
  private runs: DelimitedRun[] = [];

  override markString(mark: Mark, open: boolean, parent: Node, index: number): string {
    const written = super.markString(mark, open, parent, index);
    const tag = TAGS[mark.type.name];
    if (tag) {
      // The line break and prefix owed by the previous block come first.
      this.write("");
      if (open) this.runs.push({ tag, delimiter: written, open: this.out.length, close: -1 });
      else {
        const run = this.runs.findLast((candidate) => candidate.tag === tag && candidate.close < 0);
        if (run) run.close = this.out.length;
      }
    }
    return written;
  }

  override renderInline(parent: Node, fromBlockStart?: boolean): void {
    const outer = this.runs;
    this.runs = [];
    super.renderInline(parent, fromBlockStart);
    this.trimRuns();
    this.tagUnreadableRuns();
    this.runs = outer;
  }

  /**
   * Spaces at the edge of a mark go outside it, where a delimiter is read, and
   * a mark around something that writes nothing (an empty equation) goes away.
   * Innermost first, so each one meets the spaces the previous one let out.
   */
  private trimRuns(): void {
    for (const run of [...this.runs].reverse()) {
      const start = run.open + run.delimiter.length;
      const content = this.out.slice(start, run.close);
      if (!content.trim()) {
        this.rewrite(run, "", "");
        continue;
      }
      const leading = /^[^\S\n]*/.exec(content)![0];
      const trailing = /[^\S\n]*$/.exec(content)![0];
      if (!leading && !trailing) continue;
      this.out = this.out.slice(0, run.open) + leading + run.delimiter
        + content.slice(leading.length, content.length - trailing.length)
        + run.delimiter + trailing + this.out.slice(run.close + run.delimiter.length);
      run.open += leading.length;
      run.close -= trailing.length;
    }
  }

  /** One mark at a time: a tag changes what the delimiters beside it touch. */
  private tagUnreadableRuns(): void {
    for (;;) {
      const run = this.runs.find(({ open, close }) =>
        !this.flanks(open, "open") || !this.flanks(close, "close"));
      if (!run) return;
      this.rewrite(run, `<${run.tag}>`, `</${run.tag}>`);
    }
  }

  /**
   * Whether the delimiter at `offset` can open or close there, by the
   * CommonMark rule (https://spec.commonmark.org/0.31.2/#left-flanking-delimiter-run).
   * Adjacent delimiters of the same sign count as one.
   */
  private flanks(offset: number, side: "open" | "close"): boolean {
    const sign = this.out[offset];
    let start = offset;
    let end = offset;
    while (this.out[start - 1] === sign) start -= 1;
    while (this.out[end] === sign) end += 1;
    const before = /.$/su.exec(this.out.slice(Math.max(0, start - 2), start))?.[0];
    const after = /^./su.exec(this.out.slice(end, end + 2))?.[0];
    const [inside, outside] = side === "open" ? [after, before] : [before, after];
    return !isBlank(inside) && (!isPunctuation(inside) || isBlank(outside) || isPunctuation(outside));
  }

  private rewrite(run: DelimitedRun, open: string, close: string): void {
    this.runs = this.runs.filter((other) => other !== run);
    // The end first, so the offset of the start still holds.
    this.replaceDelimiter(run.close, run.delimiter.length, close);
    this.replaceDelimiter(run.open, run.delimiter.length, open);
  }

  private replaceDelimiter(offset: number, length: number, text: string): void {
    this.out = this.out.slice(0, offset) + text + this.out.slice(offset + length);
    const moved = (position: number) => (position > offset ? position + text.length - length : position);
    for (const run of this.runs) {
      run.open = moved(run.open);
      run.close = moved(run.close);
    }
  }
}

/** The serializer tiptap-markdown leaves in the editor's storage. */
interface Serializer {
  nodes: unknown;
  marks: unknown;
  serialize(content: unknown): string;
}

const serializerOf = (editor: Editor) =>
  (editor.storage as unknown as { markdown: { serializer: Serializer } }).markdown.serializer;

/** Make every Markdown an editor writes (saved, copied, compared) go through `TaggingState`. */
export function installMarkdownWriter(editor: Editor): void {
  const serializer = serializerOf(editor);
  serializer.serialize = (content) => {
    const state = new TaggingState(serializer.nodes, serializer.marks, { hardBreakNodeName: "hardBreak" });
    state.renderContent(content as Node);
    return state.out;
  };
}

/**
 * The document as it was written before MIN-1426, by tiptap-markdown itself:
 * what tells a Markdown saved then from one somebody rewrote since.
 */
export function markdownBeforeTags(editor: Editor): string {
  const serializer = serializerOf(editor);
  const { serialize } = Object.getPrototypeOf(serializer) as Serializer;
  return serialize.call(serializer, editor.state.doc);
}
