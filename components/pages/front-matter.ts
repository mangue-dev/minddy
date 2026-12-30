import { Extension } from "@tiptap/core";

/**
 * The YAML header of a note (Obsidian, a static site, a skill file), read as a
 * `yaml` code block (MIN-1421). Markdown has no such thing: the opening `---`
 * was a divider, and the closing one turned the properties into a heading.
 *
 * The rule must not take a page that opens on a divider. It therefore applies
 * to the very first line only, wants a `key:` right below it, and gives up on
 * the first line that YAML could not hold at that place: a sentence is text,
 * even between two dividers. minddy itself always writes a blank line after a
 * divider.
 */

// Minimal form of the markdown-it pieces this touches, as in blocks/math.ts.
interface MdBlockState {
  src: string;
  bMarks: number[];
  eMarks: number[];
  level: number;
  line: number;
  push(type: string, tag: string, nesting: number): {
    content: string;
    info: string;
    markup: string;
    map: [number, number] | null;
  };
}
interface MarkdownIt {
  block: {
    ruler: {
      before(
        before: string,
        name: string,
        fn: (state: MdBlockState, startLine: number, endLine: number, silent: boolean) => boolean
      ): void;
    };
  };
}

const DELIMITER = /^---[ \t]*$/;
/** `key:`, `my key: value`, `"key": value`. */
const KEY = /^["']?[\p{L}\p{N}_][^:]*:(?:\s|$)/u;
/** What else may start a line: an indent, a list item, a comment, or the end
    of a bracketed value. */
const CONTINUATION = /^(?:\s|-(?:\s|$)|#|[\]}]|$)/;

function frontMatterRule(
  state: MdBlockState,
  startLine: number,
  endLine: number,
  silent: boolean
): boolean {
  // Level 0: the first line of a quote or of a list item is not the text's.
  if (startLine !== 0 || state.level !== 0) return false;
  const lineText = (line: number) => state.src.slice(state.bMarks[line], state.eMarks[line]);
  if (!DELIMITER.test(lineText(0)) || endLine < 3 || !KEY.test(lineText(1))) return false;

  let close = 2;
  while (close < endLine && !DELIMITER.test(lineText(close))) {
    const text = lineText(close);
    if (!KEY.test(text) && !CONTINUATION.test(text)) return false;
    close += 1;
  }
  if (close >= endLine) return false;
  if (silent) return true;

  state.line = close + 1;
  // A `fence` token: from here on it is the code block markdown-it knows.
  const token = state.push("fence", "code", 0);
  token.info = "yaml";
  token.content = `${state.src.slice(state.bMarks[1], state.eMarks[close - 1])}\n`;
  token.markup = "```";
  token.map = [0, state.line];
  return true;
}

// tiptap-markdown runs every `setup` before each parse, on the same instance.
const installed = new WeakSet<object>();

export const FrontMatter = Extension.create({
  name: "frontMatter",
  addStorage() {
    return {
      markdown: {
        parse: {
          setup(markdownit: unknown) {
            const md = markdownit as MarkdownIt;
            if (installed.has(md)) return;
            installed.add(md);
            md.block.ruler.before("hr", "minddy_front_matter", frontMatterRule);
          },
        },
      },
    };
  },
});
