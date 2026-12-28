import { NextResponse, type NextRequest } from "next/server";
import { isSafeStoragePath } from "@/lib/storage-path";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { resolvePageActor } from "@/lib/server/page-actor";
import { guestReachesPage, type GuestPageActor } from "@/lib/server/page-guest";
import { getServiceClient } from "@/lib/supabase-service";
import { downloadAttachment, resolveAttachmentObjectPath } from
  "@/lib/server/attachments";
import { verifyAttachmentRead } from "@/lib/server/encryption/attachment-url-token";
import { decodeAttachmentRow } from "@/lib/server/attachment-content";
import { attachmentPreviewKind, isCsvAttachment, isTsvAttachment } from "@/lib/attachment-preview";
import { generatedFileMimeType, withoutUnsafeNameCharacters } from "@/lib/generated-files";
import { renderCsvPreview } from "@/lib/server/csv-preview";
import { byteRange } from "@/lib/http-range";
import {
  isInlineSafeMimeType,
  normalizeMimeType,
  sniffMimeType,
} from "@/lib/inline-safe";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PREVIEW_CSP = [
  "sandbox",
  "default-src 'none'",
  "img-src data: blob:",
  "media-src data: blob:",
  "style-src 'unsafe-inline'",
  "font-src data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

function fileNameFromPath(path: string): string {
  return path.split("/").at(-1)?.trim() || "attachment";
}

/** A display name supplied by the owner's link: one line, no path. */
function ownChatFileName(raw: string | null): string | null {
  const name = raw && withoutUnsafeNameCharacters(raw).trim().slice(0, 200);
  return name || null;
}

function contentDisposition(inline: boolean, fileName: string): string {
  if (inline) return "inline";
  return `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/**
 * GET /api/attachments/file?path=…&download=0|1&preview=0|1 — the single read door for the
 * private `attachments` bucket. Access is derived from the path prefix
 * (`projects/{pid}/…` → project member, `chat/{uid}/…` → that user), then the
 * file is streamed through a same-origin response so the storage host never
 * reaches the browser. Preview mode accepts every browser-compatible format;
 * ordinary reads use the stricter inline allowlist, and every other response
 * forces a download. Active previews are sandboxed both here and by the viewer
 * iframe.
 */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "";
  const download = request.nextUrl.searchParams.get("download") === "1";
  const preview = !download && request.nextUrl.searchParams.get("preview") === "1";
  const segments = path.split("/");
  if (!isSafeStoragePath(path)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const params = request.nextUrl.searchParams;
  const signed = params.has("sig") || params.has("expires") || params.has("version");
  if (signed && !(await verifyAttachmentRead(path, params.get("expires") ?? "",
      params.get("version") ?? "", download ? "1" : "0",
      params.get("sig") ?? ""))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const [family, owner] = segments;
  // A share guest (MIN-1065) reads the files of the pages their link reaches,
  // and nothing else of the project: checked below, against the file's page.
  let guest: GuestPageActor | null = null;
  if (family === "chat") {
    const auth = signed ? null : await getAuthedUser(request);
    if (auth && !auth.ok) return auth.response;
    if (!signed && owner !== auth?.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  } else if (family === "projects") {
    if (!UUID_RE.test(owner)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (!signed) {
      const resolved = await resolvePageActor(request, owner, null, { fileRequest: true });
      if (!resolved.ok) return resolved.response;
      if (resolved.actor.kind === "guest") guest = resolved.actor;
      else if (!(await getProjectAccess(resolved.actor.id, owner))) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }
  } else {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const service = getServiceClient();
  const currentPath = await resolveAttachmentObjectPath(service, path);
  if (guest) {
    const { data: shared } = segments[2] === "pages"
      ? await service.from("page_files").select("page_id")
        .eq("storage_path", currentPath).eq("project_id", owner).limit(1).maybeSingle()
      : { data: null };
    if (!shared || !(await guestReachesPage(service, guest, shared.page_id as string))) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }
  const [{ data: info }, bytes] = await Promise.all([
    service.storage.from("attachments").info(currentPath),
    downloadAttachment(service, path),
  ]);
  if (!bytes) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: descriptor } = await service.from("attachments")
    .select("id,project_id,file_name,mime_type")
    .eq("storage_path", currentPath).limit(1).maybeSingle();
  const { data: pageDescriptor } = descriptor ? { data: null } :
    await service.from("page_files").select("id,project_id,file_name,mime_type")
      .eq("storage_path", currentPath).limit(1).maybeSingle();
  const attachment = descriptor ? await decodeAttachmentRow("attachments", descriptor) : null;
  const pageFile = pageDescriptor ? await decodeAttachmentRow("page_files", pageDescriptor) : null;
  // An object of the reader's own chat storage has no row to name it (a file
  // they dropped into Numo, or one Numo wrote for them, MIN-793): the name
  // comes from the link, and its type only from the fixed generated-file
  // extensions, never from the link itself.
  const ownName = family === "chat" && !signed && !descriptor && !pageDescriptor
    ? ownChatFileName(params.get("name"))
    : null;
  const storedMimeType = normalizeMimeType(attachment?.mime_type ||
    pageFile?.mime_type ||
    (ownName && generatedFileMimeType(ownName)) || info?.contentType);
  const mimeType = sniffMimeType(bytes) ?? storedMimeType;
  const fileName = attachment?.file_name || pageFile?.file_name || ownName ||
    fileNameFromPath(path);
  const inline = preview
    ? attachmentPreviewKind(mimeType, fileName) !== null
    : !download && isInlineSafeMimeType(mimeType);
  // CSV previews use static escaped HTML; downloads retain the original bytes.
  const previewCsv = preview && isCsvAttachment(mimeType, fileName);
  let body = new Uint8Array(bytes);
  if (previewCsv) {
    const [locale, t] = await Promise.all([getLocale(), getTranslations("Resources")]);
    body = new TextEncoder().encode(renderCsvPreview(bytes,
      [attachment?.mime_type, pageFile?.mime_type, info?.contentType], {
        fileName,
        locale,
        emptyMessage: t("csvPreviewEmpty"),
        truncatedMessage: t("csvPreviewTruncated"),
        theme: params.get("theme") === "dark" ? "dark" : "light",
        delimiter: isTsvAttachment(mimeType, fileName) ? "\t" : undefined,
      }));
  }
  const headers: Record<string, string> = {
    "Cache-Control": "private, no-store",
    "Content-Disposition": contentDisposition(inline, fileName),
    "Content-Length": String(body.byteLength),
    "Content-Type": previewCsv
      ? "text/html; charset=utf-8"
      : mimeType || "application/octet-stream",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  };
  if (inline) {
    headers["Content-Security-Policy"] = PREVIEW_CSP;
    headers["X-Frame-Options"] = "SAMEORIGIN";
  }

  // A video seeks by asking for a range of its bytes, and Safari plays none
  // that cannot (MIN-1209). The rendered CSV preview is not the stored file,
  // so its bytes are never addressed by range.
  if (!previewCsv) {
    headers["Accept-Ranges"] = "bytes";
    const range = byteRange(request.headers.get("range"), body.byteLength);
    if (range === "unsatisfiable") {
      return new NextResponse(null, { status: 416, headers: {
        ...headers, "Content-Length": "0", "Content-Range": `bytes */${body.byteLength}`,
      } });
    }
    if (range) {
      const slice = body.subarray(range.start, range.end + 1);
      return new NextResponse(streamBytes(slice), { status: 206, headers: {
        ...headers,
        "Content-Length": String(slice.byteLength),
        "Content-Range": `bytes ${range.start}-${range.end}/${body.byteLength}`,
      } });
    }
  }

  return new NextResponse(streamBytes(body), { headers });
}

const STREAM_CHUNK_BYTES = 1024 * 1024;

/**
 * The bytes as a stream (MIN-1103): the hosting platform refuses a buffered
 * response over 4.5 MB, and files up to 20 MB are served here.
 */
function streamBytes(bytes: Uint8Array): ReadableStream<Uint8Array> {
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.byteLength) {
        controller.close();
        return;
      }
      const end = Math.min(offset + STREAM_CHUNK_BYTES, bytes.byteLength);
      controller.enqueue(bytes.subarray(offset, end));
      offset = end;
    },
  });
}
