import { NextResponse, type NextRequest } from "next/server";

import { resolvePageActor } from "@/lib/server/page-actor";
import { pageReadAccess } from "@/lib/server/pages";
import { getServiceClient } from "@/lib/supabase-service";
import { signedAttachmentUrl } from "@/lib/server/attachments";
import { getPageFilePath } from "@/lib/server/page-files";
import { requestOrigin } from "@/lib/server/same-origin";

type RouteContext = { params: Promise<{ id: string; fileId: string }> };

/**
 * GET /api/projects/[id]/pages/files/[fileId] — the port for reading a file
 * (MIN-280). `?download=1` saves it; `?preview=1` uses the sandboxed reader.
 *
 * It is THIS URL which is stored in the document, and it is for this that it
 * must be stable and without secrets: it survives for months in a body, it
 * passes through the markdown projection that Numo reads, and it serves as `src` for a
 * `<img>` tag. The private file is served by a 302 redirection to
 * a short-lived signed URL — exactly the montage of
 * `/api/attachments/file`, with an identifier instead of a path.
 *
 * The access is read on the PROJECT of the URL, and the line must belong to it: without
 * this second condition, a valid file ID would be exposed under
 * any project of which we are a member.
 *
 * A page in the trash keeps its files readable — same bias as its
 * activity and its trackbacks: the basket is reversible, and an image which
 * would stop charging before purging would make it appear as a loss.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id: projectId, fileId } = await params;
  const auth = await resolvePageActor(request, projectId, null, { fileRequest: true });
  if (!auth.ok) return auth.response;

  const notFound = NextResponse.json({ error: "Not found" }, { status: 404 });

  const service = getServiceClient();
  const file = await getPageFilePath(service, projectId, fileId);
  if (!file) return notFound;
  // A member reads the files of their project; a share guest, those of the
  // pages their link reaches.
  if (!(await pageReadAccess(auth.actor.id, projectId, file.page_id))) return notFound;
  if (!file.storage_path.startsWith(`projects/${projectId}/pages/`)) return notFound;

  const download = request.nextUrl.searchParams.get("download") === "1";
  if (!download && request.nextUrl.searchParams.get("preview") === "1") {
    // Reuse the response-level sandbox and CSV renderer after the page access checks.
    const target = new URL("/api/attachments/file", requestOrigin(request));
    target.searchParams.set("path", file.storage_path);
    target.searchParams.set("preview", "1");
    const theme = request.nextUrl.searchParams.get("theme");
    if (theme === "light" || theme === "dark") target.searchParams.set("theme", theme);
    const response = NextResponse.redirect(target, 302);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  const url = await signedAttachmentUrl(service, file.storage_path, {
    download: download ? file.file_name : false,
    // The type of the LINE is authentic here: it was deducted from the bytes when sending
    // (lib/server/page-files.ts), sending a page file through the
    // server. Outside the allowlist, the signature will return as an “attachment”
    // (MIN-340) — a `.png` containing HTML must not be opened.
    mimeType: file.mime_type,
  });
  if (!url) return notFound;

  const response = NextResponse.redirect(url, 302);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
