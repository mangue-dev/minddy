"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { AlertCircleIcon, ArrowReloadHorizontalIcon, Copy01Icon, LinkSquare01Icon, ArrowUpRight01Icon, BubbleChatIcon, GitBranchIcon, GitMergeIcon, GitPullRequestDraftIcon, Shield01Icon, CheckIcon, UserCircleIcon, UserRoundCheckIcon as UserRoundCheck, ViewIcon } from "@hugeicons/core-free-icons";
import { useEffect, useState, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useLiveNow } from "@/lib/use-live-now";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { PrReviewsDetails, type PrReviewerDetails } from "@/components/pull-requests/pr-reviews-details";
import { reviewerReviewGroups, reviewCardTone } from "@/lib/pr-review-request";
import type { PrTimelineEvent } from "@/lib/pr-timeline";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { PrInsightRow, type PrInsightMenuAction, type PrInsightTone } from "@/components/pull-requests/pr-insight-row";
import { CheckLogo } from "@/components/pull-requests/pr-check-logo";
import { NumoIcon } from "@/components/numo-icon";
import { PromptActionIcon } from "@/components/prompt-action";
import type { PrFixGesture } from "@/components/pull-requests/pr-readiness";
import { ForgeUserAvatar } from "@/components/git/forge-user-avatar";
import type {
  CheckState,
  ChecksSummary,
} from "@/lib/agent-api";
import type { RepoProviderId } from "@/lib/repo-providers";
import type { MessageKey } from "@/lib/i18n-keys";
import type { PullRequestFeedbackThread } from "@/lib/pr-unresolved-conversations";
import type {
  PullRequestReadiness,
  ReadinessAction,
  ReadinessBlocker,
} from "@/lib/pr-readiness";
import type { AiReviewStatus } from "@/lib/pr-ai-review";
import type { AiReviewProvider, AiReviewState } from "@/lib/pr-ai-review/types";
import type { PrDeploymentStory } from "@/lib/pr-deployment-story";
import { MetaList } from "@/components/ui/meta-list";

/** Short feedback after an action is activated. */
export type PrActionFeedback = "copied" | "opened";

const FEEDBACK_KEYS: Record<
  PrActionFeedback,
  MessageKey<"PullRequests">
> = {
  copied: "cardFeedbackCopied",
  opened: "cardFeedbackOpened",
};

/** How long an action displays its feedback. */
const ACTION_FEEDBACK_MS = 1_600;

/** Alpha background of a check row, tinted by its own state. */
const CHECK_ROW_BG: Record<CheckState, string> = {
  success: "bg-emerald-500/10",
  pending: "bg-amber-500/10",
  failure: "bg-red-500/10",
  neutral: "bg-muted/50",
};

/** Name and timer of a check row, a shade more saturated than its row
    background — the same grammar as the merge-state popover rows. The
    description below stays muted. */
const CHECK_ROW_TEXT: Record<CheckState, string> = {
  success: "text-emerald-700 dark:text-emerald-400",
  pending: "text-amber-700 dark:text-amber-400",
  failure: "text-destructive",
  neutral: "text-foreground",
};

/** “42 s”, “3 min 7 s”. `null` when the forge does not date the run. */
function formatRunDuration(
  t: ReturnType<typeof useTranslations<"PullRequests">>,
  durationMs: number | null,
): string | null {
  if (durationMs == null || !Number.isFinite(durationMs) || durationMs < 0)
    return null;
  const seconds = Math.round(durationMs / 1000);
  return seconds < 60
    ? t("checkDurationSeconds", { seconds })
    : t("checkDurationMinutes", {
        minutes: Math.floor(seconds / 60),
        seconds: seconds % 60,
      });
}

interface PrInsight {
  id: string;
  tone: PrInsightTone;
  title: string;
  /** The short state the property pill shows (“Passed”, “Out of date”).
      Defaults to `title`, which the popover and the accessible name keep. */
  badge?: string;
  /** Final duration, frozen. `null` = the insight carries no time. */
  durationMs: number | null;
  /** Live timer — the duration recomputes on every tick until it settles. */
  startedAt: string | null;
  updatedAt?: string;
  logo?: string;
  donutParts: CheckState[] | null;
  iconKind: ReadinessBlocker["kind"];
  /** Opens the related conversation or external activity. */
  onSelect?: () => void;
  /** Label for the related activity action. */
  openLabel?: string;
  /** An action shown in the expanded details. */
  action?: {
    label: string;
    onClick: () => void;
    testId?: string;
    disabled?: boolean;
  };
  /** One or two actions with short feedback after activation. */
  actions?: {
    top: PrInsightAction;
    bottom?: PrInsightAction;
  };
}

interface PrInsightAction {
  label: string;
  onClick: () => void;
  testId?: string;
  feedback?: PrActionFeedback;
  disabled?: boolean;
  /** Replaces the default copy / open glyph in the menu. */
  icon?: ReactNode;
}

/** The actions of an insight, in display order. */
function insightActionList(insight: PrInsight): { which: "top" | "bottom"; action: PrInsightAction }[] {
  const actions = insight.actions;
  if (!actions) return [];
  return [
    { which: "top" as const, action: actions.top },
    ...(actions.bottom ? [{ which: "bottom" as const, action: actions.bottom }] : []),
  ];
}

interface PrInsightsProps {
  readiness: PullRequestReadiness | null;
  checks: ChecksSummary | null;
  provider: RepoProviderId;
  /** The deployment story as the forge reported it, made sticky by the
      caller — the insight never tears down mid-build. */
  deployment: PrDeploymentStory | null;
  conversationThreads: PullRequestFeedbackThread[];
  timeline: PrTimelineEvent[];
  requestedReviewers: { login: string; avatar_url: string | null }[];
  canRequestReviewer: boolean;
  onRequestReviewer: () => void;
  canAct: (blocker: ReadinessBlocker) => boolean;
  acting: ReadinessAction | null;
  onAction: (blocker: ReadinessBlocker) => void;
  onOpenConversations: () => void;
  onOpenReviewApprove: () => void;
  onStartFileReview: () => void;
  aiReviews?: AiReviewStatus[];
  requestingReviewer?: string | null;
  onRequestAiReview?: (provider: AiReviewProvider) => void;
  /** A "generate then merge" job (MIN-548) runs in the background: Numo
      writes the commit message, the merge fires the moment it lands. The
      caller keeps the marker alive across navigation — the job does not
      belong to the page that launched it. */
  numoMerge: { startedAt: string | null } | null;
  /** The merge-state control can also open the checks popover. */
  checksOpen: boolean;
  onChecksOpenChange: (open: boolean) => void;
  /** The fix gesture of a pull request that needs a hand; the branch pill
      offers it when the branch conflicts. `null` = nothing to fix. */
  fix?: PrFixGesture | null;
}

/** Tone of the pill's icon: the value itself stays neutral, the icon says the state. */
const TONE_ICON: Record<PrInsightTone, string> = {
  success: "text-success",
  progress: "text-warning-strong",
  danger: "text-destructive",
  neutral: "text-muted-foreground",
};

/** The pull request's properties: one pill per property, in a fixed order. */
export function PrInsights(props: PrInsightsProps) {
  const t = useTranslations("PullRequests");
  const initialNow = useLiveNow();
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    // Match server time during hydration, then synchronize immediately.
    const sync = () => setNow(new Date());
    sync();
    const interval = setInterval(sync, 1_000);
    return () => clearInterval(interval);
  }, []);
  const insights = buildInsights(t, props);
  const checksInsight = insights.find((entry) => entry.isChecks)!.insight;
  const reviews = insights.filter(({ insight }) =>
    insight.id !== "reviews" && (insight.id.startsWith("ai-review-") ||
    ["review_requested", "changes_requested", "approvals"].includes(insight.iconKind)),
  );
  const groups = reviewerReviewGroups(props.timeline);
  const count = groups.reduce((total, group) => total + group.length, 0);
  const latest = groups.map((group) => group[0]);
  const humanTone = reviewCardTone(props.timeline, props.requestedReviewers);
  const externalReviews = props.aiReviews ?? [];
  const providerLogins = new Set(externalReviews.flatMap((review) =>
    review.provider.githubLogins.map((login) => login.toLowerCase()),
  ));
  const reviewerAvatars = [
    ...latest.flatMap((review) => review.actor ? [review.actor] : []),
    ...props.requestedReviewers,
  ].filter((user, index, users) =>
    !providerLogins.has(user.login.toLowerCase()) &&
    users.findIndex((candidate) => candidate.login.toLowerCase() === user.login.toLowerCase()) === index,
  );
  const reviewTone = reviews.some(({ insight }) => insight.tone === "danger") ||
    humanTone === "danger"
    ? "danger"
    : props.requestedReviewers.length > 0 || reviews.some(({ insight }) => insight.tone === "progress")
      ? "progress"
      : reviews.some(({ insight }) => insight.tone === "success") ||
          humanTone === "success"
        ? "success"
        : "neutral";
  const reviewStatus = reviews.find(({ insight }) => insight.tone === reviewTone && insight.tone !== "neutral");
  const reviewSummary = reviewStatus?.insight.title ?? (
    humanTone === "danger"
      ? t("cardChangesRequested", { count: latest.filter((review) => review.reviewState === "changes_requested").length })
      : props.requestedReviewers.length > 0
        ? t("pendingReviewRequests")
        : humanTone === "success"
          ? t("approvals", { count: latest.filter((review) => review.reviewState === "approved").length })
          : count > 0 ? t("cardReviews", { count }) : t("noReviews")
  );
  // The pill says the verdict in a word or two; the avatars say who.
  const reviewBadge = reviewTone === "danger"
    ? (humanTone === "danger" ? t("readinessChangesRequested") : reviewSummary)
    : reviewTone === "progress"
      ? (props.requestedReviewers.length > 0 ? t("pendingReviewRequests") : t("badgeInProgress"))
      : reviewTone === "success"
        ? t("badgeApproved")
        : count > 0 ? t("cardReviews", { count }) : t("noReviews");
  const other = insights.filter((entry) => !entry.isChecks && entry.insight.id !== "reviews" && !reviews.includes(entry));
  // A fixed order, whatever the state: the rows never trade places as the PR moves.
  const order = (id: string) => id === "branch" ? 0 : id === "conversations" ? 1 : 2;
  const rest = [...other].sort((a, b) => order(a.insight.id) - order(b.insight.id));

  const rows = [
    {
      id: "checks",
      tone: checksInsight.tone,
      content: (
        <PrInsightRow
          label={t("insightChecks")}
          tone={checksInsight.tone}
          testId="pr-status-card-checks"
          detailsTestId="pr-checks-popover"
          showTitle={false}
          ariaLabel={`${t("viewChecks")}: ${checksInsight.title}`}
          open={props.checksOpen}
          onOpenChange={props.onChecksOpenChange}
          summary={<StatusSummary insight={checksInsight} now={now} />}
        >
          <ChecksDetails checks={props.checks} provider={props.provider} now={now} />
        </PrInsightRow>
      ),
    },
    {
      id: "reviews",
      tone: reviewTone,
      content: (
        <PrInsightRow
          label={t("reviewsTitle")}
          tone={reviewTone}
          testId="pr-status-card-reviews"
          detailsTestId="pr-reviews-popover"
          ariaLabel={`${t("viewReviews")}: ${reviewSummary}`}
          summary={
            <>
              {reviewerAvatars.length > 0 ? <AvatarCascade users={reviewerAvatars} /> : null}
              {externalReviews.map((review) => (
                <span key={review.provider.id} data-testid={`pr-review-provider-${review.provider.id}`}>
                  <StatusIcon insight={reviews.find(({ insight }) => insight.id === `ai-review-${review.provider.id}`)!.insight} />
                </span>
              ))}
              {reviewerAvatars.length === 0 && externalReviews.length === 0 ? <HugeiconsIcon icon={UserCircleIcon} aria-hidden className="size-4 shrink-0 text-muted-foreground" /> : null}
              <span className="min-w-0 truncate">{reviewBadge}</span>
            </>
          }
        >
          <PrReviewsDetails
            timeline={props.timeline}
            requestedReviewers={props.requestedReviewers}
            canRequest={props.canRequestReviewer}
            onRequest={props.onRequestReviewer}
            additionalReviewers={reviews.map(({ insight }): PrReviewerDetails => {
              const agent = externalReviews.find((review) => insight.id === `ai-review-${review.provider.id}`);
              return {
                id: insight.id,
                name: agent?.provider.name ?? t("reviewsTitle"),
                avatar: <StatusIcon insight={insight} />,
                logins: agent?.provider.githubLogins,
                details: <ReviewStatusDetails insight={insight} now={now} />,
              };
            })}
          />
        </PrInsightRow>
      ),
    },
    ...rest.map(({ insight }) => ({
      id: insight.id,
      tone: insight.tone,
      content: <PrInsightView insight={insight} now={now} />,
    })),
  ];
  return (
    <div data-testid="pr-insights" className="flex w-full min-w-0 flex-col">
      {rows.map((row) => <div key={row.id} data-tone={row.tone}>{row.content}</div>)}
    </div>
  );
}

function pushCheck(
  insights: { insight: PrInsight; isChecks: boolean }[],
  insight: PrInsight,
) {
  insights.push({ insight, isChecks: true });
}

function buildInsights(
  t: ReturnType<typeof useTranslations<"PullRequests">>,
  props: PrInsightsProps,
): { insight: PrInsight; isChecks: boolean }[] {
  const insights: { insight: PrInsight; isChecks: boolean }[] = [];
  const { readiness, checks, conversationThreads } = props;
  const blockers = readiness?.blockers ?? [];
  const push = (insight: PrInsight, isChecks = false) =>
    insights.push({ insight, isChecks });
  const blockerAction = (blocker: ReadinessBlocker) => () => {
    props.onAction(blocker);
  };
  const busy = props.acting !== null;

  // Failure wins over progress; the timer runs until all checks settle.
  if (checks && checks.total > 0) {
    const states = checks.checks.map((check) => check.state);
    const passed = states.filter((state) => state === "success").length;
    const pending = states.filter((state) => state === "pending").length;
    // A queued check has not started: it is waiting, not running, and has
    // no clock of its own (`queued` on `PullRequestCheck`).
    const queued = checks.checks.filter((check) => check.state === "pending" && check.queued).length;
    const running = pending - queued;
    const failed = states.filter((state) => state === "failure").length;
    const durationMs =
      checks.startedAt && checks.completedAt
        ? Date.parse(checks.completedAt) - Date.parse(checks.startedAt)
        : null;
    pushCheck(insights, {
      id: "checks",
      tone: failed > 0 ? "danger" : pending > 0 ? "progress" : states.every((state) => state === "neutral") ? "neutral" : "success",
      title: failed > 0
        ? t("cardChecksFailed", { count: failed })
        : running > 0
          ? t("cardChecksRunning", { count: running })
          : queued > 0
            ? t("cardChecksQueued", { count: queued })
          : states.every((state) => state === "neutral")
            ? t("checkStateNeutral")
            : t("cardChecksPassed", { count: passed }),
      badge: failed > 0
        ? t("checkStateFailure")
        : running > 0
          ? t("badgeInProgress")
          : queued > 0
            ? t("checkStateQueued")
            : states.every((state) => state === "neutral")
              ? t("checkStateNeutral")
              : t("checkStateSuccess"),
      donutParts: states,
      startedAt: running > 0 ? checks.startedAt : null,
      durationMs: pending > 0 ? null : durationMs,
      iconKind: "checks",
    });
  } else {
    pushCheck(insights, {
      id: "checks",
      tone: "neutral",
      title: checks ? t("insightNoChecks") : t("readinessUnavailable"),
      badge: checks ? t("insightNoChecks") : t("badgeUnknown"),
      durationMs: null,
      startedAt: null,
      donutParts: null,
      iconKind: "checks",
    });
  }

  // The caller preserves deployment data across temporary empty polls.
  const deployment = props.deployment;
  const deploymentActions = (url: string): PrInsight["actions"] => ({
    top: {
      label: t("cardCopyLink"),
      onClick: () => {
        void navigator.clipboard.writeText(url).catch(() => {});
      },
      testId: "pr-card-copy-deployment",
      feedback: "copied",
    },
    bottom: {
      label: t("viewDeployment"),
      onClick: () => window.open(url, "_blank", "noreferrer"),
      testId: "pr-card-view-deployment",
      feedback: "opened",
    },
  });
  if (deployment?.status === "in_progress") {
    push({
      id: "deployment",
      tone: "progress",
      title: t("cardDeploymentRunning"),
      badge: t("badgeInProgress"),
      durationMs: null,
      startedAt: deployment.startedAt,
      donutParts: null,
      iconKind: "mergeability",
      actions: deployment.url ? deploymentActions(deployment.url) : undefined,
    });
  } else if (deployment?.status === "success" && deployment.url) {
    push({
      id: "deployment",
      tone: "success",
      title: t("cardDeploymentPassed"),
      badge: t("badgeDeployed"),
      durationMs: deployment.durationMs,
      startedAt: null,
      donutParts: null,
      iconKind: "mergeability",
      actions: deploymentActions(deployment.url),
    });
  }

  for (const review of props.aiReviews ?? []) {
    const active = review.state === "running" || review.state === "requested";
    const tone: PrInsightTone = active ? "progress" : review.state === "findings" || review.state === "failed" ? "danger" : (review.state === "clean" || review.state === "completed") ? "success" : "neutral";
    const labels: Record<AiReviewState, MessageKey<"PullRequests">> = {
      requested: "cardAiReviewRequested", running: "cardAiReviewRunning",
      completed: "cardAiReviewCompleted", clean: "cardAiReviewClean",
      findings: "cardAiReviewFindings", failed: "cardAiReviewFailed", skipped: "cardAiReviewSkipped",
    };
    push({
      id: `ai-review-${review.provider.id}`, tone, logo: review.provider.logo,
      title: t(labels[review.state], { provider: review.provider.name }),
      startedAt: review.state === "running" ? review.startedAt : null,
      durationMs: review.durationMs, updatedAt: review.updatedAt,
      donutParts: null, iconKind: "review_requested",
    });
  }

  if (props.numoMerge) {
    push({
      id: "numo-merge",
      tone: "progress",
      title: t("cardNumoMerging"),
      badge: t("badgeInProgress"),
      durationMs: null,
      startedAt: props.numoMerge.startedAt,
      donutParts: null,
      iconKind: "mergeability",
    });
  }

  // ── Blockers ────────────────────────────────────────────────────────────
  for (const blocker of blockers) {
    // Checks already have their own disclosure.
    if (blocker.kind === "checks") continue;
    const tone: PrInsightTone =
      blocker.status === "pending" ? "progress" : "danger";
    const available = props.canAct(blocker);
    switch (blocker.kind) {
      case "draft":
      case "mergeability":
        // The header's state button already says "Draft", and the branch
        // row says when the forge has not answered: no row of their own.
        break;
      case "review_requested":
        push({
          id: blocker.id,
          tone,
          title: t("cardReviewRequested"),
          durationMs: null,
          startedAt: null,
          donutParts: null,
          iconKind: blocker.kind,
          action: {
            label: t("reviewStart"),
            onClick: props.onStartFileReview,
            testId: "pr-card-start-review",
          },
        });
        break;
      case "changes_requested":
        push({
          id: blocker.id,
          tone,
          title: t("cardChangesRequested", { count: blocker.count ?? 0 }),
          durationMs: null,
          startedAt: null,
          donutParts: null,
          iconKind: blocker.kind,
        });
        break;
      case "approvals":
        push({
          id: blocker.id,
          tone,
          title: t("cardApprovalsMissing", {
            count: Math.max((blocker.expected ?? 0) - (blocker.count ?? 0), 0),
          }),
          durationMs: null,
          startedAt: null,
          donutParts: null,
          iconKind: blocker.kind,
          action: available
            ? {
                label: t("blockerActionApprove"),
                onClick: props.onOpenReviewApprove,
                testId: "pr-card-approve",
              }
            : undefined,
        });
        break;
      case "conversations":
        break;
      case "branch":
      case "conflicts":
        // The branch row below tells both, and is there whatever the state.
        break;
      case "policy":
        push({
          id: blocker.id,
          tone,
          title: t("readinessPolicyBlocked"),
          badge: t("badgeBlocked"),
          durationMs: null,
          startedAt: null,
          donutParts: null,
          iconKind: blocker.kind,
          action:
            available && blocker.action === "enable_auto_merge"
              ? {
                  label: t("blockerActionAutoMerge"),
                  onClick: blockerAction(blocker),
                  disabled: busy,
                  testId: "pr-card-auto-merge",
                }
              : undefined,
        });
        break;
    }
  }

  // ── Branch ──────────────────────────────────────────────────────────────
  // Always shown once the forge has answered: up to date, out of date, or in
  // conflict. A forge that blocks the merge for another reason does not say
  // whether the branch is behind (GitHub's `blocked`); the server then counts
  // the commits the head lacks, and a passed `branch` condition says it is
  // current. Only when that count is unreadable does the row say "Unknown"
  // rather than claim the branch is current.
  if (readiness) {
    const outOfDate = blockers.find((blocker) => blocker.kind === "branch");
    const conflicts = blockers.find((blocker) => blocker.kind === "conflicts");
    const upToDate = readiness.passed.some((condition) => condition.kind === "mergeability" || condition.kind === "branch");
    const base = { id: "branch", durationMs: null, startedAt: null, donutParts: null, iconKind: "branch" as const };
    // Each problem opens a menu with its way out: conflicts hand the fix
    // prompt over, an out-of-date branch is one update away.
    if (conflicts) {
      push({
        ...base,
        tone: "danger",
        title: t("readinessConflicts"),
        iconKind: "conflicts",
        actions: props.fix
          ? {
              top: {
                label: props.fix.label ?? t("cardFixCopyPrompt"),
                onClick: props.fix.onCopy,
                testId: "pr-branch-fix-copy",
                feedback: props.fix.label ? undefined : "copied",
                icon: <PromptActionIcon />,
              },
            }
          : undefined,
      });
    } else if (outOfDate) {
      push({
        ...base,
        tone: outOfDate.status === "pending" ? "progress" : "danger",
        title: t("readinessBranchOutOfDate"),
        badge: t("badgeOutOfDate"),
        actions: props.canAct(outOfDate)
          ? {
              top: {
                label: t("blockerActionUpdateBranch"),
                onClick: blockerAction(outOfDate),
                disabled: busy,
                testId: "pr-card-update-branch",
                icon: <HugeiconsIcon icon={ArrowReloadHorizontalIcon} className="size-4" />,
              },
            }
          : undefined,
      });
    } else if (upToDate) {
      push({ ...base, tone: "success", title: t("badgeUpToDate") });
    } else {
      push({ ...base, tone: "neutral", title: t("badgeUnknown") });
    }
  }

  const resolvedCount = conversationThreads.filter(
    (thread) => thread.resolution?.resolved === true,
  ).length;
  const allResolved =
    conversationThreads.length > 0 &&
    resolvedCount === conversationThreads.length;
  if (conversationThreads.length > 0) push({
    id: "conversations",
    tone:
      conversationThreads.length === 0
        ? "neutral"
        : allResolved
          ? "success"
          : blockers.some((blocker) => blocker.kind === "conversations" && blocker.status === "blocked")
            ? "danger"
            : "progress",
    title: t("conversationsProgress", { resolved: resolvedCount, total: conversationThreads.length }),
    durationMs: null,
    startedAt: null,
    donutParts:
      conversationThreads.length > 0 && !allResolved
        ? conversationThreads.map((thread) =>
            thread.resolution?.resolved === true
              ? "success"
              : thread.resolution?.resolved === false
                ? blockers.some((blocker) => blocker.kind === "conversations" && blocker.status === "blocked") ? "failure" : "pending"
                : "neutral",
          )
        : null,
    iconKind: "conversations",
    openLabel: t("viewConversations"),
    onSelect: props.onOpenConversations,
  });

  return insights;
}

function blockerIcon(kind: ReadinessBlocker["kind"]) {  switch (kind) {
    case "conversations":
      return <HugeiconsIcon icon={BubbleChatIcon} />;
    case "draft":
      return <HugeiconsIcon icon={GitPullRequestDraftIcon} />;
    case "review_requested":
      return <HugeiconsIcon icon={ViewIcon} />;
    case "changes_requested":
      return <HugeiconsIcon icon={AlertCircleIcon} />;
    case "approvals":
      return <AppIcon icon={UserRoundCheck} />;
    case "branch":
      return <HugeiconsIcon icon={GitBranchIcon} />;
    case "conflicts":
      return <HugeiconsIcon icon={GitMergeIcon} />;
    case "policy":
      return <HugeiconsIcon icon={Shield01Icon} />;
    case "mergeability":
    case "checks":
      return <HugeiconsIcon icon={AlertCircleIcon} />;
  }
}

function StatusIcon({ insight }: { insight: PrInsight }) {
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center [&_svg]:size-4", TONE_ICON[insight.tone])}>
      {insight.logo ? (
        <span className={cn("inline-block size-4 bg-current [mask-repeat:no-repeat] [mask-position:center] [mask-size:contain]", insight.id.startsWith("ai-review-") && insight.tone === "progress" && "review-logo-shimmer")} style={{ maskImage: `url(${insight.logo})`, WebkitMaskImage: `url(${insight.logo})` }} />
      ) : insight.donutParts || insight.id === "checks" ? (
        <ChecksDonut parts={insight.donutParts ?? []} />
      ) : (insight.id === "conversations" || insight.id === "branch") && insight.tone === "success" ? (
        <HugeiconsIcon icon={CheckIcon} />
      ) : insight.id === "deployment" ? (
        <HugeiconsIcon icon={ArrowUpRight01Icon} />
      ) : insight.id.startsWith("numo-") ? (
        <NumoIcon animated={false} />
      ) : (
        blockerIcon(insight.iconKind)
      )}
    </span>
  );
}

/** `badge`: the pill — the short state, and a clock only while it runs.
    `detail`: the popover — the full sentence and the final duration. */
function StatusSummary({ insight, now, variant = "badge" }: { insight: PrInsight; now: Date; variant?: "badge" | "detail" }) {
  const t = useTranslations("PullRequests");
  const duration = insight.startedAt
    ? formatRunDuration(t, Math.max(now.getTime() - Date.parse(insight.startedAt), 0))
    : variant === "detail" ? formatRunDuration(t, insight.durationMs) : null;
  const text = variant === "badge" ? insight.badge ?? insight.title : insight.title;
  return (
    <>
      <StatusIcon insight={insight} />
      <AppTooltip label={insight.title}><span className="min-w-0 truncate">{text}</span></AppTooltip>
      {duration ? <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{duration}</span> : null}
    </>
  );
}

function insightMenuActions(insight: PrInsight, t: ReturnType<typeof useTranslations<"PullRequests">>): PrInsightMenuAction[] {
  return insightActionList(insight).map(({ which, action }) => ({
    ...action,
    keepOpen: action.feedback === "copied",
    feedbackLabel: action.feedback ? t(FEEDBACK_KEYS[action.feedback]) : undefined,
    icon: action.icon ?? <HugeiconsIcon icon={which === "top" ? Copy01Icon : LinkSquare01Icon} className="size-4" />,
  }));
}

function PrInsightView({ insight, now }: { insight: PrInsight; now: Date }) {
  const t = useTranslations("PullRequests");
  const label = insight.id === "conversations" ? t("conversationsTitle")
    : insight.id === "deployment" ? t("insightDeployment")
      : insight.id === "numo-merge" ? t("insightMerge")
          : insight.id === "branch" ? t("insightBranch")
            : t("insightPolicy");
  const onSelect = insight.actions ? undefined : insight.action?.onClick ?? insight.onSelect;
  const actionLabel = insight.action?.label ?? insight.openLabel;
  return (
    <PrInsightRow
      label={label}
      ariaLabel={onSelect && actionLabel ? `${insight.title}: ${actionLabel}` : insight.actions ? `${label}: ${insight.title}` : undefined}
      tone={insight.tone}
      testId={`pr-status-card-${insight.id}`}
      showTitle={insight.id !== "deployment"}
      onSelect={onSelect}
      disabled={insight.action?.disabled}
      menuActions={insight.actions ? insightMenuActions(insight, t) : undefined}
      detailsTestId={insight.actions ? `pr-${insight.id}-menu` : undefined}
      summary={<StatusSummary insight={insight} now={now} />}
    >
      <StatusDetails insight={insight} now={now} />
    </PrInsightRow>
  );
}

/** Review metadata belongs below the identity banner. */
function ReviewStatusDetails({ insight, now }: { insight: PrInsight; now: Date }) {
  const t = useTranslations("PullRequests");
  const format = useFormatter();
  const duration = insight.startedAt
    ? formatRunDuration(t, Math.max(now.getTime() - Date.parse(insight.startedAt), 0))
    : formatRunDuration(t, insight.durationMs);
  return (
    <div className="space-y-1 px-2 pt-2 text-xs">
      <div className="flex items-center justify-between gap-3">
        <span className={cn(insight.tone === "danger" && "text-destructive", insight.tone === "success" && "text-emerald-700 dark:text-emerald-400", insight.tone === "progress" && "text-amber-700 dark:text-amber-400")}>{insight.title}</span>
        {duration ? <span className="shrink-0 font-mono tabular-nums text-muted-foreground">{duration}</span> : null}
      </div>
      {insight.updatedAt ? <time dateTime={insight.updatedAt} className="text-muted-foreground">{format.dateTime(new Date(insight.updatedAt), { dateStyle: "medium", timeStyle: "short" })}</time> : null}
      {!insight.id.startsWith("ai-review-") && insight.action ? (
        <Button variant="outline" size="sm" data-testid={insight.action.testId} disabled={insight.action.disabled} onClick={insight.action.onClick}>{insight.action.label}</Button>
      ) : null}
    </div>
  );
}

/** Actions stay visible when expanded, including on touch screens. */
function StatusDetails({ insight, now }: { insight: PrInsight; now: Date }) {
  const t = useTranslations("PullRequests");
  const format = useFormatter();
  const [pressed, setPressed] = useState<"top" | "bottom" | null>(null);
  useEffect(() => {
    if (!pressed) return;
    const timer = setTimeout(() => setPressed(null), ACTION_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [pressed]);
  const actions = insight.actions;
  return (
    <section data-testid={`pr-insight-detail-${insight.id}`} className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
        <StatusSummary insight={insight} now={now} variant="detail" />
      </div>
      {insight.updatedAt ? (
        <time dateTime={insight.updatedAt} className="text-xs text-muted-foreground">
          {format.dateTime(new Date(insight.updatedAt), { dateStyle: "medium", timeStyle: "short" })}
        </time>
      ) : null}
      {actions ? (
        <div className="flex flex-wrap gap-2">
          {insightActionList(insight).map(({ which, action }) => {
            return (
              <Button
                key={which}
                variant="outline"
                size="sm"
                data-testid={action.testId}
                data-keep-popover-open={action.feedback === "copied" ? "" : undefined}
                onClick={() => { setPressed(which); action.onClick(); }}
              >
                {insight.id === "deployment" ? <HugeiconsIcon icon={which === "top" ? Copy01Icon : LinkSquare01Icon} aria-hidden className="size-4" /> : null}
                {pressed === which && action.feedback ? t(FEEDBACK_KEYS[action.feedback]) : action.label}
              </Button>
            );
          })}
        </div>
      ) : insight.action ? (
        <Button variant="outline" size="sm" className="self-start" data-testid={insight.action.testId} disabled={insight.action.disabled} onClick={insight.action.onClick}>
          {insight.action.label}
        </Button>
      ) : insight.onSelect ? (
        <Button variant="outline" size="sm" className="self-start" onClick={insight.onSelect}>
          {insight.openLabel}
        </Button>
      ) : null}
    </section>
  );
}

function ChecksDetails({ checks, provider, now }: { checks: ChecksSummary | null; provider: RepoProviderId; now: Date }) {
  const t = useTranslations("PullRequests");
  const stateLabels: Record<CheckState, MessageKey<"PullRequests">> = {
    success: "checkStateSuccess", failure: "checkStateFailure",
    pending: "checkStatePending", neutral: "checkStateNeutral",
  };
  if (!checks || checks.total === 0) {
    return <p className="text-sm text-muted-foreground">{t(checks ? "checksNone" : "checksUnavailable")}</p>;
  }
  return (
    <ul data-testid="pr-checks-details" className="flex max-h-80 flex-col gap-1 overflow-y-auto">
      {checks.checks.map((check) => {
        // A queued check reads as waiting, not as work in progress: muted,
        // labelled "Queued", and without a clock.
        const queued = check.state === "pending" && !!check.queued;
        const tone: CheckState = queued ? "neutral" : check.state;
        return (
        <li key={`${check.appName ?? provider}-${check.name}`} data-testid="pr-check-row" data-check-queued={queued ? "" : undefined} className={cn("flex items-center gap-2 rounded-md px-2 py-2", CHECK_ROW_BG[tone])}>
          <CheckLogo url={check.appAvatarUrl} provider={provider} />
          <div className="min-w-0 flex-1">
            <p className={cn("break-words text-sm font-medium", CHECK_ROW_TEXT[tone])}>{check.name}</p>
            <MetaList
              className={cn("flex text-xs", queued ? "text-muted-foreground" : CHECK_ROW_TEXT[check.state])}
              items={[queued ? t("checkStateQueued") : t(stateLabels[check.state]), check.required && t("checkRequired")]}
            />
            {check.description ? <p className="break-words text-xs text-muted-foreground">{check.description}</p> : null}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
            <span className={cn("font-mono tabular-nums", CHECK_ROW_TEXT[tone])}>
              {queued ? null : formatRunDuration(t, check.state === "pending" && check.startedAt ? Math.max(now.getTime() - Date.parse(check.startedAt), 0) : check.durationMs)}
            </span>
          </div>
        </li>
        );
      })}
    </ul>
  );
}

const CHECK_SLICE_STROKE: Record<CheckState, string> = {
  success: "stroke-emerald-500",
  pending: "stroke-amber-500",
  failure: "stroke-red-500",
  neutral: "stroke-muted-foreground",
};

export function ChecksDonut({ parts }: { parts: CheckState[] }) {
  const size = 16;
  const radius = 6.5;
  const stroke = 3;
  const circumference = 2 * Math.PI * radius;
  const slice = parts.length > 0 ? circumference / parts.length : 0;
  // Slices run clockwise from 12 o'clock; a small gap keeps adjacent parts
  // readable even when every slice has the same color.
  const gap = parts.length > 1 ? Math.min(1.5, slice * 0.2) : 0;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="size-4 shrink-0"
      aria-hidden
    >
      {parts.length === 0 ? (
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" className="stroke-muted-foreground/30" strokeWidth={stroke} />
      ) : parts.map((state, index) => (
        <circle
          key={index}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={CHECK_SLICE_STROKE[state]}
          strokeWidth={stroke}
          strokeLinecap="butt"
          strokeDasharray={`${Math.max(slice - gap, 0)} ${circumference}`}
          strokeDashoffset={-index * slice}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      ))}
    </svg>
  );
}

function AvatarCascade({
  users,
}: {
  users: { login: string; avatar_url: string | null }[];
}) {
  return (
    <span className="flex items-center">
      {users.slice(0, 4).map((user, index) => (
        <ForgeUserAvatar
          key={user.login}
          user={user}
          className={cn(
            "size-4 ring-1 ring-card",
            index > 0 && "-ml-1.5",
          )}
        />
      ))}
    </span>
  );
}
