import type { SVGProps } from "react";

/**
 * The workflows' glyph (MIN-1284): from a starting point, a path of steps up
 * to a result that is checked. Drawn on the icon set's own canvas and stroke.
 */
export function WorkflowsIcon({ strokeWidth = 1.5, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="5.5" cy="5.5" r="3" />
      <path d="M8.5 5.5H15.5C17.71 5.5 19.5 7.29 19.5 9.5C19.5 11.71 17.71 13.5 15.5 13.5H7C4.79 13.5 3 15.29 3 17.5C3 19.71 4.79 21.5 7 21.5H9" />
      <path d="M13 18.5L15.5 21L21 15.5" />
    </svg>
  );
}
