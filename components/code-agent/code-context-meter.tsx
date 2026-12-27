"use client";

import { useFormatter, useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { COARSE_HIT_AREA } from "@/components/ui/touch-target";
import type { CodeContextUsage } from "@/lib/code-agent/context-usage";
import { cn } from "@/lib/utils";

/** From this share on, the agent is near a compaction: the meter says so in color. */
const NEARLY_FULL = 0.8;

/**
 * How full the agent's context is (MIN-1205): a small bar on the right of its
 * model; the tooltip gives the share and the tokens, and a tap opens them where
 * nothing hovers. Without a known window
 * there is no share: the tokens show instead of the bar (MIN-1327).
 */
export function CodeContextMeter({ usage }: { usage: CodeContextUsage }) {
  const t = useTranslations("CodeAgent");
  const format = useFormatter();
  const tokens = (value: number) => format.number(value, { notation: "compact", maximumFractionDigits: 1 });
  const used = tokens(usage.usedTokens);
  const share = usage.windowTokens ? Math.min(1, usage.usedTokens / usage.windowTokens) : null;
  const percent = Math.round((share ?? 0) * 100);
  const label = usage.windowTokens
    ? t("contextUsage", { percent, used, window: tokens(usage.windowTokens) }) : t("contextUsageTokens", { used });
  return (
    <Popover>
      <AppTooltip label={label}>
        <PopoverTrigger
          aria-label={label}
          className={cn("relative inline-flex h-8 shrink-0 items-center rounded-full px-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring", COARSE_HIT_AREA)}
        >
          {share === null ? (
            <span aria-hidden className="text-xs tabular-nums text-muted-foreground">{used}</span>
          ) : (
            <span aria-hidden className="flex h-2.5 w-6 rounded-full bg-muted p-0.5">
              {/* Never narrower than a dot: a context just started still shows. */}
              <span
                className={cn("h-full min-w-1.5 rounded-full transition-[width]", share >= NEARLY_FULL ? "bg-warning" : "bg-primary")}
                style={{ width: `${percent}%` }}
              />
            </span>
          )}
        </PopoverTrigger>
      </AppTooltip>
      <PopoverContent side="top" align="end" className="w-fit max-w-xs text-sm">{label}</PopoverContent>
    </Popover>
  );
}
