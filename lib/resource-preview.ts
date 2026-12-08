"use client";

// The file a mention asked to preview (MIN-742). A mention pill lives deep in
// an editor node view or a rendered text; the reader opens once, at the app's
// root (components/resource-preview-host.tsx), from this store. A list, such
// as the library, also passes the files the reader may move to (MIN-1099).

import { useSyncExternalStore } from "react";

export interface PreviewedResource {
  file_name: string;
  storage_path: string;
  mime_type?: string | null;
}

let current: PreviewedResource | null = null;
const SINGLE: readonly PreviewedResource[] = [];
let collection: readonly PreviewedResource[] = SINGLE;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/**
 * Open the shared file reader on this file. `files`, the previewable files of
 * the list it was opened from in their order, gives the reader its Previous
 * and Next; without it the reader shows this file alone.
 */
export function openResourcePreview(resource: PreviewedResource, files: readonly PreviewedResource[] = SINGLE): void {
  current = resource;
  collection = files;
  emit();
}

export function closeResourcePreview(): void {
  current = null;
  collection = SINGLE;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The file being previewed, or `null`. */
export function useResourcePreview(): PreviewedResource | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** The files the reader may move through; empty for a single file. */
export function useResourcePreviewCollection(): readonly PreviewedResource[] {
  return useSyncExternalStore(subscribe, () => collection, () => SINGLE);
}
