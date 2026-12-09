"use client";

import { focusFieldIn } from "@/lib/focus-field";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon, ArrowTurnDownIcon, CheckIcon, SmilePlusIcon } from "@hugeicons/core-free-icons";
import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PromptActionIcon, usePromptActionLabel } from "@/components/prompt-action";
import { useTranslations } from "next-intl";
import { ExactTime } from "@/components/exact-time";
import { useTimeAgo } from "@/lib/use-live-now";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DocumentEditor } from "@/components/editor/document-editor";
import { PrCommentComposer } from "@/components/pull-requests/pr-comment-composer";
import { PrHunk } from "@/components/pull-requests/pr-hunk";
import { SendShortcutTooltip } from "@/components/send-shortcut";
import { GitLogin } from "@/components/git/git-login";
import { ForgeUserAvatar } from "@/components/git/forge-user-avatar";
import { Markdown } from "@/components/markdown";
import {
  replyPrReviewCommentApi,
  setPrReviewThreadResolvedApi,
  type PrEndpoint,
  type PullRequestReviewComment,
} from "@/lib/agent-api";
import {
  usePrEndpoint,
  usePrReplyingUser,
  usePrReviewThreadActions,
} from "@/lib/pr-endpoint-context";
import {
  displayLineOf,
  displayStartLineOf,
  type ReviewThreadState,
} from "@/lib/pr-review-threads";
import {
  REVIEW_REACTIONS,
  REVIEW_REACTION_EMOJI,
  type ReviewCommentReaction,
  type ReviewReactionContent,
} from "@/lib/pr-review-reactions";
import type { CommentReactions } from "@/lib/use-comment-reactions";
import type { MessageKey } from "@/lib/i18n-keys";
import type { PrReviewThread } from "@/lib/pr-diff-anchors";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Bricks for displaying PR review comments: the thread anchored under a
 * line (annotation of `@pierre/diffs`), compose it with a new comment, and
 * the folding of expired threads. The placement lives in `pr-diff`.
 */

/**
 * Status of responses to a review thread. Shared by file view and fallback
 * orphan sons — same rules on both sides: a single dial open to the
 * times, but a draft PER thread (changing thread, or missing a sending, does not cost
 * never the text).
 */
export function useReviewReplies(endpoint: PrEndpoint, onPosted: () => unknown) {
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [postingId, setPostingId] = useState<number | null>(null);

  const submit = useCallback(
    async (threadId: number) => {
      const body = (drafts[threadId] ?? "").trim();
      if (!body || postingId != null) return;
      setPostingId(threadId);
      try {
        // Any thread id is fine: GitHub attaches to the root.
        await replyPrReviewCommentApi(endpoint, { body, inReplyTo: threadId });
        setReplyingId(null);
        setDrafts(({ [threadId]: _cleared, ...rest }) => rest);
        await onPosted();
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setPostingId(null);
      }
    },
    [drafts, postingId, endpoint, onPosted],
  );

  return {
    replyingId,
    postingId,
    valueFor: (threadId: number) => drafts[threadId] ?? "",
    /** A TRANSFORMATION, not a value: two attachments that land
        in the same round must be added one after the other, each at the
        current draft — passing a captured string to rendering would lose the
        first. */
    change: (threadId: number, transform: (draft: string) => string) =>
      setDrafts((prev) => ({ ...prev, [threadId]: transform(prev[threadId] ?? "") })),
    start: (threadId: number) => setReplyingId(threadId),
    cancel: () => setReplyingId(null),
    submit,
  };
}

export type ReviewReplies = ReturnType<typeof useReviewReplies>;

/**
 * Resolve or reopen a thread optimistically. Pending state is tracked per
 * conversation so independent requests can run concurrently.
 */
export function useThreadResolution(endpoint: PrEndpoint, onChanged: () => unknown) {
  const queryClient = useQueryClient();
  const pendingRef = useRef(new Set<number>());
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(() => new Set());

  const setResolved = useCallback(
    async (thread: PrReviewThread, resolved: boolean, refresh = true): Promise<boolean> => {
      const state = thread.resolution;
      // Without a known state there is no thread id to give to the forge. Track
      // each request independently so several conversations can resolve at once.
      if (!state || pendingRef.current.has(thread.id)) return false;
      pendingRef.current.add(thread.id);
      setPendingIds(new Set(pendingRef.current));

      const queryKey = ["pr-review-comments", endpoint] as const;
      const applyState = (value: boolean) => {
        queryClient.setQueryData<{
          comments: PullRequestReviewComment[];
          threads: ReviewThreadState[];
          reactions: ReviewCommentReaction[];
        }>(queryKey, (current) =>
          current
            ? {
                ...current,
                threads: current.threads.map((candidate) =>
                  candidate.threadId === state.threadId
                    ? { ...candidate, resolved: value }
                    : candidate,
                ),
              }
            : current,
        );
      };

      // Keep the card at the same height and update every PR surface immediately.
      applyState(resolved);
      try {
        await setPrReviewThreadResolvedApi(endpoint, {
          threadId: state.threadId,
          resolved,
        });
        if (refresh) await onChanged();
        return true;
      } catch (err) {
        applyState(state.resolved);
        toast.error((err as Error).message);
        return false;
      } finally {
        pendingRef.current.delete(thread.id);
        setPendingIds(new Set(pendingRef.current));
      }
    },
    [endpoint, onChanged, queryClient],
  );

  const toggle = useCallback(
    (thread: PrReviewThread) =>
      setResolved(thread, !thread.resolution?.resolved),
    [setResolved],
  );

  return { pendingIds, setResolved, toggle };
}

export type ThreadResolution = ReturnType<typeof useThreadResolution>;

export { useCommentReactions } from "@/lib/use-comment-reactions";
export type { CommentReactions };

/** Label key of each reaction — typed, otherwise `t()` no longer checks anything. */
const REACTION_LABELS: Record<ReviewReactionContent, MessageKey<"PullRequests">> = {
  "+1": "reactionThumbsUp",
  "-1": "reactionThumbsDown",
  laugh: "reactionLaugh",
  hooray: "reactionHooray",
  confused: "reactionConfused",
  heart: "reactionHeart",
  rocket: "reactionRocket",
  eyes: "reactionEyes",
};

/** Toggle the viewer's desired reaction state from either a chip or the picker. */
export function reactionToggler(
  reactions: CommentReactions,
  commentId: number,
  list: ReviewCommentReaction[],
) {
  return (content: ReviewReactionContent) =>
    void reactions.toggle(
      commentId,
      content,
      !list.find((r) => r.content === content)?.mine,
    );
}

/**
 * The reaction band of a comment: the emoji already posted with their account,
 * then the button that adds — EVERYTHING related to reactions in the same place,
 * in the same line.
 *
 * This line ONLY exists if the comment already has a reaction: otherwise, the
 * palette remains in the header, revealed on hover (the caller does this sharing).
 * An empty strip under each post would cost all comments their height
 * of all the PRs to show only one button — this is also, exactly, what
 * GitHub does.
 *
 * A chip on = “I reacted” (MIN-145): the reaction comes from the git account
 * of the person on both forges, and the server only lights it for them.
 * Without a connected git account, no chip is turned on — the counters are
 * remain correct: they say what others have said.
 */
export function CommentReactionChips({
  commentId,
  reactions,
  list,
}: {
  commentId: number;
  reactions: CommentReactions;
  list: ReviewCommentReaction[];
}) {
  const t = useTranslations("PullRequests");

  return (
    <div className="flex flex-wrap items-center gap-1">
      {list.map((reaction) => {
        const busy = reactions.isPending(commentId, reaction.content);
        // `aria-disabled` and not `disabled`: a disabled button receives no
        // pointer event, so never displays its tooltip — but this is
        // in read-only that we MOST need to read what the emoji wants
        // say. The click is refused here, and `toggle` already refuses the duplicate.
        const locked = !reactions.canReact || busy;
        return (
          <Tooltip key={reaction.content}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-pressed={reaction.mine}
                aria-disabled={locked}
                aria-label={t(REACTION_LABELS[reaction.content])}
                onClick={() => {
                  if (locked) return;
                  void reactions.toggle(commentId, reaction.content, !reaction.mine);
                }}
                className={cn(
                  "flex h-7 items-center gap-1 rounded-full border-0 px-2.5 text-xs tabular-nums transition-colors",
                  reaction.mine
                    ? "bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted",
                  locked && "cursor-default opacity-70",
                )}
              >
                <span className="text-[0.8125rem] leading-none">
                  {REVIEW_REACTION_EMOJI[reaction.content]}
                </span>
                {reaction.count}
              </button>
            </TooltipTrigger>
            {/* The name of the emoji, and — when it’s mine — the gesture that a
                second click would do. The forges do not name their reactors
                the same way: we cannot promise “X and Y reacted”
                from GitHub without it missing on one side. */}
            <TooltipContent side="top">
              {reaction.mine ? t("reactionMine") : t(REACTION_LABELS[reaction.content])}
            </TooltipContent>
          </Tooltip>
        );
      })}
      {/* Keep the add button below the message, including before its first reaction. */}
      {reactions.canReact ? (
        <ReactionPicker onPick={reactionToggler(reactions, commentId, list)} />
      ) : null}
    </div>
  );
}

/** The palette: the eight reactions that GitHub accepts, not one more. */
export function ReactionPicker({
  onPick,
  className,
}: {
  onPick: (content: ReviewReactionContent) => void;
  className?: string;
}) {
  const t = useTranslations("PullRequests");
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {/* The button has an icon and nothing else: what it does should read
          without clicking. Tooltip rather than native `title` — it's the one for the rest
          of the app (the “Quote” of the thread is right next to it), it shows up straight away
          continuation where the browser's `title` waits a second. THE
          two triggers are nested in `asChild`: the Radix recipe for
          that a tooltip and a popover share the SAME button — the click that
          opens the palette closes the tooltip in passing.

          A circle of 28 px, in `Button` ghost: EXACTLY the shape of the “Quote”
          that follows it in the header of a message, and the height of the chips of the
          reaction band. These neighbors always go side by side — the
          The slightest difference in size or treatment reads as a defect.
          The vertical catch-up belongs to the HEADER (`-my-1` at
          the caller): in the reaction band there is nothing to catch up on. */}
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("addReaction")}
              className={cn("size-7 rounded-full text-muted-foreground", className)}
            >
              <HugeiconsIcon icon={SmilePlusIcon} className="size-4" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top">{t("addReaction")}</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" sideOffset={6} className="flex w-auto gap-0.5 p-1">
        {REVIEW_REACTIONS.map((content) => (
          <Tooltip key={content}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={t(REACTION_LABELS[content])}
                onClick={() => {
                  setOpen(false);
                  onPick(content);
                }}
                className="rounded-md px-1.5 py-1 text-base leading-none transition-colors hover:bg-muted"
              >
                {REVIEW_REACTION_EMOJI[content]}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {t(REACTION_LABELS[content])}
            </TooltipContent>
          </Tooltip>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Body of a comment: avatar, author, time, markdown, reactions. */
function CommentBody({
  comment,
  reactions,
}: {
  comment: PullRequestReviewComment;
  /** Absent when the forge has not been able to read them: nothing is then displayed. */
  reactions?: CommentReactions;
}) {
  const timeAgo = useTimeAgo();
  const list = reactions?.byComment.get(comment.id) ?? [];
  return (
    <div className="group flex flex-col gap-1">
      <div data-testid="review-comment-author" className="flex items-center gap-2">
        <ForgeUserAvatar
          user={comment.user}
          className="size-5"
        />
        <GitLogin
          login={comment.user?.login}
          className="text-sm font-medium text-foreground"
        />
        <ExactTime date={comment.created_at}>
          <span className="shrink-0 text-xs text-muted-foreground/80">
            {timeAgo(comment.created_at)}
          </span>
        </ExactTime>
      </div>
      <div data-testid="review-comment-body" className="pl-7">
        <Markdown
          allowRawHtml
          linkVariant="plain"
          className="comment-selectable text-sm text-foreground"
        >
          {comment.body}
        </Markdown>
      </div>
      {reactions && (list.length > 0 || reactions.canReact) ? (
        <div className="pl-7">
          <CommentReactionChips commentId={comment.id} reactions={reactions} list={list} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Input area shared by the composer of a new line comment and
 * that of a response. ⌘/Ctrl+Enter sends, Escape closes; the text is NEVER
 * cleared by the caller until the upload is successful (a GitHub failure should not
 * not cost the message).
 *
 * This is THE SAME composition as that of the wire since MIN-162 — mentions of accounts
 * of the forge, attachments, markdown preview — alternatively `line`: more
 * compact, suggestions down, and a Cancel as it opens and closes.
 * A line remark is a GitHub comment like any other; nothing
 * justified it remaining a bare textarea when the thread knew how to do everything.
 *
 * The endpoint comes from the context: the diff view is crossed by the PR panel
 * as by the commit diff, and none of the intermediate components have
 * to raise the question.
 */
function Composer({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitting,
  placeholder,
  submitLabel,
  autoFocus,
}: {
  value: string;
  onChange: (transform: (draft: string) => string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  submitting: boolean;
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
}) {
  const endpoint = usePrEndpoint();

  // Outside of a PR view (the diff lab, a session without PR) there is no
  // no account to mention or place to host a file: we keep the field
  // simple rather than offering gestures that would fail.
  if (!endpoint) {
    return (
      <PlainComposer
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        onCancel={onCancel}
        submitting={submitting}
        placeholder={placeholder}
        submitLabel={submitLabel}
        autoFocus={autoFocus}
      />
    );
  }

  return (
    <PrCommentComposer
      variant="line"
      endpoint={endpoint}
      value={value}
      onChange={onChange}
      onSubmit={onSubmit}
      onCancel={onCancel}
      posting={submitting}
      placeholder={placeholder}
      submitLabel={submitLabel}
      autoFocus={autoFocus}
    />
  );
}

/**
 * The line remark of a diff without a pull request: the same editor as every
 * comment (MIN-728), without mentions or attachments, which need a forge.
 */
function PlainComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitting,
  placeholder,
  submitLabel,
  autoFocus,
}: {
  value: string;
  onChange: (transform: (draft: string) => string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  submitting: boolean;
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
}) {
  const tCommon = useTranslations("Common");
  const canPost = !submitting && !!value.trim();

  return (
    <div className="flex flex-col gap-2 font-sans">
      <div className="w-full rounded-lg bg-control transition-colors" onClick={focusFieldIn}>
        <DocumentEditor
          value={value}
          onChange={(markdown) => onChange(() => markdown)}
          onCommit={(markdown) => onChange(() => markdown)}
          onSubmit={() => {
            if (canPost) onSubmit();
          }}
          onEscape={onCancel}
          autoFocus={autoFocus}
          placeholder={placeholder}
          className="placeholder-grows max-h-40 min-w-0 max-w-full overflow-y-auto"
          contentClassName="px-3 py-2 [&_p]:my-0"
        />
      </div>
      <div className="flex items-center justify-end gap-1.5">
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={submitting}>
          {tCommon("cancel")}
        </Button>
        <SendShortcutTooltip label={submitLabel}>
          <Button size="sm" onClick={onSubmit} disabled={!canPost}>
            {submitting ? <Spinner /> : null}
            {submitLabel}
          </Button>
        </SendShortcutTooltip>
      </div>
    </div>
  );
}

/** New comment on a line — rendered below the intended line. */
export function LineComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitting,
}: {
  value: string;
  onChange: (transform: (draft: string) => string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  submitting: boolean;
}) {
  const t = useTranslations("PullRequests");
  return (
    <div className="border-l-2 border-primary/40 bg-muted/30 px-3 py-2.5">
      <Composer
        autoFocus
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        onCancel={onCancel}
        submitting={submitting}
        placeholder={t("lineCommentPlaceholder")}
        submitLabel={t("postLineComment")}
      />
    </div>
  );
}

/**
 * A thread: comments stacked, then “Reply” and “Resolve”.
 *
 * A resolved thread stays fully visible. Resolution changes its status and actions
 * without collapsing the content or moving the surrounding activity timeline.
 *
 * `resolution` may be missing on wire (`thread.resolution === undefined`) when
 * the forge did not know how to tell the state: we then display NO affordance, rather
 * than a button that pretends to know.
 */
export function ReviewThreadCard({
  thread,
  replies,
  resolution,
  reactions,
  readOnly,
  variant = "card",
}: {
  thread: PrReviewThread;
  replies: ReviewReplies;
  /** Absent when the thread does not resolve: either the forge says nothing about it, or the
      git account does not have permission to write to the repository (MIN-144). */
  resolution?: ThreadResolution;
  /** Reactions from the PR (MIN-139) — each comment has its own. */
  reactions?: CommentReactions;
  /** The thread reads but does not respond — no git account, or no access to the
      deposit: the response would be sent under the identity of the bot (MIN-144). */
  readOnly?: boolean;
  /** Activity already provides the surrounding code-comment surface. */
  variant?: "card" | "plain";
}) {
  const t = useTranslations("PullRequests");
  const promptLabel = usePromptActionLabel();
  const replyingUser = usePrReplyingUser();
  const threadActions = usePrReviewThreadActions();
  const state = thread.resolution;
  const resolved = !!state?.resolved;
  const pending = resolution?.pendingIds.has(thread.id) ?? false;

  const resolvedLabel = state?.resolvedBy
    ? t("threadResolvedBy", { name: state.resolvedBy })
    : t("threadResolved");

  return (
    <div
      data-testid="review-thread-card"
      data-variant={variant}
      data-comment-surface={variant === "card" ? "" : undefined}
      className={cn(
        "flex flex-col gap-3 font-sans",
        variant === "card" && "rounded-xl bg-control px-3 py-2.5",
      )}
    >
      {thread.comments.map((c) => (
        <CommentBody key={c.id} comment={c} reactions={reactions} />
      ))}
      {replies.replyingId === thread.id ? (
        <Composer
          autoFocus
          value={replies.valueFor(thread.id)}
          onChange={(next) => replies.change(thread.id, next)}
          onSubmit={() => void replies.submit(thread.id)}
          onCancel={replies.cancel}
          submitting={replies.postingId === thread.id}
          placeholder={t("replyPlaceholder")}
          submitLabel={t("postReply")}
        />
      ) : (
        <div className="flex items-center gap-1.5">
          {resolved ? (
            <span className="mr-auto flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <HugeiconsIcon icon={CheckIcon} className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="truncate">{resolvedLabel}</span>
            </span>
          ) : null}
          {readOnly ? null : (
            <Button
              data-testid="review-thread-reply"
              variant="outline"
              size="sm"
              className="rounded-full pl-[5px] pr-3 leading-none"
              onClick={() => replies.start(thread.id)}
            >
              {replyingUser ? (
                <ForgeUserAvatar user={replyingUser} className="size-5" />
              ) : null}
              <span className="inline-flex h-5 items-center leading-none">
                {t("reply")}
              </span>
            </Button>
          )}
          {resolution && state ? (
            <div className="flex items-center">
              <Button
                data-testid="resolve-conversation"
                variant="outline"
                size="sm"
                className={cn(threadActions && "rounded-r-none")}
                disabled={pending}
                onClick={() => void resolution.toggle(thread)}
              >
                {pending ? <Spinner /> : null}
                {resolved ? t("unresolveThread") : t("resolveThread")}
              </Button>
              {threadActions ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      data-testid="review-thread-actions"
                      variant="outline"
                      size="sm"
                      className="-ml-px rounded-l-none px-2"
                      aria-label={t("conversationActions")}
                      tooltip={t("conversationActions")}
                    >
                      <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => threadActions.copyPrompt(thread)}>
                      <PromptActionIcon />
                      {promptLabel(t("copyPromptShort"))}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/**
 * Annotation of a line: all its children, then compose it if it is open.
 * Rendered in light DOM and projected by the diff lib under the target line.
 *
 * The header names the line. Without it, the thread floats UNDER the line without saying anything
 * of what it is linked to - and in a unified view it is frankly ambiguous: a
 * modified line produces TWO lines with the same number (deleted then
 * added it), therefore two neighboring annotations. “added” / “deleted”
 * tiebreaker. A range (multi-line comment) is said from both ends.
 */
export function LineWidget({
  anchor,
  children,
}: {
  /** Target line + nature of change, for the header. */
  anchor: {
    line: number;
    /** First line of a range — absent for a single-line remark. */
    startLine?: number;
    kind: "added" | "removed" | "context";
  };
  children: React.ReactNode;
}) {
  const t = useTranslations("PullRequests");
  const label =
    anchor.startLine != null
      ? t("lineAnchorRange", { start: anchor.startLine, end: anchor.line })
      : anchor.kind === "added"
        ? t("lineAnchorAdded", { line: anchor.line })
        : anchor.kind === "removed"
          ? t("lineAnchorRemoved", { line: anchor.line })
          : t("lineAnchor", { line: anchor.line });

  return (
    <div className="flex flex-col gap-2 bg-muted/20 px-3 py-2.5">
      {/* The arrow ↳ says “this relates to the above”. */}
      <div className="flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
        <HugeiconsIcon icon={ArrowTurnDownIcon} className="size-3 shrink-0" />
        <span className="font-mono">{label}</span>
      </div>
      {children}
    </div>
  );
}

/**
 * Threads which are no longer anchored in the rendered diff (decision: folded at the bottom of the
 * file). Everyone keeps their original `diff_hunk`: without it, “and the null case? »
 * can be read without knowing which code it referred to.
 */
export function StaleThreads({
  threads,
  replies,
  resolution,
  reactions,
  readOnly,
  label,
}: {
  threads: PrReviewThread[];
  replies: ReviewReplies;
  resolution?: ThreadResolution;
  reactions?: CommentReactions;
  /** Propagated to maps: without a git account, these threads are read only. */
  readOnly?: boolean;
  /** Title of the fallback — the orphan case cannot be told like an out-of-date one. */
  label?: (count: number) => string;
}) {
  const t = useTranslations("PullRequests");
  const [open, setOpen] = useState(false);

  if (threads.length === 0) return null;

  return (
    <div className="border-t border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[0.6875rem] text-muted-foreground transition-colors hover:bg-muted/60"
      >
        {open ? (
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
        ) : (
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0" />
        )}
        {label ? label(threads.length) : t("staleConversations", { count: threads.length })}
      </button>
      {open ? (
        <div className="flex flex-col gap-3 px-3 pb-3">
          {threads.map((thread) => {
            const line = displayLineOf(thread.root);
            return (
              <div key={thread.id} className="flex flex-col gap-1.5">
                {/* The hunk as he was at the time of the comment — the context
                    that the current diff no longer shows. Without him, “what about the null case?” »
                    se lit sans savoir de quel code il parlait.

                    Rendered by the diff lib like the file just above, and
                    no longer in raw `<pre>`: an outdated thread speaks the same code
                    than the diff, it does not have to display in another language.
                    The same short context rule applies here and in Activity:
                    single-line comments retain a few preceding lines, while a
                    multi-line comment displays exactly its selected range. */}
                <PrHunk
                  path={thread.root.path}
                  line={line}
                  startLine={displayStartLineOf(thread.root)}
                  side={thread.root.start_side ?? thread.root.side}
                  outdated={thread.resolution?.outdated ?? thread.root.line == null}
                  resolved={thread.resolution?.resolved}
                  diffHunk={thread.root.diff_hunk}
                  className="rounded-md border border-border"
                />
                <ReviewThreadCard
                  thread={thread}
                  replies={replies}
                  resolution={resolution}
                  reactions={reactions}
                  readOnly={readOnly}
                />
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
