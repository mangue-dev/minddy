"use client";

import { useLocale, useTranslations } from "next-intl";

import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import type { CodeCliUsage, CodeUsagePeriod, CodeUsageWindow } from "@/lib/code-agent/usage";
import {
  useCodeCliUsage,
  useCodeUsagePreferences,
  writeCodeUsagePreferences,
  type CodePlan,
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

/** The CLI in a label, with the account's name when it is one the person added. */
const planName = ({ cli, name }: Pick<CodePlan, "cli" | "name">) =>
  name ? `${CODE_AGENT_CLI_LABELS[cli]} (${name})` : CODE_AGENT_CLI_LABELS[cli];

function AgentName({ plan }: { plan: CodePlan }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
      <McpAgentLogo agent={plan.cli} size={16} />
      <span className="min-w-0 truncate">
        {CODE_AGENT_CLI_LABELS[plan.cli]}
        {plan.name ? <>{" "}<span className="ml-2 font-normal text-muted-foreground">{plan.name}</span></> : null}
      </span>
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
      {usages.map((plan) => (
        <section key={plan.key} className="space-y-2.5">
          <AgentName plan={plan} />
          <AgentUsage usage={plan.usage} />
        </section>
      ))}
    </div>
  );
}

/**
 * Usage & billing's section for the coding agents of this computer, desktop
 * only: turns the display on or off, and hides a plan from it.
 */
export function CodeCliUsageSection() {
  const t = useTranslations("Billing");
  const bridge = useCodeBridge();
  const preferences = useCodeUsagePreferences();
  const { available, usages, loading } = useCodeCliUsage({ includeHidden: true });
  if (!bridge?.usage) return null;

  const togglePlan = (key: string, shown: boolean) => writeCodeUsagePreferences({
    ...preferences,
    hidden: shown ? preferences.hidden.filter((hidden) => hidden !== key) : [...preferences.hidden, key],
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
          ) : available.map((plan) => {
            const shown = usages.some((item) => item.key === plan.key);
            return (
              <section key={plan.key} className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <AgentName plan={plan} />
                  <Switch checked={shown}
                    aria-label={t("cliUsageShowAgent", { agent: planName(plan) })}
                    onCheckedChange={(next) => togglePlan(plan.key, next)} />
                </div>
                {shown ? <AgentUsage usage={plan.usage} /> : null}
              </section>
            );
          })}
        </CardContent>
      ) : null}
    </Card>
  );
}
