import type { ShareHighlightTone } from "@/lib/documentation-core.mjs";

/** Colors of the sharing images, light mode only (MIN-1256). See `docs/brand.md`. */
export const COLORS = {
  ink: "#111111",
  muted: "#77757f",
  white: "#ffffff",
  /** Behind the mosaic: what shows between its cells. */
  grid: "#e9e7ef",
  /** Behind the sentence cards. */
  paper: "#f4f5f8",
  /** Pills laid on a white cell. */
  pill: "#f3f2f7",
  accent: "#7059c4",
  lavender: "#ded5f2",
  lavenderInk: "#3f2f63",
  butter: "#fbe3b0",
  sky: "#d3e2f3",
  skyInk: "#293d56",
  sage: "#ddebdd",
  sageInk: "#1e4436",
  peach: "#f9dcc6",
  peachInk: "#573e28",
  line: "#d9d7e0",
  check: "#1f9d55",
  bars: "#f0592a",
  dateTint: "#f7d3d3",
  date: "#c3202b",
} as const;

/** The issue card and the statuses keep the app's own colors (`app/tokens.css`). */
export const APP_COLORS = {
  foreground: "#0a0a0a",
  muted: "#616367",
  control: "#f5f6f8",
  inProgress: "#b0890b",
  inReview: "#aa41ff",
  done: "#15a321",
} as const;

/** A pill's surface and the ink on it. */
export const PILL_TONES: Record<ShareHighlightTone, { background: string; color: string }> = {
  neutral: { background: "#e6e7ec", color: "#33343b" },
  lavender: { background: "#e4dcf7", color: "#5b45ad" },
  sage: { background: "#d5ebdd", color: "#166b3b" },
  butter: { background: "#f5e9c6", color: "#8a6410" },
  sky: { background: "#d9e6f7", color: "#27538c" },
  peach: { background: "#fbe1d6", color: "#a8482a" },
};
