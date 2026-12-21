/**
 * The shape of the active top-bar tab, where it meets the content pane
 * (MIN-1226).
 *
 * The active tab is a bump on the pane's top edge, drawn as ONE outline
 * (components/app-tab-active-shape.tsx): its sides and top, and at each foot
 * a concave curve (its "flare") that turns into the pane's top border. A
 * single path keeps one thickness and one color all the way round, which
 * separate borders meeting at the feet could not.
 *
 * Every value is in CSS pixels.
 */

export type AppTabPaneCorners = {
  /** Size of the curve at the tab's left foot. */
  flareLeft: number;
  /** Size of the curve at the tab's right foot. */
  flareRight: number;
  /** The pane's top-left corner radius. */
  paneTopLeft: number;
  /** The pane's top-right corner radius. */
  paneTopRight: number;
};

/**
 * Near a pane corner the tab's foot and the pane's corner share the room
 * between the pane's side and the tab's side. Far enough, each keeps its full
 * curve, with a straight stretch of the pane's top border between them.
 * Closer, the two curves shrink together, in proportion, and meet on the top
 * border with the same tangent: one S-shaped line from the pane's side up to
 * the tab's side. Flush with the side, both are gone and the line runs
 * straight.
 *
 * A gap is the distance from the pane's outer side to the tab's outer side;
 * a negative or unknown gap counts as flush.
 */
export function appTabPaneCorners({ gapLeft, gapRight, flare, paneRadius }: {
  gapLeft: number;
  gapRight: number;
  /** The flare size of a tab far from the pane's corners. */
  flare: number;
  /** The pane's corner radius away from the tab. */
  paneRadius: number;
}): AppTabPaneCorners {
  const full = flare + paneRadius;
  const side = (gap: number) => {
    const room = Number.isFinite(gap) ? Math.max(gap, 0) : 0;
    const scale = full > 0 ? Math.min(room / full, 1) : 0;
    return { flare: flare * scale, pane: room >= full ? paneRadius : paneRadius * scale };
  };
  const left = side(gapLeft);
  const right = side(gapRight);
  return { flareLeft: left.flare, flareRight: right.flare, paneTopLeft: left.pane, paneTopRight: right.pane };
}

/**
 * How much the top of a vertical line meeting the pane's top border, such as
 * the hairline between the secondary sidebar and the content, fades out
 * under the active tab: fully under the tab, gradually across the curves at
 * its feet, not at all beyond them. The line would otherwise stop dead
 * against the tab's surface. Positions share the coordinates of `left` and
 * `right`, the tab's outer edges.
 */
export function appTabDividerFade(x: number, { left, right, flareLeft, flareRight }: {
  left: number;
  right: number;
  flareLeft: number;
  flareRight: number;
}): number {
  if (x >= left && x <= right) return 1;
  const flare = x < left ? flareLeft : flareRight;
  const distance = x < left ? left - x : x - right;
  return flare > 0 ? Math.max(1 - distance / flare, 0) : 0;
}

/**
 * The two paths of the active tab's shape, in the coordinates of the box it
 * is drawn in.
 *
 * `stroke` is the centerline of the 1px outline, which lies just OUTSIDE the
 * `fill`: the outline is painted over the chrome, exactly as the pane's own
 * border is, so both read as one line of one color. At the feet the outline
 * runs into the pane's top border row (`paneTop` to `paneTop + 1`); the
 * caller clips the stroke above that row, where the pane's border carries
 * the line on, so the two translucent lines never overlap. The fill closes
 * along the bottom of that row and hides the pane's border under the tab.
 */
export function appTabShapePaths({ left, right, top, paneTop, radius, flareLeft, flareRight }: {
  /** Outer edges of the tab. */
  left: number;
  right: number;
  top: number;
  /** Top of the pane's top border. */
  paneTop: number;
  /** Radius of the tab's top corners, at the outline's outer edge. */
  radius: number;
  flareLeft: number;
  flareRight: number;
}): { fill: string; stroke: string } {
  const r = Math.max(Math.min(radius, (right - left) / 2), 1);
  const base = paneTop + 0.5;
  const n = (value: number) => Number(value.toFixed(3));
  const arc = (size: number, sweep: 0 | 1, x: number, y: number) =>
    `A${n(size)} ${n(size)} 0 0 ${sweep} ${n(x)} ${n(y)}`;

  const stroke = [
    flareLeft > 0
      ? `M${n(left + 0.5 - flareLeft)} ${n(base)} ${arc(flareLeft, 0, left + 0.5, base - flareLeft)}`
      : `M${n(left + 0.5)} ${n(base)}`,
    `L${n(left + 0.5)} ${n(top + r)}`,
    arc(r - 0.5, 1, left + r, top + 0.5),
    `L${n(right - r)} ${n(top + 0.5)}`,
    arc(r - 0.5, 1, right - 0.5, top + r),
    flareRight > 0
      ? `L${n(right - 0.5)} ${n(base - flareRight)} ${arc(flareRight, 0, right - 0.5 + flareRight, base)}`
      : `L${n(right - 0.5)} ${n(base)}`,
  ].join(" ");

  const bottom = paneTop + 1;
  const fill = [
    flareLeft > 0
      ? `M${n(left + 0.5 - flareLeft)} ${n(bottom)} ${arc(flareLeft + 0.5, 0, left + 1, base - flareLeft)}`
      : `M${n(left + 1)} ${n(bottom)}`,
    `L${n(left + 1)} ${n(top + r)}`,
    arc(r - 1, 1, left + r, top + 1),
    `L${n(right - r)} ${n(top + 1)}`,
    arc(r - 1, 1, right - 1, top + r),
    flareRight > 0
      ? `L${n(right - 1)} ${n(base - flareRight)} ${arc(flareRight + 0.5, 0, right - 0.5 + flareRight, bottom)}`
      : `L${n(right - 1)} ${n(bottom)}`,
    "Z",
  ].join(" ");

  return { fill, stroke };
}
