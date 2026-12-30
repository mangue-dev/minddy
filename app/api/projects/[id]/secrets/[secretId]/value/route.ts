import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { readSecretValue, writeSecretValue } from "@/lib/server/project-secrets";
import { readSecretBody, secretBytes, secretErrorResponse } from "@/lib/server/secret-responses";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

type RouteContext = { params: Promise<{ id: string; secretId: string }> };

/**
 * POST /api/projects/[id]/secrets/[secretId]/value: the value's bytes. A POST
 * because it records who read it, and so that no prefetch or link triggers it.
 */
export const POST = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id, secretId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "secret-read", { limit: 60 });
  if (limited) return limited;
  const result = await readSecretValue(id, secretId, auth.user.id);
  if (!result.ok) return secretErrorResponse(result);
  return new NextResponse(new Uint8Array(result.bytes), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": "attachment",
      "X-Content-Type-Options": "nosniff",
    },
  });
});

/** PUT /api/projects/[id]/secrets/[secretId]/value: replaces the value the person saw. */
export const PUT = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id, secretId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "secret-write", { limit: 60 });
  if (limited) return limited;
  const read = await readSecretBody(request);
  if (!read.ok) return read.response;
  const { value, fileName, revision } = read.body;
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0 ||
      (fileName !== null && typeof fileName !== "string")) {
    return secretErrorResponse({ status: 400, errorKey: "secretInvalid" });
  }
  const result = await writeSecretValue({
    projectId: id, secretId, actorId: auth.user.id, revision, value: secretBytes(value), fileName,
  });
  return result.ok ? NextResponse.json({ ok: true }) : secretErrorResponse(result);
});
