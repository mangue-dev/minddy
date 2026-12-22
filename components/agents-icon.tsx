import type { SVGProps } from "react";
import { NUMO_HEAD_PATH } from "@/components/numo-face";

/**
 * The code agents' glyph (MIN-1234): Numo's head with a terminal prompt for a
 * face. Drawn on Numo's own canvas, 48 units wide, at the stroke the icon set
 * uses, so it sits in a row of icons of the same size.
 */
export function AgentsIcon({ strokeWidth: _strokeWidth, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 39" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden
      stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d={NUMO_HEAD_PATH} />
      <path d="M15.5 13L19.5 17L15.5 21M25.5 19H31" />
    </svg>
  );
}
