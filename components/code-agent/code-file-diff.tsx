"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { parsePatchFiles } from "@pierre/diffs";
import type { FileDiff as FileDiffInstance, PostRenderPhase } from "@pierre/diffs";
import { FileDiff } from "@pierre/diffs/react";
import { PrDiffRuntimePreparation, PrDiffWorkers, preparedDiffLanguages } from "@/components/pull-requests/pr-diff-workers";
import { useEffectiveColorScheme } from "@/components/pull-requests/use-effective-color-scheme";
import { DIFF_LINE_DIFF_TYPE, DIFF_THEMES, DIFF_UNSAFE_CSS } from "@/lib/diff-theme";
import { pullRequestDiffCacheKey } from "@/lib/pr-diff-cache";
import { useMobileLayout } from "@/lib/use-mobile-layout";

/**
 * One file's diff in a code conversation (MIN-1205): the patches git read of
 * the turns that changed it, drawn by @pierre/diffs as the pull request view
 * draws a file: the same worker pool and grammar, themes, word marking and
 * limits. Without its header (the popover's is the file card's) or its
 * unfolding, since no file is loaded around the patch.
 */
export function CodeFileDiff({ path, patches, omitted }: {
  /** The file's path: it picks the grammar the workers prepare. */
  path: string;
  patches: readonly string[];
  omitted?: "binary" | "too_large";
}) {
  const t = useTranslations("PullRequests");
  const scheme = useEffectiveColorScheme();
  const isMobile = useMobileLayout() === true;

  const files = useMemo(() => patches.flatMap((patch) => {
    const [parsed] = parsePatchFiles(patch, { cacheKeyPrefix: pullRequestDiffCacheKey(patch) });
    return parsed?.files[0] ? [parsed.files[0]] : [];
  }), [patches]);

  // Keeps the diff's Shadow DOM reusable across Strict Mode remounts, as PrHunk does.
  const onPostRender = useCallback((node: HTMLElement, _instance: FileDiffInstance, phase: PostRenderPhase) => {
    node.style.colorScheme = scheme;
    if (phase === "unmount") node.shadowRoot?.replaceChildren();
  }, [scheme]);

  const options = useMemo(() => ({
    theme: DIFF_THEMES,
    themeType: scheme,
    diffStyle: "unified" as const,
    overflow: isMobile ? ("wrap" as const) : ("scroll" as const),
    disableFileHeader: true,
    hunkSeparators: "simple" as const,
    lineDiffType: DIFF_LINE_DIFF_TYPE,
    tokenizeMaxLineLength: 1_000,
    maxLineDiffLength: 2_000,
    unsafeCSS: DIFF_UNSAFE_CSS,
    onPostRender,
  }), [scheme, isMobile, onPostRender]);
  const languages = useMemo(() => preparedDiffLanguages([path]), [path]);

  if (omitted && patches.length === 0) {
    return (
      <p className="px-3 py-2 text-xs text-muted-foreground">
        {t(omitted === "binary" ? "binaryFile" : "tooLargeFile")}
      </p>
    );
  }
  // A patch the renderer reads no hunk in (a mode change alone) shows as git wrote it.
  if (files.length === 0) {
    return <pre className="overflow-x-auto px-3 py-2 font-mono text-xs text-muted-foreground">{patches.join("\n")}</pre>;
  }
  return (
    <>
      <PrDiffRuntimePreparation languages={languages} />
      <PrDiffWorkers>
        {/* `.pr-diff-view` gives the renderer the pull request view's colors, from
            which it derives each added and removed line's background. */}
        <div className="pr-diff-view pr-diff-view-floating diff-selectable flex flex-col divide-y divide-border">
          {files.map((file) => <FileDiff key={file.cacheKey} fileDiff={file} options={options} />)}
        </div>
      </PrDiffWorkers>
    </>
  );
}
