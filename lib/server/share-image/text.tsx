import type { CSSProperties } from "react";
import { DISPLAY, MONO, TEXT, type Measure } from "./fonts";
import { trackedWidth } from "./headline";
import { COLORS } from "./theme";

/** Letter spacing of the labels, in em; the headlines set their own. */
export const LABEL_TRACKING = -0.02;

const WEIGHTS = { regular: 400, medium: 500, semibold: 600 } as const;

/** One line of text: every break on these images is decided before drawing. */
export function Text({ children, size, weight = "medium", color = COLORS.ink, tracking = LABEL_TRACKING, lineHeight, font = "display" }: {
  children: string;
  size: number;
  weight?: keyof typeof WEIGHTS;
  color?: string;
  tracking?: number;
  lineHeight?: number;
  font?: "display" | "text" | "mono";
}) {
  const style: CSSProperties = {
    display: "flex",
    flexShrink: 0,
    whiteSpace: "pre",
    fontFamily: { display: DISPLAY, text: TEXT, mono: MONO }[font],
    fontWeight: WEIGHTS[weight],
    fontSize: size,
    color,
    letterSpacing: tracking * size,
    ...(lineHeight === undefined ? {} : { lineHeight }),
  };
  return <div style={style}>{children}</div>;
}

/**
 * A headline's words, each in a box of its measured width. Satori draws the
 * kerning but leaves it out of the width of a word, which at this size opens a
 * visible gap after a word that starts with "To" or "Vo".
 */
export function HeadlineText({ children, size, tracking, color, measure }: {
  children: string;
  size: number;
  tracking: number;
  color?: string;
  measure: Measure;
}) {
  return (
    <div style={{ display: "flex", flexShrink: 0, gap: labelWidth(measure, " ", size, tracking) }}>
      {children.split(" ").map((word, index) => (
        <div key={index} style={{ display: "flex", flexShrink: 0, width: labelWidth(measure, word, size, tracking) }}>
          <Text size={size} tracking={tracking} lineHeight={1} color={color}>{word}</Text>
        </div>
      ))}
    </div>
  );
}

/** Width of a label in pixels. */
export function labelWidth(measure: Measure, text: string, size: number, tracking = LABEL_TRACKING): number {
  return trackedWidth(measure, text, tracking) * size;
}
