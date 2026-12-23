import type { ReactElement } from "react";
import type { Measure } from "./fonts";
import { layoutHeadline, trackedWidth, type Atom, type HeadlineBox, type HeadlineLayout } from "./headline";
import { Logo } from "./logo";
import { HeadlineText } from "./text";
import { COLORS } from "./theme";

/**
 * The mosaic card (MIN-1256): the title alone in the middle, the logo in its own
 * cell, and eight cells around them that show the product. The outer cells
 * overhang the canvas, so the grid reads as part of a larger one.
 */

export interface MosaicCell {
  background?: string;
  content: ReactElement;
}

/** Cells a page fills. The accent cell is always lavender, the logo and title always white. */
export interface MosaicCells {
  top: MosaicCell;
  topRight: MosaicCell;
  left: MosaicCell;
  accent: ReactElement;
  right: MosaicCell;
  numo: MosaicCell;
  bottom: MosaicCell;
  bottomRight: MosaicCell;
}

/** Position of a cell, then the padding that keeps its content on the canvas. */
interface Area { left: number; top: number; width: number; height: number; padding: string }

const AREAS = {
  logo: { left: -70, top: -60, width: 400, height: 206, padding: "60px 0 0 70px" },
  top: { left: 342, top: -60, width: 430, height: 206, padding: "60px 0 0 0" },
  topRight: { left: 784, top: -60, width: 490, height: 206, padding: "60px 74px 0 0" },
  left: { left: -70, top: 158, width: 280, height: 320, padding: "0 0 0 70px" },
  center: { left: 222, top: 158, width: 756, height: 320, padding: "0" },
  accent: { left: 990, top: 158, width: 280, height: 154, padding: "0 70px 0 0" },
  right: { left: 990, top: 324, width: 280, height: 154, padding: "0 70px 0 0" },
  numo: { left: -70, top: 490, width: 280, height: 220, padding: "0 0 80px 70px" },
  bottom: { left: 222, top: 490, width: 430, height: 220, padding: "0 0 80px 0" },
  bottomRight: { left: 664, top: 490, width: 610, height: 220, padding: "0 74px 80px 0" },
} as const satisfies Record<string, Area>;

/** Room each text cell leaves its content, margins deducted. */
export const CELL_WIDTH = { top: 402, topRight: 392, bottom: 402, bottomRight: 484 } as const;

const TITLE_TRACKING = -0.055;

export function mosaicBox(measure: Measure): HeadlineBox {
  const width = (line: Atom[]) => trackedWidth(measure, lineText(line), TITLE_TRACKING);
  return {
    widthOf: width,
    heightOf: (lines) => lines.length,
    maxWidth: 680,
    maxHeight: 264,
    sizes: [112, 112, 84],
    tallerFrom: [1, 1.15, 1.15],
    breakFrom: 0.92,
  };
}

const lineText = (line: Atom[]) => line.map((atom) => atom.map(({ text }) => text).join("")).join(" ");

export function layoutMosaicTitle(atoms: Atom[], measure: Measure): HeadlineLayout {
  return layoutHeadline(atoms, mosaicBox(measure));
}

function Cell({ area, background = COLORS.white, children }: { area: keyof typeof AREAS; background?: string; children: ReactElement }) {
  return (
    <div
      style={{
        position: "absolute", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
        borderRadius: 30, background, ...AREAS[area],
      }}
    >
      {children}
    </div>
  );
}

export function MosaicCard({ headline, cells, measure }: { headline: HeadlineLayout; cells: MosaicCells; measure: Measure }) {
  const { accent, ...others } = cells;
  return (
    <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", overflow: "hidden", background: COLORS.grid }}>
      <Cell area="logo"><Logo /></Cell>
      <Cell area="accent" background={COLORS.accent}>{accent}</Cell>
      {(Object.keys(others) as (keyof typeof others)[]).map((area) => (
        <Cell key={area} area={area} background={others[area].background}>{others[area].content}</Cell>
      ))}
      <Cell area="center">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {headline.lines.map((line, index) => (
            <HeadlineText key={index} size={headline.size} tracking={TITLE_TRACKING} measure={measure}>{lineText(line)}</HeadlineText>
          ))}
        </div>
      </Cell>
    </div>
  );
}
