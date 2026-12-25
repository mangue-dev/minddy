// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountMorphingOrb, ORB_MORPH_MS, type MorphingOrbState, type OrbPose } from "./orb-morph";

// The real package: what is tested here is how this file follows it.
vi.mock("@yogesharc/thinking-orbs/vanilla", () => import("../node_modules/@yogesharc/thinking-orbs/dist/orb-core.js"));

const STATES: MorphingOrbState[] = ["reasoning", "searching", "working", "background", "compacting"];
const TURN = Math.PI * 2;
const FRAME_MS = 16;

function mount(state: MorphingOrbState, from: OrbPose | null = null) {
  return mountMorphingOrb(document.createElementNS("http://www.w3.org/2000/svg", "svg"), { state, size: 20, from });
}
/** How far the sphere turned between two poses, in (-half a turn, half a turn]. */
const turnBetween = (a: OrbPose, b: OrbPose) => {
  const angle = (((b.angle - a.angle) % TURN) + TURN) % TURN;
  return angle > Math.PI ? angle - TURN : angle;
};

/** The package keeps its clocks from one test to the next: the simulated time never goes back. */
let elapsedBefore = 0;

beforeEach(() => {
  vi.useFakeTimers();
  elapsedBefore += 10_000;
  vi.advanceTimersByTime(elapsedBefore);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private readonly seen: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.seen([{ isIntersecting: true }]); }
    disconnect() {}
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const changes = STATES.flatMap((before) => STATES.filter((after) => after !== before).map((after) => [before, after] as const));

describe("an orb changing state", () => {
  it.each(changes)("keeps turning forward from %s to %s, between their two speeds", (before, after) => {
    const first = mount(before);
    vi.advanceTimersByTime(1_000);
    const left = first.pose();
    first.destroy();

    const next = mount(after, left);
    expect(turnBetween(left, next.pose())).toBeCloseTo(0, 5);
    const own = mount(after);
    const speeds = [left.speed, own.pose().speed];
    own.destroy();
    const [slowest, fastest] = [Math.min(...speeds), Math.max(...speeds)];
    let last = next.pose();
    for (let elapsed = 0; elapsed < ORB_MORPH_MS + 100; elapsed += FRAME_MS * 4) {
      vi.advanceTimersByTime(FRAME_MS * 4);
      const speed = turnBetween(last, next.pose()) / (FRAME_MS * 4);
      expect(speed).toBeGreaterThan(slowest * 0.7);
      expect(speed).toBeLessThan(fastest * 1.3);
      last = next.pose();
    }
    expect(last.speed).toBeCloseTo(speeds[1], 8);
    next.destroy();
  });

  it("starts with every dot where the last state left it", () => {
    const first = mount("searching");
    vi.advanceTimersByTime(700);
    const left = first.pose();
    first.destroy();
    const next = mount("working", left);
    next.pose().dots.forEach((dot, i) => {
      expect(dot.x).toBeCloseTo(left.dots[i].x, 6);
      expect(dot.y).toBeCloseTo(left.dots[i].y, 6);
      expect(dot.a).toBeCloseTo(left.dots[i].a, 6);
    });
    next.destroy();
  });

  it.each([["working", "background"], ["background", "reasoning"]] as const)(
    "fades the whole sphere of %s out under the one of %s, which has another number of dots", (before, after) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const drawn = () => [...svg.children].flatMap((circle) => {
        const [x, y, r, a] = ["cx", "cy", "r", "fill-opacity"].map((name) => Number(circle.getAttribute(name)));
        return a > 0 ? [{ x, y, r, a }] : [];
      });
      const first = mountMorphingOrb(svg, { state: before, size: 20, from: null });
      vi.advanceTimersByTime(700);
      const left = drawn();
      const pose = first.pose();
      first.destroy();
      const next = mountMorphingOrb(svg, { state: after, size: 20, from: pose });
      expect(drawn()).toEqual(left);
      vi.advanceTimersByTime(ORB_MORPH_MS / 2);
      expect(drawn().length).toBeGreaterThan(left.length);
      vi.advanceTimersByTime(ORB_MORPH_MS);
      expect(drawn()).toHaveLength(next.pose().dots.filter(({ a }) => a >= 0.005).length);
      next.destroy();
    });

  it.each(["working", "background", "reasoning"] as const)(
    "keeps both spheres when a change between two of them is cut short by %s", (after) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const drawn = () => [...svg.children]
        .map((circle) => ["cx", "cy", "fill-opacity"].map((name) => circle.getAttribute(name)).join(" "))
        .filter((dot) => !dot.endsWith(" 0.00")).toSorted();
      const first = mountMorphingOrb(svg, { state: "working", size: 20, from: null });
      vi.advanceTimersByTime(500);
      const working = first.pose();
      first.destroy();
      for (const wait of [0, ORB_MORPH_MS / 3]) {
        const second = mountMorphingOrb(svg, { state: "background", size: 20, from: working });
        vi.advanceTimersByTime(wait);
        const left = drawn();
        const pose = second.pose();
        second.destroy();
        const third = mountMorphingOrb(svg, { state: after, size: 20, from: pose });
        expect(drawn()).toEqual(left);
        third.destroy();
      }
    });

  it("carries on from a change that was not over", () => {
    const first = mount("working");
    vi.advanceTimersByTime(500);
    const second = mount("reasoning", first.pose());
    vi.advanceTimersByTime(ORB_MORPH_MS / 4);
    const left = second.pose();
    const third = mount("searching", left);
    expect(turnBetween(left, third.pose())).toBeCloseTo(0, 5);
    expect(third.pose().speed).toBeCloseTo(left.speed, 8);
    for (const orb of [first, second, third]) orb.destroy();
  });
});
