import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { deleteProjectSecret, updateSecretDetails } from "@/lib/server/project-secrets";
import { readSecretBody, secretErrorResponse } from "@/lib/server/secret-responses";

type RouteContext = { params: Promise<{ id: string; secretId: string }> };

/** PATCH /api/projects/[id]/secrets/[secretId]: changes its name and note. */
export const PATCH = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id, secretId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const read = await readSecretBody(request);
  if (!read.ok) return read.response;
  const result = await updateSecretDetails({
    projectId: id, secretId, actorId: auth.user.id, name: read.body.name, note: read.body.note,
  });
  return result.ok ? NextResponse.json(result.secret) : secretErrorResponse(result);
});

/** DELETE /api/projects/[id]/secrets/[secretId]: deletes it for good, with its history. */
export const DELETE = withPrivateNoStore(async (request: NextRequest, { params }: RouteContext) => {
  const { id, secretId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const result = await deleteProjectSecret(id, secretId, auth.user.id);
  return result.ok ? NextResponse.json({ ok: true }) : secretErrorResponse(result);
});
