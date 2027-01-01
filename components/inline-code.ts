/**
 * Inline code in running text: the accent color on a light tint of it, the
 * same on every surface (editor, comments, pull requests, Numo and code agent
 * answers, documentation, blog). The chip itself is the `inline-code` utility
 * of app/globals.css, which leaves the code of a `pre` alone: a fenced block keeps
 * its own surface and syntax colors.
 */
export const INLINE_CODE_CLASS = "inline-code";

/**
 * The same look for a container whose `code` elements take no class of their
 * own, such as the editor.
 */
export const INLINE_CODE_CONTAINER_CLASS = "[&_code]:inline-code";
