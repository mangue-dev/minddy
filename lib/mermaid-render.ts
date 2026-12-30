/**
 * Draws Mermaid source as an SVG, in this browser (MIN-1422).
 *
 * The text of a diagram comes from any member or agent and can sit on a public
 * page, so it is untrusted: Mermaid runs at its strictest level, diagram text
 * cannot change the configuration, and DOMPurify then drops links, images and
 * whatever could reach another server. The library and the sanitizer load with
 * the first diagram, never before.
 */

export const isMermaidLanguage = (language: string | null | undefined): boolean =>
  language?.toLowerCase() === "mermaid";

export type DiagramResult =
  | { status: "ready"; svg: SVGSVGElement }
  /** The source has a mistake, on this line. */
  | { status: "invalid"; line: number }
  /** The library did not load, or the diagram is over Mermaid's limits. */
  | { status: "unavailable" };

/**
 * Series colors, for the diagrams that color by position (pie, timeline, git
 * graph…). Mermaid needs literal colors here; these are mid-tones that read on
 * minddy's light and dark code blocks alike. Every other color comes from the
 * `--mermaid-*` variables of `.code-block-diagram` (app/globals.css), which
 * follow the accent, the theme presets and the print sheet by themselves.
 */
const SERIES = ["#8b7ad6", "#3a9f8f", "#c9803a", "#4d8fd6", "#c0679f", "#6f9b3c", "#b3922b", "#cf6a60"];

const seriesVariables = Object.fromEntries(
  Array.from({ length: 12 }, (_, index) => {
    const color = SERIES[index % SERIES.length];
    return [[`cScale${index}`, color], [`pie${index + 1}`, color]];
  }).flat(),
);

type Libraries = {
  mermaid: typeof import("mermaid").default;
  purify: typeof import("dompurify").default;
};

let libraries: Promise<Libraries> | null = null;
let announceLoaded: () => void;

/** Resolves once a first diagram has loaded the library. */
export const mermaidLoaded = new Promise<void>((resolve) => {
  announceLoaded = resolve;
});

function loadLibraries(): Promise<Libraries> {
  libraries ??= Promise.all([import("mermaid"), import("dompurify")]).then(
    ([{ default: mermaid }, { default: purify }]) => {
      mermaid.initialize({
        startOnLoad: false,
        // Relative links only, no script, no request to another server.
        securityLevel: "stricter",
        themeVariables: { ...seriesVariables, xyChart: { plotColorPalette: SERIES.join(",") } },
        // What a diagram's own text may not set, on top of Mermaid's own list:
        // it follows minddy's theme and font.
        secure: ["theme", "themeVariables", "fontFamily"],
      });
      announceLoaded();
      return { mermaid, purify };
    },
    (error: unknown) => {
      // Let the next diagram retry after a failed download.
      libraries = null;
      throw error;
    },
  );
  return libraries;
}

/**
 * An address inside the drawing itself (`#id`, `url(#id)`) is the only kind
 * kept. CSS can also name one through `image-set()`, or spell `url` with an
 * escape: a drawing needs neither.
 */
const pointsOutside = (name: string, value: string): boolean => {
  if (/(?:^|:)(?:href|src)$/i.test(name)) return !value.trim().startsWith("#");
  // Plain text, never read as CSS.
  if (/^(?:aria|data)-/i.test(name)) return false;
  return /url\(\s*["']?\s*(?!["'#\s])|image(?:-set)?\(|\\/i.test(value);
};

/** Mermaid's SVG as an element that holds no link, script, image or outside address. */
export function sanitizeDiagram(purify: Libraries["purify"], markup: string): SVGSVGElement | null {
  const fragment = purify.sanitize(markup, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ["a", "image", "style", "foreignObject"],
    // Left on the nodes whose link was dropped.
    FORBID_ATTR: ["cursor"],
    RETURN_DOM_FRAGMENT: true,
  });
  const svg = fragment?.querySelector("svg");
  if (!svg) return null;
  for (const element of [svg, ...svg.querySelectorAll("*")]) {
    for (const { name, value } of Array.from(element.attributes)) {
      if (pointsOutside(name, value)) element.removeAttribute(name);
    }
  }
  return svg;
}

let drawings = 0;

/**
 * `theme` picks what no variable can: whether the label of a box the author
 * colored (`style A fill:#f9f`) is written in black or white.
 */
export async function renderMermaid(code: string, theme: "light" | "dark"): Promise<DiagramResult> {
  let loaded: Libraries;
  try {
    loaded = await loadLibraries();
  } catch {
    return { status: "unavailable" };
  }
  const { mermaid, purify } = loaded;
  try {
    // The drawing's inner ids derive from this one: unique on the page.
    const { svg: markup, width, height } = await mermaid.render(`mermaid-${++drawings}`, code, {
      // The font Mermaid measures the labels with has to be the one that draws them.
      config: {
        theme: theme === "dark" ? "redux-dark" : "redux",
        fontFamily: getComputedStyle(document.body).fontFamily || "sans-serif",
      },
    });
    const svg = sanitizeDiagram(purify, markup);
    if (!svg) return { status: "unavailable" };
    // Its natural size: a wide diagram scrolls in its block instead of
    // shrinking until its labels cannot be read.
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.style.removeProperty("max-width");
    return { status: "ready", svg };
  } catch (error) {
    const line = (error as { line?: unknown } | null)?.line;
    return typeof line === "number" ? { status: "invalid", line } : { status: "unavailable" };
  }
}
