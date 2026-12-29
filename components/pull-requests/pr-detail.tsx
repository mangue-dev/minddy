"use client";
import { isTerminalPrState, type PrStateAction } from "@/lib/pull-request-contract";
import { PAGE_HEADING_GAP, PAGE_TITLE } from "@/components/page-heading";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { PrLinkedIssues, PrUnlinkMenuItem, linkedIssues } from "./pr-linked-issues";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { ArrowLeft01Icon, ArrowUp01Icon, Cancel01Icon, Edit04Icon, HistoryIcon, Link02Icon, LinkSquare01Icon, Message01Icon, MessageSquareQuoteIcon, MoreHorizontalIcon, CheckIcon, ViewIcon, PencilEdit02Icon, GitPullRequestIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  commentTarget,
  revealLatestComment,
  useCommentComposerFocus,
  useCommentSurface,
} from "@/lib/comment-focus";
import { useBuildActions, type BuildAgent, type BuildKind } from "@/components/agent/build-actions";
import { BuildButton } from "@/components/agent/build-button";
import { useBuildShortcuts } from "@/components/agent/use-build-shortcuts";
import { pullRequestCodeDraft } from "@/lib/code-agent/code-draft";
import { turnKindOf } from "@/lib/code-agent/turn-kind";
import { useFormatter, useTranslations } from "next-intl";
import { ExactTime } from "@/components/exact-time";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { RowsSkeleton } from "@/components/loading-skeletons";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ForgeUserAvatar } from "@/components/git/forge-user-avatar";
import { AppContentHeader, APP_CONTENT_HEADER_LEADING_INSET } from "@/components/app-content-header";
import { BotBadge, GitLogin } from "@/components/git/git-login";
import { Markdown } from "@/components/markdown";
import { TAB_LIST_DENSE, TAB_TRIGGER_DENSE } from "@/components/tab-bar";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { PrActivitySkeleton, PrFilesSkeleton, PrHeaderActionsSkeleton, PrMetadataSkeleton, PrStatusSkeleton } from "@/components/pull-requests/pr-loading-skeleton";
import { QueryReadBoundary } from "@/components/query-read-boundary";
import { PrCommitsPopover } from "@/components/pull-requests/pr-commits";
import { ForgeMarkdownField, PrCommentComposer } from "@/components/pull-requests/pr-comment-composer";
import { PrDiff } from "@/components/pull-requests/pr-diff";
import { PrLinkIssue } from "@/components/pull-requests/pr-link-issue";
import {
  CommentReactionChips,
  useCommentReactions,
  type CommentReactions,
} from "@/components/pull-requests/pr-review-comments";
import { PrTimelineReview, PrTimelineRow } from "@/components/pull-requests/pr-timeline";
import { PrStateControl } from "@/components/pull-requests/pr-state-badge";
import { prStateTransitionActions, type EditablePrState } from "@/lib/pr-state-transition";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { issueIdentifier } from "@/lib/issue-constants";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { usePrStateChange } from "./use-pr-state-change";
import { PrReadinessBadge, PrReadinessControl, PrReadinessMenuItem } from "@/components/pull-requests/pr-readiness";
import { PrInsights } from "@/components/pull-requests/pr-insights";
import { pullRequestBuildKinds } from "@/components/pull-requests/pr-build-kinds";
import { PrSecurityRow } from "@/components/pull-requests/pr-security-row";
import { PrCodeSessions, usePrCodeSessions } from "@/components/pull-requests/pr-code-sessions";
import { PrRequestReview } from "@/components/pull-requests/pr-request-review";
import { groupReviewThreads } from "@/lib/pr-review-threads";
import { PrUnresolvedConversations } from "@/components/pull-requests/pr-unresolved-conversations";
import { PrViewerCallout } from "@/components/pull-requests/pr-viewer-callout";
import { FormDialog } from "@/components/form-dialog";
import {
  AttachButton,
  DropOverlay,
  pasteFileHandler,
  useFileDrop,
} from "@/components/resources";
import {
  usePullRequestQuery,
  usePullRequestDeploymentQuery,
  usePrCommentsQuery,
  usePrCommitsQuery,
  usePrReviewCommentsQuery,
} from "@/lib/use-pull-request-queries";
import {
  fetchPullRequestCommentEditsApi,
  postPullRequestCommentApi,
  postPrAction,
  prEndpoint,
  updatePullRequestCommentApi,
  type MergeMethod,
  type PullRequestComment,
  type PullRequestCommit,
  type PullRequestListItem,
  type PullRequestReviewComment,
  type PrEndpoint,
  type ReviewVerdict,
} from "@/lib/agent-api";
import {
  blockReadinessForRequestedReview,
  type ReadinessAction,
  type ReadinessBlocker,
} from "@/lib/pr-readiness";
import { viewerReviewIsRequested } from "@/lib/pr-review-request";
import { settleMergeFlowOverride, type PullRequestDetailTab } from "@/lib/pr-readiness-actions";
import { useLiveNow } from "@/lib/use-live-now";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { normalizeForgeInstant } from "@/lib/forge-time";
import { REPO_PROVIDERS } from "@/lib/repo-providers";
import { PrEndpointProvider } from "@/lib/pr-endpoint-context";
import { usePrLive } from "@/lib/use-pr-live";
import { pullRequestStateToPropagate } from "@/lib/pr-state";
import { PageScroll } from "@/components/page-scroll";
import { useForgeUploads } from "@/lib/use-forge-uploads";
import { buildAiReviewStatuses } from "@/lib/pr-ai-review";
import type { AiReviewProvider } from "@/lib/pr-ai-review/types";
import { PR_BODY_COMMENT_ID } from "@/lib/pr-review-reactions";
import { reviewedFileCount, setFileReviewed } from "@/lib/pr-file-review";
import { defaultMergeCommitMessage } from "@/lib/pr-merge-message";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { PrCompactProvider } from "@/components/pull-requests/pr-compact";
import { usePrCommentDraft } from "@/lib/pr-comment-draft";
import { NUMO_MERGE_WAIT_MS, readNumoMergeMarker, writeNumoMergeMarker } from "@/lib/pr-numo-merge-marker";
import { PrMergeDialog } from "@/components/pull-requests/pr-merge-dialog";
import {
  groupTimelineReviews,
  resolveCommitActors,
  sortTimelineOlderFirst,
  type PrTimelineEvent,
} from "@/lib/pr-timeline";
import {
  buildPullRequestFeedbackPrompt,
  unresolvedReviewThreads,
} from "@/lib/pr-unresolved-conversations";
import { buildPullRequestFixPrompt, buildPullRequestSecurityPrompt } from "@/lib/pr-fix-prompt";
import { openSecurityFindings } from "@/lib/pr-security";
import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import { usePrSecurity } from "@/lib/use-pr-security";
import { buildPullRequestCustomPrompt, buildPullRequestReviewPrompt } from "@/lib/pr-review-prompt";
import {
  mergeDeploymentStory,
  type PrDeploymentReport,
  type PrDeploymentStory,
} from "@/lib/pr-deployment-story";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { parseForgeLogin, prIdentifier } from "@/lib/repo-providers";
import { ReadFailureNotice } from "@/components/read-failure-notice";
import { pullRequestReadFailureMessage } from "./pr-read-failure";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { isImeComposing } from "@/lib/keyboard/ime";

/**
 * PR detail panel (MIN-66 + MIN-138 + MIN-143): header (ticket +
 * status + actions), insight properties, and tabs for description/activity
 * and changes, with commits in the diff toolbar.
 * Everything is controlled by `item.prId`: review, comments, closing,
 * readiness, and merge all act on the pull request itself.
 */

/**
 * Copy pill for the head branch, next to the branch code: the branch name
 * is the fastest way to check out the PR locally, and it is never typed
 * twice by hand. Same feedback loop as the SHA button of the commits tab —
 * copy, then the icon flips to a check.
 */
function CopyBranchButton({ value }: { value: string }) {
  const t = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2_000);
    } catch {
      toast.error(tCommon("copyFailed"));
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          data-testid="pr-copy-head-branch"
          variant="ghost"
          size="icon-sm"
          className="size-6 text-muted-foreground"
          aria-label={t("copyBranch")}
          onClick={() => void copy()}
        >
          <CopyStateIcon copied={copied} className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{t("copyBranch")}</TooltipContent>
    </Tooltip>
  );
}

/**
 * An entry from the conversation thread, messages AND activity combined (MIN-159).
 * The thread is ONE chronological sequence, like on GitHub: a comment, a
 * review, a push and a title change are read in the order in which they were
 * took place, not in three separate lists.
 */
type FeedEntry =
  | { key: string; id: string; createdAt: string | null; kind: "comment"; comment: PullRequestComment }
  | { key: string; id: string; createdAt: string | null; kind: "event"; event: PrTimelineEvent }
  | {
      key: string;
      id: string;
      createdAt: string | null;
      kind: "review";
      event: PrTimelineEvent;
      comments: PullRequestReviewComment[];
    };

/**
 * Messages + activity, merged and put back in order.
 *
 * Four rules carry the entire result:
 * - a commit is signed by its forge ACCOUNT, not by the written `user.name`
 * inside (`resolveCommitActors`): the timeline only knows the second, and
 * the list of commits — already loaded for its tab — is the first one;
 * - commits remain separate, matching GitHub's activity feed and preserving
 *   each commit message and SHA;
 * - reviews without a body by the same author fold in the same way
 * (`groupTimelineReviews`): at GitHub, a single point IS a review,
 * and a pass from Numo drops a dozen in a row;
 * - a review becomes a MAP as soon as it has something to say — a body,
 * or points placed on the code. A bare approval remains a line: it
 * has no content, and giving it an empty card would be lying about its weight.
 */
function buildFeed(
  comments: PullRequestComment[],
  timeline: PrTimelineEvent[],
  reviewComments: PullRequestReviewComment[],
  commits: PullRequestCommit[],
): FeedEntry[] {
  const commentsByReview = new Map<number, PullRequestReviewComment[]>();
  for (const comment of reviewComments) {
    if (comment.review_id == null) continue;
    const list = commentsByReview.get(comment.review_id);
    if (list) list.push(comment);
    else commentsByReview.set(comment.review_id, [comment]);
  }

  const entries: FeedEntry[] = comments.map((comment) => ({
    key: `comment:${comment.id}`,
    id: `comment:${comment.id}`,
    createdAt: comment.created_at,
    kind: "comment",
    comment,
  }));

  const events = groupTimelineReviews(resolveCommitActors(timeline, commits));
  for (const event of events) {
    if (event.kind === "reviewed") {
      const own = (event.reviewIds ?? []).flatMap((id) => commentsByReview.get(id) ?? []);
      if (event.body || own.length > 0) {
        entries.push({
          key: event.id,
          id: event.id,
          createdAt: event.createdAt,
          kind: "review",
          event,
          comments: own,
        });
        continue;
      }
    }
    entries.push({ key: event.id, id: event.id, createdAt: event.createdAt, kind: "event", event });
  }

  return sortTimelineOlderFirst(entries);
}

/**
 * A conversation message, as a self-contained card (MIN-548): no rail, no
 * bubble pointer — the ticket timeline comment template.
 *
 * The header carries ONE hover-revealed more menu (Ellipsis) instead of a
 * standalone quote button: editing one's own message (MIN-548) added a second
 * gesture, and two buttons appearing on hover was one too many. The menu
 * holds Edit (own human message only), Quote, and — when the message was
 * edited — the list of its previous versions, fetched when the dialog opens.
 */
export function ThreadComment({
  endpoint,
  commentId,
  user,
  createdAt,
  updatedAt,
  body,
  canEdit,
  onEdited,
  onSave,
  onQuoteReply,
  quotingNumo,
  forceBot,
  reactions,
  activity,
  presentation = "comment",
}: {
  /** Routes of this PR — the edit composer reuses them (mentions, uploads). */
  endpoint: PrEndpoint;
  commentId: number;
  user: { login: string; avatar_url: string | null } | null;
  createdAt: string | null;
  /** Last edit at the forge — the "(edited)" marker compares it to `createdAt`. */
  updatedAt?: string | null;
  body: string;
  /** Only the human author with a connected forge account may edit this content. */
  canEdit?: boolean;
  /** Refetch the thread after a saved edit: the card alone does not own the
      comments query, and the cache must not show the old body. */
  onEdited?: () => void;
  /** Where a saved edit goes, when the card is NOT a forge comment — the PR
      body rewrites itself through the PR, not through a comment id. */
  onSave?: (body: string) => Promise<void>;
  /** Absent when there is no composition where to cite: to cite without power
      answering leads nowhere (MIN-144). */
  onQuoteReply?: () => void;
  /** This message is from Numo: quote RAPPELLE (MIN-162), and the gesture is called
      otherwise — “Reply with quote” does not say it will re-roll a pass. */
  quotingNumo?: boolean;
  /** Numo can use a provider account whose login does not expose a bot suffix. */
  forceBot?: boolean;
  /** Absent when the forge has not been able to read them: nothing is then displayed. */
  reactions?: CommentReactions;
  /** Unrolled folded ABOVE the body, for the message which carries one — the
      Numo's review is the only case: his verdict is the message, his work
      is what produced it. */
  activity?: React.ReactNode;
  /** Render the PR body as plain description content outside the activity feed. */
  presentation?: "comment" | "description";
}) {
  const t = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  const isDescription = presentation === "description";
  const format = useFormatter();
  const now = useLiveNow();
  const list = reactions?.byComment.get(commentId) ?? [];
  const when = normalizeForgeInstant(createdAt, now);
  const queryClient = useQueryClient();
  const [historyOpen, setHistoryOpen] = useState(false);
  const history = useQuery({
    queryKey: ["pr-comment-edits", endpoint, commentId, updatedAt],
    queryFn: ({ signal }) => fetchPullRequestCommentEditsApi(endpoint, commentId, signal),
    // General PR activity is not a body edit. Only recorded snapshots prove one.
    enabled: commentId === PR_BODY_COMMENT_ID || historyOpen,
    staleTime: 60_000,
    retry: false,
  });
  const edits = history.data?.edits;
  const edited = commentId === PR_BODY_COMMENT_ID
    ? !!edits?.length
    : !!updatedAt && Date.parse(updatedAt) > Date.parse(createdAt ?? "");
  const canViewHistory = edited || (commentId === PR_BODY_COMMENT_ID &&
    (history.isPending || history.isError || history.fetchStatus === "paused"));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const next = draft.trim();
    if (!next || saving) return;
    setSaving(true);
    try {
      if (onSave) {
        await onSave(next);
      } else {
        await updatePullRequestCommentApi(endpoint, { commentId, body: next });
      }
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["pr-comment-edits", endpoint, commentId] });
      onEdited?.();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const actions = editing ? (
    <Button
      variant="ghost"
      size="sm"
      className="-my-1 text-muted-foreground"
      onClick={() => {
        setEditing(false);
        setDraft("");
      }}
    >
      {tCommon("cancel")}
    </Button>
  ) : (canEdit || onQuoteReply || canViewHistory) ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t(isDescription ? "descriptionMoreActions" : "commentMoreActions")}
          className="-my-1 size-7 rounded-full text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100"
        >
          <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canEdit ? (
          <DropdownMenuItem
            onSelect={() => {
              setDraft(body);
              setEditing(true);
            }}
          >
            <HugeiconsIcon icon={Edit04Icon} />
            {tCommon("edit")}
          </DropdownMenuItem>
        ) : null}
        {onQuoteReply ? (
          <DropdownMenuItem onClick={onQuoteReply}>
            <HugeiconsIcon icon={MessageSquareQuoteIcon} />
            {t(quotingNumo ? "quoteReplyNumo" : "quoteReply")}
          </DropdownMenuItem>
        ) : null}
        {/* Keep loading and failed body reads reachable without
            claiming that an edit has been recorded. */}
        {canViewHistory ? (
          <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>
            <HugeiconsIcon icon={HistoryIcon} />
            {t("viewPreviousVersions")}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  return (
    <article
      data-testid={isDescription ? "pr-description" : "pr-activity-message"}
      // chat-selectable: the global reset of app/tokens.css kills text selection;
      // the message card must read like a text surface, copyable like on the
      // forge.
      data-comment-shade={isDescription ? undefined : ""}
      className={cn("chat-selectable group min-w-0", !isDescription && "overflow-clip rounded-lg bg-control")}
    >
      <div className={cn("flex flex-col gap-2", !isDescription && "px-3.5 py-3")}>
        {!isDescription ? (
          <header className="flex min-h-5 items-center gap-2">
            <ForgeUserAvatar
              user={user}
              forceBot={forceBot}
              className="size-5 shrink-0"
            />
            <GitLogin
              login={user?.login}
              className="text-sm font-medium text-foreground"
            />
            {when ? (
              <ExactTime date={when}>
                <span className="shrink-0 text-xs text-muted-foreground/80">
                  {format.relativeTime(when, now)}
                </span>
              </ExactTime>
            ) : null}
            {edited ? (
              <span className="shrink-0 text-xs text-muted-foreground/60">{t("edited")}</span>
            ) : null}
            <span className="min-w-0 flex-1" />
            {actions}
          </header>
        ) : null}
        {activity ? <div>{activity}</div> : null}
        {editing ? (
          // Inline edit state: the same composer as the thread — mentions,
          // uploads, preview — anchored under the message it rewrites. The
          // original text is the starting draft; Cancel throws it away.
          <PrCommentComposer
            endpoint={endpoint}
            value={draft}
            onChange={(transform) => setDraft((current) => transform(current))}
            onSubmit={() => void save()}
            // A description is a document: Enter starts its next paragraph.
            sendScope={isDescription ? "form" : undefined}
            onCancel={() => {
              setEditing(false);
              setDraft("");
            }}
            posting={saving}
            placeholder={t(isDescription ? "editDescriptionPlaceholder" : "editCommentPlaceholder")}
            submitLabel={tCommon("save")}
            autoFocus={allowInputAutoFocus()}
          />
        ) : (
          <Markdown
            allowRawHtml
            linkVariant="plain"
            className="text-foreground"
          >
            {body}
          </Markdown>
        )}
        {(reactions && (list.length > 0 || reactions.canReact)) || (isDescription && actions) ? (
          <div className={isDescription ? "flex items-center justify-between gap-2" : undefined}>
            {reactions && (list.length > 0 || reactions.canReact) ? (
              <CommentReactionChips commentId={commentId} reactions={reactions} list={list} />
            ) : null}
            {isDescription ? <span className="ml-auto">{actions}</span> : null}
          </div>
        ) : null}
      </div>
      {historyOpen ? (
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent>
            <DialogHeader icon={HistoryIcon}>
              <DialogTitle>{t("previousVersionsTitle")}</DialogTitle>
            </DialogHeader>
            <div className="flex max-h-96 min-w-0 flex-col gap-4 overflow-y-auto">
              {history.isError || history.fetchStatus === "paused" ? (
                <div className="flex flex-col gap-2 text-sm text-muted-foreground" role="alert">
                  <p>{t(history.fetchStatus === "paused" ? "readPaused" : "readFailed")}</p>
                  <Button variant="ghost" size="sm" onClick={() => void history.refetch()}>{t("readRetry")}</Button>
                </div>
              ) : !edits ? (
                <RowsSkeleton rows={2} label={t("previousVersionsLoading")} className="gap-4" />
              ) : edits.length > 0 ? (
                edits.map((edit, index) => {
                  const editedWhen = normalizeForgeInstant(edit.created_at, now);
                  return (
                    // Oldest-first, like the timeline of the thread: the
                    // original at the top, the version the current body
                    // replaced at the bottom.
                    <div key={edit.created_at + index} className="flex flex-col gap-1.5">
                      <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                        <GitLogin
                          login={edit.edited_by}
                          className="font-medium text-foreground"
                        />
                        {editedWhen ? (
                          <ExactTime date={editedWhen}>
                            <span>{format.relativeTime(editedWhen, now)}</span>
                          </ExactTime>
                        ) : null}
                        {index === edits.length - 1 ? (
                          <span className="text-muted-foreground/60">
                            {t("previousVersionsLast")}
                          </span>
                        ) : null}
                      </div>
                      <div className="rounded-md border border-border bg-background px-3 py-2">
                        <Markdown
                          allowRawHtml
                          linkVariant="plain"
                          className="content-selectable text-sm text-foreground"
                        >
                          {edit.body}
                        </Markdown>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">{t("previousVersionsEmpty")}</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setHistoryOpen(false)}>
                {tCommon("close")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </article>
  );
}

const PR_SECURITY_BUILD_KINDS: readonly BuildKind[] = ["security"];

/**
 * The detail's header: the bar of the Code review page, or the content of the
 * side panel's own header (MIN-1358), beside its Expand and Close.
 */
function PrHeader({ panelSlot, children }: {
  /** `undefined` on the page; `null` while the panel's slot is not there. */
  panelSlot: HTMLElement | null | undefined;
  children: ReactNode;
}) {
  if (panelSlot === undefined) return <AppContentHeader contentClassName="gap-2">{children}</AppContentHeader>;
  return panelSlot ? createPortal(children, panelSlot) : null;
}

export function PrDetail({
  item,
  onRefetchList,
  onOptimisticStateChange,
  onStateChange,
  onOpenIssue,
  mergeIntent = false,
  onMergeIntentConsumed,
  panelHeader,
}: {
  item: PullRequestListItem;
  onRefetchList: () => void;
  /** Patches the sidebar upon clicking and renders a restoration if the forge refuses. */
  onOptimisticStateChange: (
    prId: string,
    state: PullRequestListItem["pr_state"],
  ) => () => void;
  /** Aligns the local cache to the state actually returned by the forge. */
  onStateChange: (prId: string, state: PullRequestListItem["pr_state"]) => void;
  /** Opens the linked issue in the side panel, above the page (no navigation). */
  onOpenIssue: (issueId: string, projectId: string) => void;
  /**
   * The sidebar menu asked to merge this pull request (MIN-685): open the
   * merge dialog once a fresh read confirms it is still allowed, then
   * report through `onMergeIntentConsumed`.
   */
  mergeIntent?: boolean;
  onMergeIntentConsumed?: () => void;
  /** In the side panel, the part of its header this detail fills; `null`
      until it is mounted. Absent on the Code review page. */
  panelHeader?: HTMLElement | null;
}) {
  const t = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  const { open: openAssistant } = useAssistantPanelActions();
  const tCode = useTranslations("CodeAgent");
  // The side panel is as narrow as a phone: same layout, same place for the
  // state and the merge, in the more menu.
  const inPanel = panelHeader !== undefined;
  const phone = useMobileLayout() === true;
  const compact = phone || inPanel;
  const canWriteProject = useProjectCapabilities(item.project?.id).canWrite;
  const codeMachines = useCodeAgentMachines({ enabled: canWriteProject, projectId: item.project?.id ?? null });
  const codeSessions = usePrCodeSessions(item.prId);
  const format = useFormatter();

  const {
    pr,
    prFetchedAt,
    files,
    checks,
    deploymentUrl: checkDeploymentUrl,
    viewer,
    mergePolicy,
    readiness,
    loading,
    readState,
    displayReadState,
    readError,
    refetch: refetchPr,
  } = usePullRequestQuery(item.prId, true);
  const {
    deploymentUrl,
    deploymentStatus,
    deploymentStartedAt,
    deploymentDurationMs,
  } = usePullRequestDeploymentQuery(item.prId, pr?.headSha ?? null, checkDeploymentUrl);
  const securityScan = usePrSecurity(item.prId);
  const hasAi = useAiRoleAvailable("llm");
  const { security } = securityScan;
  const flaggedFindings = useMemo(() => openSecurityFindings(security), [security]);
  const flaggedPaths = useMemo(() => new Set(flaggedFindings.map((finding) => finding.path)), [flaggedFindings]);
  const {
    comments,
    timeline,
    reactions: commentReactions,
    loading: commentsLoading,
    refetch: refetchComments,
  } = usePrCommentsQuery(item.prId);
  const {
    commits,
    truncated: commitsTruncated,
    loading: commitsLoading,
  } = usePrCommitsQuery(item.prId);
  const {
    comments: reviewComments,
    threads: reviewThreads,
    reactions: reviewReactions,
    refetch: refetchReviewComments,
    loading: reviewCommentsLoading,
  } = usePrReviewCommentsQuery(prEndpoint(item.prId));
  const [requestedReviewComments, setRequestedReviewComments] = useState<Awaited<ReturnType<typeof postPullRequestCommentApi>>["comment"][]>([]);
  const [requestingReviewer, setRequestingReviewer] = useState<string | null>(null);
  const reviewerRequestPending = useRef(false);
  const aiReviews = useMemo(() => buildAiReviewStatuses({
    forge: item.provider,
    comments: [...comments, ...requestedReviewComments.filter((pending) => !comments.some((comment) => comment.id === pending.id))],
    timeline, reviewComments, reviewThreads, reactions: commentReactions,
    prUrl: pr?.url ?? item.pr_url,
  }), [item.provider, item.pr_url, pr?.url, comments, requestedReviewComments, timeline, reviewComments, reviewThreads, commentReactions]);
  const conversationThreads = useMemo(() => groupReviewThreads(reviewComments, reviewThreads), [reviewComments, reviewThreads]);
  const [requestReviewOpen, setRequestReviewOpen] = useState(false);
  const unresolvedThreads = useMemo(
    () => unresolvedReviewThreads(reviewComments, reviewThreads),
    [reviewComments, reviewThreads],
  );
  const refreshReviewState = useCallback(async () => {
    await Promise.all([refetchReviewComments(), refetchPr()]);
  }, [refetchPr, refetchReviewComments]);
  // Live from THIS PR (MIN-161): the server pushes “this part has moved”
  // on `pull-request:{id}`, and these four caches will reread. This is what makes
  // such as a comment posted on github.com, a pushed commit, an approval or
  // a resolved wire reaches the open panel without reloading.
  usePrLive(item.prId);

  /**
   * The panel's state IS the forge's GET (see `isDraft`): when it disagrees
   * with the list's, the page pushes it into the sidebar in the same
   * rendering — no extra round trip, no filter moved. `usePrLive` reread
   * `pr`, but the list cache does not subscribe to this PR's topic; the
   * monotonic guard (see `pullRequestStateToPropagate`) keeps an old
   * observation from rolling a fresh state back, and `prFetchedAt` keeps a
   * GET received before one of the panel's own writes from overriding it.
   */
  const lastLocalStateWriteAt = useRef(0);
  useEffect(() => {
    if (!pr) return;
    const state = pullRequestStateToPropagate(pr, item, {
      fetchedAt: prFetchedAt,
      notBefore: lastLocalStateWriteAt.current,
    });
    if (!state) return;
    lastLocalStateWriteAt.current = Date.now();
    onStateChange(item.prId, state);
  }, [pr, prFetchedAt, item, onStateChange]);

  const { acting, change: changeState } = usePrStateChange({ onOptimisticStateChange, onStateChange, onRefetchList });
  const [maintenanceAction, setMaintenanceAction] = useState<ReadinessAction | null>(null);
  // The merge-flow switch is optimistic: the forge's read-back can lag the
  // registration the POST just confirmed, and a settled PR is not re-polled,
  // so the override stands until the data agrees with it.
  const [mergeFlowOverride, setMergeFlowOverride] = useState<boolean | null>(null);
  useEffect(() => {
    setMergeFlowOverride((current) =>
      settleMergeFlowOverride(current, pr?.mergeFlowActive),
    );
  }, [pr]);
  const [editingTitle, setEditingTitle] = useState(false);
  const [linkIssueOpen, setLinkIssueOpen] = useState(false);
  // The overflow entry opens the issue picker once its menu has closed.
  const [linkIssuePending, setLinkIssuePending] = useState(false);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const [readinessPosition, setReadinessPosition] = useState<{ x: number; y: number }>();
  const moreActionsRef = useRef<HTMLButtonElement>(null);
  const openLinkIssueFromMenu = () => setLinkIssuePending(true);
  const openReadinessFromMenu = () => {
    const bounds = moreActionsRef.current?.getBoundingClientRect();
    if (bounds) setReadinessPosition({ x: bounds.right, y: bounds.bottom });
  };
  const onMoreCloseAutoFocus = (event: Event) => {
    if (linkIssuePending) {
      event.preventDefault();
      setLinkIssueOpen(true);
    } else if (readinessPosition) {
      event.preventDefault();
      setReadinessOpen(true);
    }
  };
  const [titleDraft, setTitleDraft] = useState("");
  // The merge is confirmed WITH its method: bring it to the confirmation state
  // prevents a click on “merge anyway” from falling back to the default squash.
  const [confirmAction, setConfirmAction] = useState<
    null | { kind: "merge"; method?: MergeMethod } | { kind: "state"; state: EditablePrState }
  >(null);
  // "Generate then merge" (MIN-548): the generation runs in the
  // background and the merge fires the moment it lands; the panel marks the
  // wait until the broadcast settles it one way or the other. The marker
  // survives navigation (sessionStorage): the job belongs to the PR, not to
  // the page that launched it — coming back must still show it running.
  // One value for the wait: `null`, or the launch time of the job being
  // waited for. The expiry timer and the ref below follow it, and every exit
  // goes through `stopNumoMergeWait` so none of them outlives the wait (a
  // timer left behind fired a false "merge failed" toast minutes after a
  // successful merge).
  const [numoMerge, setNumoMerge] = useState<{ startedAt: string } | null>(null);
  const numoMerging = numoMerge !== null;
  const numoMergeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Epoch ms of the wait in progress, read after an await to tell whether
      the wait it started is still the current one. */
  const numoMergeWaitRef = useRef<number | null>(null);
  const stopNumoMergeWait = useCallback(() => {
    if (numoMergeTimer.current) clearTimeout(numoMergeTimer.current);
    numoMergeTimer.current = null;
    numoMergeWaitRef.current = null;
    writeNumoMergeMarker(null);
    setNumoMerge(null);
  }, []);
  const beginNumoMergeWait = useCallback((startedAt: number) => {
    if (numoMergeTimer.current) clearTimeout(numoMergeTimer.current);
    numoMergeTimer.current = null;
    numoMergeWaitRef.current = startedAt;
    setNumoMerge({ startedAt: new Date(startedAt).toISOString() });
  }, []);
  /** A lost background job must not pin the panel forever: past the wait
      ceiling, the wait ends as a failure. */
  const armNumoMergeExpiry = useCallback((delayMs: number) => {
    if (numoMergeTimer.current) clearTimeout(numoMergeTimer.current);
    numoMergeTimer.current = setTimeout(() => {
      numoMergeTimer.current = null;
      stopNumoMergeWait();
      toast.error(t("numoMergeFailed"));
    }, delayMs);
  }, [stopNumoMergeWait, t]);
  const [reviewVerdict, setReviewVerdict] = useState<ReviewVerdict | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewFromFiles, setReviewFromFiles] = useState(false);
  const [fileReviewActive, setFileReviewActive] = useState(false);
  const [reviewedFiles, setReviewedFiles] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [commentBody, setCommentBody] = usePrCommentDraft(item.prId);
  const [posting, setPosting] = useState(false);
  const reviewUploads = useForgeUploads(prEndpoint(item.prId), (transform) =>
    setReviewMessage((draft) => transform(draft)),
  );
  const reviewDrop = useFileDrop(reviewUploads.addFiles);
  const [tab, setTab] = useState<PullRequestDetailTab>("activity");
  /** The Files diff is long: past ~600px scrolled, a floating button offers
      the way back to the toolbar and the file tree. */
  const [scrolledDown, setScrolledDown] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [unresolvedSidebarOpen, setUnresolvedSidebarOpen] = useState(false);
  // The checks property and the merge-state control open the same popover.
  const [checksDetailsOpen, setChecksDetailsOpen] = useState(false);
  // “Cite” written in the draft from outside the composer: this
  // counter tells him to go take the cursor again.
  const [quoteFocus, setQuoteFocus] = useState(0);
  // The message this draft responds to, with the quote it inserted —
  // it is she who certifies, when sent, that we always respond to this message.

  // What THIS git account can do on this repository (MIN-144). A human gesture leaves
  // of the person's account: without account, or without right, the affordance
  // DISAPPEARS — it’s the banner that explains, once, at the top.
  const canWrite = viewer?.capability === "write";
  const canComment = canWrite || viewer?.capability === "read";
  // ⇧C (MIN-803): the conversation's comment field, on the Activity tab.
  const prCommentTarget = canComment ? commentTarget("pr", item.prId) : null;
  const commentRegionRef = useRef<HTMLDivElement | null>(null);
  useCommentSurface(prCommentTarget, () => setTab("activity"));
  const [revealSignal, setRevealSignal] = useState(0);
  useCommentComposerFocus(prCommentTarget, () => {
    setTab("activity");
    setQuoteFocus((n) => n + 1);
    setRevealSignal((n) => n + 1);
  });
  // After the commit that shows the Activity tab, so its region exists.
  useEffect(() => {
    if (revealSignal) revealLatestComment(commentRegionRef.current);
  }, [revealSignal]);
  // React to thread (MIN-147): same hook, same chips, same palette as the diff —
  // only the road changes. `canComment` (therefore `read`) is enough: the withdrawal rereads
  // the reactions of the message with this token, like the review side.
  const threadReactions = useCommentReactions(
    prEndpoint(item.prId),
    refetchComments,
    commentReactions,
    !!canComment,
    "conversation",
  );
  // `item` comes from the list (DB value, possibly late by a webhook),
  // `pr` of the forge's GET (the truth): the forge wins as soon as it responds.
  const isDraft = pr?.draft ?? item.pr_state === "draft";
  const isTerminal = isTerminalPrState(item.pr_state);
  // A closed pull request is not scanned anymore: only a result it already has is worth a row.
  // Where no AI serves the account, a scan nobody can run is not announced either.
  const showSecurity = securityScan.loading ? hasAi : security
    ? security.enabled && (security.scannedFiles > 0 || (!isTerminal && (hasAi || security.status !== "no_ai")))
    : !isTerminal && hasAi;
  const [openDiffPath, setOpenDiffPath] = useState<string | null>(null);
  const clearOpenDiffPath = useCallback(() => setOpenDiffPath(null), []);
  const badgeState = isDraft && !isTerminal ? "draft" : item.pr_state;
  // A "generate then merge" job ends when the PR reads merged.
  useEffect(() => {
    if (!numoMerging) return;
    if (pr?.state === "merged" || item.pr_state === "merged") {
      stopNumoMergeWait();
    }
  }, [numoMerging, pr?.state, item.pr_state, stopNumoMergeWait]);
  useEffect(() => {
    return () => {
      if (numoMergeTimer.current) clearTimeout(numoMergeTimer.current);
    };
  }, []);
  // Coming back to this PR while a Numo merge runs elsewhere in the
  // session: restore the pending marker (card + expiry) from where it
  // left. A terminal state drops it — the job is over, whatever it did.
  useEffect(() => {
    if (isTerminalPrState(item.pr_state)) {
      if (readNumoMergeMarker()?.prId === item.prId) writeNumoMergeMarker(null);
      return;
    }
    const marker = readNumoMergeMarker();
    if (!marker || marker.prId !== item.prId) return;
    const elapsed = Date.now() - marker.startedAt;
    if (elapsed < 0 || elapsed >= NUMO_MERGE_WAIT_MS) {
      writeNumoMergeMarker(null);
      return;
    }
    beginNumoMergeWait(marker.startedAt);
    armNumoMergeExpiry(NUMO_MERGE_WAIT_MS - elapsed);
    // Mount only: the marker is read once per PR page, the timer and the
    // broadcast own everything after.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.prId]);

  const reviewRequested = viewerReviewIsRequested(pr, viewer);
  const effectiveReadiness = useMemo(
    () =>
      readiness
        ? blockReadinessForRequestedReview(readiness, reviewRequested)
        : null,
    [readiness, reviewRequested],
  );

  const currentHeadSha = pr?.headSha ?? null;

  // The deployment story is STICKY (MIN-548 review): one fetch that comes
  // back empty — a provider that stamps nothing while the environment
  // builds, a transient API hiccup — must not tear the card down and put it
  // back a poll later. The story resets on a new head: the previous
  // environment belongs to the previous code.
  const [deploymentStory, setDeploymentStory] = useState<PrDeploymentStory | null>(
    null,
  );
  const prevDeploymentHead = useRef<string | null>(null);
  useEffect(() => {
    if (prevDeploymentHead.current === currentHeadSha) return;
    prevDeploymentHead.current = currentHeadSha;
    setDeploymentStory(null);
  }, [currentHeadSha]);
  const deploymentReport = useMemo<PrDeploymentReport | null>(
    () =>
      deploymentStatus
        ? {
            status: deploymentStatus,
            url: deploymentUrl,
            startedAt: deploymentStartedAt,
            durationMs: deploymentDurationMs,
          }
        : // The forge stayed silent on the lifecycle, but a URL SERVES:
          // the card tells it as settled.
          deploymentUrl
          ? {
              status: "success",
              url: deploymentUrl,
              startedAt: null,
              durationMs: null,
            }
          : null,
    [deploymentStatus, deploymentUrl, deploymentStartedAt, deploymentDurationMs],
  );
  useEffect(() => {
    setDeploymentStory((prev) =>
      mergeDeploymentStory(prev, deploymentReport, Date.now()),
    );
  }, [deploymentReport]);

  // Review progress belongs to one exact diff. A force-push or a different PR
  // invalidates every local file marker rather than carrying stale completion
  // into code the viewer has not seen.
  useEffect(() => {
    setFileReviewActive(false);
    setReviewedFiles(new Set());
  }, [item.prId, currentHeadSha]);

  const act = async (
    action: PrStateAction,
    merge: { method?: MergeMethod; commitTitle?: string; commitMessage?: string } = {},
    followingActions: Exclude<PrStateAction, "merge">[] = [],
  ) => {
    if (acting) return;
    // The panel's own write starts HERE: any forge GET received before this
    // instant says nothing about the transition (see the propagation effect).
    lastLocalStateWriteAt.current = Date.now();
    setConfirmAction(null);
    await changeState(
      { prId: item.prId, actions: [action, ...followingActions], draft: !!pr?.draft, merge },
      refetchPr,
    );
  };

  const openMergeConfirmation = useCallback(
    (method: MergeMethod) => setConfirmAction({ kind: "merge", method }),
    [],
  );

  useEffect(() => {
    if (!mergeIntent || readState === "loading" || readState === "refreshing") return;
    const method = effectiveReadiness?.preferredMethod ?? effectiveReadiness?.methods[0];
    if (readState === "fresh" && canWrite && !isDraft && effectiveReadiness?.mergeAllowed && method) {
      openMergeConfirmation(method);
    } else {
      // The read moved on since the menu was built (a new blocker, lost
      // rights): the readiness control on screen now says why.
      toast.error(t("mergeNoLongerAllowed"));
    }
    onMergeIntentConsumed?.();
  }, [mergeIntent, readState, canWrite, isDraft, effectiveReadiness, openMergeConfirmation, onMergeIntentConsumed, t]);

  // The commit the forge would write, followed until the user edits it.
  const mergeMethod = confirmAction?.kind === "merge" ? confirmAction.method ?? "squash" : null;
  const defaultMergeDraft = useMemo(
    () => mergeMethod && pr
      ? defaultMergeCommitMessage({
          provider: item.provider,
          method: mergeMethod,
          pullRequest: pr,
          commits,
          policy: mergePolicy,
        })
      : null,
    [commits, item.provider, mergeMethod, mergePolicy, pr],
  );

  const handleReadinessAction = async (blocker: ReadinessBlocker) => {
    if (maintenanceAction) return;
    if (blocker.action === "mark_ready") {
      setConfirmAction({ kind: "state", state: "open" });
      return;
    }
    if (blocker.action === "approve") {
      openReview("approve");
      return;
    }
    if (blocker.action === "resolve_conversations") {
      setUnresolvedSidebarOpen(true);
      return;
    }
    setMaintenanceAction(blocker.action);
    try {
      if (blocker.action === "update_branch") {
        await postPrAction(item.prId, { action: "update_branch" });
        toast.success(t("branchUpdatedToast"));
      } else if (blocker.action === "enable_auto_merge") {
        setMergeFlowOverride(true);
        await postPrAction(item.prId, { action: "enable_auto_merge" });
      }
      await refetchPr();
    } catch (error) {
      setMergeFlowOverride(null);
      toast.error((error as Error).message);
    } finally {
      setMaintenanceAction(null);
    }
  };

  const startNumoMerge = async (method?: MergeMethod) => {
    if (numoMerging || !item.project) return;
    const startedAt = Date.now();
    beginNumoMergeWait(startedAt);
    writeNumoMergeMarker({ prId: item.prId, startedAt });
    setConfirmAction(null);
    try {
      await postPrAction(item.prId, { action: "merge_with_numo", method: method ?? null });
      // The answer only says the job started: the wait ends when the
      // broadcast shows the PR merged — or after a generous timeout. The
      // merge may already have landed while the request was answering.
      if (numoMergeWaitRef.current !== startedAt) return;
      armNumoMergeExpiry(NUMO_MERGE_WAIT_MS);
    } catch (err) {
      if (numoMergeWaitRef.current === startedAt) stopNumoMergeWait();
      toast.error((err as Error).message);
    }
  };

  const toggleAutoMerge = async (enable: boolean) => {
    if (maintenanceAction) return;
    setMaintenanceAction("enable_auto_merge");
    setMergeFlowOverride(enable);
    try {
      await postPrAction(item.prId, { action: enable ? "enable_auto_merge" : "disable_auto_merge" });
      toast.success(
        enable ? t("autoMergeEnabledToast") : t("autoMergeDisabledToast"),
      );
      await refetchPr();
    } catch (error) {
      setMergeFlowOverride(null);
      toast.error((error as Error).message);
    } finally {
      setMaintenanceAction(null);
    }
  };

  const saveTitle = async () => {
    const title = titleDraft.trim();
    if (!title || maintenanceAction) return;
    setMaintenanceAction("open_forge");
    try {
      await postPrAction(item.prId, { action: "update_title", title });
      toast.success(t("prTitleUpdatedToast"));
      setEditingTitle(false);
      onRefetchList();
      await refetchPr();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setMaintenanceAction(null);
    }
  };

  const canActOnBlocker = (blocker: ReadinessBlocker): boolean => {
    if (blocker.action === "mark_ready" || blocker.action === "update_branch") return canWrite;
    if (blocker.action === "approve") return canComment;
    if (blocker.action === "resolve_conversations") return unresolvedThreads.length > 0;
    if (blocker.action === "enable_auto_merge") return !!canWrite;
    return false;
  };

  const selectReviewVerdict = (verdict: ReviewVerdict) => {
    setReviewVerdict(verdict);
  };

  const resetReviewDraft = () => {
    setReviewMessage("");
  };

  const openReview = (verdict: ReviewVerdict) => {
    resetReviewDraft();
    setReviewFromFiles(false);
    selectReviewVerdict(verdict);
    setReviewDialogOpen(true);
  };

  const startFileReview = () => {
    setFileReviewActive(true);
    setTab("files");
  };

  const openFlaggedFile = (path: string) => {
    setOpenDiffPath(path);
    setTab("files");
  };

  const finishFileReview = () => {
    resetReviewDraft();
    setReviewVerdict(null);
    setReviewFromFiles(true);
    setReviewDialogOpen(true);
  };

  // A verdict is signed by the viewer's git account (MIN-144): without one,
  // the review has nobody to publish it.
  const reviewSubmitDisabled =
    submitting ||
    !reviewVerdict ||
    !canComment ||
    reviewUploads.uploading ||
    (!reviewMessage.trim() && reviewVerdict !== "approve");

  const submitReview = async () => {
    if (!reviewVerdict || submitting || reviewUploads.uploading || !canComment) return;
    const message = reviewMessage.trim();
    // Approving without a word is legitimate; comment or request changes
    // without saying anything is not (and both providers reject an empty body).
    if (!message && reviewVerdict !== "approve") return;
    setSubmitting(true);
    try {
      const result = await postPrAction(item.prId, {
        action: "review",
        verdict: reviewVerdict,
        message,
      });
      // Two outcomes, two messages: the verdict has passed, or the forge has
      // folded it in comments (an App cannot approve its own PR — say so,
      // rather than suggesting a green pellet).
      toast.success(
        result.published === "comment"
          ? t("selfReviewBlocked")
          : t("reviewSubmittedToast"),
      );
      setReviewVerdict(null);
      setReviewDialogOpen(false);
      setReviewMessage("");
      // A published review ends the file review too, whichever button opened
      // the dialog: a verdict sent from the header leaves no review in
      // progress for the file marks to belong to.
      setFileReviewActive(false);
      setReviewedFiles(new Set());
      setReviewFromFiles(false);
      onRefetchList();
      await Promise.all([refetchComments(), refetchPr()]);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // The PR thread is FLAT on the GitHub side (endpoint issues/{n}/comments: none
  // in_reply_to — only review comments anchored to the code are threaded).
  // “Reply” therefore quotes the message in the bottom composer, as does the
  // “Quote reply” from GitHub, and mentions its author to keep the thread readable.
  /**
   * Is this message from NUMO? (MIN-162)
   *
   * Two benchmarks, and the second catches up with what the first doesn't see:
   * · the account under which he writes at the forge (`viewer.numoLogin`) —
   * complete, but GitHub only: on the GitLab side it has no identity of its own
   * (MIN-146), his gestures start from the account of who linked the deposit — and a
   * Numo's message then reads as a message from that person.
   */
  const isNumoComment = (login?: string | null): boolean =>
    !!viewer?.numoLogin && login === viewer.numoLogin;

  /**
   * “Quote” — and, on a message from Numo, **reply to him**.
   *
   * Quoting someone mentions it, to keep the thread readable: that's what
   * made the GitHub “Quote reply”. On a message from Numo, mention his
   * bot account wouldn't lead anywhere — a `@minddy-app[bot]` won't wake you up
   * person. It is `@Numo` that we ask: the mention that minddy treats herself,
   * which opens a Numo conversation. Responding to Numo is therefore reminding him,
   * without having to know that you have to write it down.
   */
  const quoteReply = (body: string, login?: string | null) => {
    const quoted = body
      .trim()
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    const numo = isNumoComment(login);
    const mention = numo ? "@Numo " : login ? `@${login} ` : "";
    setCommentBody((d) => `${d.trim() ? `${d.trimEnd()}\n\n` : ""}${quoted}\n\n${mention}`);
    // The composer is no longer a `<textarea>` but a field with mentions (MIN-162):
    // the cursor does not land on `setSelectionRange` but on this signal, which
    // the field reads AFTER resting its contents.
    setQuoteFocus((n) => n + 1);
  };

  const canRequestExternalReview = canComment && !isTerminal && !(pr && isTerminalPrState(pr.state));
  const requestAiReview = useCallback(async (provider: AiReviewProvider) => {
    if (!canRequestExternalReview || item.provider !== "github" || reviewerRequestPending.current) return;
    reviewerRequestPending.current = true;
    setRequestingReviewer(provider.id);
    try {
      const { comment } = await postPullRequestCommentApi(item.prId, provider.requestCommand);
      setRequestedReviewComments((pending) => [...pending, comment]);
      toast.success(t("cardAiReviewRequestSent", { provider: provider.name }));
      void refetchComments();
    } catch {
      toast.error(t("cardAiReviewRequestFailed", { provider: provider.name }));
    } finally {
      reviewerRequestPending.current = false;
      setRequestingReviewer(null);
    }
  }, [canRequestExternalReview, item.provider, item.prId, refetchComments, t]);

  const submitComment = async () => {
    const body = commentBody.trim();
    if (!body || posting) return;
    setPosting(true);
    try {
      const { review } = await postPullRequestCommentApi(item.prId, body);
      setCommentBody("");
      await refetchComments();
      // A PR @Numo mention is admitted as a common conversation on the server.
      // Open that exact durable conversation in the FAB — it has no page any
      // more, and no URL can express it.
      if (review) openAssistant({ conversationId: review.conversationId });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPosting(false);
    }
  };

  // The name of this page is the PR ID — not the ticket ID, which
  // is only one relation and can be read to its right. `pr_url` comes from the list,
  // `pr.url` of the forge: the identifier IS the link to the forge, which
  // replaces the “PR #30 ↗” which was lying under the title.
  const identifier = prIdentifier(item.provider, item.pr_number);
  const forgeUrl = pr?.url ?? item.pr_url;

  // The weight of PR, at a glance: GitHub puts it next to the title, and it's
  // the first question we ask ourselves before opening the Files tab.
  const additions = files.reduce((n, f) => n + f.additions, 0);
  const deletions = files.reduce((n, f) => n + f.deletions, 0);
  const reviewedCount = reviewedFileCount(files, reviewedFiles);

  // The list knows the author (column `author_login`); the forge confirms it.
  // She wins as soon as she responds — same arbitration as for the state.
  const author = pr?.user ?? item.author;

  /**
   * The merge line reads left to right: the base branch the PR lands in,
   * the diff it carries, the head branch it comes from. GitHub poses the
   * same reading under the title; the branches render in code pills so a
   * `work/min-542-something` never reads like prose.
   */
  const baseBranch = pr?.base ?? null;
  const headBranch = pr?.head ?? item.head_branch ?? null;

  // Keep provider-authored metadata, including the model and thinking footer.
  const prDescription = (pr?.body ?? "").trim();

  // The full thread: messages AND activity, in the order everything happened.
  const feed = buildFeed(comments, timeline, reviewComments, commits);
  // The tab counter counts EVERYTHING that happened (MIN-548): messages,
  // reviews, and the activity lines that also carry information.
  const conversationCount = feed.length;
  const feedbackContext = useMemo(
    () => ({
      number: item.pr_number,
      title: pr?.title ?? item.title ?? item.issue?.title ?? identifier,
      url: pr?.url ?? item.pr_url,
      base: pr?.base ?? null,
      head: pr?.head ?? item.head_branch,
    }),
    [identifier, item.head_branch, item.issue?.title, item.pr_number, item.pr_url, item.title, pr],
  );
  // The FIX gesture of a PR that needs a hand (MIN-548 review): one prompt —
  // identify what is wrong, fix it — that lands in the clipboard. A red card
  // is only half the story; this card is the way out.
  //
  // The card appears as soon as ANYTHING stands between the PR and its
  // merge, not only once the whole CI suite has settled: one failing check
  // is enough, and so is one unresolved review conversation, an
  // out-of-date branch, or a conflict. The prompt carries the same stories.
  const fixExtras = useMemo(
    () => ({
      unresolvedThreads,
      branchOutOfDate: !!effectiveReadiness?.blockers.some(
        (blocker) => blocker.kind === "branch",
      ),
    }),
    [unresolvedThreads, effectiveReadiness?.blockers],
  );
  const fixPrompt = useMemo(
    () => buildPullRequestFixPrompt(feedbackContext, checks, fixExtras),
    [feedbackContext, checks, fixExtras],
  );
  const prFailing =
    !!checks?.checks.some((check) => check.state === "failure") ||
    unresolvedThreads.length > 0 ||
    !!effectiveReadiness?.blockers.some(
      (blocker) => blocker.kind === "conflicts" || blocker.kind === "branch",
    );
  // A conversation with the person's own CLI on this pull request, on any
  // computer of theirs online (MIN-1132, MIN-1212), settled in the launch dialog (MIN-1331).
  // It opens in the assistant, where it stays listed.
  const codeProject = codeMachines.available && canWriteProject && !isTerminal ? item.project : null;
  const linkedCodeIssue = codeProject
    ? linkedIssues(item).find((issue) => issue.project_id === codeProject.id) ?? null : null;
  const codeTarget = useMemo(() => codeProject ? {
    id: item.prId,
    projectId: codeProject.id,
    reference: identifier,
    number: item.pr_number,
    url: pr?.url ?? item.pr_url,
    branch: pr?.head ?? item.head_branch,
    fromFork: pr?.headFromBaseRepository === false,
    issue: linkedCodeIssue
      ? { id: linkedCodeIssue.id, identifier: issueIdentifier(linkedCodeIssue.project_key, linkedCodeIssue.number), title: linkedCodeIssue.title }
      : null,
  } : null, [codeProject, item.prId, item.pr_number, identifier, pr?.url, item.pr_url, pr?.head, item.head_branch,
    pr?.headFromBaseRepository, linkedCodeIssue]);
  const prTitle = pr?.title ?? item.title;
  const prAgent = useMemo<BuildAgent | null>(() => codeTarget ? {
    target: {
      projectId: codeTarget.projectId, origin: "pull_request", fromFork: codeTarget.fromFork,
      subject: [codeTarget.reference, prTitle].filter(Boolean).join(" "),
    },
    start: (message, kind, { withoutFolder }) => openAssistant({
      codeDraft: { ...pullRequestCodeDraft(codeTarget, message, turnKindOf(kind)), withoutFolder },
    }),
  } : null, [codeTarget, prTitle, openAssistant]);

  // The issue the agent reads the pull request through, with minddy's MCP.
  const readIssue = linkedCodeIssue ?? linkedIssues(item)[0] ?? null;
  const readSource = useMemo(() => ({
    issue: readIssue ? issueIdentifier(readIssue.project_key, readIssue.number) : null,
  }), [readIssue]);
  // The security row's prompt (MIN-1329). It stays out of the general fix: these
  // findings are to check first. The row and the page's own menu both offer it.
  const securityPrompt = () => buildPullRequestSecurityPrompt(feedbackContext, flaggedFindings);
  // Build (MIN-1206), the page's one way to hand the pull request to an
  // agent, failing or not: a review, its own instructions, and first the fix
  // while something stands in its way, then the security findings. Custom, at minddy's agent,
  // sends the instructions alone: the conversation is on the branch already.
  const flagged = showSecurity && flaggedFindings.length > 0;
  const buildKinds = useMemo(() => pullRequestBuildKinds({ failing: prFailing, flagged }), [prFailing, flagged]);
  const prBuild = useBuildActions({
    prompt: (kind, { request }) => (
      kind === "fix" ? fixPrompt
        : kind === "security" ? securityPrompt()
        : kind === "review" ? buildPullRequestReviewPrompt(feedbackContext, readSource)
          : kind === "custom" && request ? buildPullRequestCustomPrompt(feedbackContext, readSource, request)
            : null
    ),
    kinds: buildKinds,
    primaryKind: buildKinds[0],
    bareCustomInAgent: true,
    agent: prAgent,
    agentLabel: tCode("startOnPullRequest"),
    copiedMessage: (kind) => (kind === "fix" ? t("unresolvedPromptCopied") : undefined),
    // The page's keys stay quiet under any dialog, this panel included.
    shortcuts: !isTerminal && !inPanel,
  });
  useBuildShortcuts(prBuild, !isTerminal && !loading);
  const securityBuild = useBuildActions({
    prompt: securityPrompt,
    kinds: PR_SECURITY_BUILD_KINDS,
    primaryKind: "security",
    agent: prAgent,
  });
  // A review conversation's own fix, under the thread (MIN-1206).
  const reviewThreadActions = useMemo(() => ({
    prompt: (thread: (typeof unresolvedThreads)[number]) => buildPullRequestFeedbackPrompt(feedbackContext, [thread]),
    agent: prAgent,
  }), [feedbackContext, prAgent]);

  const mergeControlShown = !isDraft && !isTerminal && !!effectiveReadiness
    && !isTerminalPrState(effectiveReadiness.state);
  const mobileStatusActions = <>
    <DropdownMenuSeparator className={inPanel ? undefined : "app-desktop:hidden"} />
    <PrStateControl inMenu state={badgeState} canChange={!!canWrite}
      disabled={!!acting || readState !== "fresh"}
      onChange={(state) => setConfirmAction({ kind: "state", state })} />
    {!isTerminal ? (
      <PrReadinessMenuItem readiness={effectiveReadiness} unavailable={readState === "error"}
        disabled={isDraft || !effectiveReadiness} onSelect={openReadinessFromMenu} />
    ) : null}
  </>;

  return (
    // The envelope tells the WHOLE panel — body, thread, activity, comments of
    // line, composers — which PR he is talking about: which proxy to go through to
    // display an image of the forge, and which routes to ask for accounts
    // mentionable and hosting an attachment (MIN-162).
    <PrCompactProvider value={inPanel}>
    <PrEndpointProvider
      endpoint={prEndpoint(item.prId)}
      replyingUser={
        viewer?.login
          ? { login: viewer.login, avatar_url: viewer.avatarUrl ?? null }
          : null
      }
      reviewThreadActions={reviewThreadActions}
    >
    <QueryReadBoundary phase={displayReadState} className="h-full min-h-0" contentClassName="h-full min-h-0" fallback={
      readState === "error" ? (
        <ReadFailureNotice error={readError} className="h-full" retryLabel={t("readRetry")} onRetry={() => void refetchPr()}
          message={pullRequestReadFailureMessage(t, readError, "detail")} />
      ) : readState === "paused" ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground" role="alert">
          <p>{t("readPaused")}</p>
          <Button variant="ghost" size="sm" onClick={() => void refetchPr()}>{t("readRetry")}</Button>
        </div>
      ) : <div className="flex h-full min-h-0 flex-col">
        {/* The list row already names the PR: a first read shows which one is
            opening rather than an anonymous skeleton (MIN-889). */}
        <PrHeader panelSlot={panelHeader}>
          {item.project ? (
            <ProjectOrb
              seed={projectOrbSeed(item.project)}
              iconUrl={item.project.icon_url}
              className={`size-4 shrink-0 app-mobile:hidden ${APP_CONTENT_HEADER_LEADING_INSET}`}
            />
          ) : null}
          <span className="shrink-0 font-mono text-sm app-mobile:pl-1 text-foreground">{identifier}</span>
          <PrHeaderActionsSkeleton />
        </PrHeader>
        <PageScroll className="px-4 app-desktop:px-6">
          <div data-testid="pr-detail-loading-content" className="mx-auto flex w-full max-w-content flex-col gap-6 py-6" aria-hidden>
            <PrMetadataSkeleton title={item.title ?? item.issue?.title} />
            <PrStatusSkeleton />
            <PrActivitySkeleton />
          </div>
        </PageScroll>
      </div>
    }>
    <div className="flex h-full min-h-0 flex-col">
      {/* Header: identifier · actions */}
      {/* Header WITHOUT border: it's the fade of the thread that says it continues
          above, and a separate bar would cut it off from what it covers (even
          party than the agent conversation). */}
      {/* In the panel, only the header on screen fills the shared slot: the
          content behind a loading or failed read stays mounted. */}
      <PrHeader panelSlot={panelHeader && displayReadState !== "fresh" ? null : panelHeader}>
        {/* The project orb opens the header, like that of a conversation
            the agent: the column no longer says the project line by line (it is
            written once, on the header of his accordion), and the detail is
            the place where we want to know which repository we are talking about. */}
        {item.project ? (
          <ProjectOrb
            seed={projectOrbSeed(item.project)}
            iconUrl={item.project.icon_url}
            className={`size-4 shrink-0 app-mobile:hidden ${APP_CONTENT_HEADER_LEADING_INSET}`}
          />
        ) : null}
        {/* This group gives way on a narrow header: the actions beside it never
            do, and the header clips what runs past its edge (MIN-1348). */}
        <span className="flex min-w-0 items-center gap-1 font-mono text-sm app-mobile:pl-1">
          {forgeUrl ? (
            <a
              href={forgeUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 text-foreground outline-none hover:underline"
            >
              {identifier}
            </a>
          ) : (
            <span className="shrink-0 text-foreground">{identifier}</span>
          )}
          {/* On a phone the linked issues are under the title: beside the
              actions they had no room left. */}
          {phone ? null : <PrLinkedIssues item={item} onOpenIssue={onOpenIssue} />}
          {item.project ? (
            <PrLinkIssue
              open={linkIssueOpen}
              onOpenChange={(open) => {
                setLinkIssueOpen(open);
                if (!open && linkIssuePending) {
                  setLinkIssuePending(false);
                  moreActionsRef.current?.focus();
                }
              }}
              triggerClassName="hidden"
              prId={item.prId}
              linkedIssueIds={linkedIssues(item).map((issue) => issue.id)}
              prState={item.pr_state}
              projectId={item.project.id}
              projectKey={item.project.key}
              onLinked={() => {
                onRefetchList();
                void refetchPr();
              }}
            />
          ) : (
            // No project resolved for this repository: there is no scope of
            // tickets to offer. We tell the state rather than offering an empty menu.
            <span className="min-w-0 truncate font-sans text-xs text-muted-foreground/70">
              {t("noLinkedIssue")}
            </span>
          )}
        </span>
        {loading ? <PrHeaderActionsSkeleton /> : isTerminal ? (
          // Closed PRs can change state; merged PRs retain a fixed badge.
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <div className={cn("hidden", !inPanel && "app-desktop:block")}>
              <PrStateControl state={badgeState} canChange={!!canWrite} disabled={!!acting || readState !== "fresh"}
                onChange={(state) => setConfirmAction({ kind: "state", state })} />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  data-testid="pr-more-actions"
                  ref={moreActionsRef}
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("moreActions")}
                >
                  <HugeiconsIcon icon={MoreHorizontalIcon} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onCloseAutoFocus={onMoreCloseAutoFocus}>
                {item.project ? (
                  <DropdownMenuItem onSelect={openLinkIssueFromMenu}>
                    <HugeiconsIcon icon={Link02Icon} />
                    {t(linkedIssues(item).length > 0 ? "linkAnotherIssue" : "linkIssue")}
                  </DropdownMenuItem>
                ) : null}
                {compact ? <PrUnlinkMenuItem item={item} /> : null}
                {forgeUrl ? (
                  <DropdownMenuItem asChild>
                    <a
                      href={forgeUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <HugeiconsIcon icon={LinkSquare01Icon} />
                      {t(item.provider === "gitlab" ? "openOnGitlab" : "openOnGithub")}
                    </a>
                  </DropdownMenuItem>
                ) : null}
                {canWrite ? (
                  <DropdownMenuItem
                    onSelect={() => {
                      setTitleDraft(pr?.title ?? item.title ?? "");
                      setEditingTitle(true);
                    }}
                  >
                    <HugeiconsIcon icon={Edit04Icon} />
                      {t("renamePr")}
                  </DropdownMenuItem>
                ) : null}
                {mobileStatusActions}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          // Secondary actions stay in the overflow menu at every width.
          <div className="ml-auto flex shrink-0 items-center justify-end gap-1.5">
            {/* A merged or closed pull request has nothing left to build. The
                longer label would push the more menu out of a narrow header. */}
            {isTerminal ? null : <BuildButton actions={prBuild} label={prFailing && !compact ? t("cardFix") : undefined} />}
            {prBuild.dialog}
            {/* Open state and merge state read side by side, then the more
                menu closes the row: first what the PR is, then what still
                stands between it and the merge, then the secondary actions. */}
            <div className={cn("hidden", !inPanel && "app-desktop:block")}>
              <PrStateControl state={badgeState} canChange={!!canWrite} disabled={!!acting || readState !== "fresh"}
                onChange={(state) => setConfirmAction({ kind: "state", state })} />
            </div>
            {/* A merged or closed pull request has nothing left to act on:
                its readiness is a plain badge, never the merge popover. */}
            {mergeControlShown && effectiveReadiness ? (
              <PrReadinessControl
                open={readinessOpen}
                onOpenChange={(open) => {
                  setReadinessOpen(open);
                  if (!open && readinessPosition) {
                    setReadinessPosition(undefined);
                    moreActionsRef.current?.focus();
                  }
                }}
                position={readinessPosition}
                triggerClassName={cn("hidden", !inPanel && "app-desktop:inline-flex")}
                readiness={effectiveReadiness}
                providerName={REPO_PROVIDERS[item.provider].displayName}
                canAct={canActOnBlocker}
                acting={maintenanceAction}
                onAction={(blocker) => void handleReadinessAction(blocker)}
                canMerge={!!canWrite}
                authorityReady={readState === "fresh"}
                merging={acting === "merge"}
                onMerge={openMergeConfirmation}
                mergeFlowActive={mergeFlowOverride ?? !!pr?.mergeFlowActive}
                autoMergeAllowed={mergePolicy?.autoMergeAllowed ?? null}
                autoMerging={maintenanceAction === "enable_auto_merge"}
                onToggleAutoMerge={(enable) => void toggleAutoMerge(enable)}
                checks={checks}
                onOpenChecks={() => setChecksDetailsOpen(true)}
              />
            ) : (
              <PrReadinessBadge readiness={effectiveReadiness} unavailable={readState === "error"}
                className={cn("hidden", !inPanel && "app-desktop:inline-flex")} />
            )}
            {/* Secondary actions remain in the overflow menu at every width. */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  data-testid="pr-more-actions"
                  ref={moreActionsRef}
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("moreActions")}
                >
                  <HugeiconsIcon icon={MoreHorizontalIcon} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onCloseAutoFocus={onMoreCloseAutoFocus}>
                {item.project ? (
                  <DropdownMenuItem onSelect={openLinkIssueFromMenu}>
                    <HugeiconsIcon icon={Link02Icon} />
                    {t(linkedIssues(item).length > 0 ? "linkAnotherIssue" : "linkIssue")}
                  </DropdownMenuItem>
                ) : null}
                {compact ? <PrUnlinkMenuItem item={item} /> : null}
                {forgeUrl ? (
                  <DropdownMenuItem asChild>
                    <a
                      href={forgeUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <HugeiconsIcon icon={LinkSquare01Icon} />
                      {t(item.provider === "gitlab" ? "openOnGitlab" : "openOnGithub")}
                    </a>
                  </DropdownMenuItem>
                ) : null}
                {canWrite ? (
                  <DropdownMenuItem
                    onSelect={() => {
                      setTitleDraft(pr?.title ?? item.title ?? "");
                      setEditingTitle(true);
                    }}
                  >
                    <HugeiconsIcon icon={Edit04Icon} />
                    {t("renamePr")}
                  </DropdownMenuItem>
                ) : null}
                {canComment ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      data-testid="pr-action-request-changes"
                      onSelect={() => openReview("request_changes")}
                    >
                      <HugeiconsIcon icon={Cancel01Icon} />
                      {t("reviewRequestChanges")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      data-testid="pr-action-start-review"
                          onSelect={startFileReview}
                    >
                      <HugeiconsIcon icon={ViewIcon} />
                      {t("reviewStart")}
                    </DropdownMenuItem>
                  </>
                ) : null}
                {mobileStatusActions}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </PrHeader>

      {/* Fade OFF under Files tab (MIN-182). A faded mask
          everything it contains, including sticky elements: the header of
          diff file should otherwise stop 2rem lower to remain clear,
          and a header that floats 32 px from the edge is seen. The fade says “there is
          text above” — the sticky header says it better, and naming the
          file. The description/activity tab keeps the fade because it has
          no sticky file headers.

          `onScroll` continues to run: the measure costs nothing and the fade
          just returns, without missed transitions, as soon as you change tabs. */}
      {/* The scroll host is wrapped in a relative box so the floating
          back-to-top of the Files tab can anchor to the viewport of the
          scroll container instead of the page. */}
      <div className="relative min-h-0 flex-1">
        <PageScroll
          ref={scrollContainerRef}
          onScroll={(e) => setScrolledDown(e.currentTarget.scrollTop > 600)}
          fade={tab !== "files"}
          // The VERTICAL padding has gone down a notch, on the envelope (MIN-182).
          // Measured: `position: sticky` fits on the CONTENT of the container
          // scrolling, not on its edge — a `py-6` here stopped the header from
          // 24 px file too low, and `scroll-padding-top: 0` changes nothing.
          // When lowered, it scrolls with the content and the header sticks to the banner.
          className="h-full px-4 app-desktop:px-6"
        >
        {/* At least the viewport's height, down to the composer: under a short
            description it waits at the bottom (`mt-auto` below), under a long
            one it follows the thread and scrolls with it. */}
        <div className="mx-auto flex min-h-full max-w-content flex-col gap-6 py-6">
          {/* PR title + meta. The TITLE of the pull request, not that of the
              ticket: since MIN-143 they no longer come in pairs, and a PR
              human may have none. (Numo names his
              “MIN-42: <titre du ticket>” — the display does not change for them.) */}
          {loading ? <PrMetadataSkeleton /> : (
            <div className={cn("flex flex-col", PAGE_HEADING_GAP)}>
              <h1 className={cn("min-w-0 flex-1 break-words", PAGE_TITLE)}>
                {pr?.title ?? item.title ?? item.issue?.title ?? identifier}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                {/* Author first — avatar and name, like a comment header. */}
                {author ? (
                  <span className="inline-flex items-center gap-1.5">
                    <ForgeUserAvatar user={author} className="size-4" />
                    <span className="font-medium text-foreground">
                      {parseForgeLogin(author.login).name}
                    </span>
                    {parseForgeLogin(author.login).isBot ? (
                      <BotBadge />
                    ) : null}
                  </span>
                ) : null}
                {/* The two branches, in code pills: base — head, the merge
                    direction carried by the arrow between them. */}
                {baseBranch ? (
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.6875rem] text-foreground">
                    {baseBranch}
                  </code>
                ) : null}
                {/* The diff in one number, between the two branches — the merge
                    line reads left to right: from base, +adds −dels, toward head.
                    Mute until files have answered: “+0 −0” would read as an
                    empty PR. */}
                {files.length > 0 ? (
                  <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                    <span className="text-green-700 dark:text-green-500">
                      +{format.number(additions)}
                    </span>
                    <span className="text-red-700 dark:text-red-500">
                      −{format.number(deletions)}
                    </span>
                  </span>
                ) : null}
                {baseBranch && headBranch ? (
                  <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" aria-hidden />
                ) : null}
                {headBranch ? (
                  <span className="inline-flex items-center gap-0.5">
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.6875rem] text-foreground">
                      {headBranch}
                    </code>
                    <CopyBranchButton value={headBranch} />
                  </span>
                ) : null}
                {phone ? <PrLinkedIssues inBody item={item} onOpenIssue={onOpenIssue} /> : null}
              </div>
            </div>
          )}

          {/* The only place to say which Git account is in use (MIN-144).
              It stays silent when everything is configured correctly. */}
          {!loading ? <PrViewerCallout viewer={viewer} repoUrl={pr?.url} /> : null}

          {/* Quick-glance cards: every condition that stands between this PR
              and the merge, each in its own color, each with its own quick
              fix. The conversations card opens the same side panel that the
              old workspace bar did. */}
          <PrUnresolvedConversations
            endpoint={prEndpoint(item.prId)}
            context={feedbackContext}
            threads={conversationThreads}
            canComment={!!canComment}
            canResolve={!!canWrite}
            open={unresolvedSidebarOpen}
            onOpenChange={setUnresolvedSidebarOpen}
            onThreadChanged={refreshReviewState}
            onResolutionChanged={refetchPr}
            agent={prAgent}
            showBar={false}
          />

          <PrRequestReview
            prId={item.prId}
            author={pr?.user?.login ?? null}
            requestedReviewers={pr?.requestedReviewers ?? []}
            open={requestReviewOpen}
            onOpenChange={setRequestReviewOpen}
            onRequested={refreshReviewState}
            canRequestHuman={!!canWrite && !isTerminal}
          />
          {loading ? <PrStatusSkeleton /> : (
            <div className="flex flex-col">
              <PrInsights
                security={showSecurity ? (
                  <PrSecurityRow
                    security={security}
                    loading={securityScan.loading}
                    build={securityBuild}
                    onOpenFile={openFlaggedFile}
                    onScan={securityScan.scan}
                    onDismissedChange={securityScan.setDismissed}
                    pending={securityScan.pending}
                  />
                ) : null}
                readiness={effectiveReadiness}
                checks={checks}
                provider={item.provider}
                deployment={deploymentStory}
                conversationThreads={conversationThreads}
                timeline={timeline}
                requestedReviewers={pr?.requestedReviewers ?? []}
                canRequestReviewer={!isTerminal && !!canWrite}
                onRequestReviewer={() => setRequestReviewOpen(true)}
                canAct={canActOnBlocker}
                acting={maintenanceAction}
                onAction={(blocker) => void handleReadinessAction(blocker)}
                onOpenConversations={() => setUnresolvedSidebarOpen(true)}
                onOpenReviewApprove={() => openReview("approve")}
                onStartFileReview={startFileReview}
                aiReviews={aiReviews}
                requestingReviewer={requestingReviewer}
                onRequestAiReview={canRequestExternalReview ? (provider) => void requestAiReview(provider) : undefined}
                numoMerge={numoMerge}
                checksOpen={checksDetailsOpen}
                onChecksOpenChange={setChecksDetailsOpen}
              />
              <PrCodeSessions prId={item.prId} sessions={codeSessions}
                onOpen={(codeSessionId) => openAssistant({ codeSessionId })} />
            </div>
          )}

          {/* Navigation precedes both panels, regardless of description length. */}
          <Tabs
            className="flex-1"
            value={tab}
            onValueChange={(v) => {
              setTab(v as PullRequestDetailTab);
              // The floating back-to-top follows the scroll position of the
              // Files tab only; a fresh tab must not inherit a stale flag.
              setScrolledDown(false);
            }}
          >
            <TabsList variant="line" className={cn(TAB_LIST_DENSE, "-translate-x-3")}>
              <TabsTrigger value="activity" className={cn(TAB_TRIGGER_DENSE, "gap-1.5")}>
                {t("tabDescriptionActivity")}
                {conversationCount > 0 ? (
                  <span className="text-xs text-muted-foreground">{conversationCount}</span>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="files" className={cn(TAB_TRIGGER_DENSE, "gap-1.5")}>
                {t("tabChanges")}
                {files.length > 0 ? (
                  <span className="text-xs text-muted-foreground">{files.length}</span>
                ) : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="activity" data-comment-surface className="mt-4 flex flex-col gap-6">
              {!loading && prDescription ? (
                <ThreadComment
                  presentation="description"
                  endpoint={prEndpoint(item.prId)}
                  commentId={PR_BODY_COMMENT_ID}
                  user={pr?.user ?? null}
                  createdAt={pr?.createdAt ?? null}
                  updatedAt={pr?.updatedAt ?? null}
                  body={prDescription}
                  // Like on the forge: the AUTHOR rewrites the description.
                  canEdit={
                    canComment &&
                    !!viewer?.login &&
                    !!pr?.user?.login &&
                    pr.user.login.toLowerCase() === viewer.login.toLowerCase()
                  }
                  onSave={async (next) => {
                    await postPrAction(item.prId, { action: "update_body", body: next });
                  }}
                  onEdited={() => void refetchPr()}
                  // Quoting returns to the activity tab, where the composer lives.
                  onQuoteReply={
                    canComment
                      ? () => {
                        setTab("activity");
                        quoteReply(prDescription, pr?.user?.login);
                      }
                      : undefined
                  }
                  reactions={threadReactions}
                />
              ) : null}

              <div className="flex flex-1 flex-col gap-3">
                {loading || commentsLoading ? (
                  <PrActivitySkeleton />
                ) : feed.length === 0 && !reviewCommentsLoading ? (
                  <p className="text-sm text-muted-foreground">{t("noComments")}</p>
                ) : (
                  // MIN-548: the activity is a plain stack of cards and lines —
                  // no vertical rail, no markers. The one line of an event reads
                  // from left to right, and a card is a card, like the ticket
                  // timeline.
                  <div data-testid="pr-activity-timeline" data-comment-thread className="flex flex-col gap-3">
                    {feed.map((entry) => {
                      if (entry.kind === "event") {
                        return <PrTimelineRow key={entry.key} event={entry.event} />;
                      }
                      if (entry.kind === "review") {
                        return (
                          <PrTimelineReview
                            key={entry.key}
                            event={entry.event}
                            comments={entry.comments}
                            endpoint={prEndpoint(item.prId)}
                            threadStates={reviewThreads}
                            canComment={!!canComment}
                            canResolve={!!canWrite}
                            onChanged={refreshReviewState}
                            onResolutionChanged={refetchPr}
                          />
                        );
                      }
                      const c = entry.comment;
                      // Editing stays on the person's OWN message (MIN-548):
                      // same login at the forge, a connected account, and never
                      // a bot's — Numo's messages are read-only.
                      // Forge logins are CASE-INSENSITIVE (GitHub normalizes
                      // nothing in its payloads): compare lowercased, or an
                      // author whose login capitalizes differently would lose
                      // the edit gesture on their own words.
                      const canEdit =
                        canComment &&
                        !!viewer?.login &&
                        c.user?.login?.toLowerCase() === viewer.login.toLowerCase() &&
                        !isNumoComment(c.user?.login);
                      return (
                        <ThreadComment
                          key={entry.key}
                          endpoint={prEndpoint(item.prId)}
                          commentId={c.id}
                          user={c.user}
                          createdAt={c.created_at}
                          updatedAt={c.updated_at}
                          body={c.body}
                          canEdit={canEdit}
                          onEdited={() => void refetchComments()}
                          onQuoteReply={
                            canComment
                              ? () => quoteReply(c.body ?? "", c.user?.login)
                              : undefined
                          }
                          quotingNumo={isNumoComment(c.user?.login)}
                          forceBot={isNumoComment(c.user?.login)}
                          reactions={threadReactions}
                        />
                      );
                    })}
                  </div>
                )}

                {!loading && !commentsLoading && reviewCommentsLoading ? <PrActivitySkeleton /> : null}

                {canComment ? (
                  <div ref={commentRegionRef} data-testid="pr-comment-composer-region" className="mt-auto pt-1">
                    <PrCommentComposer
                      endpoint={prEndpoint(item.prId)}
                      value={commentBody}
                      onChange={setCommentBody}
                      onSubmit={() => void submitComment()}
                      posting={posting}
                      placeholder={t("commentPlaceholder")}
                      submitLabel={t("postComment")}
                      focusSignal={quoteFocus}
                    />
                  </div>
                ) : null}
              </div>
            </TabsContent>

            <TabsContent value="files" className="mt-4">
              {loading ? (
                <PrFilesSkeleton />
              ) : pr ? (
                <div className="flex flex-col gap-3">
                  {/* Review actions sit above the display controls in the diff toolbar. */}
                  <PrDiff
                    files={files}
                    showFileTreeTotals={false}
                    endpoint={prEndpoint(item.prId)}
                    prUrl={pr.url}
                    provider={item.provider}
                    // Two distinct rights (MIN-144): comment on a line
                    // request `read`, resolve a thread is a write to the
                    // deposit. Confusing them would offer “Solve” for a 403.
                    readOnly={!canComment}
                    reviewMode={fileReviewActive}
                    reviewedFiles={reviewedFiles}
                    onFileReviewedChange={(path, reviewed) =>
                      setReviewedFiles((current) => setFileReviewed(current, path, reviewed))
                    }
                    canResolve={canWrite}
                    reviewComments={reviewComments}
                    reviewThreads={reviewThreads}
                    reviewReactions={reviewReactions}
                    onCommentPosted={refreshReviewState}
                    onThreadResolved={refetchPr}
                    flaggedPaths={flaggedPaths}
                    openPath={openDiffPath}
                    onPathOpened={clearOpenDiffPath}
                    toolbarActions={
                      <PrCommitsPopover
                        prId={item.prId}
                        commits={commits}
                        commitCount={pr.commitCount}
                        truncated={commitsTruncated}
                        loading={commitsLoading}
                        provider={item.provider}
                      />
                    }
                    reviewControls={
                      canComment ? (
                        <div data-testid="pr-file-review-toolbar" className="flex flex-wrap items-center justify-end gap-2">
                          {fileReviewActive ? (
                            <span className="text-xs text-muted-foreground">
                              {t("reviewFileProgress", {
                                reviewed: reviewedCount,
                                total: files.length,
                              })}
                            </span>
                          ) : null}
                          <Button
                            data-testid={fileReviewActive ? "pr-finish-review" : "pr-start-review"}
                            variant={fileReviewActive ? "default" : "outline"}
                            size="sm"
                            onClick={fileReviewActive ? finishFileReview : startFileReview}
                          >
                            {fileReviewActive ? <HugeiconsIcon icon={CheckIcon} /> : <HugeiconsIcon icon={ViewIcon} />}
                            {t(fileReviewActive ? "reviewFinish" : "reviewStart")}
                          </Button>
                        </div>
                      ) : undefined
                    }
                  />
                  {fileReviewActive && canComment ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5">
                      <span className="text-xs text-muted-foreground">
                        {t("reviewFileProgress", {
                          reviewed: reviewedCount,
                          total: files.length,
                        })}
                      </span>
                      <Button
                        data-testid="pr-finish-review-bottom"
                        size="sm"
                        onClick={finishFileReview}
                      >
                        <HugeiconsIcon icon={CheckIcon} />
                        {t("reviewFinish")}
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t("prUnavailable")}</p>
              )}
            </TabsContent>
          </Tabs>
        </div>
        </PageScroll>

        {/* The diff of a big PR scrolls far: one floating gesture brings back
            the toolbar and the file tree, without hunting for the wheel. */}
        {tab === "files" && scrolledDown ? (
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("scrollToTop")}
            className="absolute bottom-4 right-4 z-20 hidden rounded-full text-muted-foreground shadow-md hover:text-foreground app-desktop:inline-flex app-desktop:right-6"
            onClick={() =>
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" })
            }
          >
            <HugeiconsIcon icon={ArrowUp01Icon} className="size-4" />
          </Button>
        ) : null}
      </div>

      <Dialog open={editingTitle} onOpenChange={(open) => !maintenanceAction && setEditingTitle(open)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader icon={PencilEdit02Icon}>
            <DialogTitle>{t("editPrTitle")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t("editPrTitleHint", { provider: REPO_PROVIDERS[item.provider].displayName })}
          </p>
          <input
            value={titleDraft}
            onChange={(event) => setTitleDraft(event.target.value)}
            maxLength={256}
            autoFocus={allowInputAutoFocus()}
            className="h-9 w-full rounded-md bg-control px-3 text-sm outline-none focus-visible:bg-control-hover"
            onKeyDown={(event) => {
              if (event.key === "Enter" && titleDraft.trim() && !isImeComposing(event)) void saveTitle();
            }}
          />
          <DialogFooter>
            <Button variant="outline" disabled={!!maintenanceAction} onClick={() => setEditingTitle(false)}>
              {tCommon("cancel")}
            </Button>
            <Button disabled={!!maintenanceAction || !titleDraft.trim()} onClick={() => void saveTitle()}>
              {maintenanceAction ? <Spinner /> : <HugeiconsIcon icon={Edit04Icon} />}
              {t("savePrTitle")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm merging the pull request. */}
      <PrMergeDialog
        open={confirmAction?.kind === "merge"}
        onOpenChange={(next) => {
          if (!next && !acting) {
            setConfirmAction(null);
            if (numoMerging) stopNumoMergeWait();
          }
        }}
        onCancel={() => setConfirmAction(null)}
        provider={item.provider}
        defaultDraft={defaultMergeDraft}
        merging={!!acting}
        numoMerging={numoMerging}
        numoAvailable={!!item.project}
        onNumoMerge={() => void startNumoMerge(confirmAction?.kind === "merge" ? confirmAction.method : undefined)}
        onMerge={(commit) => void act("merge", {
          method: confirmAction?.kind === "merge" ? confirmAction.method : undefined,
          ...commit,
        })}
      />

      {/* Confirm changing the pull request state. */}
      <Dialog
        open={confirmAction?.kind === "state"}
        onOpenChange={(next) => {
          if (!next && !acting) setConfirmAction(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader icon={GitPullRequestIcon}>
            <DialogTitle>{t("confirmStateChangeTitle")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {confirmAction?.kind === "state" ? t("confirmStateChangeDescription", {
              currentState: t(badgeState === "draft" ? "stateDraft" : badgeState === "closed" ? "stateClosed" : "stateOpen"),
              nextState: t(confirmAction.state === "draft" ? "stateDraft" : confirmAction.state === "closed" ? "stateClosed" : "stateOpen"),
            }) : null}
          </p>
          <DialogFooter>
            <Button variant="outline" disabled={!!acting} onClick={() => setConfirmAction(null)}>
              {tCommon("cancel")}
            </Button>
            <Button
              variant={confirmAction?.kind === "state" && confirmAction.state === "closed" ? "destructive" : "default"}
              disabled={!!acting}
              data-testid="pr-confirm-state-change"
              onClick={() => {
                if (confirmAction?.kind !== "state" || badgeState === "merged") return;
                const [first, ...following] = prStateTransitionActions(badgeState, confirmAction.state, isDraft);
                if (first) void act(first, {}, following);
                else setConfirmAction(null);
              }}
            >
              {acting ? <Spinner /> : null}
              {t("confirmStateChange")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review dialogue — all three verdicts share the same form. */}
      <FormDialog icon={reviewVerdict === "approve" && !reviewFromFiles ? CheckmarkCircle02Icon : Message01Icon}
        open={reviewDialogOpen}
        onOpenChange={(next) => {
          if (!next && !submitting) {
            setReviewDialogOpen(false);
            setReviewVerdict(null);
            setReviewFromFiles(false);
          }
        }}
        title={
          reviewFromFiles
            ? t("reviewFinishTitle")
            : t(
                reviewVerdict === "approve"
                  ? "reviewApproveTitle"
                  : reviewVerdict === "comment"
                    ? "reviewCommentTitle"
                    : "reviewRequestChangesTitle",
              )
        }
        className="sm:max-w-md"
        submitLabel={t("reviewSubmit")}
        submitDisabled={reviewSubmitDisabled}
        submitting={submitting}
        submitIcon={submitting ? <Spinner /> : null}
        onCancel={() => {
          setReviewDialogOpen(false);
          setReviewVerdict(null);
          setReviewFromFiles(false);
        }}
        onSubmit={() => void submitReview()}
        dictation={{
          context: "pull_request_comment",
          onTranscription: (text) =>
            setReviewMessage((value) => `${value}${value ? " " : ""}${text}`),
          disabled: submitting,
        }}
      >
          {reviewFromFiles ? (
            <div
              role="radiogroup"
              aria-label={t("reviewDecision")}
              className="grid gap-2"
            >
              {([
                {
                  verdict: "comment",
                  label: t("reviewComment"),
                  hint: t("reviewChoiceCommentHint"),
                  icon: Message01Icon,
                },
                {
                  verdict: "approve",
                  label: t("reviewApprove"),
                  hint: t("reviewChoiceApproveHint"),
                  icon: CheckIcon,
                },
                {
                  verdict: "request_changes",
                  label: t("reviewRequestChanges"),
                  hint: t("reviewChoiceChangesHint"),
                  icon: Cancel01Icon,
                },
              ] as const).map((choice) => {
                const Icon = choice.icon;
                const selected = reviewVerdict === choice.verdict;
                return (
                  <label
                    key={choice.verdict}
                    className={cn(
                      "flex items-start gap-3 rounded-md border px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      selected ? "border-primary bg-primary/5" : "border-border",
                    )}
                  >
                    <input
                      type="radio"
                      name={`pr-review-verdict-${item.prId}`}
                      value={choice.verdict}
                      checked={selected}
                      onChange={() => selectReviewVerdict(choice.verdict)}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground",
                      )}
                    >
                      <AppIcon icon={Icon} className="size-3" />
                    </span>
                    <span className="grid gap-0.5">
                      <span className="text-sm font-medium">{choice.label}</span>
                      <span className="text-xs text-muted-foreground">{choice.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          ) : null}

          <div
            className={cn(
              "relative min-w-0 max-w-full overflow-clip rounded-md bg-control transition-colors",
              reviewDrop.dragging && "ring-2 ring-primary/20",
            )}
            onPaste={pasteFileHandler(reviewUploads.addFiles)}
            {...reviewDrop.handlers}
          >
            <DropOverlay show={reviewDrop.dragging} />
            {/* The review body is a forge message like the thread's (MIN-728):
                the same editor, forge mentions and uploads; the dialog keeps
                its own submit button. Height-capped like the merge dialog's
                commit message: past the cap the box scrolls. */}
            <ForgeMarkdownField
              endpoint={prEndpoint(item.prId)}
              value={reviewMessage}
              onChange={(transform) => setReviewMessage((draft) => transform(draft))}
              onSubmit={() => {
                if (!reviewSubmitDisabled) void submitReview();
              }}
              sendScope="form"
              placeholder={t(
                reviewFromFiles
                  ? "reviewSummaryPlaceholder"
                  : reviewVerdict === "approve"
                    ? "reviewApprovePlaceholder"
                    : "reviewPlaceholder",
              )}
              autoFocus={allowInputAutoFocus()}
              className="min-h-24 min-w-0 w-full max-w-full max-h-44 overflow-y-auto bg-card"
              contentClassName="px-3 pt-2 pb-10 [&_p]:my-0"
            />
            <div className="absolute bottom-1.5 left-1.5 z-10">
              <AttachButton
                onFiles={reviewUploads.addFiles}
                disabled={submitting || reviewUploads.uploading}
              />
            </div>
          </div>
      </FormDialog>
    </div>
    </QueryReadBoundary>
    </PrEndpointProvider>
    </PrCompactProvider>
  );
}
