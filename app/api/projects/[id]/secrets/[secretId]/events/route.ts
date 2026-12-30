import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { listSecretEvents } from "@/lib/server/project-secrets";
import { secretErrorResponse } from "@/lib/server/secret-responses";

type RouteContext = { params: Promise<{ id: string; secretId: string }> };

/** GET /api/projects/[id]/secrets/[secretId]/events: who added, read and replaced it, latest first. */
export const GET = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id, secretId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const result = await listSecretEvents(id, secretId, auth.user.id);
  return result.ok ? NextResponse.json(result.events) : secretErrorResponse(result);
});
