"use client";

import type { CSSProperties } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { haptic } from "@/lib/mobile/haptics";
import { cn } from "@/lib/utils";
import { THEME_PRESETS, type ThemeAppearance, type ThemePresetId } from "@/lib/theme-presets";

export type ThemeModeValue = "light" | "dark" | "system";

const MODES: readonly ThemeModeValue[] = ["light", "dark", "system"];

export function isThemeModeValue(value: unknown): value is ThemeModeValue {
  return typeof value === "string" && (MODES as readonly string[]).includes(value);
}

const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/**
 * A miniature of minddy in one palette: the sidebar, the floating content
 * pane with a title and two lines of text, and the primary action. Painted
 * with the catalog's literal colors, so the dark card previews as dark while
 * the app is light, and each card shows the palette the account chose.
 */
function ThemeMiniature({ preset, style }: { preset: ThemePresetId; style?: CSSProperties }) {
  const { swatch } = THEME_PRESETS[preset];
  const line = (percent: number): CSSProperties => ({ background: tint(swatch.foreground, percent) });
  return (
    <span
      aria-hidden
      data-theme-miniature={preset}
      className="absolute inset-0 flex"
      style={{ background: swatch.sidebar, ...style }}
    >
      <span className="flex w-[30%] flex-col gap-1.5 px-2 py-2.5">
        <span className="h-1 w-3/4 rounded-full" style={line(30)} />
        <span className="h-1 w-1/2 rounded-full" style={line(18)} />
        <span className="h-1 w-2/3 rounded-full" style={line(18)} />
      </span>
      <span
        className="my-1.5 mr-1.5 flex flex-1 flex-col gap-1.5 rounded-md p-2.5"
        style={{ background: swatch.background }}
      >
        <span className="h-1.5 w-1/2 rounded-full" style={line(70)} />
        <span className="h-1 w-5/6 rounded-full" style={line(18)} />
        <span className="h-1 w-2/3 rounded-full" style={line(18)} />
        <span className="mt-auto h-2 w-1/4 self-end rounded-full" style={{ background: swatch.primary }} />
      </span>
    </span>
  );
}

/**
 * Account → Preferences: light, dark or the operating system's mode, as three
 * cards that preview each mode (MIN-1210). System shows the light palette on
 * its left half and the dark one on its right. One choice among three, so it
 * is a radio group: one Tab stop, arrows move and choose.
 */
export function ThemeModePicker({
  value,
  onChange,
  appearance,
  labels,
  ariaLabel,
  className,
}: {
  /** `""` while the theme is unknown (before mount): no card is chosen. */
  value: ThemeModeValue | "";
  onChange: (value: ThemeModeValue) => void;
  appearance: Pick<ThemeAppearance, "light" | "dark">;
  labels: Record<ThemeModeValue, string>;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={(next) => {
        if (!isThemeModeValue(next)) return;
        if (next !== value) haptic("selection");
        onChange(next);
      }}
      aria-label={ariaLabel}
      orientation="horizontal"
      className={cn("grid w-full grid-cols-3 gap-3", className)}
    >
      {MODES.map((mode) => (
        <RadioGroupPrimitive.Item
          key={mode}
          value={mode}
          className="group/theme-card flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg text-start outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span
            className={cn(
              "relative block aspect-[16/10] w-full overflow-hidden rounded-lg ring-1 ring-border transition-shadow",
              "group-hover/theme-card:ring-foreground/20",
              "group-data-[state=checked]/theme-card:ring-2 group-data-[state=checked]/theme-card:ring-primary",
            )}
          >
            {mode === "dark" ? (
              <ThemeMiniature preset={appearance.dark} />
            ) : (
              <ThemeMiniature preset={appearance.light} />
            )}
            {mode === "system" && (
              <ThemeMiniature preset={appearance.dark} style={{ clipPath: "inset(0 0 0 50%)" }} />
            )}
          </span>
          <span className="truncate px-0.5 text-sm text-muted-foreground group-data-[state=checked]/theme-card:font-medium group-data-[state=checked]/theme-card:text-foreground">
            {labels[mode]}
          </span>
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
