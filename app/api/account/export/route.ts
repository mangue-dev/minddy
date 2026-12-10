import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { buildAccountExport } from "@/lib/server/account-export";
import { captureServerEvent } from "@/lib/server/posthog";

/**
 * Right of access and portability (MIN-119, GDPR art. 15 and 20): one JSON
 * file, downloaded on demand.
 *
 * No queue and no emailed link: at this scale an account fits in memory, and
 * an asynchronous chain would only add temporary storage to watch, that is
 * more personal data, for a right meant to keep less.
 *
 * The file is streamed: with its attachments it outgrows the hosting
 * platform's limit on a buffered response (MIN-1106).
 *
 * What the file contains is described in `lib/server/account-export.ts`; it
 * carries NO secrets.
 */

const CHUNK_CHARS = 256 * 1024;

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  // An export is a broad reading: a few per hour are enough, and the
  // limit prevents a client-side loop from hammering the base.
  const limit = checkSessionRateLimit(auth.user.id, "account-export", {
    limit: 5,
    windowMs: 60 * 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many export requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let payload: Awaited<ReturnType<typeof buildAccountExport>>;
  try {
    payload = await buildAccountExport(auth.user.id);
  } catch (error) {
    console.error("[api/account/export] failed:", (error as Error).message);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }

  captureServerEvent({
    distinctId: auth.user.id,
    event: "account_data_exported",
    properties: { owned_projects: payload.owned_projects.length },
  });

  const day = payload.exported_at.slice(0, 10);
  const document = JSON.stringify(payload, null, 2);
  const encoder = new TextEncoder();
  let offset = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= document.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(document.slice(offset, offset + CHUNK_CHARS)));
      offset += CHUNK_CHARS;
    },
  });
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="minddy-export-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
