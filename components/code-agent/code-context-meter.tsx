"use client";

import { useFormatter, useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import type { CodeContextUsage } from "@/lib/code-agent/context-usage";
import { cn } from "@/lib/utils";

/** From this share on, the agent is near a compaction: the meter says so in color. */
const NEARLY_FULL = 0.8;
const RADIUS = 6;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * How full the agent's context is (MIN-1205), next to its model: a ring and
 * the share; the tooltip gives the tokens.
 */
export function CodeContextMeter({ usage }: { usage: CodeContextUsage }) {
  const t = useTranslations("CodeAgent");
  const format = useFormatter();
  const share = Math.min(1, usage.usedTokens / usage.windowTokens);
  const percent = Math.round(share * 100);
  const tokens = (value: number) => format.number(value, { notation: "compact", maximumFractionDigits: 1 });
  const label = t("contextUsage", { percent, used: tokens(usage.usedTokens), window: tokens(usage.windowTokens) });
  return (
    <AppTooltip label={label}>
      {/* Focusable so the keyboard reaches its tooltip; the name says it all. */}
      <span
        role="img"
        aria-label={label}
        tabIndex={0}
        className={cn(
          "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-1.5 text-xs tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring",
          share >= NEARLY_FULL ? "text-warning-strong" : "text-muted-foreground",
        )}
      >
        <svg viewBox="0 0 16 16" className="size-3.5 -rotate-90" aria-hidden>
          <circle cx="8" cy="8" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
          <circle
            cx="8" cy="8" r={RADIUS} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (1 - share)}
          />
        </svg>
        {t("contextPercent", { percent })}
      </span>
    </AppTooltip>
  );
}
