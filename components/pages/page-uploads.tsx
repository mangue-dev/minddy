"use client";

import { shareRequestHeaders } from "@/lib/share-request";
import { needsStagedUpload, stageUpload } from "@/lib/staged-upload-client";
import { createUuid } from "@/lib/create-uuid";

// One page UPLOADS (MIN-280): what an image or file block has
// need to know about a sending in progress, and nothing more.
//
// The form is that of components/pages/pages-lookup.tsx, and for the same
// reason: the two block views are mounted as portals at the very bottom of
// the publisher, and have no way of finding the project themselves, the
// page or byte in flight. The surface provides a context for them.
//
// ── What the node keeps, and what it doesn't keep ──────────────────────────
//
// A submission lives in a REACT STATE, never in the document. The knot does not carry
// that a `uploadId` (not rendered in HTML, therefore never reread from the database) the time
// that the final address arrives. Two intended consequences:
//
// - closing the tab during a send does not leave a “in progress” block frozen
// for eternity in the body: when reloading, it is a block WITHOUT an address,
// that the view announces as a failure and that we delete with a gesture;
// - and the opposite: a sending which succeeds even though the user has already deleted
// the block does not write anything. The file becomes an orphan, as scanning
// pick up a week later (lib/server/page-files.ts).
//
// The original `File` is kept in memory as long as the sending has not
// successful: this is what allows you to TRY AGAIN without requesting the file again, and
// to display the local preview of an image before it is even gone.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Editor } from "@tiptap/core";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { sendableUpload } from "@/lib/mobile/upload-body";
import {
  MAX_PAGE_FILE_BYTES,
  isImageMime,
  isPlayableVideoMime,
} from "@/lib/page-files";

/** What the route renders when the file has arrived. */
export interface PageFileUploaded {
  id: string;
  src: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
}

export interface PageUpload {
  id: string;
  /** The original file — kept for local preview and retrying. */
  file: File;
  status: "uploading" | "failed";
  /** 0 → 1. Remains at 0 as long as the browser has not issued anything. */
  progress: number;
  /** The local preview of an image or a video, in `blob:`. Void for everything else. */
  previewUrl: string | null;
}

export interface PageUploads {
  /** The sending in progress (or failed) under this identifier, if there is one. */
  get: (uploadId: string) => PageUpload | undefined;
  /** Restart a failed upload, with the file already in memory. */
  retry: (uploadId: string) => void;
  /** How many uploads are still sending (failed ones do not count). */
  sending?: number;
  /** Only images and videos are accepted (MIN-728, MIN-1209): every surface
      but a page. */
  mediaOnly?: boolean;
}

/** Sends one file and resolves with its final address and metadata. */
export type UploadFile = (
  file: File,
  onProgress: (ratio: number) => void
) => Promise<PageFileUploaded>;

const Context = createContext<PageUploads | null>(null);

export function PageUploadsProvider({
  value,
  children,
}: {
  value: PageUploads;
  children: ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePageUploadsContext(): PageUploads | null {
  return useContext(Context);
}

/* ── The engine ─────────────────────────────── ─────────────────────────────── */

/** The node that carries this `uploadId`, if it is still in the document. */
function findUploadNode(editor: Editor, uploadId: string): number | null {
  let found: number | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (found !== null) return false;
    if (node.attrs?.uploadId === uploadId) {
      found = pos;
      return false;
    }
    return true;
  });
  return found;
}

/**
 * The sending itself, in `XMLHttpRequest` and not in `fetch`.
 *
 * This is not nostalgia: `fetch` does not report the progress of a request body
 * (the request flows are not deployed everywhere, and do not exist
 * at all on Safari). Without progress, an 8MB send over a slow connection is a gray block that doesn't move for fifteen seconds — the exact moment we start pasting again.
 */
export function postFile<T = PageFileUploaded>(
  url: string,
  file: File,
  onProgress: (ratio: number) => void,
  {
    fields = {},
    accept = (data) => !!(data as { src?: unknown } | null)?.src,
  }: {
    /** Extra form fields sent with the file. */
    fields?: Record<string, string>;
    /** Whether a 2xx payload is a complete answer. */
    accept?: (data: unknown) => boolean;
  } = {}
): Promise<T> {
  return sendableUpload(file).then(async (body) => {
    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) form.append(name, value);
    const share = shareRequestHeaders();
    // Too large for one request (MIN-1103): the parts go first, then this
    // request only names them. A share guest has no account to stage parts
    // under, so their file keeps the single request.
    const staged = needsStagedUpload(body.size) && Object.keys(share).length === 0;
    if (staged) {
      const reference = await stageUpload(body, file.name,
        { onProgress: (ratio) => onProgress(ratio * 0.95) });
      form.append("staged", JSON.stringify(reference));
    } else {
      form.append("file", body, file.name);
    }
    return new Promise<T>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", url);
      // In a share guest's tab, name the share like every other page request.
      for (const [name, value] of Object.entries(share)) {
        request.setRequestHeader(name, value);
      }
      request.upload.onprogress = (event) => {
        if (!staged && event.lengthComputable && event.total > 0) {
          onProgress(event.loaded / event.total);
        }
      };
      request.onload = () => {
        let payload: unknown = null;
        try {
          payload = JSON.parse(request.responseText);
        } catch {
          payload = null;
        }
        const data = payload as (T & { error?: string }) | null;
        if (request.status >= 200 && request.status < 300 && data && accept(data)) {
          resolve(data);
        } else {
          reject(new Error(data?.error || `upload failed (${request.status})`));
        }
      };
      request.onerror = () => reject(new Error("network error"));
      request.send(form);
    });
  });
}

/**
 * The hook that mounts the surface (components/pages/page-view.tsx): it holds the
 * queue of sendings and SEWS the node when the address arrives.
 *
 * `editorRef` rather than the editor himself: the editor is born after the first
 * rendered, and a paste-initiated send should be able to read it at the time it completed, not at the time the hook was called.
 */
export function usePageUploads(
  projectId: string,
  pageId: string,
  editorRef: { current: Editor | null }
): EditorUploads {
  const upload = useCallback<UploadFile>(
    (file, onProgress) => postFile(`/api/projects/${projectId}/pages/${pageId}/files`, file, onProgress),
    [projectId, pageId]
  );
  return useEditorUploads(editorRef, { upload, maxBytes: MAX_PAGE_FILE_BYTES });
}

/** What a surface hands its editor to accept dropped and pasted files. */
export type EditorUploads = PageUploads & {
  /** Place the appropriate block on the file, and start sending it. */
  addFiles: (files: Iterable<File>, options?: { at?: number }) => void;
};

/** The block a file becomes: an image, a video that plays in place, or a file. */
export function uploadBlockType(mime: string): "image" | "pageVideo" | "pageFile" {
  if (isImageMime(mime)) return "image";
  if (isPlayableVideoMime(mime)) return "pageVideo";
  return "pageFile";
}

/**
 * The upload engine of every editor (MIN-728): the queue of sendings, the
 * block placed at once with a local preview, and the address sewn into the
 * node when the bytes have arrived. Pages send to their files route; other
 * surfaces send images and videos only, to their own storage (`upload`).
 */
export function useEditorUploads(
  editorRef: { current: Editor | null },
  {
    upload,
    maxBytes,
    mediaOnly = false,
  }: {
    upload: UploadFile;
    maxBytes: number;
    mediaOnly?: boolean;
  }
): EditorUploads {
  const t = useTranslations("Pages");
  const [uploads, setUploads] = useState<Map<string, PageUpload>>(new Map());
  const sending = [...uploads.values()].filter((upload) => upload.status === "uploading").length;
  const uploadsRef = useRef(uploads);
  uploadsRef.current = uploads;

  const patch = useCallback((uploadId: string, next: Partial<PageUpload>) => {
    setUploads((prev) => {
      const current = prev.get(uploadId);
      if (!current) return prev;
      const copy = new Map(prev);
      copy.set(uploadId, { ...current, ...next });
      return copy;
    });
  }, []);

  const drop = useCallback((uploadId: string) => {
    setUploads((prev) => {
      const current = prev.get(uploadId);
      if (!current) return prev;
      if (current.previewUrl) URL.revokeObjectURL(current.previewUrl);
      const copy = new Map(prev);
      copy.delete(uploadId);
      return copy;
    });
  }, []);

  // `blob:` survives unmount if not revoked — one page
  // opening and closing ten times would retain ten images in memory.
  const uploadsAtUnmount = useRef(uploads);
  uploadsAtUnmount.current = uploads;
  useEffect(
    () => () => {
      for (const upload of uploadsAtUnmount.current.values()) {
        if (upload.previewUrl) URL.revokeObjectURL(upload.previewUrl);
      }
    },
    []
  );

  const send = useCallback(
    (uploadId: string, file: File) => {
      patch(uploadId, { status: "uploading", progress: 0 });
      void (async () => {
        try {
          // The original bytes, images included (MIN-1046): no
          // re-encoding, so a capture keeps its format and resolution.
          const result = await upload(file, (ratio) => patch(uploadId, { progress: ratio }));

          const editor = editorRef.current;
          if (!editor || editor.isDestroyed) {
            drop(uploadId);
            return;
          }
          const pos = findUploadNode(editor, uploadId);
          // The block was deleted during sending: nothing is written. The file
          // start with orphan scanning — better one byte too many
          // as a block which reappears under the cursor.
          if (pos === null) {
            drop(uploadId);
            return;
          }
          const node = editor.state.doc.nodeAt(pos);
          if (!node) {
            drop(uploadId);
            return;
          }
          editor
            .chain()
            .command(({ tr }) => {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                uploadId: null,
                src: result.src,
                ...(node.type.name === "pageFile"
                  ? {
                      name: result.file_name,
                      size: result.size_bytes,
                      mime: result.mime_type,
                    }
                  : node.type.name === "pageVideo"
                    ? { name: result.file_name }
                    : {}),
              });
              return true;
            })
            .run();
          drop(uploadId);
        } catch {
          patch(uploadId, { status: "failed" });
        }
      })();
    },
    [drop, editorRef, patch, upload]
  );

  const addFiles = useCallback(
    (files: Iterable<File>, options: { at?: number } = {}) => {
      const editor = editorRef.current;
      if (!editor || editor.isDestroyed) return;

      let at = options.at;
      for (const file of files) {
        // A refusal BEFORE the block is a refusal that nothing in the document
        // will show: without this toast, pasting a 15 MB capture would not
        //absolutely nothing on screen — the exact symptom this ticket is causing.
        if (file.size === 0) {
          toast.error(t("uploadEmpty", { name: file.name }));
          continue;
        }
        // The size is refused BEFORE placing the block: a failed block in advance
        // teaches the user nothing more than this immediate message, and it
        // leaves a hole in the document to clean up by hand. The server
        // recheck on his side.
        const type = uploadBlockType(file.type);
        // Files other than images and videos belong to pages; elsewhere they
        // are refused before any block is placed, with the reason.
        if (mediaOnly && type === "pageFile") {
          toast.error(t("uploadMediaOnly", { name: file.name }));
          continue;
        }
        if (file.size > maxBytes) {
          toast.error(t("uploadTooLarge", { name: file.name, max: Math.floor(maxBytes / (1024 * 1024)) }));
          continue;
        }

        const uploadId = createUuid();

        setUploads((prev) => {
          const copy = new Map(prev);
          copy.set(uploadId, {
            id: uploadId,
            file,
            status: "uploading",
            progress: 0,
            previewUrl: type === "pageFile" ? null : URL.createObjectURL(file),
          });
          return copy;
        });

        const attrs = type === "image"
          ? { type: "image", attrs: { uploadId } }
          : type === "pageVideo"
            ? { type: "pageVideo", attrs: { uploadId, name: file.name } }
          : {
              type: "pageFile",
              attrs: {
                uploadId,
                name: file.name,
                size: file.size,
                mime: file.type || null,
              },
            };
        const chain = editor.chain().focus();
        if (at === undefined) chain.insertContent(attrs);
        else chain.insertContentAt(at, attrs);
        chain.run();
        // The files of the same release follow each other, in the order in which we have them
        // taken — otherwise, they would all pile up in the same position, so at
        // l'envers.
        if (at !== undefined) at = editor.state.selection.to;

        send(uploadId, file);
      }
    },
    [editorRef, send, t, mediaOnly, maxBytes]
  );

  const retry = useCallback(
    (uploadId: string) => {
      const upload = uploadsRef.current.get(uploadId);
      if (!upload) return;
      if (upload.file.size > maxBytes) return;
      send(uploadId, upload.file);
    },
    [send, maxBytes]
  );

  const get = useCallback((uploadId: string) => uploads.get(uploadId), [uploads]);

  return useMemo(
    () => ({ get, retry, addFiles, mediaOnly, sending }),
    [addFiles, get, retry, mediaOnly, sending]
  );
}
