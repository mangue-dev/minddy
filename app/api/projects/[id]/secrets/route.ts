import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { createProjectSecret, listProjectSecrets } from "@/lib/server/project-secrets";
import { readSecretBody, secretBytes, secretErrorResponse } from "@/lib/server/secret-responses";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/projects/[id]/secrets: the project's secrets without their values (MIN-1277). */
export const GET = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const result = await listProjectSecrets(id, auth.user.id);
  return result.ok ? NextResponse.json(result.view) : secretErrorResponse(result);
});

/** POST /api/projects/[id]/secrets: adds a secret with its value, sent in base64. */
export const POST = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "secret-write", { limit: 60 });
  if (limited) return limited;
  const read = await readSecretBody(request);
  if (!read.ok) return read.response;
  const { name, note, fileName, value } = read.body;
  const result = await createProjectSecret({
    projectId: id, actorId: auth.user.id, details: { name, note, fileName }, value: secretBytes(value),
  });
  return result.ok ? NextResponse.json(result.secret, { status: 201 }) : secretErrorResponse(result);
});
