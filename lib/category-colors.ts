import type { MessageKey } from "@/lib/i18n-keys";

// Fixed label palette — categories pick from these (predictable, "label"-like,
// not a free color picker). Values are plain hex so they render in <span style>.
export const CATEGORY_COLORS = [
  "#ef4444", // red
  "#f97316", // orange
  "#eab308", // amber
  "#22c55e", // green
  "#14b8a6", // teal
  "#3b82f6", // blue
  "#6366f1", // indigo
  "#a855f7", // violet
  "#ec4899", // pink
  "#6b7280", // gray
] as const;

export const DEFAULT_CATEGORY_COLOR = CATEGORY_COLORS[9];

/** Choose an unused palette color at random; reuse colors once the palette is exhausted. */
export function pickFreeCategoryColor(used: Iterable<string>): string {
  const taken = new Set(Array.from(used, (color) => color.toLowerCase()));
  const free = CATEGORY_COLORS.filter((color) => !taken.has(color));
  const pool: readonly string[] = free.length > 0 ? free : CATEGORY_COLORS;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** hex → translated name key (namespace `Categories.colors`). Used for the labels
 as a screen reader for the pastilles, which announced the raw hex. */
export const CATEGORY_COLOR_NAMES: Record<string, MessageKey<"Categories.colors">> = {
  "#ef4444": "red",
  "#f97316": "orange",
  "#eab308": "amber",
  "#22c55e": "green",
  "#14b8a6": "teal",
  "#3b82f6": "blue",
  "#6366f1": "indigo",
  "#a855f7": "violet",
  "#ec4899": "pink",
  "#6b7280": "gray",
};

/** Darker shades of the palette colors that drop under 3:1 on white (the bar
 for a graphic), drawn in light mode only. The stored hex stays the palette
 color, so no data moves; dark mode draws it as is. */
const LIGHT_MODE_SHADES: Record<string, string> = {
  "#f97316": "#ea580c", // orange: 2.8 → 3.6:1
  "#eab308": "#b7880a", // amber: 1.9 → 3.2:1
  "#22c55e": "#16a34a", // green: 2.3 → 3.3:1
  "#14b8a6": "#0d9488", // teal: 2.5 → 3.7:1
};

/** The shade a category color is drawn with in light mode. */
export function categoryLightShade(color: string): string {
  return LIGHT_MODE_SHADES[color.toLowerCase()] ?? color;
}

/** Custom properties read by `Dot` (components/ui/color-dot.tsx): one shade
 per mode, picked by the `dark:` variant rather than by script. */
export function categoryDotStyle(color: string | null | undefined): Record<`--${string}`, string> {
  if (!color) return { "--dot-light": "var(--muted-foreground)", "--dot-dark": "var(--muted-foreground)" };
  return { "--dot-light": categoryLightShade(color), "--dot-dark": color };
}

const HEX = /^#[0-9a-fA-F]{6}$/;
export function isValidColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}
