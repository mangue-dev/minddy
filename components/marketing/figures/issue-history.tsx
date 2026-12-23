import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon, Mic01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { ObjectiveStatusIndicator, StatusIndicator } from "@/components/issue-indicators";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { cn } from "@/lib/utils";
import { BarButton, Portrait } from "./app-window";
import { PEOPLE, PROJECT_KEY, PULL_REQUEST, type Person } from "./figure-data";

const AGENT = "Claude Code";

function AgentMark() {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-control">
      <McpAgentLogo agent="claude" size={13} />
    </span>
  );
}

/**
 * One line of an issue's activity, as `EventRow` in
 * `components/issue-timeline.tsx` writes it. Phones break it after the name.
 */
function EventLine({ who, children, when }: { who: Person | "agent"; children: ReactNode; when: string }) {
  return (
    <li className="flex items-start gap-2.5 lg:items-center">
      {who === "agent" ? <AgentMark /> : <Portrait who={who} className="size-5" />}
      <span className="min-w-0 flex-1 lg:truncate">
        <span className="font-medium max-lg:block">{who === "agent" ? AGENT : PEOPLE[who].name}</span>{" "}
        <span className="text-muted-foreground">{children}</span>
      </span>
      <span className="shrink-0 text-xs text-muted-foreground/80">{when}</span>
    </li>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <p className="flex min-h-9 items-center justify-between gap-3">{label}<span className="flex items-center gap-1.5">{children}</span></p>;
}

/** The top of the panel an issue opens in (`issue-side-panel.tsx`), down to its tabs. */
export function IssuePanelTop({ number, title, tab, plan, code }: { number: number; title: string; tab: "description" | "plan"; plan: string; code?: number }) {
  const tField = useTranslations("Field");
  const tCode = useTranslations("CodeAgent");
  const tPlan = useTranslations("Plan");
  const tabClass = (active: boolean) =>
    cn("relative flex items-center gap-1.5", active && "text-foreground after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-foreground");
  return (
    <>
      <div className="flex h-8 items-center gap-1.5">
        <span className="text-lg font-semibold">{PROJECT_KEY}-{number}</span>
        <BarButton className="text-muted-foreground"><HugeiconsIcon icon={Mic01Icon} className="size-4" /></BarButton>
        <span className="ml-auto flex h-8 items-center gap-1 rounded-full bg-control px-2.5 text-[0.8rem] font-medium">
          {tCode("build")}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
        </span>
        <BarButton><HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" /></BarButton>
        <BarButton className="-mr-2"><HugeiconsIcon icon={Cancel01Icon} className="size-4" /></BarButton>
      </div>
      <p className="mt-3 text-2xl leading-tight font-semibold text-balance">{title}</p>
      <div className="mt-3.5 flex h-10 items-stretch gap-6 font-medium text-foreground/60">
        <span className={tabClass(tab === "description")}>{tField("description")}</span>
        <span className={tabClass(tab === "plan")}>{tPlan("tabPlan")}<span className="text-xs">{plan}</span></span>
        <span className={tabClass(false)}>{tCode("tab")}{code && <span className="text-xs">{code}</span>}</span>
      </div>
    </>
  );
}

/**
 * AUR-42 two months later, in the panel an issue opens in
 * (`issue-side-panel.tsx`): who asked, what the agent found, the pull request
 * that fixed it.
 */
export function IssueHistory({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tStatus = useTranslations("Status");
  const tField = useTranslations("Field");
  const tTimeline = useTranslations("Timeline");
  const tActivity = useTranslations("Activity");
  const when = tTimeline("monthsAgo", { mo: 2 });
  const pullRequest = { number: String(PULL_REQUEST) };
  return (
    <div className={cn("flex flex-col px-6 pt-5 text-sm text-foreground", className)}>
      <IssuePanelTop number={42} title={t("fig_issueExpired")} tab="description" plan="5/5" code={1} />
      <div className="mt-6">
        <Field label={tField("status")}><StatusIndicator status="done" className="size-[19px]" />{tStatus("done")}</Field>
        <Field label={tField("assignee")}><Portrait who="noah" className="size-5" />{PEOPLE.noah.name}</Field>
        <Field label={tField("objectiveLinked")}>
          <ObjectiveStatusIndicator status="in_progress" className="size-4" />
          <span className="font-medium text-primary">{t("fig_objective")}</span>
        </Field>
      </div>
      <p className="mt-6 font-medium">{tTimeline("activity")}</p>
      <ul className="mt-4 flex flex-col gap-3.5">
        <EventLine who="camille" when={when}>{tActivity("created")}</EventLine>
        <EventLine who="agent" when={when}>{tActivity("planChanged")}</EventLine>
        <li className="flex flex-col gap-1.5 rounded-[18px] bg-control px-3.5 py-3">
          <span className="flex items-center gap-2">
            <AgentMark />
            <span className="font-medium">{AGENT}</span>
            <span className="text-xs text-muted-foreground">{when}</span>
          </span>
          <p className="leading-relaxed">{t("fig_comment")}</p>
        </li>
        <EventLine who="agent" when={when}>{tActivity("prOpened", pullRequest)}</EventLine>
        <EventLine who="noah" when={when}>{tActivity("prAccepted", pullRequest)}</EventLine>
      </ul>
    </div>
  );
}
