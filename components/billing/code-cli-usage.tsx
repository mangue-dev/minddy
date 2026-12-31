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
  type CodePlanUsage,
} from "@/lib/code-agent/use-cli-usage";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineUsage, type CodeMachinePlan } from "@/lib/code-agent/use-machine-usage";
import { useCodeMachineName } from "@/components/code-agent/code-machine";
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

/** A plan as the views list it, from this computer or from another one. */
interface ShownPlan extends Pick<CodePlan, "key" | "cli" | "name"> {
  /** What the preferences hide it by. */
  keys: string[];
  /** The computers that have it, when several report plans. */
  computers: string | null;
  usage: CodeCliUsage;
}

const ownPlan = ({ key, cli, name, usage }: CodePlanUsage): ShownPlan => ({ key, keys: [key], cli, name, computers: null, usage });

/** Names the computers of each plan once more than one of them reports some. */
function useMachinePlans(): (plans: CodeMachinePlan[]) => ShownPlan[] {
  const machineName = useCodeMachineName();
  return (plans) => {
    const several = new Set(plans.flatMap((plan) => plan.machines.map((machine) => machine.id))).size > 1;
    return plans.map(({ keys, cli, name, machines, usage }) =>
      ({ key: keys[0]!, keys, cli, name, computers: several ? machines.map(machineName).join(", ") : null, usage }));
  };
}

/** The CLI in a label, with the account's name when it is one the person added, and its computers. */
const planName = ({ cli, name, computers }: ShownPlan) => {
  const details = [name, computers].filter(Boolean).join(", ");
  return details ? `${CODE_AGENT_CLI_LABELS[cli]} (${details})` : CODE_AGENT_CLI_LABELS[cli];
};

function AgentName({ plan }: { plan: ShownPlan }) {
  return (
    <div className="min-w-0">
      <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
        <McpAgentLogo agent={plan.cli} size={16} />
        <span className="min-w-0 truncate">
          {CODE_AGENT_CLI_LABELS[plan.cli]}
          {plan.name ? <>{" "}<span className="ml-2 font-normal text-muted-foreground">{plan.name}</span></> : null}
        </span>
      </span>
      {plan.computers ? <p className="mt-0.5 truncate pl-6 text-xs text-muted-foreground">{plan.computers}</p> : null}
    </div>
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
  useCodeMachineUsage();
  return null;
}

/**
 * The usage popover's share: the plan of each agent connected on this
 * computer or, on the web and the phone, on the account's online computers
 * (MIN-1431). Nothing when there is none to show.
 */
export function CodeCliUsagePopoverList() {
  const own = useCodeCliUsage();
  const elsewhere = useCodeMachineUsage({ watching: true });
  const machinePlans = useMachinePlans();
  const plans = [...own.usages.map(ownPlan), ...machinePlans(elsewhere.usages)];
  if (plans.length === 0) return null;
  return (
    <div className="space-y-4 border-t border-border px-3 py-3">
      {plans.map((plan) => (
        <section key={plan.key} className="space-y-2.5">
          <AgentName plan={plan} />
          <AgentUsage usage={plan.usage} />
        </section>
      ))}
    </div>
  );
}

/**
 * Usage & billing's section for the coding agents: those of this computer in
 * the desktop app, those of the account's online computers elsewhere. Turns
 * the display on or off, and hides a plan from it.
 */
export function CodeCliUsageSection() {
  const t = useTranslations("Billing");
  const here = Boolean(useCodeBridge()?.usage);
  const preferences = useCodeUsagePreferences();
  const own = useCodeCliUsage({ includeHidden: true });
  const elsewhere = useCodeMachineUsage({ watching: true, includeHidden: true });
  const machinePlans = useMachinePlans();
  if (!here && !elsewhere.online) return null;
  const available = here ? own.available.map(ownPlan) : machinePlans(elsewhere.available);

  const togglePlan = (keys: string[], shown: boolean) => writeCodeUsagePreferences({
    ...preferences,
    hidden: [...preferences.hidden.filter((hidden) => !keys.includes(hidden)), ...(shown ? [] : keys)],
  });

  return (
    <Card surface="group" size="sm" className="min-w-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-semibold">{t("cliUsageTitle")}</h2>
          <CardDescription className="text-xs">{t(here ? "cliUsageHint" : "cliUsageElsewhereHint")}</CardDescription>
        </div>
        <Switch checked={preferences.shown} aria-label={t("cliUsageShow")}
          onCheckedChange={(shown) => writeCodeUsagePreferences({ ...preferences, shown })} />
      </CardHeader>
      {preferences.shown ? (
        <CardContent className="space-y-5">
          {available.length === 0 ? (
            own.loading ? <Skeleton className="h-16 w-full" />
              : <p className="text-sm text-muted-foreground">{t(here ? "cliUsageNone" : "cliUsageElsewhereNone")}</p>
          ) : available.map((plan) => {
            const shown = !plan.keys.some((key) => preferences.hidden.includes(key));
            return (
              <section key={plan.key} className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <AgentName plan={plan} />
                  <Switch checked={shown}
                    aria-label={t("cliUsageShowAgent", { agent: planName(plan) })}
                    onCheckedChange={(next) => togglePlan(plan.keys, next)} />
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
