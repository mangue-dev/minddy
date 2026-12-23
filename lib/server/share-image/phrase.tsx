import type { ShareHighlightIcon, ShareHighlightTone } from "@/lib/documentation-core.mjs";
import { Art } from "./art";
import type { Measure } from "./fonts";
import { layoutHeadline, trackedWidth, type Atom, type HeadlineBox, type HeadlineLayout, type Piece } from "./headline";
import { Logo } from "./logo";
import { HeadlineText, Text } from "./text";
import { COLORS, PILL_TONES } from "./theme";

/**
 * The sentence card (MIN-1256): one large title on a plain surface, with its key
 * words in colored pills. The documentation, the comparisons and the legal pages
 * use it.
 */

export interface PillStyle {
  tone: ShareHighlightTone;
  icon?: ShareHighlightIcon;
}

/** Proportions of the headline, in em. */
const TRACKING = -0.05;
const LINE_GAP = 0.12;
const WORD_GAP = 0.22;
const PILL = { top: 0.07, right: 0.24, bottom: 0.11, left: 0.2, gap: 0.17, icon: 0.72, radius: 0.3 };
const PILL_HEIGHT = 1 + PILL.top + PILL.bottom;

type Pills = Readonly<Record<string, PillStyle>>;

function pieceWidth(piece: Piece, pills: Pills, measure: Measure): number {
  const text = trackedWidth(measure, piece.text, TRACKING);
  if (!piece.pill) return text;
  const icon = pills[piece.pill]?.icon ? PILL.icon + PILL.gap : 0;
  return PILL.left + icon + text + PILL.right;
}

interface Run extends Piece {
  /** A space parts it from the run before it. */
  spaced: boolean;
}

/** Words that follow one another share one box, so the font sets their spaces and kerning. */
function lineRuns(line: Atom[]): Run[] {
  const runs: Run[] = [];
  line.forEach((atom, position) => atom.forEach((piece, index) => {
    const spaced = position > 0 && index === 0;
    const previous = runs.at(-1);
    if (previous && !previous.pill && !piece.pill) previous.text += (spaced ? " " : "") + piece.text;
    else runs.push({ ...piece, spaced });
  }));
  return runs;
}

const lineHeight = (line: Atom[]) => (line.some((atom) => atom.some(({ pill }) => pill)) ? PILL_HEIGHT : 1);

export function phraseBox(pills: Pills, measure: Measure): HeadlineBox {
  return {
    widthOf: (line) =>
      lineRuns(line).reduce((width, run) => width + (run.spaced ? WORD_GAP : 0) + pieceWidth(run, pills, measure), 0),
    heightOf: (lines) => lines.reduce((sum, line) => sum + lineHeight(line), 0) + LINE_GAP * (lines.length - 1),
    maxWidth: 1064,
    maxHeight: 404,
    sizes: [150, 138, 112, 88],
    tallerFrom: [1, 0.92, 0.92, 1.15],
    breakFrom: 0.97,
  };
}

export function layoutPhrase(atoms: Atom[], pills: Pills, measure: Measure): HeadlineLayout {
  return layoutHeadline(atoms, phraseBox(pills, measure));
}

function Pill({ text, style, size, measure }: { text: string; style: PillStyle; size: number; measure: Measure }) {
  const { background, color } = PILL_TONES[style.tone];
  return (
    <div
      style={{
        display: "flex", alignItems: "center", flexShrink: 0, gap: PILL.gap * size, background, borderRadius: PILL.radius * size,
        padding: `${PILL.top * size}px ${PILL.right * size}px ${PILL.bottom * size}px ${PILL.left * size}px`,
      }}
    >
      {style.icon ? <Art name={style.icon} width={PILL.icon * size} color={color} /> : null}
      <HeadlineText size={size} tracking={TRACKING} color={color} measure={measure}>{text}</HeadlineText>
    </div>
  );
}

export function PhraseCard({ headline, pills, tag, measure }: {
  headline: HeadlineLayout;
  pills: Pills;
  tag?: string;
  measure: Measure;
}) {
  const { size, lines } = headline;
  return (
    <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", background: COLORS.paper }}>
      <div style={{ position: "absolute", left: 72, top: 60, display: "flex" }}><Logo /></div>
      {tag ? (
        <div style={{ position: "absolute", right: 72, top: 60, height: 68, display: "flex", alignItems: "center" }}>
          <Text size={40} color={COLORS.muted}>{tag}</Text>
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 68, bottom: 58, display: "flex", flexDirection: "column", gap: LINE_GAP * size }}>
        {lines.map((line, row) => (
          <div key={row} style={{ display: "flex", alignItems: "center" }}>
            {lineRuns(line).map(({ text, pill, spaced }, column) => (
              <div key={column} style={{ display: "flex", flexShrink: 0, marginLeft: spaced ? WORD_GAP * size : 0 }}>
                {pill
                  ? <Pill text={text} style={pills[pill]} size={size} measure={measure} />
                  : <HeadlineText size={size} tracking={TRACKING} measure={measure}>{text}</HeadlineText>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
