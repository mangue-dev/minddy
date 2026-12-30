import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { setSecretAccess } from "@/lib/server/project-secrets";
import { readSecretBody, secretErrorResponse } from "@/lib/server/secret-responses";

type RouteContext = { params: Promise<{ id: string }> };

/** PUT /api/projects/[id]/secrets/access: the owner gives a member access to the secrets, or takes it away. */
export const PUT = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const read = await readSecretBody(request);
  if (!read.ok) return read.response;
  const { userId, allowed } = read.body;
  if (typeof userId !== "string" || typeof allowed !== "boolean") {
    return secretErrorResponse({ status: 400, errorKey: "secretInvalid" });
  }
  const result = await setSecretAccess({ projectId: id, actorId: auth.user.id, userId, allowed });
  return result.ok ? NextResponse.json({ ok: true }) : secretErrorResponse(result);
});
