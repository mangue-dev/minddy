"use client";

import { useEditorEditable } from "@/components/editor/use-editor-editable";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMountedWhileClosing } from "@/components/ui/overlay-freeze";
import { GROUP_SURFACE } from "@/components/ui/card";
import { Download01Icon, Undo02Icon } from "@hugeicons/core-free-icons";
import type { NodeViewRenderer } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { useMemo, useState } from "react";
import { FileViewer } from "@/components/file-viewer";
import { attachmentPreviewKind } from "@/lib/attachment-preview";
import { useLocale, useTranslations } from "next-intl";
import { cx } from "@/components/pages/blocks/cx";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import {
  NODE_LINK_CLASS,
  isPlainNavigationClick,
} from "@/components/editor-node-link";
import { fileDownloadHref, filePreviewHref, formatFileSize } from "@/lib/page-files";
import { usePageUploadsContext } from "@/components/pages/page-uploads";
import { RenameResourceDialog } from "@/components/resources";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";

/**
 * The view of a file block (MIN-280): a line, with the name, the weight and the
 * download. Same four states as the image view, for the same reason
 * — an unsuccessful upload must be seen and tried again, not leave a
 * silent block in the document.
 *
 * The download is a real anchor: the ⌘-click, the middle click and
 * "save as" from the context menu come with it, and no `onClick` * knows how to redo them. `editor-node-link` is not decorative: it is the mark by
 * which the editor leaves this anchor alone (cf.
 * components/editor-node-link.ts and the `PROSE` of page-editor.tsx).
 *
 * The download address depends on the form of the `src` — application or URL
 * signed by a published page: cf. `fileDownloadHref` (lib/page-files.ts).
 */
export function FileView({ node, editor, deleteNode, updateAttributes }: NodeViewProps) {
  const editable = useEditorEditable(editor);
  const t = useTranslations("Pages");
  const tResources = useTranslations("Resources");
  const tCommon = useTranslations("Common");
  // Removing and renaming from the viewer ask first (MIN-742), like every
  // attachment surface.
  const [confirmRemove, setConfirmRemove] = useState(false);
  // Mounted on demand, and kept for the exit animation.
  const removeMounted = useMountedWhileClosing(confirmRemove);
  const [renaming, setRenaming] = useState(false);
  const renameMounted = useMountedWhileClosing(renaming);
  const locale = useLocale();
  const uploads = usePageUploadsContext();

  const src = (node.attrs.src as string | null) ?? null;
  const uploadId = (node.attrs.uploadId as string | null) ?? null;
  const upload = uploadId ? uploads?.get(uploadId) : undefined;
  const name =
    (node.attrs.name as string | null) || upload?.file.name || t("blockFile");
  const size = (node.attrs.size as number | null) ?? upload?.file.size ?? 0;
  const mime =
    (node.attrs.mime as string | null) ||
    upload?.file.type ||
    "application/octet-stream";

  // The rule lives in lib/page-files.ts, along with the rest of what this module knows
  // of a file address — and it is tested there.
  const href = src ? fileDownloadHref(src) : null;
  const previewSrc = src && attachmentPreviewKind(mime, name) ? filePreviewHref(src) : null;
  const [previewOpen, setPreviewOpen] = useState(false);
  // Stable while the dialog is open, so it keeps what is being typed.
  const renamedResource = useMemo(() => ({ file_name: name }), [name]);

  const failed = upload?.status === "failed";
  const abandoned = !src && !upload;
  const weight = formatFileSize(size, locale);

  const fileLabel = <>
      <ResourceTypeIcon
        mime={mime}
        name={name}
        className={cx("size-4", !src && "opacity-60")}
      />

      <span className="min-w-0 flex-1">
        <span
          className={cx(
            "block truncate text-base font-normal",
            src ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {failed
            ? t("uploadFailed", { name })
            : abandoned
              ? t("fileMissing")
              : upload
                ? t("uploadInProgress", { name })
                : weight}
        </span>
      </span>
  </>;

  return (
    <NodeViewWrapper
      as="div"
      {...GROUP_SURFACE}
      className={cx(
        "my-1 flex items-center gap-3 rounded-lg bg-control px-3 py-2 transition-colors",
        src && "hover:bg-control-hover"
        // Selected, the line shows the editor's selection box, as every
        // block does (`.ProseMirror-selectednode`, app/globals.css).
      )}
      contentEditable={false}
    >
      {previewSrc && href ? <a href={href} draggable={false}
        className={cx(NODE_LINK_CLASS, "flex min-w-0 flex-1 items-center gap-3 text-left no-underline")}
        aria-label={`${t("filePreview")}: ${name}`} aria-haspopup="dialog"
        onClick={event => {
          if (!isPlainNavigationClick(event)) return;
          event.preventDefault();
          setPreviewOpen(true);
        }}>
        {fileLabel}
      </a> : <div className="flex min-w-0 flex-1 items-center gap-3">
        {fileLabel}
      </div>}

      {upload?.status === "uploading" && (
        <span className="h-1 w-16 shrink-0 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full bg-primary transition-[width]"
            style={{ width: `${Math.round((upload.progress || 0) * 100)}%` }}
          />
        </span>
      )}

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
          // The name of the file when the browser saves itself: on a
          // Signed URL from another host it is ignored (it is the signature which
          // carries the provision), on ours it costs nothing.
          download={name}
          className={cx(
            NODE_LINK_CLASS,
            "flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground"
          )}
          // Like the image (MIN-282): an anchor is natively draggable, and the
          // slipped which carries its URL. Dropped in the document, there
          // wrote a link — one more block born from an unwanted gesture
          // TO DO. The block moves by its handle, not by its button.
          draggable={false}
          // `handleNodeLinkClick` has already cut the Link extension AND
          // default anchor behavior (components/editor-node-link.ts):
          // without this relay, the ordinary click would no longer do anything at all. There
          // response carries a `Content-Disposition: attachment`, so the assignment
          // download without leaving the page. MODIFIED clicks are not
          // preempted — the browser serves them better than us.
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
      {previewSrc && href && <FileViewer src={previewSrc} downloadHref={href} fileName={name} mimeType={mime}
        open={previewOpen} onOpenChange={setPreviewOpen}
        onRemove={editable ? () => setConfirmRemove(true) : undefined}
        onRename={editable ? () => setRenaming(true) : undefined} />}
      {/* Mounted on demand: a page can hold many blocks. */}
      {removeMounted && <ConfirmDeleteDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={tResources("removeConfirmTitle", { name })}
        description={tResources("removeBlockConfirmDescription")}
        confirmLabel={tCommon("remove")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => deleteNode()}
      />}
      {renameMounted && <RenameResourceDialog
        resource={renaming ? renamedResource : null}
        onOpenChange={setRenaming}
        // The block's name is the document's own attribute: renaming is an
        // ordinary, undoable edit of the page.
        onSubmit={(_resource, fileName) => updateAttributes({ name: fileName })}
      />}
    </NodeViewWrapper>
  );
}

/** See `imageNodeView`: the view is injected by the surface, not named by the
 block file — the register must remain importable outside the browser. */
export function fileNodeView(): NodeViewRenderer {
  return ReactNodeViewRenderer(FileView) as unknown as NodeViewRenderer;
}
