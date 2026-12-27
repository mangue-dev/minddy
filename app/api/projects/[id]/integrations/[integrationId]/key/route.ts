import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { regenerateIntegrationKey } from "@/lib/server/integrations";

type RouteContext = { params: Promise<{ id: string; integrationId: string }> };

/** POST /api/projects/[id]/integrations/[integrationId]/key — the owner replaces
    the key of a live integration. The old key stops working at once, and this
    response is the only time the new plaintext key leaves the server. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id, integrationId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const access = await getProjectAccess(auth.user.id, id);
  if (!access) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404 });
  }
  if (!access.isOwner) {
    return NextResponse.json({ error: t("ownerOnly") }, { status: 403 });
  }

  const result = await regenerateIntegrationKey({ projectId: id, integrationId });
  if (!result.ok) {
    return NextResponse.json(
      { error: t(result.errorKey) },
      { status: result.status }
    );
  }
  return NextResponse.json({ integration: result.integration, key: result.key });
}
