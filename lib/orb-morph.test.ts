import { describe, expect, it } from "vitest";
import { blendOrbFrames, type OrbDot } from "./orb-morph";

const dot = (x: number, a = 1): OrbDot => ({ x, y: 0, r: 1, a });
const visible = (dots: OrbDot[]) => dots.filter(({ a }) => a > 0).map(({ x }) => x);

describe("an orb changing state", () => {
  it("starts exactly where the last state was and ends on the new one", () => {
    const from = [dot(0), dot(2)];
    const to = [dot(10), dot(20)];
    expect(blendOrbFrames(from, to, 0)).toEqual(from);
    expect(blendOrbFrames(from, to, 0.5).map(({ x }) => x)).toEqual([5, 11]);
    expect(blendOrbFrames(from, to, 1)).toEqual(to);
  });

  it("splits and merges dots in place between spheres of different sizes", () => {
    const few = [dot(0), dot(8)];
    const many = [dot(0), dot(2), dot(6), dot(8)];
    // At each end only the dots of that sphere show, none twice.
    expect(visible(blendOrbFrames(few, many, 0))).toEqual([0, 8]);
    expect(blendOrbFrames(few, many, 0)).toHaveLength(4);
    expect(visible(blendOrbFrames(many, few, 0))).toEqual([0, 2, 6, 8]);
    expect(blendOrbFrames(many, few, 1)).toEqual(few);
  });

  it("draws the new state at once when nothing came before", () => {
    expect(blendOrbFrames([], [dot(3)], 0)).toEqual([dot(3)]);
  });
});
