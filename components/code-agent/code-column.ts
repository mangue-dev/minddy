/**
 * The column a code conversation's thread and composer share. It stands alone
 * so a loading screen, which every page's first load carries, can use it
 * without the conversation renderer.
 */
export const CODE_COLUMN = "mx-auto w-full max-w-[calc(var(--content-width)+2rem)] px-4";

/** The thread's rhythm. Its end keeps clear of the composer: the last line reads as an ending, not as cut off by it. */
export const CODE_THREAD_SPACING = "gap-6 pt-4 pb-12";
