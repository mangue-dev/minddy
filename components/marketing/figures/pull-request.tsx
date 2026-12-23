import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  Copy01Icon,
  GitPullRequestIcon,
  Link01Icon,
  MoreHorizontalIcon,
  TextWrapIcon,
  Tick02Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { DiffStatBar } from "@/components/pull-requests/diff-stat-bar";
import { cn } from "@/lib/utils";
import { BarButton, Orb, Portrait } from "./app-window";
import { LineCounts } from "./conversation";
import { PROJECT_KEY, PULL_REQUEST } from "./figure-data";

/**
 * The page of the agent's pull request (`components/pull-requests/`), ready to
 * merge, on its Changes tab.
 */

/** The colors of the app's diffs: the `pierre` themes `@pierre/diffs` ships. */
const DIFF_COLORS = [
  "[--c-const:#a631be] dark:[--c-const:#d568ea]",
  "[--c-flow:#d32a61] dark:[--c-flow:#ff678d]",
  "[--c-call:#693acf] dark:[--c-call:#9d6afb]",
  "[--c-name:#d47628] dark:[--c-name:#ffa359]",
  "[--c-text:#199f43] dark:[--c-text:#5ecc71]",
  "[--c-value:#1ca1c7] dark:[--c-value:#68cdf2]",
  "[--c-equal:#08c0ef] [--c-mark:#636363] dark:[--c-mark:#a3a3a3]",
  "[--add:#18a46c] dark:[--add:#07c480] [--del:#d52c36] dark:[--del:#ff2e3f]",
  "[--tint:12%] dark:[--tint:20%]",
].join(" ");

const Const = ({ children }: { children: ReactNode }) => <span className="text-(--c-const)">{children}</span>;
const Flow = ({ children }: { children: ReactNode }) => <span className="text-(--c-flow)">{children}</span>;
const Call = ({ children }: { children: ReactNode }) => <span className="text-(--c-call)">{children}</span>;
const Name = ({ children }: { children: ReactNode }) => <span className="text-(--c-name)">{children}</span>;
const Text = ({ children }: { children: ReactNode }) => <span className="text-(--c-text)">{children}</span>;
const Value = ({ children }: { children: ReactNode }) => <span className="text-(--c-value)">{children}</span>;
const Equal = () => <span className="text-(--c-equal)">=</span>;

type DiffLine = { line: number; kind?: "add" | "del"; code: ReactNode };

/** The change the agent made: a failed payment now says why. */
const PAYMENT_DIFF: DiffLine[] = [
  { line: 39, code: <>{"  "}<Const>const</Const> <Call>submit</Call> <Equal /> <Flow>async</Flow> () <Const>=&gt;</Const> {"{"}</> },
  { line: 40, code: <>{"    "}<Call>setPending</Call>(<Value>true</Value>);</> },
  { line: 41, code: <>{"    "}<Const>const</Const> <Name>options</Name> <Equal /> {"{"} <Name>cart</Name>, <Name>elements</Name> {"};"}</> },
  { line: 42, code: <>{"    "}<Const>const</Const> {"{"} <Name>error</Name> {"}"} <Equal /> <Flow>await</Flow> <Call>confirmPayment</Call>(<Name>options</Name>);</> },
  { line: 43, kind: "add", code: <>{"    "}<Flow>if</Flow> (<Name>error</Name>) {"{"}</> },
  { line: 44, kind: "add", code: <>{"      "}<Call>setMessage</Call>(<Call>messageFor</Call>(<Name>error</Name>));</> },
  { line: 45, kind: "add", code: <>{"      "}<Flow>return</Flow>;</> },
  { line: 46, kind: "add", code: <>{"    }"}</> },
  { line: 43, kind: "del", code: <>{"    "}<Call>setStep</Call>(<Text>&quot;done&quot;</Text>);</> },
  { line: 47, kind: "add", code: <>{"    "}<Call>setStep</Call>(<Text>&quot;done&quot;</Text>);</> },
  { line: 48, code: <>{"  };"}</> },
  { line: 49, code: " " },
  { line: 50, code: <>{"  "}<Flow>return</Flow> (</> },
];

/** Lines the diff leaves out, and the arrow that brings them back. */
function HiddenLines({ up, children }: { up?: boolean; children: ReactNode }) {
  return (
    <div className="mx-2 my-2 flex h-8 items-center gap-px font-sans text-[13px] text-muted-foreground">
      <span className="flex size-8 items-center justify-center rounded-l-[4px] bg-control-hover"><HugeiconsIcon icon={up ? ArrowUp01Icon : ArrowDown01Icon} className="size-4" /></span>
      <span className="flex h-full min-w-0 flex-1 items-center rounded-r-[4px] bg-control-hover px-2.5">{children}</span>
    </div>
  );
}

/** The changed lines of `payment-form.tsx`, as the diff viewer paints them. */
export function PaymentDiff() {
  const t = useTranslations("PullRequests");
  return (
    <div className={cn("overflow-hidden bg-control [font-family:ui-monospace,SFMono-Regular,'SF_Mono',Menlo,Consolas,monospace] text-[13px] leading-5 text-(--c-mark)", DIFF_COLORS)}>
      <HiddenLines up>{t("expandGap", { count: 38 })}</HiddenLines>
      {PAYMENT_DIFF.map(({ line, kind, code }) => (
        <p
          key={`${kind}-${line}`}
          className={cn(
            "relative flex whitespace-pre",
            kind === "add" && "bg-[color-mix(in_lab,var(--add)_var(--tint),var(--control))]",
            kind === "del" && "bg-[color-mix(in_lab,var(--del)_var(--tint),var(--control))]",
          )}
        >
          {kind && (
            <span
              className={cn(
                "absolute inset-y-0 left-0 w-1",
                kind === "add" ? "bg-(--add)" : "bg-[repeating-linear-gradient(to_bottom,var(--del)_0_1px,transparent_1px_2px)]",
              )}
            />
          )}
          <span className={cn("w-10 shrink-0 border-r border-control pr-2 text-right", kind === "add" ? "text-(--add)" : kind === "del" ? "text-(--del)" : "text-muted-foreground")}>{line}</span>
          <span className="pl-2">{code}</span>
        </p>
      ))}
      <HiddenLines>{t("expandRest")}</HiddenLines>
    </div>
  );
}

function FileCard({ name, additions, deletions, compact, children }: { name: string; additions: number; deletions: number; compact?: boolean; children?: ReactNode }) {
  const t = useTranslations("PullRequests");
  return (
    <div className="overflow-hidden rounded-xl bg-control">
      <p className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs">
          {!compact && <span className="text-muted-foreground">components/checkout/</span>}
          <span className="font-medium">{name}</span>
        </span>
        {!compact && (
          <span className="flex h-5 shrink-0 items-center rounded-full bg-blue-600/10 px-2 text-[0.625rem] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">{t("fileModified")}</span>
        )}
        <LineCounts additions={additions} deletions={deletions} className="text-[0.6875rem]" />
        <DiffStatBar additions={additions} deletions={deletions} />
      </p>
      {children}
    </div>
  );
}

/** The state of one side of the pull request (`pr-insight-row.tsx`). */
function Insight({ label, icon, neutral, children }: { label: string; icon: ReactNode; neutral?: boolean; children: ReactNode }) {
  return (
    <p className="flex min-h-9 items-center justify-between gap-3">
      {label}
      <span className={cn("flex h-7 items-center gap-1.5 rounded-full pr-2.5 pl-1.5", neutral ? "bg-muted/60" : "bg-success/10 text-success")}>
        {icon}
        {children}
      </span>
    </p>
  );
}

function Passed() {
  return <HugeiconsIcon icon={Tick02Icon} className="size-4" />;
}

export function PullRequestPage({ compact, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations("PullRequests");
  const tCode = useTranslations("CodeAgent");
  const tLanding = useTranslations("LandingPage");
  const button = "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[0.8rem] font-medium whitespace-nowrap";
  const green = "bg-green-600/10 text-green-700 dark:bg-green-500/15 dark:text-green-400";
  return (
    <div className={cn("flex min-w-0 flex-col bg-background text-sm text-foreground", className)}>
      <div className="flex h-[50px] shrink-0 items-center gap-2 px-[9px]">
        <Orb className="ml-2 rounded-[5px]" />
        <span className="flex shrink-0 items-center gap-1 font-mono">
          #{PULL_REQUEST}
          <HugeiconsIcon icon={Link01Icon} className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">{PROJECT_KEY}-42</span>
          {!compact && <HugeiconsIcon icon={Cancel01Icon} className="ml-1 size-3.5 text-muted-foreground" />}
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          {!compact && (
            <span className={cn(button, "bg-control")}>
              {tCode("startOnPullRequest")}
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
            </span>
          )}
          <span className={cn(button, green)}>
            <HugeiconsIcon icon={GitPullRequestIcon} className="size-3.5" />
            {t("stateOpen")}
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
          </span>
          {!compact && (
            <>
              <span className={cn(button, "bg-success/10 text-success")}>
                <HugeiconsIcon icon={Tick02Icon} className="size-3.5" />
                {t("readinessReady")}
              </span>
              <BarButton className="text-muted-foreground"><HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" /></BarButton>
            </>
          )}
        </span>
      </div>
      <div className={cn("flex flex-col gap-6 pt-6", compact ? "px-4" : "px-6")}>
        <div className="flex flex-col gap-4">
          <p className="text-2xl leading-tight font-semibold">{tLanding("fig_prTitle")}</p>
          <p className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium text-foreground"><Portrait who="camille" className="size-4" />camille-roy</span>
            <span className="rounded bg-muted px-1 py-0.5 font-mono text-[0.6875rem] text-foreground">main</span>
            <LineCounts additions={69} deletions={6} className="font-medium" />
            {!compact && (
              <>
                <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" />
                <span className="rounded bg-muted px-1 py-0.5 font-mono text-[0.6875rem] text-foreground">aur-42-expired-card</span>
                <HugeiconsIcon icon={Copy01Icon} className="size-3.5" />
              </>
            )}
          </p>
        </div>
        <div>
          <Insight label={t("insightChecks")} icon={<span className="size-4 rounded-full border-[3px] border-[#00b86f]" />}>{t("checkStateSuccess")}</Insight>
          <Insight neutral label={t("reviewsTitle")} icon={<Portrait who="noah" className="size-4 rounded-[6px]" />}>{t("cardReviews", { count: 1 })}</Insight>
          <Insight label={t("insightBranch")} icon={<Passed />}>{t("badgeUpToDate")}</Insight>
        </div>
        <div className="flex h-10 items-stretch gap-1 font-medium whitespace-nowrap">
          <span className="flex items-center gap-1.5 pr-3 text-foreground/60">{t("tabDescriptionActivity")}<span className="text-xs">6</span></span>
          <span className="relative flex items-center gap-1.5 px-3 after:absolute after:inset-x-2 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-foreground">
            {t("tabChanges")}
            <span className="text-xs text-muted-foreground">2</span>
          </span>
        </div>
        <div className="-mt-1 flex flex-col gap-2">
          {!compact && (
            <>
              <span className={cn(button, "self-end bg-control")}><HugeiconsIcon icon={ViewIcon} className="size-3.5" />{t("reviewStart")}</span>
              <div className="flex h-10 items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">{t("fileCount", { count: 2 })}<HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" /></span>
                <span className="flex items-center gap-1">{t("commitCount", { count: 2 })}<HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" /></span>
                <span className="ml-auto flex size-7 items-center justify-center rounded-full border border-border"><HugeiconsIcon icon={TextWrapIcon} className="size-3.5" /></span>
                <span className="-ml-1 flex h-8 text-[0.8rem] font-medium">
                  <span className="flex items-center rounded-l-full bg-primary px-4 text-primary-foreground">{t("unified")}</span>
                  <span className="flex items-center rounded-r-full bg-control px-3 text-foreground">{t("split")}</span>
                </span>
              </div>
            </>
          )}
          <div className="flex flex-col gap-3">
            <FileCard compact={compact} name="payment-form.tsx" additions={28} deletions={6}><PaymentDiff /></FileCard>
            <FileCard compact={compact} name="payment-form.test.tsx" additions={41} deletions={0} />
          </div>
        </div>
      </div>
    </div>
  );
}
