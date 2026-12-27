import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { createProjectWorkflow, listProjectWorkflows } from "@/lib/server/project-workflows";
import { workflowErrorResponse } from "@/lib/server/workflow-responses";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/projects/[id]/workflows: the project's own workflows (MIN-1284). */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const result = await listProjectWorkflows(id, auth.user.id);
  return result.ok ? NextResponse.json(result.workflows) : workflowErrorResponse(result);
}

/** POST /api/projects/[id]/workflows: adds the imported workflow the person has just read. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  let content: unknown;
  try {
    content = await request.json();
  } catch {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const result = await createProjectWorkflow({ projectId: id, actorId: auth.user.id, content });
  return result.ok ? NextResponse.json(result.workflow, { status: 201 }) : workflowErrorResponse(result);
}
