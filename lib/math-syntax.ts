/**
 * How minddy reads an equation in Markdown. The editor (markdown-it,
 * components/pages/blocks/math.ts) and the read-only renderers (micromark,
 * components/markdown-math.tsx) share these rules, so a text shows the same
 * equations while it is written and once it is posted (MIN-1425).
 *
 * `$…$` follows Pandoc's `tex_math_dollars`: no whitespace just inside the
 * delimiters and no digit right after the closing `$`, so “costs $5 and $10”
 * stays text. The LaTeX delimiters agents write are read too: `\(…\)` in a
 * line, `\[` and `\]` each alone on theirs (MIN-1421).
 */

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
 * The block equation that opens on line `start`, or `null`. `line` returns a
 * line without what its container (a quote, a list item) puts before it, or
 * `null` once the container ends.
 *
 * - `$$` opens a line, and the block ends on the first line that ends with
 *   `$$` (`$$ x $$` on one line works too). An unclosed fence is not an
 *   equation.
 * - `\[` and `\]` stand each alone on their line. `\[x\]` on one line is NOT an
 *   equation: that is how minddy writes a plain “[x]”. For the same reason a
 *   blank line ends the search: paragraphs that say “[”, some text and “]” are
 *   written with blank lines between them.
 */
export function readMathBlock(
  line: (index: number) => string | null,
  start: number
): { last: number; latex: string } | null {
  const opener = line(start)?.trim() ?? "";
  const lines: string[] = [];
  const block = (last: number) => {
    const latex = lines.join("\n").trim();
    return latex ? { last, latex } : null;
  };

  if (opener === "\\[") {
    for (let index = start + 1; ; index += 1) {
      const text = line(index);
      const trimmed = text?.trim();
      if (text === null || !trimmed || trimmed === "\\[") return null;
      if (trimmed === "\\]") return block(index);
      lines.push(text);
    }
  }

  if (!opener.startsWith("$$")) return null;
  const rest = opener.slice(2).trim();
  if (rest.length >= 2 && rest.endsWith("$$")) {
    lines.push(rest.slice(0, -2));
    return block(start);
  }
  if (rest) lines.push(rest);
  for (let index = start + 1; ; index += 1) {
    const text = line(index)?.trimEnd();
    if (text === undefined) return null;
    if (text.endsWith("$$")) {
      lines.push(text.slice(0, -2));
      return block(index);
    }
    lines.push(text);
  }
}
