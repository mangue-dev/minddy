"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { GROUP_SURFACE } from "@/components/ui/card";
import { Download01Icon, Undo02Icon, Video01Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import type { NodeViewRenderer } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { useTranslations } from "next-intl";
import { cx } from "@/components/pages/blocks/cx";
import { NODE_LINK_CLASS, isPlainNavigationClick } from "@/components/editor-node-link";
import { fileDownloadHref } from "@/lib/page-files";
import { usePageUploadsContext } from "@/components/pages/page-uploads";

/**
 * The view of a video block (MIN-1209): the browser's own player, which never
 * starts by itself and only fetches the video's first bytes until it is played.
 * Same states as the image view: playing, sending (the local copy shows
 * while its bytes leave), failed with a retry, and abandoned.
 *
 * A browser that cannot decode the file (a QuickTime codec Chromium lacks, a
 * format the server did not recognize) gets the file instead: its name and
 * Download, rather than a black box that never plays.
 */
export function VideoView({ node }: NodeViewProps) {
  const t = useTranslations("Pages");
  const uploads = usePageUploadsContext();
  const src = (node.attrs.src as string | null) ?? null;
  const uploadId = (node.attrs.uploadId as string | null) ?? null;
  const upload = uploadId ? uploads?.get(uploadId) : undefined;
  const name = (node.attrs.name as string | null) || upload?.file.name || t("blockVideo");
  const [unplayable, setUnplayable] = useState<string | null>(null);

  const displayed = src ?? upload?.previewUrl ?? null;
  const failed = upload?.status === "failed";
  const abandoned = !src && !upload;
  const href = src ? fileDownloadHref(src) : null;

  if (displayed && unplayable !== displayed) {
    return (
      <NodeViewWrapper as="div" className="my-2" contentEditable={false}>
        <div className="relative max-w-full">
          <video
            key={displayed}
            src={displayed}
            controls
            playsInline
            preload="metadata"
            aria-label={name}
            // The block moves by its handle, like an image: dragging the
            // player itself would carry its address into the document.
            draggable={false}
            data-video-player
            onError={() => setUnplayable(displayed)}
            className={cx(
              "block max-h-[70vh] w-full rounded-md",
              !src && "opacity-60"
            )}
          />
          {upload?.status === "uploading" && (
            <div className="absolute inset-x-0 bottom-0 h-1 overflow-hidden rounded-b-md bg-muted">
              <div
                className="h-full bg-primary transition-[width]"
                style={{ width: `${Math.round((upload.progress || 0) * 100)}%` }}
              />
            </div>
          )}
        </div>
      </NodeViewWrapper>
    );
  }

  const status = failed
    ? t("uploadFailed", { name })
    : abandoned
      ? t("videoMissing")
      : upload
        ? t("uploadInProgress", { name })
        : t("videoUnplayable");

  return (
    <NodeViewWrapper
      as="div"
      {...GROUP_SURFACE}
      className="my-1 flex items-center gap-3 rounded-lg bg-control px-3 py-2"
      contentEditable={false}
    >
      <HugeiconsIcon icon={Video01Icon} className={cx("size-4 shrink-0", !src && "opacity-60")} />
      <span className="min-w-0 flex-1">
        <span className={cx("block truncate text-base", src ? "text-foreground" : "text-muted-foreground")}>
          {name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{status}</span>
      </span>
      {failed && uploadId && (
        <button
          type="button"
          className="flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={() => uploads?.retry(uploadId)}
        >
          <HugeiconsIcon icon={Undo02Icon} className="size-3" />
          {t("uploadRetry")}
        </button>
      )}
      {href && (
        <a
          href={href}
          download={name}
          draggable={false}
          className={cx(
            NODE_LINK_CLASS,
            "flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground"
          )}
          // Same relay as the file block: the editor cuts an anchor's default
          // click (components/editor-node-link.ts).
          onClick={(event) => {
            if (!isPlainNavigationClick(event)) return;
            event.preventDefault();
            window.location.href = event.currentTarget.href;
          }}
        >
          <HugeiconsIcon icon={Download01Icon} className="size-3" />
          {t("fileDownload")}
        </a>
      )}
    </NodeViewWrapper>
  );
}

/** Injected by the surface, like the image and file views: the register stays
    importable outside the browser. */
export function videoNodeView(): NodeViewRenderer {
  return ReactNodeViewRenderer(VideoView, {
    stopEvent: stopPlayerEvent,
  }) as unknown as NodeViewRenderer;
}

/**
 * The player's controls take their own presses and keys: handed to
 * ProseMirror, a press on play or on the timeline selected the block instead,
 * and Space scrolled nothing but the selection. A drag still goes to
 * ProseMirror, which moves the block.
 */
function stopPlayerEvent({ event }: { event: Event }): boolean {
  const target = event.target as Element | null;
  if (!target || typeof target.closest !== "function") return false;
  if (event.type.startsWith("drag") || event.type === "drop") return false;
  return target.closest("[data-video-player]") !== null;
}
