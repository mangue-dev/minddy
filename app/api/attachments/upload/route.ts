import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { getServiceClient } from "@/lib/supabase-service";
import { projectStorageAllowed } from "@/lib/server/storage-quota";
import { resolveUploadedMimeType } from "@/lib/inline-safe";
import { MAX_ATTACHMENT_UPLOAD_BYTES } from "@/lib/attachment-upload-limits";
import { opaqueAttachmentPath,
  uploadPrivateAttachmentObject } from "@/lib/server/attachments";
import { discardStagedUpload, incomingUpload, StagedUploadError,
  type IncomingUpload } from "@/lib/server/staged-uploads";
import { readBoundedFormData } from "@/lib/server/forge-relay/request-body";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

export const runtime = "nodejs";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The answer to a file the owner's quota cannot hold: the status page files
 * already use, with a message the person can act on (MIN-1045).
 */
async function storageFull() {
  const t = await getTranslations("ApiErrors");
  return NextResponse.json(
    { error: t("storageQuotaFull"), code: "storage_quota_exceeded" },
    { status: 507 });
}

/**
 * Authenticated upload door for private attachment object bytes. The file
 * comes in the `file` field, or, when it is too large for one request, as a
 * `staged` reference to parts the same user sent to `/api/uploads/parts`.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  // Each call may reassemble, encrypt and store 20 MB (MIN-1106).
  const refused = rateLimitRefusal(auth.user.id, "attachment-upload", { limit: 20 });
  if (refused) return refused;
  // A staged upload carries a reference, a direct one the file itself: either
  // way the body never needs more than the cap plus the multipart envelope.
  const body = await readBoundedFormData(request, MAX_ATTACHMENT_UPLOAD_BYTES + 64 * 1024);
  if (!body.ok && body.error === "too_large") {
    return NextResponse.json({ error: "Attachment too large" }, { status: 413 });
  }
  const form = body.ok ? body.form : null;
  const rawPrefix = form?.get("prefix");
  // Ids are compared lowercase downstream: an uppercase one passed every
  // check, then failed the path builder with a 500 (MIN-1106).
  const prefix = typeof rawPrefix === "string" ? rawPrefix.toLowerCase() : rawPrefix;
  const service = getServiceClient();
  let file: IncomingUpload;
  try {
    if (!form) throw new StagedUploadError("Invalid attachment", 400);
    file = incomingUpload(service, form, auth.user.id, MAX_ATTACHMENT_UPLOAD_BYTES);
  } catch {
    return NextResponse.json({ error: "Invalid attachment" }, { status: 400 });
  }
  // A refused staged upload will not be retried with the same parts: drop
  // them now rather than leave them on the uploader's quota.
  const refuse = async (response: NextResponse) => {
    if (file.staged) await discardStagedUpload(service, auth.user.id, file.staged);
    return response;
  };
  if (typeof prefix !== "string" || !file.name.trim()) {
    return refuse(NextResponse.json({ error: "Invalid attachment" }, { status: 400 }));
  }
  const segments = prefix.split("/");
  if (segments.length !== 2 || !UUID.test(segments[1]) ||
      (segments[0] !== "projects" && segments[0] !== "chat")) {
    return refuse(NextResponse.json({ error: "Invalid attachment scope" }, { status: 400 }));
  }
  if (segments[0] === "projects") {
    // Comment capability, not write: a reader allowed to comment attaches
    // files to their own comment. Standalone resources are refused to them
    // when the resource itself is written (MIN-693).
    const access = await getProjectAccess(auth.user.id, segments[1]);
    if (!access?.canComment) {
      return refuse(NextResponse.json({ error: "Attachment storage unavailable" }, { status: 403 }));
    }
    if (!(await projectStorageAllowed(service, segments[1],
      Math.ceil(file.size * 1.4) + 4096))) {
      return refuse(await storageFull());
    }
  } else {
    if (segments[1] !== auth.user.id) {
      return refuse(NextResponse.json({ error: "Attachment scope unavailable" }, { status: 403 }));
    }
    const quota = await service.rpc("account_storage_quota_allows", {
      p_user: auth.user.id, p_additional_bytes: Math.ceil(file.size * 1.4) + 4096,
    });
    if (quota.error || quota.data !== true) return refuse(await storageFull());
  }
  let bytes: Buffer;
  try {
    bytes = await file.read();
  } catch (error) {
    return error instanceof StagedUploadError
      ? refuse(NextResponse.json({ error: "Invalid attachment" }, { status: 400 }))
      : NextResponse.json({ error: "Attachment upload failed" }, { status: 500 });
  }
  const mimeType = resolveUploadedMimeType(file.type, bytes).slice(0, 120);
  const path = opaqueAttachmentPath(prefix);
  try {
    await uploadPrivateAttachmentObject(service, path, bytes, mimeType, false, auth.user.id);
  } catch {
    return NextResponse.json({ error: "Attachment upload failed" }, { status: 500 });
  }
  if (file.staged) await discardStagedUpload(service, auth.user.id, file.staged);
  return NextResponse.json({ storage_path: path,
    file_name: file.name.trim().slice(0, 200), mime_type: mimeType,
    size_bytes: bytes.byteLength });
}
