import { NextResponse, type NextRequest } from "next/server";

import { downloadAttachment } from "@/lib/server/attachments";
import { getRunnerActor } from "@/lib/server/code-sessions/runner-auth";
import { isSafeStoragePath } from "@/lib/storage-path";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * A file its owner sent with a message to a conversation a runner runs
 * (MIN-1212), read back for the CLI: only from the owner's own chat storage
 * (`chat/<user id>/…`), where the composer uploads them. A runner reads no
 * other attachment.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const result = await getRunnerActor(request);
  if (!result) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!result.ok) return result.response;

  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!isSafeStoragePath(path) || !path.startsWith(`chat/${result.actor.userId}/`)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const bytes = await downloadAttachment(getServiceClient(), path);
  if (!bytes) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" },
  });
}
