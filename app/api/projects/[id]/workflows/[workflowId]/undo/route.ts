import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getAuthedUser } from "@/lib/server/api-auth";
import { undoProjectWorkflow } from "@/lib/server/project-workflows";
import { workflowErrorResponse } from "@/lib/server/workflow-responses";

type RouteContext = { params: Promise<{ id: string; workflowId: string }> };

const bodySchema = z.object({ version: z.number().int().positive() }).strict();

/** POST …/undo: brings back what the last change replaced, while nothing followed it. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id, workflowId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return workflowErrorResponse({ status: 409, errorKey: "workflowStale" });
  const result = await undoProjectWorkflow({
    id: workflowId, projectId: id, actorId: auth.user.id, version: parsed.data.version,
  });
  return result.ok ? NextResponse.json(result.workflow) : workflowErrorResponse(result);
}
