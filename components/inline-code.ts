/**
 * Inline code in running text: the accent color on a light tint of it, the
 * same on every surface (editor, comments, pull requests, Numo and code agent
 * answers). A fenced block keeps its own surface and syntax colors.
 */
export const INLINE_CODE_CLASS =
  "rounded bg-primary/10 px-1 py-0.5 font-mono text-[0.85em] text-inline-code";

/**
 * The same look for a container whose `code` elements take no class of their
 * own, such as the editor. Spelled out, because Tailwind only generates the
 * classes it reads in the source.
 */
export const INLINE_CODE_CONTAINER_CLASS =
  "[&_code]:rounded [&_code]:bg-primary/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:text-inline-code [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em] [&_pre_code]:text-inherit";
