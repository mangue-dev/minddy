"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { afterFirstContentIdle } from "@/lib/first-content";
import { preloadSurface } from "@/lib/lazy-app-surfaces";
import { attachmentFileUrl, attachmentPreviewUrl } from "@/lib/resource-links";
import { previewNavigation } from "@/lib/preview-collection";
import {
  closeResourcePreview,
  openResourcePreview,
  useResourcePreview,
  useResourcePreviewCollection,
} from "@/lib/resource-preview";

// The reader renders Markdown and highlighted code: its code loads after the
// page's first content, not with the shell (MIN-880).
const loadFileViewer = () => import("@/components/file-viewer");
const FileViewer = dynamic(() => loadFileViewer().then((m) => m.FileViewer), { ssr: false });

/**
 * The file reader opened by a resource mention (MIN-742) or the library,
 * mounted once for the whole app: the same reader as a resource card, without
 * its rename and remove actions, which belong to the surface that holds the
 * file. It stays mounted while Previous and Next change its file (MIN-1099).
 */
export function ResourcePreviewHost() {
  const resource = useResourcePreview();
  const files = useResourcePreviewCollection();
  useEffect(() => afterFirstContentIdle(() => preloadSurface(loadFileViewer), 5_000, 2_500), []);
  if (!resource) return null;
  const navigation = previewNavigation(
    files,
    (file) => file.storage_path === resource.storage_path,
    (file) => openResourcePreview(file, files),
  );
  return (
    <FileViewer
      src={attachmentPreviewUrl(resource.storage_path)}
      downloadHref={attachmentFileUrl(resource.storage_path, true)}
      fileName={resource.file_name}
      mimeType={resource.mime_type}
      open
      navigation={navigation}
      onOpenChange={(open) => {
        if (!open) closeResourcePreview();
      }}
    />
  );
}
