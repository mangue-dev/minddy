import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import {
  getWorkflowShare, revokeWorkflowShare, shareWorkflow, type WorkflowShareOutcome,
} from "@/lib/server/workflow-shares";
import { workflowErrorResponse } from "@/lib/server/workflow-responses";

type RouteContext = { params: Promise<{ id: string; workflowId: string }> };

/** The workflow's public link: read, created and revoked by whoever may write in the project. */
function handler(act: (workflowId: string, actorId: string, projectId: string) => Promise<WorkflowShareOutcome>) {
  return async (request: NextRequest, { params }: RouteContext) => {
    const { id, workflowId } = await params;
    const auth = await getAuthedUser(request);
    if (!auth.ok) return auth.response;
    const result = await act(workflowId, auth.user.id, id);
    return result.ok ? NextResponse.json({ share: result.share }) : workflowErrorResponse(result);
  };
}

export const GET = handler(getWorkflowShare);
export const POST = handler(shareWorkflow);
export const DELETE = handler(revokeWorkflowShare);
