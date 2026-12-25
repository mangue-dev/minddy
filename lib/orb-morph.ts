import type { OrbRender } from "@yogesharc/thinking-orbs/vanilla";

/**
 * Draws an agent's orb and carries it from one state to the next.
 *
 * The orb package redraws from nothing when its state changes, so the dots
 * jumped each time an agent went from thinking to reading to working. It lets
 * the caller draw the dots, though: here each one glides from where the last
 * state left it to where the new state wants it, while that state already moves.
 */

/** One dot as drawn: where it is, its radius and its opacity. */
export interface OrbDot { x: number; y: number; r: number; a: number }

export const ORB_MORPH_MS = 400;
/** Under this radius a dot renders as a gray haze; the package's own floor. */
const MIN_RADIUS = 0.45;

const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;
const ease = (x: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;

/**
 * Circle `k` of `count` in a frame that may hold fewer dots. A dot of the
 * smaller sphere stands for several circles: one shows it, the others wait on
 * it unseen, so dots split and merge in place.
 */
function dotAt(frame: readonly OrbDot[], k: number, count: number): OrbDot {
  const index = Math.floor((k * frame.length) / count);
  const dot = frame[index];
  const shows = k === 0 || Math.floor(((k - 1) * frame.length) / count) !== index;
  return shows ? dot : { ...dot, a: 0 };
}

/** The dots `progress` (0 to 1) of the way between two frames. */
export function blendOrbFrames(from: readonly OrbDot[], to: readonly OrbDot[], progress: number): OrbDot[] {
  if (progress >= 1 || from.length === 0 || to.length === 0) return to.slice();
  const count = Math.max(from.length, to.length);
  return Array.from({ length: count }, (_, k) => {
    const a = dotAt(from, k, count);
    const b = dotAt(to, k, count);
    return { x: mix(a.x, b.x, progress), y: mix(a.y, b.y, progress), r: mix(a.r, b.r, progress), a: mix(a.a, b.a, progress) };
  });
}

/**
 * The renderer of one orb. `from` is the frame another state left, drawn as it
 * was at first; `shown` is what the orb shows now, for the state after it.
 */
export function morphingOrb(from: readonly OrbDot[] | null): { render: OrbRender; shown(): readonly OrbDot[] } {
  let shown: OrbDot[] = [];
  const render: OrbRender = {
    mount: ({ make, pts }) => {
      const target: OrbDot[] = pts.map(() => ({ x: 0, y: 0, r: 0, a: 0 }));
      const circles = Array.from({ length: Math.max(pts.length, from?.length ?? 0) }, () => make("circle"));
      const unseen = new Uint8Array(circles.length);
      let startedAt: number | null = null;
      return {
        dot(i, x, y, r, a) {
          target[i] = { x, y, r: Math.max(MIN_RADIUS, r), a };
        },
        frame() {
          // The mount draws one frame at once, and the next may come late: the move starts there.
          const now = performance.now();
          const progress = !from ? 1 : startedAt === null ? 0 : ease((now - startedAt) / ORB_MORPH_MS);
          startedAt ??= now;
          shown = blendOrbFrames(from ?? [], target, progress);
          circles.forEach((circle, i) => {
            const dot = shown[i];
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
  return { render, shown: () => shown };
}
