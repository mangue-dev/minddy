/**
 * KaTeX, loaded with the first equation shown and never before: it weighs
 * 76 KB of gzip. Shared by the editor and the read-only renderers.
 */

/** The largest size a command may ask for, in em. An equation can come from a
    visitor of a public board: `\rule{900em}{900em}` must not cover the page. */
const MAX_SIZE = 50;

type Katex = typeof import("katex").default;

let katex: Katex | null = null;
let loading: Promise<void> | null = null;

/** Whether KaTeX is there: before, an equation shows its LaTeX as text. */
export const mathReady = (): boolean => katex !== null;

/** Loads KaTeX once. A load that failed (offline) is tried again next time. */
export function loadMath(): Promise<void> {
  loading ??= import("katex").then(
    (module) => {
      katex = module.default;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    }
  );
  return loading;
}

const options = (displayMode: boolean) => ({ throwOnError: false, displayMode, maxSize: MAX_SIZE });

/** Renders `latex` into `target`. Never throws: a parse error is drawn by
    KaTeX itself (`throwOnError: false`), anything else falls back to text. */
export function renderMath(latex: string, target: HTMLElement, displayMode: boolean): void {
  if (!katex) {
    target.textContent = latex;
    return;
  }
  try {
    katex.render(latex, target, options(displayMode));
  } catch {
    target.textContent = latex;
  }
}

/** The same rendering as HTML, or `null` when the LaTeX must show as text.
    KaTeX escapes what it is given and, untrusted, draws no link or image. */
export function mathHtml(latex: string, displayMode: boolean): string | null {
  if (!katex) return null;
  try {
    return katex.renderToString(latex, options(displayMode));
  } catch {
    return null;
  }
}

/** The KaTeX error for `latex`, or `null` when it renders (or cannot be
    checked yet). */
export function mathError(latex: string, displayMode: boolean): string | null {
  if (!katex) return null;
  try {
    katex.renderToString(latex, { throwOnError: true, displayMode });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
