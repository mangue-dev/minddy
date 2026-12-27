import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { previewWorkflowImport } from "@/lib/server/workflow-import";
import { workflowErrorResponse } from "@/lib/server/workflow-responses";
import { MAX_WORKFLOW_FILE_BYTES } from "@/lib/workflows/skill-file";

type RouteContext = { params: Promise<{ id: string }> };

const bodySchema = z.union([
  z.object({ url: z.string().trim().min(1).max(2_000) }).strict(),
  z.object({ file: z.string().max(MAX_WORKFLOW_FILE_BYTES), name: z.string().max(200) }).strict(),
]);

/**
 * POST /api/projects/[id]/workflows/import: what a link or a file holds, for
 * the person to read before adding it. Nothing is written. Limited in rate,
 * since it sends a request of its own to the address.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limit = checkSessionRateLimit(auth.user.id, "workflow-import", { limit: 20 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many requests", retry_after: limit.retryAfter },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
  }
  const access = await getProjectAccess(auth.user.id, id);
  if (!access) return workflowErrorResponse({ status: 404, errorKey: "projectNotFound" });
  if (!access.canWrite) return workflowErrorResponse({ status: 403, errorKey: "readOnlyProject" });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const result = await previewWorkflowImport(id, parsed.data);
  return result.ok ? NextResponse.json(result.preview) : workflowErrorResponse(result);
}
