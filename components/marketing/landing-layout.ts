/**
 * The landing's two widths. Text sits on the same column as the navigation
 * and the footer; cards are wider and stop near the window's edges.
 */
export const TEXT = "mx-auto w-full max-w-[1288px] px-6";
export const WIDE = "mx-auto w-full max-w-[1384px] px-3";

/** A section's title, on the text column. */
export const SECTION_TITLE = `${TEXT} text-[clamp(2.5rem,4.17vw,3.75rem)] leading-[1.05] font-medium tracking-[-0.05em] text-balance`;

/** A secondary action standing on the page itself. */
export const QUIET_PILL =
  "flex h-[50px] items-center justify-center gap-2 rounded-full bg-foreground/8 px-5 text-base font-medium whitespace-nowrap transition-colors hover:bg-foreground/12 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:h-12";

/** The copy button of a command, in the page's ink (`CopyButton`). */
export const INK_COPY =
  "h-11 justify-center gap-2 rounded-full border-transparent bg-foreground px-5 text-[15px] text-background hover:bg-foreground/85 hover:text-background";
