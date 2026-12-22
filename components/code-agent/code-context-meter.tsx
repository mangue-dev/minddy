"use client";

import { useFormatter, useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import type { CodeContextUsage } from "@/lib/code-agent/context-usage";
import { cn } from "@/lib/utils";

/** From this share on, the agent is near a compaction: the meter says so in color. */
const NEARLY_FULL = 0.8;

/**
 * How full the agent's context is (MIN-1205): a small bar on the right of its
 * model; the tooltip gives the share and the tokens.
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
        className="inline-flex h-8 shrink-0 items-center rounded-full px-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden className="flex h-2.5 w-6 rounded-full bg-muted p-0.5">
          {/* Never narrower than a dot: a context just started still shows. */}
          <span
            className={cn("h-full min-w-1.5 rounded-full transition-[width]", share >= NEARLY_FULL ? "bg-warning" : "bg-primary")}
            style={{ width: `${percent}%` }}
          />
        </span>
      </span>
    </AppTooltip>
  );
}
