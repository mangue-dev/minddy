import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getServiceClient } from "@/lib/supabase-service";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import { readBoundedFormData } from "@/lib/server/forge-relay/request-body";
import { UPLOAD_PART_BYTES } from "@/lib/attachment-upload-limits";
import { StagedUploadError, storeStagedPart } from "@/lib/server/staged-uploads";

export const runtime = "nodejs";

/**
 * POST /api/uploads/parts — one part of a file too large for one request
 * (MIN-1103). `multipart/form-data` with `upload_id` (a UUID the client
 * chose), `index` and `part`. The part is stored encrypted under the caller's
 * own scope; the route that receives the file then names the upload instead
 * of carrying its bytes (lib/server/staged-uploads.ts).
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  // Ten files of five parts can be in flight from one composer.
  const refused = rateLimitRefusal(auth.user.id, "upload-part", { limit: 120 });
  if (refused) return refused;

  const body = await readBoundedFormData(request, UPLOAD_PART_BYTES + 64 * 1024);
  const form = body.ok ? body.form : null;
  const uploadId = form?.get("upload_id");
  const index = Number(form?.get("index"));
  const part = form?.get("part");
  if (typeof uploadId !== "string" || !(part instanceof File) ||
      part.size === 0 || part.size > UPLOAD_PART_BYTES) {
    return NextResponse.json({ error: "Invalid upload part" }, { status: 400 });
  }

  const service = getServiceClient();
  // Staged parts occupy the uploader's own storage until they are assembled.
  const quota = await service.rpc("account_storage_quota_allows", {
    p_user: auth.user.id, p_additional_bytes: Math.ceil(part.size * 1.4) + 4096,
  });
  if (quota.error || quota.data !== true) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json(
      { error: t("storageQuotaFull"), code: "storage_quota_exceeded" },
      { status: 507 });
  }

  try {
    await storeStagedPart(service, { userId: auth.user.id, uploadId, index,
      bytes: Buffer.from(await part.arrayBuffer()) });
  } catch (error) {
    if (error instanceof StagedUploadError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Upload part failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
