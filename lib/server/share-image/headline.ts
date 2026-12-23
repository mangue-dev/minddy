import type { Measure } from "./fonts";

/**
 * Line breaking and sizing of the sharing images' headlines (MIN-1256).
 *
 * Titles come from the catalogs and the manual in six languages, so no line
 * break is written down: each headline takes the largest size at which it fits,
 * over the best breaks for its words. Everything here is in em, against the
 * measured widths of the font, and has no drawing in it.
 */

export interface Piece {
  text: string;
  /** Name of the tag around this text in the message, for a pill. */
  pill?: string;
}

/** What a line cannot break: a word, a pill, or both when no space parts them. */
export type Atom = Piece[];

export interface HeadlineLayout {
  size: number;
  lines: Atom[][];
}

const TAG = /<(\w+)>(.*?)<\/\1>/g;

/** Splits `The <accent>open source</accent> tracker` into words and pills. */
export function parseHeadline(message: string): Atom[] {
  const pieces: Piece[] = [];
  let end = 0;
  for (const match of message.matchAll(TAG)) {
    pieces.push({ text: message.slice(end, match.index) }, { text: match[2].trim(), pill: match[1] });
    end = match.index + match[0].length;
  }
  pieces.push({ text: message.slice(end) });

  const atoms: Atom[] = [];
  let glued = false;
  const push = (piece: Piece) => {
    if (glued) atoms[atoms.length - 1].push(piece);
    else atoms.push([piece]);
    glued = true;
  };
  for (const piece of pieces) {
    if (piece.pill) {
      push(piece);
      continue;
    }
    // Only plain spaces break a line: a no-break space keeps its words together.
    for (const part of piece.text.split(/( +)/)) {
      if (part === "") continue;
      if (part.startsWith(" ")) glued = false;
      else push({ text: part });
    }
  }
  return atoms;
}

/** Every way to cut `atoms` into `count` lines. Headlines are short enough to try them all. */
function* partitions(atoms: Atom[], count: number): Generator<Atom[][]> {
  if (count === 1) {
    yield [atoms];
    return;
  }
  for (let first = 1; first <= atoms.length - count + 1; first++) {
    for (const rest of partitions(atoms.slice(first), count - 1)) yield [atoms.slice(0, first), ...rest];
  }
}

const lastWord = (line: Atom[]) => line.at(-1)?.at(-1);

/** Lines, except the last, that leave a short word hanging: "to", "de", "for". */
function hangingWords(lines: Atom[][]): number {
  return lines.slice(0, -1).filter((line) => {
    const word = lastWord(line);
    return word !== undefined && !word.pill && word.text.length <= 4;
  }).length;
}

export interface HeadlineBox {
  /** Width of a line in em, gaps and pill padding included. */
  widthOf: (line: Atom[]) => number;
  /** Height of the whole block in em. */
  heightOf: (lines: Atom[][]) => number;
  maxWidth: number;
  maxHeight: number;
  /** Largest size allowed for one line, two lines, and so on. */
  sizes: readonly number[];
  /**
   * By line count, the size a block needs, relative to a shorter one, to
   * replace it. Above 1, a line is added only for clearly larger text; below 1,
   * the headline accepts a little less to fill its height.
   */
  tallerFrom: readonly number[];
  /** Share of the largest size a better line break may cost, such as 0.92. */
  breakFrom: number;
}

export function layoutHeadline(atoms: Atom[], box: HeadlineBox): HeadlineLayout {
  let best: HeadlineLayout | undefined;
  for (let count = 1; count <= Math.min(box.sizes.length, atoms.length); count++) {
    const candidates = [...partitions(atoms, count)].map((lines) => {
      const widths = lines.map(box.widthOf);
      return {
        lines,
        size: Math.floor(Math.min(box.sizes[count - 1], box.maxWidth / Math.max(...widths), box.maxHeight / box.heightOf(lines))),
        hanging: hangingWords(lines),
        raggedness: widths.reduce((sum, width) => sum + width * width, 0),
      };
    });
    // Among breaks of nearly the same size, the one that reads best.
    const largest = Math.max(...candidates.map(({ size }) => size));
    const [choice] = candidates
      .filter(({ size }) => size >= largest * box.breakFrom)
      .sort((a, b) => a.hanging - b.hanging || a.raggedness - b.raggedness || b.size - a.size);
    if (!best || choice.size >= best.size * box.tallerFrom[count - 1]) {
      best = { size: choice.size, lines: choice.lines };
    }
  }
  if (!best) throw new Error("A sharing image needs a title");
  return best;
}

/** Width in em of a text set with a letter spacing in em. */
export function trackedWidth(measure: Measure, text: string, tracking: number): number {
  return measure(text) + tracking * [...text].length;
}

/** The size of a label: its design size, or less when a language needs more room. */
export function fitSize(width: number, size: number, maxWidth: number): number {
  return Math.min(size, Math.floor((maxWidth / width) * 10) / 10);
}
