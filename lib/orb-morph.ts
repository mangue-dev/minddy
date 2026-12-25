import { mountOrb, type OrbRender } from "@yogesharc/thinking-orbs/vanilla";

/**
 * Draws an agent's orb and carries it from one state to the next.
 *
 * The orb package redraws from nothing when its state changes, and each state
 * turns at its own speed from its own angle, so the dots jumped each time an
 * agent went from thinking to reading to working. Here an orb starts at the
 * angle the last one had, its speed eases from the last one's to its own, and
 * what the last state did to each dot (its place, size and light) fades out
 * while the sphere keeps turning.
 */

export type MorphingOrbState = "reasoning" | "searching" | "working" | "background" | "compacting";

/** One dot as drawn: where it is, its radius and its opacity. */
export interface OrbDot { x: number; y: number; r: number; a: number }

type Point = readonly [x: number, y: number, z: number];

/** An orb at one instant, for the one that follows it. */
export interface OrbPose {
  dots: readonly OrbDot[];
  /** The sphere at rest, before any turn. */
  rest: readonly Point[];
  /** How far it has turned (rad), and how fast it turns (rad/ms). */
  angle: number;
  speed: number;
  /** Radius of a dot, before the depth and the state change it. */
  radius: number;
  /** The sphere with another number of dots still fading out under it, when the change is not over. */
  leaving?: OrbPose;
}

export const ORB_MORPH_MS = 400;
/** Under this radius a dot renders as a gray haze; the package's own floor. */
const MIN_RADIUS = 0.45;
const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** How far from above the package shows its spheres. */
const TILT = (20 * Math.PI) / 180;
/** The package's time for one turn of each state, in ms, which it does not export. */
const TURN_MS: Record<MorphingOrbState, number> = {
  reasoning: 6_500, searching: 13_000, working: 3_000, background: 13_000, compacting: 10_000,
};

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (1 - Math.cos(Math.PI * clamp(x))) / 2;

/** The package's sphere: a Fibonacci spiral. */
function sphere(count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    return [r * Math.cos(i * GOLDEN), y, r * Math.sin(i * GOLDEN)] as const;
  });
}

/** A point turned about the vertical axis, the way the package turns it. */
function turned([x, y, z]: Point, angle: number): [number, number, number] {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return [x * cos + z * sin, y, z * cos - x * sin];
}

/** A sphere with no state of its own, as the package projects it. */
function plainDots({ rest, radius }: OrbPose, angle: number, size: number): OrbDot[] {
  const center = size / 2;
  return rest.map((point) => {
    const [x, y, z] = turned(point, angle);
    const depth = (y * Math.sin(TILT) + z * Math.cos(TILT) + 1) / 2;
    return {
      x: center + x * center * 0.8,
      y: center - (y * Math.cos(TILT) - z * Math.sin(TILT)) * center * 0.8,
      r: (0.5 + 1.4 * depth) * radius,
      a: clamp((depth - 0.3) / 0.7),
    };
  });
}

/** `dots`, still `share` (1 to 0) of the way toward where `from` was when they were `start`. */
function settling(dots: readonly OrbDot[], from: readonly OrbDot[], start: readonly OrbDot[], share: number): OrbDot[] {
  return dots.map((dot, i) => ({
    x: dot.x + (from[i].x - start[i].x) * share,
    y: dot.y + (from[i].y - start[i].y) * share,
    r: dot.r + (from[i].r - start[i].r) * share,
    a: clamp(dot.a + (from[i].a - start[i].a) * share),
  }));
}

/** The angle a state's shared clock is at now, read from an orb of one dot that is never shown. */
function packageAngle(state: MorphingOrbState): number {
  let angle = 0;
  const render: OrbRender = {
    mount: () => ({
      // The last two say how the turn carries the dot: for one at (1, 0, 0), they give its sine and cosine.
      dot: (_i, _x, _y, _r, _a, dx, dy) => { angle = Math.atan2(-dx, -dy / Math.sin(TILT)); },
    }),
  };
  mountOrb(document.createElementNS("http://www.w3.org/2000/svg", "svg"), { state, render, shape: () => [[1, 0, 0]] }).destroy();
  return angle;
}

/** Mounts an orb that carries on from `from`, or starts by itself without it. */
export function mountMorphingOrb(svg: SVGSVGElement, { state, size, from }: {
  state: MorphingOrbState;
  size: number;
  from: OrbPose | null;
}) {
  const ownSpeed = TAU / TURN_MS[state];
  /** What is added to the package's angle, so the sphere carries on from the last one's. */
  const startTurn = from ? from.angle - packageAngle(state) : 0;
  let pose: OrbPose = { dots: [], rest: [], angle: 0, speed: ownSpeed, radius: 0 };

  const render: OrbRender = {
    mount: ({ make, pts, radius }) => {
      const rest = sphere(pts.length);
      const dots: OrbDot[] = rest.map(() => ({ x: 0, y: 0, r: 0, a: 0 }));
      // The same sphere changes in place. Another one fades out under the new one, turning with it.
      // A change cut short brings both spheres, whichever way it went.
      const before = from ? [from, ...(from.leaving ? [from.leaving] : [])] : [];
      const same = before.find((orb) => orb.rest.length === rest.length);
      const leaving = before.find((orb) => orb.rest.length !== rest.length);
      const circles = Array.from({ length: rest.length + (leaving?.rest.length ?? 0) }, () => make("circle"));
      const unseen = new Uint8Array(circles.length);
      const middle = rest.length >> 1;
      let start: OrbDot[] | null = null;
      let leavingStart: OrbDot[] = [];
      let startedAt = 0;
      let angle = 0;
      let settled = from === null;
      return {
        dot(i, x, y, r, a, dx, dy) {
          dots[i] = { x, y, r: Math.max(MIN_RADIUS, r), a };
          if (i === middle) angle = Math.atan2(rest[i][2], rest[i][0]) - Math.atan2(dx, -dy / Math.sin(TILT));
        },
        frame() {
          const now = performance.now();
          if (!start) {
            start = dots.slice();
            startedAt = now;
            if (leaving) leavingStart = plainDots(leaving, angle, size);
          }
          const x = from ? clamp((now - startedAt) / ORB_MORPH_MS) : 1;
          const share = 1 - ease(x);
          let shown = dots.slice();
          let gone: OrbDot[] = [];
          if (share > 0) {
            if (same) shown = settling(dots, same.dots, start, share);
            else if (from) shown = shown.map((dot) => ({ ...dot, a: dot.a * (1 - share) }));
            if (leaving) {
              gone = settling(plainDots(leaving, angle, size), leaving.dots, leavingStart, share)
                .map((dot) => ({ ...dot, a: dot.a * share }));
            }
          }
          const extraSpeed = from ? from.speed - ownSpeed : 0;
          pose = { dots: shown, rest, angle, speed: ownSpeed + extraSpeed * share, radius };
          if (leaving && share > 0) pose.leaving = { ...leaving, dots: gone, angle, leaving: undefined };
          // The package turns the points it was given at the state's speed. The
          // rest of the last one's speed, as it fades, is turned into them for
          // the next frame: this is the sum of `extraSpeed * share` so far.
          if (!settled) {
            settled = x >= 1;
            const added = extraSpeed * ORB_MORPH_MS * (x / 2 + Math.sin(Math.PI * x) / TAU);
            rest.forEach((point, i) => { [pts[i][0], , pts[i][2]] = turned(point, startTurn + added); });
          }
          circles.forEach((circle, i) => {
            const dot = i < rest.length ? shown[i] : gone[i - rest.length];
            const opacity = (dot?.a ?? 0).toFixed(2);
            // About a third of a sphere is behind: a dot that stays unseen is not touched.
            if (opacity === "0.00" && unseen[i]) return;
            unseen[i] = opacity === "0.00" ? 1 : 0;
            circle.setAttribute("fill-opacity", opacity);
            if (!dot) return;
            circle.setAttribute("cx", dot.x.toFixed(2));
            circle.setAttribute("cy", dot.y.toFixed(2));
            circle.setAttribute("r", dot.r.toFixed(2));
          });
        },
      };
    },
  };
  const orb = mountOrb(svg, {
    state, size, render, shape: (count) => sphere(count).map((point) => turned(point, startTurn)),
  });
  return { ...orb, pose: () => pose };
}
