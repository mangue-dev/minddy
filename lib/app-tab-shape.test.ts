import { describe, expect, it } from "vitest";
import { appTabDividerFade, appTabPaneCorners, appTabShapePaths } from "@/lib/app-tab-shape";

const corners = (gapLeft: number, gapRight: number) =>
  appTabPaneCorners({ gapLeft, gapRight, flare: 10, paneRadius: 25 });

describe("appTabPaneCorners", () => {
  it("keeps full curves and round pane corners for a tab far from both sides", () => {
    expect(corners(200, 600)).toEqual({ flareLeft: 10, flareRight: 10, paneTopLeft: 25, paneTopRight: 25 });
    // Exactly the room both curves need: they meet, with no straight stretch.
    expect(corners(35, 600)).toMatchObject({ flareLeft: 10, paneTopLeft: 25 });
  });

  it("squares the pane corner and drops the curve for a tab flush with a side", () => {
    expect(corners(0, 600)).toEqual({ flareLeft: 0, flareRight: 10, paneTopLeft: 0, paneTopRight: 25 });
    expect(corners(600, 0)).toEqual({ flareLeft: 10, flareRight: 0, paneTopLeft: 25, paneTopRight: 0 });
  });

  it("shrinks both curves together, so they always fill the gap and meet", () => {
    for (const gap of [1, 7, 14, 21.5, 34]) {
      const { flareLeft, paneTopLeft } = corners(gap, 600);
      expect(flareLeft + paneTopLeft).toBeCloseTo(gap);
      expect(paneTopLeft / flareLeft).toBeCloseTo(2.5);
    }
  });

  it("treats a tab past the pane's side, or an unmeasured gap, as flush", () => {
    expect(corners(-3, Number.NaN)).toEqual({ flareLeft: 0, flareRight: 0, paneTopLeft: 0, paneTopRight: 0 });
  });
});

describe("appTabShapePaths", () => {
  const shape = (flareLeft: number, flareRight: number) =>
    appTabShapePaths({ left: 100, right: 300, top: 8, paneTop: 44, radius: 10, flareLeft, flareRight });

  it("runs the outline from one foot to the other along the pane's border row", () => {
    const { stroke } = shape(10, 10);
    // The centerline of the pane's 1px border row is 44.5: each foot ends on it,
    // one flare away from the tab's side.
    expect(stroke.startsWith("M90.5 44.5 A10 10 0 0 0 100.5 34.5")).toBe(true);
    expect(stroke.endsWith("A10 10 0 0 0 309.5 44.5")).toBe(true);
  });

  it("keeps the fill inside the outline and closes it under the pane's border row", () => {
    const { fill } = shape(10, 10);
    expect(fill.startsWith("M90.5 45 A10.5 10.5 0 0 0 101 34.5")).toBe(true);
    expect(fill).toContain("L101 18 A9 9 0 0 1 110 9");
    expect(fill.endsWith("A10.5 10.5 0 0 0 309.5 45 Z")).toBe(true);
  });

  it("drops the curve on a side flush with the pane, where the side runs straight down", () => {
    const { stroke, fill } = shape(0, 10);
    expect(stroke.startsWith("M100.5 44.5 L100.5 18")).toBe(true);
    expect(fill.startsWith("M101 45 L101 18")).toBe(true);
  });
});

describe("appTabDividerFade", () => {
  const tab = { left: 100, right: 300, flareLeft: 10, flareRight: 4 };

  it("fades a line under the tab fully, and leaves one beyond its curves alone", () => {
    expect(appTabDividerFade(100, tab)).toBe(1);
    expect(appTabDividerFade(250, tab)).toBe(1);
    expect(appTabDividerFade(89, tab)).toBe(0);
    expect(appTabDividerFade(400, tab)).toBe(0);
  });

  it("fades less and less across the curves at the tab's feet", () => {
    expect(appTabDividerFade(95, tab)).toBeCloseTo(0.5);
    expect(appTabDividerFade(301, tab)).toBeCloseTo(0.75);
  });

  it("ends at the tab's side where there is no curve", () => {
    expect(appTabDividerFade(99.5, { ...tab, flareLeft: 0 })).toBe(0);
  });
});
