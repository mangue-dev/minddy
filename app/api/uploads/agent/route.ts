import { NextResponse, type NextRequest } from "next/server";

import { getServiceClient } from "@/lib/supabase-service";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import { readBoundedRequestBytes } from "@/lib/server/forge-relay/request-body";
import { UPLOAD_PART_BYTES } from "@/lib/attachment-upload-limits";
import { verifyAgentUpload } from "@/lib/server/agent-uploads";
import { StagedUploadError, storeStagedPart } from "@/lib/server/staged-uploads";

export const runtime = "nodejs";

/**
 * PUT /api/uploads/agent?…&part=N — one part of a file an MCP agent sends
 * from its shell (MIN-1209). The address comes from `minddy_upload_image`
 * (`request_upload_url`) and carries its own signed capability, since a shell
 * has no session: see lib/server/agent-uploads.ts. The body is the raw bytes,
 * at most one part; the part is stored encrypted under the user's staging
 * prefix until the tool call that names the upload assembles it.
 */
export async function PUT(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const upload = await verifyAgentUpload(params);
  if (!upload) {
    return NextResponse.json({ error: "This upload url is invalid or expired: ask for a new one." }, { status: 403 });
  }
  const index = Number(params.get("part") ?? "0");
  if (!Number.isSafeInteger(index) || index < 0) {
    return NextResponse.json({ error: "part must be 0, 1, 2…" }, { status: 400 });
  }
  const refused = rateLimitRefusal(upload.userId, "agent-upload-part", { limit: 60 });
  if (refused) return refused;

  const body = await readBoundedRequestBytes(request, UPLOAD_PART_BYTES);
  if (!body.ok) {
    return NextResponse.json({
      error: `A part holds at most ${UPLOAD_PART_BYTES} bytes: split the file and send each part with its index.`,
    }, { status: 413 });
  }
  if (body.body.byteLength === 0) {
    return NextResponse.json({ error: "Empty part: send the file's bytes as the request body." }, { status: 400 });
  }

  const service = getServiceClient();
  // Parts occupy the uploader's own storage until they are assembled.
  const quota = await service.rpc("account_storage_quota_allows", {
    p_user: upload.userId, p_additional_bytes: Math.ceil(body.body.byteLength * 1.4) + 4096,
  });
  if (quota.error || quota.data !== true) {
    return NextResponse.json({ error: "Your storage quota is full.", code: "storage_quota_exceeded" },
      { status: 507 });
  }

  try {
    await storeStagedPart(service, { userId: upload.userId, uploadId: upload.uploadId, index,
      bytes: Buffer.from(body.body) });
  } catch (error) {
    if (error instanceof StagedUploadError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Upload part failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, upload_id: upload.uploadId, part: index, size: body.body.byteLength });
}
