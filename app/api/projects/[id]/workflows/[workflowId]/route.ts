import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { writableWorkflow } from "@/lib/server/project-workflows";
import { softDeleteItem } from "@/lib/server/trash";
import { workflowErrorResponse } from "@/lib/server/workflow-responses";

type RouteContext = { params: Promise<{ id: string; workflowId: string }> };

/** DELETE /api/projects/[id]/workflows/[workflowId]: moves it to the trash. */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id, workflowId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const allowed = await writableWorkflow(workflowId, auth.user.id, id);
  if (!allowed.ok) return workflowErrorResponse(allowed);
  const result = await softDeleteItem("workflow", workflowId, auth.user.id);
  if (!result.ok) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
