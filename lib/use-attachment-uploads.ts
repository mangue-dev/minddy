"use client";

import { createUuid } from "@/lib/create-uuid";
import { MAX_ATTACHMENT_UPLOAD_BYTES, MAX_ATTACHMENT_UPLOAD_MB } from
  "@/lib/attachment-upload-limits";

import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { compressImage } from "@/lib/image-compress";
import { sendableUpload } from "@/lib/mobile/upload-body";
import { normalizeResourceName } from "@/lib/resource-name";
import type { LinkResourceInput, ResourceInput, ResourceKind } from "@/lib/types";
import { trackEvent } from "./analytics";
import { sizeBucket } from "./analytics-sanitize";

/** Files and links confounded — a resource is a resource (MIN-184). */
export const MAX_ATTACHMENTS = 10;

/** One entry of a composer's queue — file, link or page, in flight or landed. */
export interface PendingResource {
  localId: string;
  status: "uploading" | "done";
  kind: ResourceKind;
  file_name: string;
  /** File half; empty string while the upload is in flight. */
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  /** Link half. */
  url?: string;
  icon_data_url?: string | null;
  /** The page's og:image thumbnail (MIN-742). */
  preview_data_url?: string | null;
  /** Page half (MIN-275) — `page` mirrors what the resolved row carries, so the
      chip of a page picked in a composer reads exactly like a saved one. */
  page_id?: string;
  page?: { id: string; title: string; icon: string | null } | null;
  project_id?: string;
  /** See {@link AttachmentInput.pasted}. */
  pasted?: boolean;
}

/** Re-encoding a gif kills the animation, an svg its vectors — upload as-is. */
function isCompressible(type: string): boolean {
  return (
    type.startsWith("image/") && type !== "image/gif" && type !== "image/svg+xml"
  );
}

/** Align the display name's extension with the re-encoded blob (png → webp). */
function renameForType(name: string, type: string): string {
  const ext = type === "image/webp" ? "webp" : type === "image/jpeg" ? "jpg" : null;
  if (!ext) return name;
  const base = name.replace(/\.[a-zA-Z0-9]+$/, "");
  return `${base}.${ext}`;
}

/** `projects/{uuid}` — the only prefix family a link can hang from (a link is
    resolved by a project-scoped route; the `chat/` family has no project). */
/** An upload the owner's storage quota refused; the message is the server's. */
class StorageFullError extends Error {}

const PROJECT_PREFIX_RE = /^projects\/([0-9a-fA-F-]{36})$/;

/**
 * Shared queue for every resource composer (comments, issue panel, create
 * dialog, Numo shell). The three forms are deliberately symmetric:
 *
 *  - a FILE goes through the authenticated upload route, which stores private
 *    bytes under an opaque path, then its descriptor lands here;
 *  - a LINK goes to `/api/projects/{id}/link-preview`, which resolves its title
 *    and favicon, then its descriptor lands here the same way;
 *  - a PAGE (MIN-275) skips both: the picker already read its id and title from
 *    the project's pages cache, so the descriptor lands here at once.
 *
 * Either way the DB rows are created server-side from `inputs` — at submit time
 * for composers, right away for surfaces that pass `onUploaded`. Abandoned
 * uploads are tolerated orphans.
 *
 * `getPrefix` returns the path family, e.g. `projects/${projectId}` or
 * `chat/${userId}` — the latter has no project, so it takes files only.
 */
export function useAttachmentUploads(
  getPrefix: () => string,
  {
    max = MAX_ATTACHMENTS,
    onUploaded,
  }: {
    max?: number;
    /** Fired as each resource lands — for surfaces that register rows
        immediately (issue panel) instead of at submit time (composers). */
    onUploaded?: (input: ResourceInput, localId: string) => void;
  } = {}
) {
  const t = useTranslations("Resources");
  const [pending, setPending] = useState<PendingResource[]>([]);
  // addFiles is called from paste/drop handlers whose closures can be stale.
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const onUploadedRef = useRef(onUploaded);
  onUploadedRef.current = onUploaded;
  // One controller per entry still in flight (MIN-711). Cancelling an entry
  // aborts its request AND invalidates its outcome: a response that was
  // already on its way must not land, let alone register the resource.
  const inFlightRef = useRef(new Map<string, AbortController>());

  const begin = useCallback((localId: string) => {
    const controller = new AbortController();
    inFlightRef.current.set(localId, controller);
    return controller.signal;
  }, []);

  /** True once, when the entry may land: it was not cancelled meanwhile. */
  const land = useCallback((localId: string, signal: AbortSignal) => {
    if (signal.aborted) return false;
    inFlightRef.current.delete(localId);
    return true;
  }, []);

  const cancel = useCallback((localIds: Iterable<string>) => {
    for (const localId of localIds) {
      inFlightRef.current.get(localId)?.abort();
      inFlightRef.current.delete(localId);
    }
  }, []);

  const addFiles = useCallback(
    (files: Iterable<File>, { pasted = false }: { pasted?: boolean } = {}) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      const prefix = getPrefix().replace(/\/+$/, "");

      let slots = max - pendingRef.current.length;
      for (const file of list) {
        if (slots <= 0) {
          toast.error(t("tooMany", { max }));
          break;
        }
        if (file.size > MAX_ATTACHMENT_UPLOAD_BYTES) {
          toast.error(t("tooLarge", { name: file.name, max: MAX_ATTACHMENT_UPLOAD_MB }));
          continue;
        }
        slots -= 1;

        const localId = createUuid();
        const entry: PendingResource = {
          localId,
          status: "uploading",
          kind: "file",
          storage_path: "",
          file_name: file.name || "fichier",
          mime_type: file.type || "application/octet-stream",
          size_bytes: file.size,
          ...(pasted ? { pasted: true } : {}),
        };
        setPending((prev) => [...prev, entry]);
        const signal = begin(localId);

        void (async () => {
          try {
            const prepared = isCompressible(entry.mime_type)
              ? await compressImage(file, { maxDim: 2048, maxBytes: 2.5 * 1024 * 1024 })
              : file;
            const compressed = prepared !== file;
            const blob = await sendableUpload(prepared);
            const mime = blob.type || entry.mime_type;
            const fileName =
              compressed ? renameForType(entry.file_name, mime) : entry.file_name;
            const form = new FormData();
            form.set("prefix", prefix);
            form.set("file", blob, fileName.slice(0, 200));
            signal.throwIfAborted();
            const response = await fetch("/api/attachments/upload", {
              method: "POST", body: form, signal,
            });
            if (response.status === 507) {
              // A full storage quota: the server's sentence says what to do,
              // where the generic failure would only name the file.
              const refusal = await response.json().catch(() => null) as
                { error?: string } | null;
              throw new StorageFullError(refusal?.error ?? "");
            }
            if (!response.ok) throw new Error(`Attachment upload failed (${response.status})`);
            const uploaded = await response.json() as {
              storage_path: string; mime_type: string; size_bytes: number;
            };
            const path = uploaded.storage_path;
            // Cancelled while in flight: the stored object stays an orphan,
            // like any abandoned upload, but nothing references it.
            if (!land(localId, signal)) return;

            setPending((prev) =>
              prev.map((p) =>
                p.localId === localId
                  ? {
                      ...p,
                      status: "done",
                      storage_path: path,
                      file_name: fileName,
                      mime_type: uploaded.mime_type,
                      size_bytes: uploaded.size_bytes,
                    }
                  : p
              )
            );
            // Metadata only: neither the name of the file nor its contents —
            // the generic MIME type and the size range are enough to know
            // what people attach (screenshots? logs? PDF?).
            trackEvent("resource_added", {
              target: "issue",
              kind: "file",
              size_bucket: sizeBucket(blob.size),
              mime_kind: mime.split("/")[0] || "unknown",
              compressed,
            });
            onUploadedRef.current?.(
              {
                id: localId,
                storage_path: path,
                file_name: fileName,
                mime_type: uploaded.mime_type,
                size_bytes: uploaded.size_bytes,
              },
              localId
            );
          } catch (error) {
            if (signal.aborted) return;
            inFlightRef.current.delete(localId);
            // The toast names the file only; the cause is for whoever debugs it.
            console.error("[attachments] upload failed:", String(error));
            toast.error(error instanceof StorageFullError && error.message
              ? error.message
              : t("uploadFailed", { name: entry.file_name }));
            setPending((prev) => prev.filter((p) => p.localId !== localId));
          }
        })();
      }
    },
    [getPrefix, max, t, begin, land]
  );

  /**
 * The "link" gesture, symmetrical to sending a file: an entry in flight
 * (the badge already knows how to display a spinner), the resolution on the server side, then
 * the same switch to `done` and the same `onUploaded`.
 *
 * Raise rather than toast: this is the dialog that displays the error, in the
 * field where the URL was just entered — a toast would send it elsewhere.
 */
  const addLink = useCallback(
    async (url: string) => {
      const projectId = PROJECT_PREFIX_RE.exec(getPrefix().replace(/\/+$/, ""))?.[1];
      if (!projectId) throw new Error(t("linkFailed"));
      if (pendingRef.current.length >= max) throw new Error(t("tooMany", { max }));

      const localId = createUuid();
      setPending((prev) => [
        ...prev,
        {
          localId,
          status: "uploading",
          kind: "link",
          storage_path: "",
          file_name: hostnameOf(url),
          mime_type: "text/uri-list",
          size_bytes: 0,
          url,
        },
      ]);
      const signal = begin(localId);

      try {
        const response = await fetch(`/api/projects/${projectId}/link-preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
          signal,
        });
        const data = (await response.json().catch(() => null)) as
          | (LinkResourceInput & { error?: string })
          | null;
        // Cancelled: the caller is not left with an error to show.
        if (signal.aborted) return;
        if (!response.ok || !data?.url) {
          throw new Error(data?.error || t("linkFailed"));
        }
        if (!land(localId, signal)) return;

        setPending((prev) =>
          prev.map((p) =>
            p.localId === localId
              ? {
                  ...p,
                  status: "done" as const,
                  url: data.url,
                  file_name: data.file_name,
                  icon_data_url: data.icon_data_url ?? null,
                  preview_data_url: data.preview_data_url ?? null,
                }
              : p
          )
        );
        // Neither the URL nor the title: only that a link has been added.
        trackEvent("resource_added", { target: "issue", kind: "link" });
        onUploadedRef.current?.(
          {
            id: localId,
            kind: "link",
            url: data.url,
            file_name: data.file_name,
            icon_data_url: data.icon_data_url ?? null,
            preview_data_url: data.preview_data_url ?? null,
          },
          localId
        );
      } catch (e) {
        if (signal.aborted) return;
        inFlightRef.current.delete(localId);
        setPending((prev) => prev.filter((p) => p.localId !== localId));
        throw e;
      }
    },
    [getPrefix, max, t, begin, land]
  );

  /**
 * The “page” gesture (MIN-275) — the shortest of the three: nothing to upload,
 * nothing to resolve on the network. The selector read the id, title and
 * emoji in the project's page cache, so the entry is born `done` and
 * `onUploaded` leaves immediately.
 */
  const addPage = useCallback(
    (page: { id: string; title: string; icon: string | null }) => {
      const projectId = PROJECT_PREFIX_RE.exec(getPrefix().replace(/\/+$/, ""))?.[1];
      if (!projectId) return;
      if (pendingRef.current.length >= max) {
        toast.error(t("tooMany", { max }));
        return;
      }
      // Twice the same page on a ticket would say nothing more.
      if (pendingRef.current.some((p) => p.page_id === page.id)) return;

      const localId = createUuid();
      const title = page.title.trim() || t("untitledPage");
      setPending((prev) => [
        ...prev,
        {
          localId,
          status: "done",
          kind: "page",
          storage_path: "",
          file_name: title,
          mime_type: "application/vnd.minddy.page",
          size_bytes: 0,
          page_id: page.id,
          page: { id: page.id, title, icon: page.icon },
          project_id: projectId,
        },
      ]);
      // Neither the title nor the id: only that a page has been cited.
      trackEvent("resource_added", { target: "issue", kind: "page" });
      onUploadedRef.current?.(
        { id: localId, kind: "page", page_id: page.id, file_name: title },
        localId
      );
    },
    [getPrefix, max, t]
  );

  // No storage delete policy for users — the dropped object stays orphaned,
  // same policy as an abandoned composer. Removing an entry still in flight
  // cancels it: its late response no longer lands or registers.
  const remove = useCallback((localId: string) => {
    cancel([localId]);
    setPending((prev) => prev.filter((p) => p.localId !== localId));
  }, [cancel]);

  /**
   * Rename a landed entry before it is saved (MIN-742). Pages keep their
   * title, which is what the saved chip shows anyway; an entry still in
   * flight is not renamed, as its landing would overwrite the name.
   */
  const rename = useCallback((localId: string, fileName: string) => {
    const name = normalizeResourceName(fileName);
    if (!name) return;
    setPending((prev) =>
      prev.map((p) =>
        p.localId === localId && p.status === "done" && p.kind !== "page"
          ? { ...p, file_name: name }
          : p
      )
    );
  }, []);

  const clear = useCallback(() => {
    cancel([...inFlightRef.current.keys()]);
    setPending([]);
  }, [cancel]);

  // Reseed the composer from already-added references (a recovered draft,
  // MIN-41). The storage objects still exist and the links are still resolved —
  // mark each done. The localId is the id the draft carried, so mentions the
  // recovered text makes still point at their resource (MIN-742).
  const restore = useCallback((restored: ResourceInput[]) => {
    // The restored list replaces the queue, entries in flight included.
    cancel([...inFlightRef.current.keys()]);
    setPending(
      restored.map((input) =>
        input.kind === "page"
          ? {
              localId: input.id ?? createUuid(),
              status: "done" as const,
              kind: "page" as const,
              storage_path: "",
              file_name: input.file_name,
              mime_type: "application/vnd.minddy.page",
              size_bytes: 0,
              page_id: input.page_id,
              // The draft only kept the current TITLE: without the emoji or
              // the guarantee that the page still lives, the pill restored
              // is displayed on what we know, and the server decides when sending.
              page: { id: input.page_id, title: input.file_name, icon: null },
            }
          : input.kind === "link"
          ? {
              localId: input.id ?? createUuid(),
              status: "done" as const,
              kind: "link" as const,
              storage_path: "",
              file_name: input.file_name,
              mime_type: "text/uri-list",
              size_bytes: 0,
              url: input.url,
              icon_data_url: input.icon_data_url ?? null,
              preview_data_url: input.preview_data_url ?? null,
            }
          : {
              ...input,
              kind: "file" as const,
              localId: input.id ?? createUuid(),
              status: "done" as const,
            }
      )
    );
  }, [cancel]);

  const inputs = useMemo<ResourceInput[]>(
    () =>
      pending
        .filter((p) => p.status === "done")
        .map((p) =>
          p.kind === "page"
            ? {
                id: p.localId,
                kind: "page" as const,
                page_id: p.page_id as string,
                file_name: p.file_name,
              }
            : p.kind === "link"
            ? {
                id: p.localId,
                kind: "link" as const,
                url: p.url as string,
                file_name: p.file_name,
                icon_data_url: p.icon_data_url ?? null,
                preview_data_url: p.preview_data_url ?? null,
              }
            : {
                id: p.localId,
                storage_path: p.storage_path,
                file_name: p.file_name,
                mime_type: p.mime_type,
                size_bytes: p.size_bytes,
                ...(p.pasted ? { pasted: true } : {}),
              }
        ),
    [pending]
  );

  const uploading = pending.some((p) => p.status === "uploading");

  return {
    pending,
    addFiles,
    addLink,
    addPage,
    remove,
    rename,
    clear,
    restore,
    inputs,
    uploading,
  };
}

export type AttachmentUploads = ReturnType<typeof useAttachmentUploads>;

/**
 * The entries of a composer that are ready, each under the id it will be
 * saved with (its `localId`, MIN-742): what its chips list and what the text
 * being written can mention.
 */
export function landedResources(
  pending: readonly PendingResource[],
): Array<PendingResource & { id: string }> {
  return pending
    .filter((entry) => entry.status === "done")
    .map((entry) => ({ ...entry, id: entry.localId }));
}

/** `https://www.linear.app/x` → `linear.app`; the raw string if unparsable
    (the server has the last word on validity anyway). */
function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
