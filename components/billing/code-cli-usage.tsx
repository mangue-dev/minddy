"use client";

import { useLocale, useTranslations } from "next-intl";

import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeCliUsage, CodeUsagePeriod, CodeUsageWindow } from "@/lib/code-agent/usage";
import {
  useCodeCliUsage,
  useCodeUsagePreferences,
  writeCodeUsagePreferences,
} from "@/lib/code-agent/use-cli-usage";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";
import { cn } from "@/lib/utils";

const PERIOD_KEYS = {
  session: "cliUsageSession",
  week: "cliUsageWeek",
  month: "cliUsageMonth",
  other: "cliUsageOther",
} as const satisfies Record<CodeUsagePeriod, string>;

/** The hour when the window starts again today, else its day and hour. */
function resetLabel(resetsAt: number, locale: string): string {
  const date = new Date(resetsAt);
  const sameDay = date.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(locale, sameDay
    ? { hour: "numeric", minute: "2-digit" }
    : { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
}

function UsageWindow({ window }: { window: CodeUsageWindow }) {
  const t = useTranslations("Billing");
  const locale = useLocale();
  const period = t(PERIOD_KEYS[window.period]);
  const percent = Math.round(window.percent);
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-foreground">
          {window.model ? t("cliUsageModel", { period, model: window.model }) : period}
        </span>
        <span className={cn("shrink-0 font-medium tabular-nums",
          percent >= 95 ? "text-destructive" : percent >= 80 ? "text-warning-strong" : "text-foreground")}>
          {t("cliUsageUsed", { percent })}
        </span>
      </div>
      <Progress value={window.percent} aria-label={period}
        className={cn(percent >= 95 ? "[&>div]:bg-destructive" : percent >= 80 && "[&>div]:bg-warning-strong")} />
      {window.resetsAt ? (
        <p className="text-xs text-muted-foreground">
          {t("cliUsageResets", { time: resetLabel(window.resetsAt, locale) })}
        </p>
      ) : null}
    </li>
  );
}

function AgentName({ cli }: { cli: CodeAgentCli }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
      <McpAgentLogo agent={cli} size={16} />
      <span className="truncate">{CODE_AGENT_CLI_LABELS[cli]}</span>
    </span>
  );
}

function AgentUsage({ usage }: { usage: CodeCliUsage }) {
  return (
    <ul className="space-y-3">
      {usage.windows.map((window, index) => <UsageWindow key={index} window={window} />)}
    </ul>
  );
}

/**
 * Keeps the plans current while no usage view is open, so that the popover
 * opens on them (MIN-1401). Renders nothing.
 */
export function CodeCliUsageReader() {
  useCodeCliUsage();
  return null;
}

/** The usage popover's share: each connected agent's plan. Nothing when there is none to show. */
export function CodeCliUsagePopoverList() {
  const { usages } = useCodeCliUsage();
  if (usages.length === 0) return null;
  return (
    <div className="space-y-4 border-t border-border px-3 py-3">
      {usages.map((usage) => (
        <section key={usage.cli} className="space-y-2.5">
          <AgentName cli={usage.cli} />
          <AgentUsage usage={usage} />
        </section>
      ))}
    </div>
  );
}

/**
 * Usage & billing's section for the coding agents of this computer, desktop
 * only: turns the display on or off, and hides an agent from it.
 */
export function CodeCliUsageSection() {
  const t = useTranslations("Billing");
  const bridge = useCodeBridge();
  const preferences = useCodeUsagePreferences();
  const { available, usages, loading } = useCodeCliUsage({ includeHidden: true });
  if (!bridge?.usage) return null;

  const toggleAgent = (cli: CodeAgentCli, shown: boolean) => writeCodeUsagePreferences({
    ...preferences,
    hidden: shown ? preferences.hidden.filter((hidden) => hidden !== cli) : [...preferences.hidden, cli],
  });

  return (
    <Card surface="group" size="sm" className="min-w-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-semibold">{t("cliUsageTitle")}</h2>
          <CardDescription className="text-xs">{t("cliUsageHint")}</CardDescription>
        </div>
        <Switch checked={preferences.shown} aria-label={t("cliUsageShow")}
          onCheckedChange={(shown) => writeCodeUsagePreferences({ ...preferences, shown })} />
      </CardHeader>
      {preferences.shown ? (
        <CardContent className="space-y-5">
          {available.length === 0 ? (
            loading ? <Skeleton className="h-16 w-full" /> : <p className="text-sm text-muted-foreground">{t("cliUsageNone")}</p>
          ) : available.map((cli) => {
            const usage = usages.find((item) => item.cli === cli);
            return (
              <section key={cli} className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <AgentName cli={cli} />
                  <Switch checked={usage !== undefined}
                    aria-label={t("cliUsageShowAgent", { agent: CODE_AGENT_CLI_LABELS[cli] })}
                    onCheckedChange={(shown) => toggleAgent(cli, shown)} />
                </div>
                {usage ? <AgentUsage usage={usage} /> : null}
              </section>
            );
          })}
        </CardContent>
      ) : null}
    </Card>
  );
}
