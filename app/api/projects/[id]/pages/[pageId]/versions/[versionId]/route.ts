import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { requireMember } from "@/lib/server/page-actor";
import { getPageVersion } from "@/lib/server/page-versions";

type RouteContext = {
  params: Promise<{ id: string; pageId: string; versionId: string }>;
};

/** GET — A version, including body: what the read-only preview goes up. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { pageId, versionId } = await params;
  // History is the project's: a share guest never reads or restores it.
  const auth = await requireMember(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const result = await getPageVersion(pageId, versionId, auth.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  return NextResponse.json(result.data);
}
