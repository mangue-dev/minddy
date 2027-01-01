import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CATEGORY_COLORS, categoryLightShade } from "./category-colors";
import { oklabToRgb, oklchToRgb } from "./project-orb-colors";
import {
  DARK_THEME_PRESETS,
  DEFAULT_THEME_APPEARANCE,
  isThemePresetFor,
  LIGHT_THEME_PRESETS,
  parseThemeAppearanceHeaders,
  resolveThemeAppearance,
  THEME_PRESETS,
  themeAppearanceHeaders,
  type ThemePresetId,
} from "./theme-presets";

const CSS = readFileSync(join(__dirname, "../app/theme-presets.css"), "utf8");
const TOKENS_CSS = readFileSync(join(__dirname, "../app/tokens.css"), "utf8");
const GLOBALS_CSS = readFileSync(join(__dirname, "../app/globals.css"), "utf8");

type Declarations = Record<string, string>;
type Mode = "light" | "dark";

/** The custom properties declared in the block that opens with `selector`
 * at or after `from` in `css` (comments stripped, nested rules included). */
function blockDeclarations(css: string, selector: string, from = 0): Declarations {
  const start = css.indexOf(selector, from);
  if (start < 0) throw new Error(`missing block ${selector.trim()}`);
  let depth = 0;
  let end = start + selector.length - 1;
  for (; end < css.length; end++) {
    if (css[end] === "{") depth++;
    if (css[end] === "}" && --depth === 0) break;
  }
  const body = css.slice(start + selector.length, end).replace(/\/\*[\s\S]*?\*\//g, "");
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

const SUPPORTS = TOKENS_CSS.indexOf("@supports (color: color-mix");
const SHELL = GLOBALS_CSS.indexOf("── Shell surfaces");
/** The lines, declared once for both modes. */
const LINE_DECLARATIONS = blockDeclarations(TOKENS_CSS, "\n:root,\n.dark {");

/** Minddy's own declarations in cascade order: app/tokens.css, its
 * `color-mix` layer, then the globals.css shell overrides. Read from the
 * stylesheets, so a token edit is measured as shipped. */
const MINDDY_DECLARATIONS: Record<Mode, Declarations> = {
  light: {
    ...blockDeclarations(TOKENS_CSS, "\n:root {"),
    ...LINE_DECLARATIONS,
    ...blockDeclarations(TOKENS_CSS, ":root {", SUPPORTS),
    ...blockDeclarations(GLOBALS_CSS, "\n:root {", SHELL),
  },
  dark: {
    ...blockDeclarations(TOKENS_CSS, "\n:root {"),
    ...blockDeclarations(TOKENS_CSS, "\n.dark {"),
    ...LINE_DECLARATIONS,
    ...blockDeclarations(TOKENS_CSS, ":root {", SUPPORTS),
    ...blockDeclarations(TOKENS_CSS, ".dark {", SUPPORTS),
    ...blockDeclarations(GLOBALS_CSS, "\n:root {", SHELL),
    ...blockDeclarations(GLOBALS_CSS, "\n.dark {", SHELL),
    // (0,2,0): outranks `.dark` wherever it sits.
    ...blockDeclarations(GLOBALS_CSS, "\n.dark[data-app-shell] {", SHELL),
  },
};

/** Gamma-encoded sRGB in [0, 1] with an alpha. */
type Rgba = [number, number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function rgbToOklab([r, g, b]: Rgba): [number, number, number] {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The OKLCH chroma and hue of a color, to tell an accent from an ink. */
function chromaHue(color: Rgba): { chroma: number; hue: number } {
  const [, a, b] = rgbToOklab(color);
  return { chroma: Math.hypot(a, b), hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

/** The top-level comma-separated arguments of a CSS function. */
function cssArguments(inner: string): string[] {
  return topLevelSelectors(inner).map((part) => part.trim());
}

/** A token's color, resolving `var()`, hex, `oklch()` and `color-mix(in oklab, …)`
 * the way the browser does for the values this design system uses. */
function parseColor(value: string, decls: Declarations, depth = 0): Rgba | undefined {
  if (depth > 20) return undefined;
  const v = value.trim();
  if (v === "transparent") return [0, 0, 0, 0];
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = Number.parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255).concat(1) as Rgba;
  }
  const reference = v.match(/^var\((--[\w-]+)(?:,\s*(.+))?\)$/);
  if (reference) {
    const declared = decls[reference[1]] ?? reference[2];
    return declared === undefined ? undefined : parseColor(declared, decls, depth + 1);
  }
  const oklch = v.match(/^oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%?))?\)$/);
  if (oklch) {
    const [l, c, h] = [oklch[1], oklch[2], oklch[3]].map(Number);
    const alpha = oklch[4] === undefined ? 1 : Number(oklch[4]) / (oklch[5] ? 100 : 1);
    return [...oklchToRgb(l, c, h), alpha] as Rgba;
  }
  const mixed = v.match(/^color-mix\(in oklab,\s*([\s\S]+)\)$/);
  if (mixed) {
    const [first, second] = cssArguments(mixed[1]).map((arg) => {
      const share = arg.match(/^(.*?)\s+([\d.]+)%$/);
      return { color: parseColor(share ? share[1] : arg, decls, depth + 1), share: share ? Number(share[2]) / 100 : undefined };
    });
    if (!first?.color || !second?.color) return undefined;
    const p = first.share ?? (second.share === undefined ? 0.5 : 1 - second.share);
    const alpha = first.color[3] * p + second.color[3] * (1 - p);
    if (alpha === 0) return [0, 0, 0, 0];
    // Premultiplied interpolation in OKLab, as CSS Color 5 specifies.
    const [a, b] = [first.color, second.color].map((color) => rgbToOklab(color).map((x) => x * color[3]));
    const lab = a.map((x, i) => (x * p + b[i] * (1 - p)) / alpha);
    return [...oklabToRgb(lab[0], lab[1], lab[2]), alpha] as Rgba;
  }
  return undefined;
}

function toHex([r, g, b]: Rgba): string {
  return `#${[r, g, b].map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Every color token of a declaration set, as the opaque hex a reader sees:
 * translucent values are laid over the page's own background. */
function resolveTokens(decls: Declarations): Record<string, string> {
  const background = parseColor(decls["--background"], decls);
  const resolved: Record<string, string> = {};
  for (const name of Object.keys(decls)) {
    const color = parseColor(decls[name], decls);
    if (!color || !background) continue;
    const a = color[3];
    resolved[name] = toHex([0, 1, 2].map((i) => color[i] * a + background[i] * (1 - a)).concat(1) as Rgba);
  }
  return resolved;
}

const MINDDY_TOKENS: Record<Mode, Record<string, string>> = {
  light: resolveTokens(MINDDY_DECLARATIONS.light),
  dark: resolveTokens(MINDDY_DECLARATIONS.dark),
};

/** The declarations in force under a preset: its own block over Minddy's. */
function presetDeclarations(id: ThemePresetId): Declarations {
  return { ...MINDDY_DECLARATIONS[THEME_PRESETS[id].mode], ...declaredTokens(id) };
}

/** The tokens in force under a preset, resolved to hex. */
function presetTokens(id: ThemePresetId): Record<string, string> {
  return resolveTokens(presetDeclarations(id));
}

/** The custom properties a preset's own block declares, by token name. */
function declaredTokens(id: ThemePresetId): Record<string, string> {
  const { mode } = THEME_PRESETS[id];
  const selector = mode === "light"
    ? `html:not(.dark)[data-theme-light="${id}"] {`
    : `html.dark[data-theme-dark="${id}"] {`;
  const start = CSS.indexOf(selector);
  if (start < 0) return {};
  const body = CSS.slice(start + selector.length, CSS.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [16, 8, 0].map((shift) => {
    const c = ((n >> shift) & 255) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** sRGB mix, enough to bound what a translucent menu shows through. */
function mix(top: string, under: string, topShare: number): string {
  const channel = (hex: string, shift: number) => (Number.parseInt(hex.slice(1), 16) >> shift) & 255;
  return `#${[16, 8, 0]
    .map((shift) => Math.round(channel(top, shift) * topShare + channel(under, shift) * (1 - topShare)))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** A selector list split on its top-level commas (not those inside `:is()`). */
function topLevelSelectors(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of list) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  return [...parts, current];
}

const ALL_PRESETS = Object.keys(THEME_PRESETS) as ThemePresetId[];
const CUSTOM_PRESETS = ALL_PRESETS.filter((id) => !id.startsWith("minddy-"));

describe("theme preset catalog", () => {
  it("keeps every id in exactly one mode", () => {
    for (const id of LIGHT_THEME_PRESETS) expect(THEME_PRESETS[id].mode).toBe("light");
    for (const id of DARK_THEME_PRESETS) expect(THEME_PRESETS[id].mode).toBe("dark");
    expect(isThemePresetFor("light", "nord-dark")).toBe(false);
    expect(isThemePresetFor("dark", "nord-light")).toBe(false);
    expect(isThemePresetFor("dark", "nord-dark")).toBe(true);
  });

  it("labels every preset and keeps Minddy first in the accent group", () => {
    for (const mode of ["light", "dark"] as const) {
      const presets = mode === "light" ? LIGHT_THEME_PRESETS : DARK_THEME_PRESETS;
      expect(presets[0]).toBe(`minddy-${mode}`);
      expect(THEME_PRESETS[presets[0]].group).toBe("accent");
      expect(presets.filter((id) => THEME_PRESETS[id].group === "accent").length).toBeGreaterThan(1);
    }
  });

  it("offers a high-contrast palette in each mode", () => {
    expect(LIGHT_THEME_PRESETS.filter((id) => THEME_PRESETS[id].highContrast)).toHaveLength(1);
    expect(DARK_THEME_PRESETS.filter((id) => THEME_PRESETS[id].highContrast)).toHaveLength(1);
  });
});

describe("minddy's default accent (MIN-840)", () => {
  it.each(["light", "dark"] as const)("%s: app/tokens.css carries the lavender accent", (mode) => {
    const expected = { light: ["#7059c4", "#ffffff"], dark: ["#b6a5f0", "#1b1530"] }[mode];
    const tokens = MINDDY_TOKENS[mode];
    expect(tokens["--primary"]).toBe(expected[0]);
    expect(tokens["--primary-foreground"]).toBe(expected[1]);
    for (const token of ["--ring", "--sidebar-primary", "--brand"]) {
      expect(tokens[token], token).toBe(expected[0]);
    }
    // The brand is the accent in force, not a second lavender (MIN-1102).
    expect(MINDDY_DECLARATIONS[mode]["--brand"]).toBe("var(--primary)");
    expect(MINDDY_DECLARATIONS[mode]["--brand-foreground"]).toBe("var(--primary-foreground)");
  });

  it("keeps ink actions as the Noir / Blanc presets and retires Violet", () => {
    expect(declaredTokens("ink-light")["--primary"]).toBe("#16181e");
    expect(declaredTokens("ink-dark")["--primary"]).toBe("#f4f5f8");
    expect(LIGHT_THEME_PRESETS[1]).toBe("ink-light");
    expect(DARK_THEME_PRESETS[1]).toBe("ink-dark");
    expect(CSS).not.toMatch(/data-theme-(light|dark)="violet-/);
    // An account that saved the retired preset lands on the lavender default.
    expect(resolveThemeAppearance({ theme_light: "violet-light", theme_dark: "violet-dark" })).toEqual(
      DEFAULT_THEME_APPEARANCE,
    );
  });
});

describe("resolveThemeAppearance", () => {
  it("defaults each field on its own, never borrowing the other mode", () => {
    expect(resolveThemeAppearance(undefined)).toEqual(DEFAULT_THEME_APPEARANCE);
    expect(resolveThemeAppearance({ theme_dark: "nord-dark" })).toEqual({
      light: "minddy-light",
      dark: "nord-dark",
      transparency: true,
    });
    expect(resolveThemeAppearance({ theme_light: "nord-dark", theme_dark: 42, theme_transparency: false })).toEqual({
      light: "minddy-light",
      dark: "minddy-dark",
      transparency: false,
    });
  });

  it("round-trips through the proxy headers", () => {
    const appearance = { light: "catppuccin-latte", dark: "high-contrast-dark", transparency: false } as const;
    const headers = themeAppearanceHeaders(appearance);
    expect(parseThemeAppearanceHeaders((name) => headers[name])).toEqual(appearance);
    expect(parseThemeAppearanceHeaders(() => "garbage")).toEqual(DEFAULT_THEME_APPEARANCE);
  });
});

describe("app/theme-presets.css", () => {
  it("leaves the Minddy palettes without any rule (the existing tokens stay as they are)", () => {
    expect(CSS).not.toMatch(/data-theme-(light|dark)="minddy-(light|dark)"\]\s*\{/);
  });

  it("scopes every rule to a preset or the transparency toggle, so default modes never change", () => {
    const rules = [...CSS.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*\}/g)];
    expect(rules.length).toBeGreaterThan(20);
    for (const [, selector] of rules) {
      for (const part of topLevelSelectors(selector)) {
        expect(part, selector.trim()).toMatch(/data-theme-(light|dark)|data-transparency/);
      }
    }
  });

  it("gives the high-contrast palettes control boundaries and a visible keyboard focus", () => {
    const section = CSS.slice(CSS.indexOf("High contrast: boundaries"));
    for (const fragment of ['[data-slot="input"]', '[data-slot="select-trigger"]', '[data-slot="switch"]',
      '[data-slot="dialog-content"]', '[data-slot="dropdown-menu-content"]', ".app-tab",
      '[aria-current]:not([aria-current="false"])', '[role="option"][aria-selected="true"]', ":focus-visible"]) {
      expect(section, fragment).toContain(fragment);
    }
  });

  it.each(CUSTOM_PRESETS)("%s: declares its tokens in the stylesheet", (id) => {
    expect(Object.keys(declaredTokens(id))).toContain("--primary");
  });

  it("keeps the accent presets to the accent color alone", () => {
    for (const id of CUSTOM_PRESETS.filter((preset) => THEME_PRESETS[preset].group === "accent")) {
      const declared = declaredTokens(id);
      // Only the accent: no surface, chrome, tab, selection or text token.
      for (const token of [
        "--background", "--foreground", "--card", "--popover", "--muted", "--muted-foreground",
        "--accent", "--secondary", "--control", "--border", "--sidebar", "--sidebar-accent", "--sidebar-border",
      ]) {
        expect(declared, `${id} ${token}`).not.toHaveProperty(token);
      }
    }
  });

  it.each(ALL_PRESETS)("%s: the settings swatch and chrome color mirror its CSS", (id) => {
    const tokens = presetTokens(id);
    const { swatch, chromeColor } = THEME_PRESETS[id];
    expect(tokens["--background"]).toBe(swatch.background);
    expect(tokens["--sidebar"]).toBe(swatch.sidebar);
    expect(tokens["--foreground"]).toBe(swatch.foreground);
    expect(tokens["--primary"]).toBe(swatch.primary);
    // Accent presets keep minddy's chrome, hence its status-bar color.
    expect(chromeColor).toBe(THEME_PRESETS[id].group === "accent"
      ? THEME_PRESETS[`minddy-${THEME_PRESETS[id].mode}`].chromeColor
      : tokens["--sidebar"]);
  });

  it.each(ALL_PRESETS)("%s: text, actions and focus keep WCAG contrast", (id) => {
    const t = presetTokens(id);
    const { highContrast } = THEME_PRESETS[id];
    const text = highContrast ? 7 : 4.5;
    const surfaces = ["--background", "--card", "--popover", "--sidebar", "--muted", "--accent", "--control"];

    for (const surface of surfaces) {
      expect(contrast(t["--foreground"], t[surface]), `foreground on ${surface}`).toBeGreaterThanOrEqual(text);
    }
    for (const surface of ["--background", "--card", "--sidebar"]) {
      expect(contrast(t["--muted-foreground"], t[surface]), `muted text on ${surface}`).toBeGreaterThanOrEqual(text);
    }
    // Floating surfaces lift their muted text 15% toward the foreground
    // (`--floating-muted-foreground`, globals.css): they wear the composer's gray.
    const floatingMuted = mix(t["--muted-foreground"], t["--foreground"], 0.85);
    expect(contrast(floatingMuted, t["--popover"]), "muted text on --popover").toBeGreaterThanOrEqual(text);
    expect(contrast(t["--primary-foreground"], t["--primary"]), "primary action").toBeGreaterThanOrEqual(4.5);
    // Inline code (components/inline-code.ts): its translucent tint under its
    // text, on the page and on the gray of a comment card.
    const tint = parseColor("var(--inline-code-surface)", presetDeclarations(id))!;
    for (const surface of ["--background", "--card", "--control"]) {
      const chip = mix(toHex(tint), t[surface], tint[3]);
      expect(contrast(t["--inline-code"], chip), `inline code on ${surface}`).toBeGreaterThanOrEqual(text);
    }
    expect(contrast(t["--ring"], t["--background"]), "focus ring").toBeGreaterThanOrEqual(3);
    if (highContrast) {
      expect(contrast(t["--border"], t["--background"]), "borders").toBeGreaterThanOrEqual(3);
    }

    // A translucent menu (84% popover, globals.css) over the worst thing it
    // can float above: the page's own text color.
    const glass = mix(t["--popover"], t["--foreground"], 0.84);
    expect(contrast(t["--foreground"], glass), "text on a translucent menu").toBeGreaterThanOrEqual(4.5);
  });
});

describe("lines are opaque (MIN-1257)", () => {
  /** Each line and the surface it is drawn on. */
  const LINES: Record<string, string> = {
    "--border": "--background",
    "--border-subtle": "--background",
    "--border-shaded": "--control",
    "--border-shaded-subtle": "--control",
    "--border-chrome": "--sidebar",
    "--sidebar-border": "--sidebar",
    "--input": "--control",
  };

  it.each(ALL_PRESETS)("%s: a line keeps its color over whatever it crosses", (id) => {
    const decls = presetDeclarations(id);
    for (const line of Object.keys(LINES)) {
      expect(parseColor(decls[line], decls)?.[3], `${line} alpha`).toBeCloseTo(1, 5);
    }
  });

  it.each(ALL_PRESETS)("%s: every line stands out from its surface", (id) => {
    const t = presetTokens(id);
    const step = (line: string) => contrast(t[line], t[LINES[line]]);
    for (const line of Object.keys(LINES)) {
      expect(step(line), line).toBeGreaterThan(THEME_PRESETS[id].highContrast ? 2.9 : 1.02);
    }
    if (THEME_PRESETS[id].highContrast) return;
    for (const set of ["--border", "--border-shaded"]) {
      expect(step(set), set).toBeGreaterThan(step(`${set}-subtle`));
    }
  });

  it("draws the dark edge of floating surfaces over their own gray", () => {
    const edge = GLOBALS_CSS.match(/0 0 0 1px (var\(.+\)),\n/)?.[1];
    expect(parseColor(edge ?? "", MINDDY_DECLARATIONS.dark)?.[3]).toBeCloseTo(1, 5);
  });
});

describe("minddy's own tokens (MIN-1102)", () => {
  const STATUS_TOKENS = [
    "--status-triage", "--status-in-progress", "--status-in-review", "--status-done", "--status-canceled",
    "--status-duplicate", "--priority-low", "--priority-medium", "--priority-high", "--priority-urgent",
  ];

  it.each(["light", "dark"] as const)("%s: secondary text stays readable", (mode) => {
    const t = MINDDY_TOKENS[mode];
    for (const surface of ["--background", "--card", "--sidebar"]) {
      expect(contrast(t["--text-tertiary"], t[surface]), `tertiary text on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    // Placeholders and field labels sit on the borderless field fill.
    expect(contrast(t["--muted-foreground"], t["--control"]), "muted text on --control").toBeGreaterThanOrEqual(4.5);
  });

  it.each(["light", "dark"] as const)("%s: errors and success read on their own surfaces", (mode) => {
    const t = MINDDY_TOKENS[mode];
    expect(contrast(t["--destructive"], t["--background"]), "error text").toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["--destructive"], t["--surface-danger"]), "error on its surface").toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["--success"], t["--background"]), "success text").toBeGreaterThanOrEqual(4.5);
  });

  it.each(["light", "dark"] as const)("%s: status and priority glyphs hold 3:1", (mode) => {
    const t = MINDDY_TOKENS[mode];
    for (const token of STATUS_TOKENS) {
      for (const surface of ["--background", "--card"]) {
        expect(contrast(t[token], t[surface]), `${token} on ${surface}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("draws every category color at 3:1 in both modes", () => {
    const { light, dark } = MINDDY_TOKENS;
    for (const color of CATEGORY_COLORS) {
      expect(contrast(categoryLightShade(color), light["--background"]), `${color} light`).toBeGreaterThanOrEqual(3);
      expect(contrast(color, dark["--background"]), `${color} dark`).toBeGreaterThanOrEqual(3);
    }
  });

  it("tints every shadow with the page's cool near-black, never pure black", () => {
    const shadows = [...TOKENS_CSS.matchAll(/--shadow[\w-]*:\s*([^;]+);/g)].map(([, value]) => value);
    expect(shadows.length).toBeGreaterThan(5);
    for (const css of [TOKENS_CSS, GLOBALS_CSS]) {
      expect(css).not.toMatch(/rgba?\(0,?\s+0,?\s+0\s*[/,]/);
    }
  });
});

describe("the light neutrals form one gray ramp (MIN-1211)", () => {
  const t = MINDDY_TOKENS.light;
  const rgba = (hex: string): Rgba =>
    [16, 8, 0].map((shift) => ((Number.parseInt(hex.slice(1), 16) >> shift) & 255) / 255).concat(1) as Rgba;
  const lightness = (token: string) => rgbToOklab(rgba(t[token]))[0];

  const NEUTRALS = [
    "--background", "--card", "--surface-raised", "--control", "--sidebar", "--muted", "--accent",
    "--surface-sunken", "--secondary", "--sidebar-accent", "--control-hover", "--input", "--sidebar-border",
  ];

  it("keeps every light gray at one temperature", () => {
    for (const token of NEUTRALS) {
      const { chroma, hue } = chromaHue(rgba(t[token]));
      // 8-bit rounding alone leaves up to ~0.003 of chroma; a tinted gray
      // (the former lavender steps) measured 0.008 to 0.020.
      expect(chroma, `${token} chroma`).toBeLessThan(0.006);
      if (chroma > 0.002) expect(Math.abs(hue - 264), `${token} hue`).toBeLessThan(20);
    }
    // Text on a neutral button reads as ink, not navy.
    expect(chromaHue(rgba(t["--secondary-foreground"])).chroma).toBeLessThan(0.006);
  });

  it("orders the steps from the page down to the lines", () => {
    const steps = [
      ["--background"],
      ["--control"],
      ["--sidebar"],
      ["--muted", "--accent", "--surface-sunken"],
      ["--sidebar-accent", "--control-hover", "--secondary"],
      ["--input", "--sidebar-border"],
    ];
    for (let i = 1; i < steps.length; i++) {
      for (const lighter of steps[i - 1]) {
        for (const darker of steps[i]) {
          expect(lightness(lighter), `${lighter} above ${darker}`).toBeGreaterThan(lightness(darker));
        }
      }
    }
    // A hovered row stays visibly short of a selected one.
    expect(lightness("--muted") - lightness("--sidebar-accent")).toBeGreaterThanOrEqual(0.01);
  });
});

describe("the dark neutrals rise in even steps (MIN-1211)", () => {
  const t = MINDDY_TOKENS.dark;
  const rgba = (hex: string): Rgba =>
    [16, 8, 0].map((shift) => ((Number.parseInt(hex.slice(1), 16) >> shift) & 255) / 255).concat(1) as Rgba;
  const lightness = (token: string) => rgbToOklab(rgba(t[token]))[0];

  it("orders the steps from the chrome up to a hovered field", () => {
    const steps = [
      ["--sidebar"],
      ["--background", "--card"],
      ["--muted", "--accent"],
      ["--control"],
      ["--sidebar-accent", "--secondary"],
      ["--control-hover"],
    ];
    for (let i = 1; i < steps.length; i++) {
      for (const lower of steps[i - 1]) {
        for (const higher of steps[i]) {
          expect(lightness(higher), `${higher} above ${lower}`).toBeGreaterThan(lightness(lower));
        }
      }
    }
    // The content pane reads as a surface of its own, not through its edge alone.
    expect(lightness("--background") - lightness("--sidebar")).toBeGreaterThanOrEqual(0.025);
    // A hovered row stays visibly short of a selected one.
    expect(lightness("--sidebar-accent") - lightness("--muted")).toBeGreaterThanOrEqual(0.04);
  });
});

describe("secondary text holds 4.5:1 on hovered surfaces (MIN-1211)", () => {
  it.each(["light", "dark"] as const)("%s", (mode) => {
    const t = MINDDY_TOKENS[mode];
    // Inside a menu, a settings group or a comment, the control scale moves one
    // shade down and the muted text is lifted toward the text color (globals.css).
    const floatingControl = t["--control-hover"];
    const floatingHover = mix(t["--control-hover"], t["--foreground"], 0.95);
    const floatingMuted = mix(t["--muted-foreground"], t["--foreground"], 0.85);
    expect(contrast(t["--muted-foreground"], t["--control-hover"]), "muted text on a hovered field").toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["--text-tertiary"], t["--control"]), "tertiary text on a field").toBeGreaterThanOrEqual(4.5);
    expect(contrast(floatingMuted, floatingControl), "muted text on a row in a menu").toBeGreaterThanOrEqual(4.5);
    expect(contrast(floatingMuted, floatingHover), "muted text on a hovered row in a menu").toBeGreaterThanOrEqual(4.5);
  });
});

describe("the chosen accent leaves no lavender behind (MIN-1102)", () => {
  /** Tokens tinted from the accent: they must carry the preset's hue. */
  const ACCENT_DERIVED = ["--brand", "--surface-brand", "--surface-brand-hover", "--surface-info",
    "--canvas-glow-1", "--canvas-glow-2", "--sidebar-primary"];
  const isLavender = (color: Rgba | undefined) => {
    if (!color) return false;
    const { chroma, hue } = chromaHue(color);
    return chroma > 0.03 && hue >= 280 && hue <= 305;
  };

  it.each(CUSTOM_PRESETS)("%s: accent-tinted tokens follow its primary", (id) => {
    const decls = presetDeclarations(id);
    const primary = parseColor(decls["--primary"], decls);
    if (isLavender(primary)) return; // A purple accent of its own (Catppuccin).
    for (const token of ACCENT_DERIVED) {
      const color = parseColor(decls[token], decls);
      expect(color, token).toBeDefined();
      expect(isLavender(color), `${token} stays lavender under ${id}`).toBe(false);
    }
  });

  it("draws the diff's modified mark with the accent", () => {
    expect(GLOBALS_CSS).toMatch(/--diffs-light-modified-color:\s*var\(--primary\);/);
    expect(GLOBALS_CSS).toMatch(/--diffs-dark-modified-color:\s*var\(--primary\);/);
  });
});
