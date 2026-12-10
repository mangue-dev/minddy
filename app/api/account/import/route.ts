import { NextResponse, type NextRequest } from "next/server";

import {
  MAX_ACCOUNT_TRANSFER_BYTES,
  validateAccountTransfer,
} from "@/lib/account-transfer";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  AccountImportQuotaError,
  AccountImportScopeError,
  importAccountTransfer,
} from "@/lib/server/account-import";
import { readBoundedRequestBytes } from "@/lib/server/forge-relay/request-body";
import { discardStagedUpload, incomingUpload } from "@/lib/server/staged-uploads";
import { getServiceClient } from "@/lib/supabase-service";
import { isPlanLimitError, planLimitResponse } from "@/lib/server/plan-limit-error";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";

export const maxDuration = 120;

/** Import a previously exported account transfer file into the signed-in account. */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const rateLimit = checkSessionRateLimit(auth.user.id, "account-import", {
    limit: 3,
    windowMs: 60 * 60_000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many import requests" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  // Read at most the cap plus room for the multipart envelope: a chunked
  // body has no declared length, and `formData()` would buffer all of it.
  const incoming = await readBoundedRequestBytes(request, MAX_ACCOUNT_TRANSFER_BYTES + 64 * 1024);
  if (!incoming.ok) {
    return NextResponse.json({ error: "Transfer file is too large" }, { status: 413 });
  }
  const contentType = request.headers.get("content-type");
  const form = await new Request(request.url, {
    method: "POST",
    headers: contentType ? { "content-type": contentType } : undefined,
    body: incoming.body.buffer,
  }).formData().catch(() => null);
  // A file past the hosting platform's request limit arrives as a `staged`
  // reference to parts sent to /api/uploads/parts (MIN-1106).
  if (!form) {
    return NextResponse.json({ error: "A JSON transfer file is required" }, { status: 400 });
  }
  const service = getServiceClient();
  let text: string;
  try {
    const file = incomingUpload(service, form, auth.user.id, MAX_ACCOUNT_TRANSFER_BYTES);
    try {
      text = (await file.read()).toString("utf8");
    } finally {
      if (file.staged) await discardStagedUpload(service, auth.user.id, file.staged);
    }
  } catch (error) {
    return (error as { status?: number }).status === 413
      ? NextResponse.json({ error: "Transfer file is too large" }, { status: 413 })
      : NextResponse.json({ error: "A JSON transfer file is required" }, { status: 400 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "The transfer file is not valid JSON" }, { status: 400 });
  }
  const validated = validateAccountTransfer(raw);
  if (!validated.ok) {
    return NextResponse.json(
      { error: `Unsupported transfer file: ${validated.field ?? validated.error}` },
      { status: 400 },
    );
  }

  try {
    const result = await importAccountTransfer(validated.document, auth.user.id);
    return NextResponse.json({ result }, { status: 201 });
  } catch (error) {
    if (error instanceof AccountImportScopeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof AccountImportQuotaError) {
      return NextResponse.json({ error: error.message }, { status: 413 });
    }
    if (isPlanLimitError(error)) return planLimitResponse(error);
    console.error("[api/account/import] failed:", (error as Error).message);
    return NextResponse.json({ error: "The transfer could not be completed" }, { status: 500 });
  }
}
