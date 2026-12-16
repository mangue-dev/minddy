import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { resolvePageActor } from "@/lib/server/page-actor";
import { pageWriteRefusal } from "@/lib/server/pages";
import { getServiceClient } from "@/lib/supabase-service";
import { FaviconError } from "@/lib/server/favicon";
import { PageFileError } from "@/lib/server/page-files";
import { IconFileError, MAX_ICON_UPLOAD_BYTES } from "@/lib/server/project-icon";
import { pageIconFromFile, pageIconFromSite } from "@/lib/server/page-icon-upload";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

type RouteContext = { params: Promise<{ id: string; pageId: string }> };

/**
 * POST /api/projects/[id]/pages/[pageId]/icon — an image icon for a page or a
 * database (MIN-1153), from a sent file (`multipart/form-data`, field `file`)
 * or from a site's favicon (`{ site_url }`). Answers `{ icon }`, the value the
 * client then saves as the page's icon. Who may change the page may do this.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id: projectId, pageId } = await params;
  const auth = await resolvePageActor(request, projectId, pageId);
  if (!auth.ok) return auth.response;
  const actor = auth.actor;
  const t = await getTranslations("ApiErrors");

  const refusal = await pageWriteRefusal(actor.id, projectId, "projectNotFound");
  if (refusal) {
    return NextResponse.json({ error: t(refusal.errorKey) }, { status: refusal.status });
  }

  const service = getServiceClient();
  const { data: page } = await service
    .from("pages")
    .select("id")
    .eq("id", pageId)
    .eq("project_id", projectId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!page) {
    return NextResponse.json({ error: t("pageNotFound") }, { status: 404 });
  }
  const target = { projectId, pageId, createdBy: actor.id };

  try {
    if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      // A sent image is decoded and re-encoded here: the limit is for the CPU.
      const refused = rateLimitRefusal(actor.rateKey, "icon-upload", { limit: 20 });
      if (refused) return refused;
      let file: unknown;
      try {
        file = (await request.formData()).get("file");
      } catch {
        return NextResponse.json({ error: t("iconInvalidFile") }, { status: 400 });
      }
      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json({ error: t("iconInvalidFile") }, { status: 400 });
      }
      if (file.size > MAX_ICON_UPLOAD_BYTES) {
        return NextResponse.json({ error: t("iconFileTooLarge") }, { status: 413 });
      }
      const icon = await pageIconFromFile(service, target, Buffer.from(await file.arrayBuffer()));
      return NextResponse.json({ icon });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
    }
    const siteUrl = (body as { site_url?: unknown })?.site_url;
    if (typeof siteUrl !== "string" || !siteUrl.trim() || siteUrl.length > 2000) {
      return NextResponse.json({ error: t("iconInvalidUrl") }, { status: 400 });
    }
    // A favicon import sends requests of its own: the page, then its icons.
    const refused = rateLimitRefusal(actor.rateKey, "icon-import", { limit: 10 });
    if (refused) return refused;
    const icon = await pageIconFromSite(service, target, siteUrl);
    return NextResponse.json({ icon });
  } catch (error) {
    if (error instanceof IconFileError) {
      const tooLarge = error.key === "tooLarge";
      return NextResponse.json({ error: t(tooLarge ? "iconFileTooLarge" : "iconInvalidFile") },
        { status: tooLarge ? 413 : 400 });
    }
    if (error instanceof FaviconError) {
      const invalid = error.key === "invalidUrl";
      return NextResponse.json({ error: t(invalid ? "iconInvalidUrl" : "iconNotFound") },
        { status: invalid ? 400 : 422 });
    }
    if (error instanceof PageFileError) {
      const key = error.status === 413 ? "pageFileTooLarge"
        : error.status === 507 ? "storageQuotaFull" : "databaseError";
      return NextResponse.json({ error: t(key) }, { status: error.status });
    }
    console.error("[api/pages/:id/icon] failed:", (error as Error).message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}
