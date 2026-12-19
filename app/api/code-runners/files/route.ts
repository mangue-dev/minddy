import { NextResponse, type NextRequest } from "next/server";

import { downloadAttachment } from "@/lib/server/attachments";
import { authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { getRunnerActor } from "@/lib/server/code-sessions/runner-auth";
import { isSafeStoragePath } from "@/lib/storage-path";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * A file its owner sent with a message to a conversation a runner runs
 * (MIN-1212), read back for the CLI: only from the owner's own chat storage
 * (`chat/<user id>/…`), where the composer uploads them. With `?session=`,
 * the conversation's owner's storage, when the runner runs it: a teammate's
 * on a shared runner (MIN-1215). A runner reads no other attachment.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const result = await getRunnerActor(request);
  if (!result) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!result.ok) return result.response;

  const path = request.nextUrl.searchParams.get("path") ?? "";
  const sessionRef = request.nextUrl.searchParams.get("session");
  let owner = result.actor.userId;
  if (sessionRef) {
    const access = await authorizeCodeSession(result.actor.userId, sessionRef, "machine");
    if (!access.ok || result.actor.kind !== "runner" || access.row.device_id !== result.actor.deviceId) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    owner = access.row.user_id;
  }
  if (!isSafeStoragePath(path) || !path.startsWith(`chat/${owner}/`)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const bytes = await downloadAttachment(getServiceClient(), path);
  if (!bytes) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" },
  });
}
