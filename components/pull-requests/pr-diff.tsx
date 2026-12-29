"use client";

import { usePrCompact, usePrInPanel } from "@/components/pull-requests/pr-compact";
import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { ArrowDown01Icon, ArrowRight01Icon, TextWrapIcon as WrapText } from "@hugeicons/core-free-icons";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { GROUP_SURFACE } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { toast } from "sonner";
import { applyPatch } from "diff";
import { getLineAnnotationName, parsePatchFiles } from "@pierre/diffs";
import { FileDiff } from "@pierre/diffs/react";
import { PrDiffWorkers } from "@/components/pull-requests/pr-diff-workers";
import type {
  DiffLineAnnotation,
  FileDiff as FileDiffInstance,
  FileDiffContentsLoader,
  FileDiffMetadata,
  DiffLineEventBaseProps,
  PostRenderPhase,
  SelectedLineRange,
} from "@pierre/diffs";
import {
  fetchPrFileSourceApi,
  postPrReviewCommentApi,
  type ApiError,
  type PrEndpoint,
  type PullRequestFile,
  type PullRequestReviewComment,
} from "@/lib/agent-api";
import { noPatchKind } from "@/lib/diff-binary";
import {
  DIFF_LINE_DIFF_TYPE,
  DIFF_RANGE_ATTRIBUTE,
  DIFF_THEMES,
  DIFF_UNSAFE_CSS,
} from "@/lib/diff-theme";
import { useEffectiveColorScheme } from "@/components/pull-requests/use-effective-color-scheme";
import { PrImageDiff } from "@/components/pull-requests/pr-image-diff";
import { PrFileTreeButton } from "@/components/pull-requests/pr-file-tree";
import {
  DiffCounters,
  FilePathLabel,
} from "@/components/pull-requests/pr-file-marks";
import { DiffStatBar } from "@/components/pull-requests/diff-stat-bar";
import {
  fileAnchorId,
  fileStatusOf,
  FILE_STATUS_LABELS,
  type FileStatus,
} from "@/lib/pr-file-tree";
import { groupReviewThreads, type ReviewThreadState } from "@/lib/pr-review-threads";
import type { ReviewCommentReaction } from "@/lib/pr-review-reactions";
import type { RepoProviderId } from "@/lib/repo-providers";
import {
  estimatedDiffBodyHeight,
  LARGE_DIFF_TOKEN_LIMIT,
} from "@/lib/pr-diff-performance";
import {
  pullRequestDiffCacheKey,
  pullRequestHydratedDiffCacheKey,
} from "@/lib/pr-diff-cache";
import {
  anchorKey,
  commentAnchor,
  lineKind,
  sharedStartLine,
  threadAnchor,
  toGithubSide,
  type CommentAnchor,
  type DiffSide,
  type PrReviewThread,
} from "@/lib/pr-diff-anchors";
import {
  LineComposer,
  LineWidget,
  ReviewThreadCard,
  StaleThreads,
  useCommentReactions,
  useReviewReplies,
  useThreadResolution,
} from "@/components/pull-requests/pr-review-comments";
import { AppTooltip } from "@/components/ui/app-tooltip";

/**
 * Diff view of a PR (MIN-66, passed to `@pierre/diffs` in MIN-181): list of
 * collapsible files with +/− counters, unified ↔ side-by-side toggle, and
 * unfolding the hidden context between the hunks GitHub style. Consumed by the
 * detail panel of a PR (pr-detail) and the diff panel of a commit.
 *
 * GitHub returns one `patch` per file (a fragment of hunks): we reconstruct a
 * complete unified diff around, then we have it analyzed by the lib. The files
 * binaries/too big arrive without `patch` → fallback “see on GitHub”.
 *
 * What the lib supports, and which lived here before: coloring
 * (Shiki, out of rendering, so no more line ceiling), word-for-word marking
 * retouched lines, unfolding bars, virtualization,
 * multi-line selection. What remains to us: the file map, the anchor
 * review threads, and the two rules of the forge which decide where a
 * comment has the right to go.
 */

/** Number of lines that an arrow expands at once (like GitHub). */
const EXPANSION_LINE_COUNT = 20;
const DIFF_PRELOAD_MARGIN = "1400px 0px";

type ViewType = "unified" | "split";

/**
 * What an annotation carries to `renderAnnotation`: the anchor key
 * (which indexes drafts and composers) and threads to stack under the line.
 */
interface AnnotationMeta {
  key: string;
  line: number;
  threads: PrReviewThread[];
}

type ThreadAnnotation = DiffLineAnnotation<AnnotationMeta>;

/** Path that addresses the base version: the old name if the file has been renamed. */
function basePathOf(f: PullRequestFile): string {
  return f.previous_filename ?? f.filename;
}

/** Rebuilt a complete unified diff from GitHub's per-file patch. */
export function toUnifiedDiff(f: PullRequestFile): string {
  if (!f.patch) return "";
  const base = basePathOf(f);
  const oldPath = f.status === "added" ? "/dev/null" : `a/${base}`;
  const newPath = f.status === "removed" ? "/dev/null" : `b/${f.filename}`;
  return `diff --git a/${base} b/${f.filename}\n--- ${oldPath}\n+++ ${newPath}\n${f.patch.replace(/\n+$/, "")}`;
}

/**
 * What happened to the file, told in color — same shape as badges
 * PR status (`pr-state-badge`): tint at 10%, edge at 20%, never a solid color.
 * And same colors as there, so that green means the same thing of a
 * end to end of page: green added, red removed, purple renamed, blue
 * amended.
 */
const FILE_STATUS_STYLES: Record<FileStatus, string> = {
  added:
    "border-green-600/20 bg-green-600/10 text-green-700 dark:border-green-500/25 dark:bg-green-500/15 dark:text-green-400",
  removed: "border-destructive/20 bg-destructive/10 text-destructive dark:bg-destructive/15",
  renamed:
    "border-violet-600/20 bg-violet-600/10 text-violet-700 dark:border-violet-500/25 dark:bg-violet-500/15 dark:text-violet-400",
  modified:
    "border-blue-600/20 bg-blue-600/10 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400",
};

function FileStatusBadge({ status }: { status: FileStatus }) {
  const t = useTranslations("PullRequests");
  return (
    <Badge
      variant="secondary"
      className={cn("h-5 shrink-0 px-2 text-[0.625rem]", FILE_STATUS_STYLES[status])}
    >
      {t(FILE_STATUS_LABELS[status])}
    </Badge>
  );
}

/** Set an attribute only if it changes — the pass rotates with each render. */
function setLabel(node: Element, label: string) {
  if (node.getAttribute("aria-label") !== label) node.setAttribute("aria-label", label);
}

/** Range covered by a remark, in the vocabulary of the lib. */
interface CommentRange {
  side: DiffSide;
  start: number;
  end: number;
}

/**
 * Paints the lines that each multi-line note covers.
 *
 * Why in DOM, and not by `selectedLines`: this prop only holds ONE
 * range per file and serves the current gesture (mouse selection), then
 * that a file can carry several range remarks at the same time. The lib
 * offers nothing else — its “decorations” cannot be controlled from
 * the exterior. We therefore pose our own attribute, and its style lives with it
 * in `lib/diff-theme`.
 *
 * Reading the lines follows exactly the rule of the lib: `data-line` carries
 * the number ON THE SIDE of the line (the one that clicking on it would say), and
 * `data-alt-line` the one opposite. Side by side, each column only speaks
 * on his side. In unified, a CONTEXT line is the only one to represent the
 * two: this is the only place where we will read the other issue.
 */
function markCommentRanges(root: ShadowRoot, ranges: CommentRange[]) {
  for (const marked of root.querySelectorAll(`[${DIFF_RANGE_ATTRIBUTE}]`)) {
    marked.removeAttribute(DIFF_RANGE_ATTRIBUTE);
  }
  if (ranges.length === 0) return;

  for (const column of root.querySelectorAll("[data-code]")) {
    const unified = column.hasAttribute("data-unified");
    const columnSide: DiffSide = column.hasAttribute("data-deletions") ? "deletions" : "additions";
    for (const row of column.querySelectorAll("[data-line]")) {
      const type = row.getAttribute("data-line-type");
      const changed = type === "change-addition" || type === "change-deletion";
      const rowSide: DiffSide = changed
        ? type === "change-deletion"
          ? "deletions"
          : "additions"
        : columnSide;

      const covered = ranges.some((range) => {
        const raw =
          rowSide === range.side
            ? row.getAttribute("data-line")
            : unified && !changed
              ? row.getAttribute("data-alt-line")
              : null;
        if (raw == null) return false;
        const line = Number(raw);
        return line >= range.start && line <= range.end;
      });
      if (!covered) continue;

      row.setAttribute(DIFF_RANGE_ATTRIBUTE, "");
      // The line number shares the index of its line, and it alone carries the
      // vertical line which gives the beach its two ends.
      const index = row.getAttribute("data-line-index");
      if (index) {
        column
          .querySelector(`[data-column-number][data-line-index="${index}"]`)
          ?.setAttribute(DIFF_RANGE_ATTRIBUTE, "");
      }
    }
  }
}

/**
 * Puts in French (or English) the unfolding bars, of which the lib writes the
 * labeled in hard text (“12 unmodified lines”, “Expand all”) and whose arrows
 * have no title.
 *
 * Done in DOM rather than props because the lib doesn't offer hooks: all
 * it is rendered in the shadows, and the only declarative way
 * (`hunkSeparators: "custom"`) is already marked `@deprecated`. The pass is
 * idempotent and without regret: she only rewrites what she recognizes, therefore the
 * day when the lib changes its formulation, we will fall back on English rather than
 * on a misinterpretation.
 */
function localizeDiffChrome(
  root: ShadowRoot,
  t: ReturnType<typeof useTranslations<"PullRequests">>,
) {
  for (const node of root.querySelectorAll("[data-unmodified-lines]")) {
    const count = /^\s*(\d+)\b/.exec(node.textContent ?? "")?.[1];
    const label = count ? t("expandGap", { count: Number(count) }) : t("expandRest");
    if (node.textContent !== label) node.textContent = label;
  }
  for (const node of root.querySelectorAll("[data-expand-all-button]")) {
    if (node.textContent !== t("expandAll")) node.textContent = t("expandAll");
  }
  for (const node of root.querySelectorAll("[data-expand-button]")) {
    if (node.hasAttribute("data-expand-up")) setLabel(node, t("expandUp"));
    else if (node.hasAttribute("data-expand-down")) setLabel(node, t("expandDown"));
    else if (node.hasAttribute("data-expand-both")) setLabel(node, t("expandBoth"));
  }
}

/**
 * Remove the final line break. A file that carries one (the normal case)
 * would otherwise give a final ghost line at the end unfolding.
 */
function trimTrailingNewline(content: string): string {
  return content.endsWith("\n") ? content.slice(0, -1) : content;
}

function DeferredDiffBody({
  eager,
  estimatedHeight,
  children,
}: {
  eager: boolean;
  estimatedHeight: number;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(eager);
  const placeholderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mounted) return;
    const node = placeholderRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setMounted(true);
        observer.disconnect();
      },
      { rootMargin: DIFF_PRELOAD_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [mounted]);

  if (mounted) return children;
  return (
    <div
      ref={placeholderRef}
      data-testid="pr-diff-deferred-body"
      aria-hidden="true"
      style={{ height: estimatedHeight, contentVisibility: "auto" }}
    />
  );
}

/**
 * A PR file: collapsible header + diff. Component apart because everything
 * the state (composers open, drafts, anchors actually rendered) is PAR
 * file — impossible to fit in parent's `files.map`.
 */
const PrDiffFile = memo(function PrDiffFile({
  file,
  fileDiff,
  viewType,
  wrap,
  themeType,
  locale,
  endpoint,
  prUrl,
  provider,
  readOnly,
  reviewMode,
  reviewed,
  onReviewedChange,
  expandableContext,
  canResolve,
  collapsed,
  eager,
  onToggle,
  registerCard,
  reviewComments,
  reviewThreads,
  reviewReactions,
  onCommentPosted,
  onThreadResolved,
}: {
  file: PullRequestFile;
  /** Diff analyzed from the file, absent when there is no patch (binary, image, etc.). */
  fileDiff?: FileDiffMetadata;
  viewType: ViewType;
  /** Fold lines that are too long rather than scrolling horizontally. */
  wrap: boolean;
  /** Resolved minddy theme — it forces the `light-dark()` branch of the lib. */
  themeType: "light" | "dark";
  /** Active local — the size of the images is formatted with (KB/MB, separators). */
  locale: string;
  endpoint: PrEndpoint;
  prUrl?: string | null;
  provider?: RepoProviderId;
  /** Read only: neither “+” gutter nor “Reply”. */
  readOnly?: boolean;
  /** Optional progress marker shown while the viewer is reviewing the PR. */
  reviewMode?: boolean;
  reviewed?: boolean;
  onReviewedChange?: (reviewed: boolean) => void;
  /** Is the basic version rereadable by `endpoint`? Wrong for a difference
      local not pushed: proposing unfolding would then end in 404. */
  expandableContext: boolean;
  /** Resolve a thread, separately: it is a write on the repository (MIN-144). */
  canResolve?: boolean;
  collapsed: boolean;
  eager: boolean;
  onToggle: (path: string) => void;
  /** Give the card to the parent, who is the one who knows how to scroll to it. */
  registerCard: (path: string, node: HTMLElement | null) => void;
  /** Review comments for THIS file (already filtered by parent). */
  reviewComments: PullRequestReviewComment[];
  /** Status of the PR wires, ALL files combined: pairing is done by
      root id, not by path — no need to filter it upstream. */
  reviewThreads: ReviewThreadState[];
  /** RA reactions, all files combined: matched by id of
      comment, as children are by root id. */
  reviewReactions: ReviewCommentReaction[];
  onCommentPosted: () => unknown;
  onThreadResolved: () => unknown;
}) {
  const inPanel = usePrInPanel();
  const t = useTranslations("PullRequests");

  const setCardRef = useCallback(
    (node: HTMLDivElement | null) => registerCard(file.filename, node),
    [registerCard, file.filename],
  );

  // Drafts indexed by anchor key: a failed submission KEEPS its text, and
  // opening a second composer does not destroy the first. They are only emptied
  // success or explicit cancellation.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [openAnchors, setOpenAnchors] = useState<Record<string, CommentAnchor>>({});
  const [postingKey, setPostingKey] = useState<string | null>(null);

  /**
   * Anchors whose lib actually rendered the line. Reported AFTER each rendering
   * (`onPostRender`), and not deducted from hunks: this is the only measurement that follows
   * unfolding, the state of which lives in the lib. A thread that is not there folds
   * in the “outdated”, and returns to its place as soon as the surrounding context is
   * unfolded — the property that was previously guaranteed by hand.
   */
  const [placedKeys, setPlacedKeys] = useState<ReadonlySet<string>>(EMPTY_KEYS);
  const instanceRef = useRef<FileDiffInstance<AnnotationMeta> | null>(null);

  const replies = useReviewReplies(endpoint, onCommentPosted);
  const resolution = useThreadResolution(endpoint, onThreadResolved);
  const reactions = useCommentReactions(endpoint, onCommentPosted, reviewReactions, !readOnly);

  const threads = useMemo(
    () => groupReviewThreads(reviewComments, reviewThreads),
    [reviewComments, reviewThreads],
  );

  /**
   * An annotation per targeted line: the wires of this line, plus an entry
   * empty for an open composer where there are no wires yet. The lib place
   * each under its line, or not at all if the line is not rendered.
   */
  const lineAnnotations = useMemo(() => {
    const byKey = new Map<string, ThreadAnnotation>();
    const ensure = (side: ThreadAnnotation["side"], line: number): ThreadAnnotation => {
      const key = anchorKey({ side, line });
      const existing = byKey.get(key);
      if (existing) return existing;
      const created: ThreadAnnotation = {
        side,
        lineNumber: line,
        metadata: { key, line, threads: [] },
      };
      byKey.set(key, created);
      return created;
    };
    for (const thread of threads) {
      const anchor = threadAnchor(thread);
      if (!anchor) continue;
      ensure(anchor.side, anchor.line).metadata.threads.push(thread);
    }
    for (const anchor of Object.values(openAnchors)) ensure(anchor.side, anchor.line);
    return [...byKey.values()];
  }, [threads, openAnchors]);

  /**
   * The areas to paint: one per multi-line remark. Without them, a
   * comment placed on ten lines reads like a comment on the last
   * — the title says so, but you have to read it to see it.
   */
  const commentRanges = useMemo(() => {
    const ranges: CommentRange[] = [];
    for (const thread of threads) {
      const anchor = threadAnchor(thread);
      const start = thread.root.start_line;
      // `line` is the LAST line of the range: a “range” that does not
      // would not rise above is not one of them.
      if (!anchor || start == null || start >= anchor.line) continue;
      ranges.push({ side: anchor.side, start, end: anchor.line });
    }
    return ranges;
  }, [threads]);

  /** Wires that don't anchor anywhere in the rendered diff — folded at the bottom. */
  const staleThreads = useMemo(() => {
    return threads.filter((thread) => {
      const anchor = threadAnchor(thread);
      return !anchor || !placedKeys.has(anchorKey(anchor));
    });
  }, [threads, placedKeys]);

  const closeComposer = useCallback((key: string) => {
    setOpenAnchors(({ [key]: _closed, ...rest }) => rest);
    setDrafts(({ [key]: _cleared, ...rest }) => rest);
    // The range remains highlighted as long as the composer is open; she turns off
    // with it, like on GitHub.
    instanceRef.current?.setSelectedLines(null);
  }, []);

  const submitComment = useCallback(
    async (key: string) => {
      const anchor = openAnchors[key];
      const body = (drafts[key] ?? "").trim();
      if (!anchor || !body || postingKey) return;
      setPostingKey(key);
      try {
        await postPrReviewCommentApi(endpoint, {
          body,
          // A review comment addresses the CURRENT path of the file, even
          // renamed (unlike unfold, which reads the base version).
          path: file.filename,
          line: anchor.line,
          side: toGithubSide(anchor.side),
          ...(anchor.startLine != null
            ? {
                startLine: anchor.startLine,
                startSide: toGithubSide(anchor.startSide ?? anchor.side),
              }
            : {}),
        });
        // Closed (and draft emptied) on SUCCESS only: on failure compose it
        // remains open with the text.
        closeComposer(key);
        await onCommentPosted();
      } catch (err) {
        const apiErr = err as ApiError;
        toast.error(apiErr.code === "lineNotInDiff" ? t("lineNotInDiffError") : apiErr.message);
      } finally {
        setPostingKey(null);
      }
    },
    [openAnchors, drafts, postingKey, endpoint, file.filename, closeComposer, onCommentPosted, t],
  );

  /**
   * Load both versions of the file so that the lib can unfold the
   * hidden context. Called at the FIRST unfolding of this file: open a PR
   * of thirty files without unfolding anything does not trigger any calls.
   *
   * The server only serves the BASE version — that's all the unfolding has.
   * need left side, and the head version is deduced exactly in him
   * applying the patch. A second route (and a second round trip) for a
   * text we could reconstruct was not justified.
   */
  const loadDiffFiles = useCallback<FileDiffContentsLoader>(
    async (meta) => {
      try {
        const { content } = await fetchPrFileSourceApi(endpoint, basePathOf(file));
        const oldContents = trimTrailingNewline(content);
        const patched = applyPatch(oldContents, toUnifiedDiff(file));
        if (patched === false) {
          // The base moved beneath us (head pushed back between sight opening
          // and the click): without both versions, the lib cannot unfold anything.
          throw new Error("Patch does not apply to the base revision");
        }
        const newContents = trimTrailingNewline(patched);
        // @pierre/diffs mutates partial metadata during hydration and otherwise
        // derives its full-file key from the partial patch alone. Tie that key
        // to both loaded sides so a refreshed base cannot reuse stale arrays.
        meta.cacheKey = pullRequestHydratedDiffCacheKey(
          basePathOf(file),
          oldContents,
          meta.name,
          newContents,
        );
        return {
          oldFile: { name: basePathOf(file), contents: oldContents },
          newFile: { name: meta.name, contents: newContents },
        };
      } catch (err) {
        // The lib swallows the failure (it logs it and leaves the diff in place):
        // without this word, clicking on the unfold bar would simply
        // nothing, and nothing would say why. The bar remains re-clickable.
        toast.error(t("expandFailed"));
        throw err;
      }
    },
    [endpoint, file, t],
  );

  /**
   * An added file has no base version, a deleted file has no
   * head version — and in both cases the patch IS already the entire file:
   * there is nothing to unfold. Without a loader, the lib does not offer the affordance,
   * rather than proposing an unfolding which would end in 404.
   */
  const expandable =
    expandableContext && file.status !== "added" && file.status !== "removed";

  /**
   * Opens the composer on the gutter selection. `range` wears the beach
   * complete sliding: it is this which offers the multi-line comment,
   * that the server already knew how to send.
   */
  const onGutterUtilityClick = useCallback(
    (range: SelectedLineRange) => {
      const hunks = fileDiff?.hunks ?? [];
      const anchor = commentAnchor(hunks, range, {
        // GitLab anchors a note on ONE line (`old_line`/`new_line`): him
        // sending a range would silently reduce it to its last point.
        multiLine: provider !== "gitlab",
      });
      if (!anchor) {
        instanceRef.current?.setSelectedLines(null);
        return;
      }
      const key = anchorKey(anchor);
      setOpenAnchors((prev) => (prev[key] ? prev : { ...prev, [key]: anchor }));
    },
    [fileDiff, provider],
  );

  /**
   * Name the “+” of the gutter when hovering over the line.
   *
   * Not in the translation pass above: this button does not exist yet
   * at the time of rendering. The lib makes it DETACHED and only hooks it to a
   * line only when hovering — that is, just before this call. Without title, it
   * only has one icon, so no accessible name.
   */
  const onLineEnter = useCallback(
    ({ numberElement }: DiffLineEventBaseProps) => {
      const button = numberElement.querySelector("[data-utility-button]");
      if (button) setLabel(button, t("addLineComment"));
    },
    [t],
  );

  const renderAnnotation = useCallback(
    (annotation: ThreadAnnotation): ReactNode => {
      const { key, line, threads: list } = annotation.metadata;
      // Not yet placed: these threads are returned to the obsolete fold, and
      // mounting them here in addition would duplicate them (two cards, two states of
      // unfolded, for the same thread). The first rendering necessarily goes through this — the
      // reading has not yet taken place — then `onPostRender` puts everything back in place,
      // before painting.
      if (!placedKeys.has(key)) return null;
      const anchor = openAnchors[key];
      return (
        <LineWidget
          anchor={{
            line,
            // The range of a multi-line remark: the one we are currently making
            // to write, if not that of the threads already there. The sons only give it
            // if they all agree on it — two different ranges under the
            // same number cannot be summed up in a single title, and we fall back
            // then on the anchor line, which is always true.
            startLine: anchor ? anchor.startLine : (sharedStartLine(list) ?? undefined),
            kind: lineKind(fileDiff?.hunks ?? [], annotation.side, line) ?? "context",
          }}
        >
          {list.map((thread) => (
            <ReviewThreadCard
              key={thread.id}
              thread={thread}
              replies={replies}
              resolution={canResolve ? resolution : undefined}
              reactions={reactions}
              readOnly={readOnly}
            />
          ))}
          {anchor ? (
            <LineComposer
              value={drafts[key] ?? ""}
              onChange={(transform) =>
                setDrafts((prev) => ({
                  ...prev,
                  [key]: transform(prev[key] ?? ""),
                }))
              }
              onSubmit={() => void submitComment(key)}
              onCancel={() => closeComposer(key)}
              submitting={postingKey === key}
            />
          ) : null}
        </LineWidget>
      );
    },
    [
      fileDiff,
      placedKeys,
      openAnchors,
      drafts,
      postingKey,
      replies,
      resolution,
      reactions,
      readOnly,
      canResolve,
      submitComment,
      closeComposer,
    ],
  );

  /**
   * After each renderer pass, keep the instance, localize expansion controls,
   * enforce the painted color scheme, and record which annotations found a line.
   */
  const onPostRender = useCallback(
    (node: HTMLElement, instance: FileDiffInstance<AnnotationMeta>, phase: PostRenderPhase) => {
      node.style.colorScheme = themeType;
      if (phase === "unmount") {
        instanceRef.current = null;
        // The library leaves an empty `<pre>` in the Shadow DOM on unmount.
        // Strict Mode can reuse the same host, and hydration would mistake that
        // stale node for completed output. Clear children while preserving the
        // adopted style sheets so the next pass paints normally.
        node.shadowRoot?.replaceChildren();
        return;
      }
      instanceRef.current = instance;
      const root = node.shadowRoot;
      if (!root) return;
      localizeDiffChrome(root, t);
      markCommentRanges(root, commentRanges);
      const placed = new Set<string>();
      for (const annotation of lineAnnotations) {
        const slot = getLineAnnotationName(annotation);
        if (root.querySelector(`slot[name="${slot}"]`)) placed.add(annotation.metadata.key);
      }
      setPlacedKeys((prev) => (sameKeys(prev, placed) ? prev : placed));
    },
    [lineAnnotations, commentRanges, t, themeType],
  );

  const options = useMemo(
    () => ({
      theme: DIFF_THEMES,
      themeType,
      diffStyle: viewType,
      // The regime decided above, side by side as well as unified: the lib
      // synchronizes the scrolling of its two panes.
      overflow: wrap ? ("wrap" as const) : ("scroll" as const),
      disableFileHeader: true,
      // The card already has the name of the file and its counters: the separator
      // only has to say what it hides, and offer to unfold it.
      hunkSeparators: "line-info" as const,
      expansionLineCount: EXPANSION_LINE_COUNT,
      // Duplicate assumed with the worker pool, which wins when it colors:
      // it's the main thread's fold, and it should render the same thing.
      lineDiffType: DIFF_LINE_DIFF_TYPE,
      tokenizeMaxLineLength: 1_000,
      tokenizeMaxLength: LARGE_DIFF_TOKEN_LIMIT,
      maxLineDiffLength: 2_000,
      unsafeCSS: DIFF_UNSAFE_CSS,
      loadDiffFiles: expandable ? loadDiffFiles : undefined,
      enableGutterUtility: !readOnly,
      onGutterUtilityClick: readOnly ? undefined : onGutterUtilityClick,
      onLineEnter: readOnly ? undefined : onLineEnter,
      onPostRender,
    }),
    [
      themeType,
      viewType,
      wrap,
      expandable,
      loadDiffFiles,
      readOnly,
      onGutterUtilityClick,
      onLineEnter,
      onPostRender,
    ],
  );

  // A file without a patch: an image we can show, a binary we cannot,
  // file without content change (pure renaming), or text file that the
  // forge deemed it too bulky — four situations that the single message
  // from before was confusing.
  const missing = fileDiff ? null : noPatchKind(file);

  return (
    // `overflow-clip` and not `overflow-hidden`: both cut corners
    // rounded, but `hidden` makes the map a SCROLL CONTAINER, this
    // which neutralizes the `sticky` of the header (it would stick to the edge of the card,
    // i.e. nowhere). `clip` does not scroll, so the header sticks to the
    // real container, that of the host.
    <div
      ref={setCardRef}
      id={fileAnchorId(file.filename)}
      {...GROUP_SURFACE}
      className="overflow-clip rounded-xl bg-control"
    >
      <div
        className={cn(
          // Sticking to the top edge, everywhere: `top-0` and nothing else. The three
          // hosts have a container that starts under a header (the banner
          // the PR, that of the two sheets), so the file header comes there
          // pose against it — and a shift, however small, would read like a
          // element that floats.
          //
          // Sticky IN ITS CARD: the `sticky` is bounded by its block
          // container, so the header of the next file chases the previous one by
          // arriving. This is the intended behavior, and it's free — especially
          // don't make a single floating header on top of the list.
          "sticky top-0 z-10 flex w-full items-stretch bg-card",
          // The diff has the SAME background as the card (`--minddy-diff-bg`):
          // without this trait, the pasted header would float in the middle of the code without
          // let's see where it starts.
          collapsed ? null : "border-b border-border",
        )}
      >
        <button
          type="button"
          onClick={() => onToggle(file.filename)}
          className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
        >
          {collapsed ? (
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" />
          ) : (
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" />
          )}
          <FilePathLabel path={file.filename} previousPath={file.previous_filename} />
          <FileStatusBadge status={fileStatusOf(file)} />
          <DiffCounters additions={file.additions} deletions={file.deletions} />
          <DiffStatBar additions={file.additions} deletions={file.deletions} />
        </button>
        {reviewMode && !readOnly && onReviewedChange ? (
          <label className="flex shrink-0 items-center gap-2 border-l border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground">
            <Checkbox
              checked={reviewed}
              onCheckedChange={(value) => onReviewedChange(value === true)}
              aria-label={t("fileReviewed")}
            />
            <span className={cn("hidden", !inPanel && "sm:inline")}>{t("fileReviewed")}</span>
          </label>
        ) : null}
      </div>
      {collapsed ? null : (
        <DeferredDiffBody eager={eager} estimatedHeight={estimatedDiffBodyHeight(file)}>
          {fileDiff ? (
            <FileDiff<AnnotationMeta>
              key={fileDiff.cacheKey}
              fileDiff={fileDiff}
              options={options}
              lineAnnotations={lineAnnotations}
              renderAnnotation={renderAnnotation}
            />
          ) : missing === "image" ? (
            <PrImageDiff file={file} endpoint={endpoint} locale={locale} />
          ) : (
            <div className="px-3 py-2 text-[0.6875rem] text-muted-foreground">
              {missing === "binary"
                ? t("binaryFile")
                : missing === "unchanged"
                  ? t("noContentChange")
                  : t("tooLargeFile")}{" "}
              {/* Nothing to go elsewhere when there is nothing to see. */}
              {prUrl && missing !== "unchanged" ? (
                <a
                  href={prUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  {t(provider === "gitlab" ? "viewOnGitlab" : "viewOnGithub")}
                </a>
              ) : null}
            </div>
          )}
          {/* Outside `fileDiff ?`: a binary or oversized file has no
              diff, so NONE of his sons anchor — they all live here
              rather than disappearing with the diff that we don't know how to render. */}
          <StaleThreads
            threads={staleThreads}
            replies={replies}
            resolution={canResolve ? resolution : undefined}
            reactions={reactions}
            readOnly={readOnly}
          />
        </DeferredDiffBody>
      )}
    </div>
  );
});

/** Stable references: `?? []` / `?? () => {}` online would break the memos. */
const NO_COMMENTS: PullRequestReviewComment[] = [];
const NO_THREADS: ReviewThreadState[] = [];
const NO_REACTIONS: ReviewCommentReaction[] = [];
const EMPTY_KEYS: ReadonlySet<string> = new Set<string>();
const noop = () => {};

function sameKeys(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const key of a) if (!b.has(key)) return false;
  return true;
}

export function PrDiff({
  files,
  endpoint,
  prUrl,
  provider,
  readOnly = false,
  reviewMode = false,
  reviewedFiles,
  onFileReviewedChange,
  reviewControls,
  toolbarActions,
  showFileTreeTotals = true,
  expandableContext = true,
  canResolve = !readOnly,
  reviewComments = NO_COMMENTS,
  reviewThreads = NO_THREADS,
  reviewReactions = NO_REACTIONS,
  onCommentPosted = noop,
  onThreadResolved = onCommentPosted,
  flaggedPaths,
  openPath = null,
  onPathOpened,
  className,
}: {
  files: PullRequestFile[];
  /** Run carrying the diff — is used to load the base version of a file when unfolding. */
  endpoint: PrEndpoint;
  prUrl?: string | null;
  /** Repository provider (“See on…” link vocabulary) — GitHub default. */
  provider?: RepoProviderId;
  /** Read only: no review comments (diff view without PR — the
      agent conversation; the review lives on the Pull requests page). */
  readOnly?: boolean;
  /** Show optional per-file review progress controls. */
  reviewMode?: boolean;
  reviewedFiles?: ReadonlySet<string>;
  onFileReviewedChange?: (path: string, reviewed: boolean) => void;
  /** Review actions above the diff display controls, aligned to the right. */
  reviewControls?: ReactNode;
  /** Additional navigation actions, such as the PR commits popover. */
  toolbarActions?: ReactNode;
  /** Hide repeated aggregate counts when the PR header already shows them. */
  showFileTreeTotals?: boolean;
  /** Allow lazy loading of context out of hunk. */
  expandableContext?: boolean;
  /** Solve a thread, governed APART (MIN-144): comment request `read` on
      the repository, resolve request `write`. Default `!readOnly` — callers who
      do not know the distinction (agent-diff-sheet) do not change. */
  canResolve?: boolean;
  /** PR review comments, all files combined. */
  reviewComments?: PullRequestReviewComment[];
  /** Thread resolution status (MIN-139). Empty = UNKNOWN state: the wires are
      read and respond to each other, but none appears to be resolved or is resolved. */
  reviewThreads?: ReviewThreadState[];
  /** Comment emoji reactions (MIN-139). Blank = none to display. */
  reviewReactions?: ReviewCommentReaction[];
  /** Refreshes comments after successful submission. */
  onCommentPosted?: () => unknown;
  /** Refreshes merge readiness after resolving without replacing the diff. */
  onThreadResolved?: () => unknown;
  /** Files with a security finding left to check, marked in the file tree. */
  flaggedPaths?: ReadonlySet<string>;
  /** A file to scroll to, asked from outside the diff; `onPathOpened` clears it. */
  openPath?: string | null;
  onPathOpened?: () => void;
  className?: string;
}) {
  const t = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const resolvedTheme = useEffectiveColorScheme();
  const compact = usePrCompact();
  const [viewType, setViewType] = useState<ViewType>("unified");
  /**
   * Folding long lines: `null` as long as no one has decided, and that's
   * then the WIDTH decides.
   *
   * Offshore, scrolling, like the forges: folding a long line breaks
   * number alignment and distorts indented code. On a phone, this
   * reasoning is reversed — the box is a few dozen characters long, so
   * scrolling horizontally never shows an entire line again, and you have to
   * scan line by line to read a hunk. Better folded code than
   * code hors champ.
   *
   * A FAULT, not a constraint: as soon as you touch the seesaw, the choice holds,
   * and it survives a screen rotation.
   */
  const [wrapChoice, setWrapChoice] = useState<boolean | null>(null);
  const wrap = wrapChoice ?? compact;
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  /** Mounted maps, by path — what the tree targets when you click on a line. */
  const cards = useRef(new Map<string, HTMLElement>());
  const registerCard = useCallback((path: string, node: HTMLElement | null) => {
    if (node) cards.current.set(path, node);
    else cards.current.delete(path);
  }, []);

  /**
   * Take to the file: unfold it if it was folded, THEN scroll. The order
   * is not cosmetic — scrolling to a still folded map would aim for a
   * box of 40 px, and the unfolding that follows would push the diff elsewhere.
   *
   * `flushSync` rather than a `requestAnimationFrame`: it guarantees that the
   * unfolding is IN THE DOM before we measure, where the next image is
   * than a bet on React's scheduling.
   */
  const jumpToFile = useCallback((path: string) => {
    flushSync(() => {
      setCollapsed((prev) => {
        if (!prev.has(path)) return prev;
        const next = new Set(prev);
        next.delete(path);
        return next;
      });
    });
    const card = cards.current.get(path);
    card?.scrollIntoView({ block: "start" });
    // The focus FOLLOWS the jump, on the header of the targeted file (the first button of
    // the map). Without that it would remain on the counter, at the top of the view, so
    // that the eye is twenty files lower — and Radix, by returning it to the
    // trigger when closing the panel, would bring scrolling back with it.
    // `preventScroll`: the framing has just been done, the focus does not have to be done again.
    card?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, []);

  // A frame later: `jumpToFile` flushes a render, which an effect may not do.
  useEffect(() => {
    if (!openPath) return;
    const frame = requestAnimationFrame(() => {
      jumpToFile(openPath);
      onPathOpened?.();
    });
    return () => cancelAnimationFrame(frame);
  }, [openPath, onPathOpened, jumpToFile]);

  const commentsByPath = useMemo(() => {
    const map = new Map<string, PullRequestReviewComment[]>();
    for (const c of reviewComments) {
      const list = map.get(c.path);
      if (list) list.push(c);
      else map.set(c.path, [c]);
    }
    return map;
  }, [reviewComments]);

  // Comments whose file is not in the PR (exceeding 100
  // API files, file removed since): without this fallback they would disappear
  // without leaving a trace.
  const orphanThreads = useMemo(() => {
    const known = new Set(files.map((f) => f.filename));
    return groupReviewThreads(
      reviewComments.filter((c) => !known.has(c.path)),
      reviewThreads,
    );
  }, [reviewComments, reviewThreads, files]);

  /**
   * The complete unified PR diff, in one chain. Memorized APART, and it is
   * him — not the table `files` — which controls the analysis: a refresh
   * which renders exactly the same patches renders the same string, therefore the same
   * objects of diff. But the lib HYDRATES these objects (the unfolded context is there
   * merged): recreating them at each `refetch` would erase under the fingers what
   * the user has just unfolded.
   */
  // Keep exactly one separator between files and no empty raw line at the end;
  // @pierre/diffs treats an unprefixed blank line as an invalid diff record.
  const diffText = useMemo(() => files.map(toUnifiedDiff).filter(Boolean).join("\n"), [files]);

  /**
   * Parse once, then index by path. The library names each file from the `b/`
   * side of the generated `diff --git`, so it matches `file.filename` for
   * added, deleted, renamed, and modified files alike.
   *
   * The explicit content key is essential. Without one, FileDiff falls back
   * to the file name, and a worker result from the previous PR head can be
   * combined with fresh hunks for the same path. That stale line/hunk pairing
   * is what triggers DiffHunksRenderer's null-line exception.
   */
  const parsedByPath = useMemo(() => {
    const map = new Map<string, FileDiffMetadata>();
    if (!diffText) return map;
    for (const patch of parsePatchFiles(diffText, { cacheKeyPrefix: pullRequestDiffCacheKey(diffText) })) {
      for (const parsed of patch.files) map.set(parsed.name, parsed);
    }
    return map;
  }, [diffText]);

  const orphanReplies = useReviewReplies(endpoint, onCommentPosted);
  const orphanResolution = useThreadResolution(endpoint, onThreadResolved);
  const orphanReactions = useCommentReactions(
    endpoint,
    onCommentPosted,
    reviewReactions,
    !readOnly,
  );

  if (files.length === 0) {
    // `className` carries the spacing that the host expects around the diff: the
    // losing here would stick the message to the edge.
    return <p className={cn("text-sm text-muted-foreground", className)}>{t("noDiff")}</p>;
  }

  const totalAdd = files.reduce((s, f) => s + f.additions, 0);
  const totalDel = files.reduce((s, f) => s + f.deletions, 0);

  const toggle = useCallback((path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    }), []);

  return (
    <PrDiffWorkers>
      <div
        data-testid="pr-diff-view"
        data-color-scheme={resolvedTheme}
        className={cn("pr-diff-view diff-selectable flex flex-col gap-2", className)}
      >
        {/* MIN-548: no container behind the toolbar — the controls read
            directly in the page, like any other toolbar. */}
        <div data-testid="pr-diff-toolbar" className="flex flex-col gap-2">
          {reviewControls ? <div className="flex justify-end">{reviewControls}</div> : null}
          <div className="flex min-h-10 flex-wrap items-center gap-x-1 gap-y-2">
            <div className="flex items-center gap-3">
              <PrFileTreeButton
                files={files}
                totalAdditions={totalAdd}
                totalDeletions={totalDel}
                showTotals={showFileTreeTotals}
                flagged={flaggedPaths}
                onSelect={jumpToFile}
              />
              {toolbarActions}
            </div>
            <div data-testid="pr-diff-display-controls" className="ml-auto flex shrink-0 items-center gap-2">
              <AppTooltip label={tCommon("codeWrap")}>
                <button
                  type="button"
                  onClick={() => setWrapChoice(!wrap)}
                  aria-pressed={wrap}
                  aria-label={tCommon("codeWrap")}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md border transition-colors",
                    wrap
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  <AppIcon icon={WrapText} className="size-3.5" />
                </button>
              </AppTooltip>
              <SegmentedControl
                className="w-40"
                value={viewType}
                onChange={setViewType}
                options={[
                  { value: "unified", label: t("unified") },
                  { value: "split", label: t("split") },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {files.map((f, index) => (
            <PrDiffFile
              key={f.filename}
              file={f}
              fileDiff={f.patch ? parsedByPath.get(f.filename) : undefined}
              viewType={viewType}
              wrap={wrap}
              themeType={resolvedTheme}
              locale={locale}
              endpoint={endpoint}
              prUrl={prUrl}
              provider={provider}
              readOnly={readOnly}
              reviewMode={reviewMode}
              reviewed={reviewedFiles?.has(f.filename) ?? false}
              onReviewedChange={(reviewed) => onFileReviewedChange?.(f.filename, reviewed)}
              expandableContext={expandableContext}
              canResolve={canResolve}
              collapsed={collapsed.has(f.filename)}
              eager={index === 0}
              onToggle={toggle}
              registerCard={registerCard}
              reviewComments={commentsByPath.get(f.filename) ?? NO_COMMENTS}
              reviewThreads={reviewThreads}
              reviewReactions={reviewReactions}
              onCommentPosted={onCommentPosted}
              onThreadResolved={onThreadResolved}
            />
          ))}
          {orphanThreads.length > 0 ? (
            <div {...GROUP_SURFACE} className="overflow-hidden rounded-xl bg-control">
              <StaleThreads
                threads={orphanThreads}
                replies={orphanReplies}
                resolution={canResolve ? orphanResolution : undefined}
                reactions={orphanReactions}
                readOnly={readOnly}
                label={(count) => t("orphanConversations", { count })}
              />
            </div>
          ) : null}
        </div>
      </div>
    </PrDiffWorkers>
  );
}
