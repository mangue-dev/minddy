import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { resolvePageActor } from "@/lib/server/page-actor";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { exportPage } from "@/lib/server/pages-export";

type RouteContext = { params: Promise<{ id: string; pageId: string }> };

/**
 * GET /api/projects/[id]/pages/[pageId]/export — take a page (MIN-283).
 *
 * `?scope=branch` takes the page AND its subpages, and then returns a `.zip`:
 * one file per page, nesting in folders, rewritten sub-page blocks
 * into relative links. Without it, there would be only one `.md` file.
 * `?format=csv` takes a database's entries as one `.csv` table (MIN-1079).
 *
 * The PDF has no route: it goes through the browser printing on the view
 * (`@media print` sheet, see app/globals.css). A PDF rendering engine in a
 * server function, it is a packet of several hundred megabytes, a
 * cold start time and a second definition of the layout to
 * hold — to produce what the browser already produces, from the document
 * which is right on screen.
 *
 * The guest of a share link exports too (MIN-1060): what they read on screen,
 * in a file. Their archive holds the pages of the link and nothing else.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id, pageId } = await params;
  const auth = await resolvePageActor(request, id, pageId);
  if (!auth.ok) return auth.response;
  const { actor } = auth;
  // A guest has no account to answer for the cost of building archives: their
  // exports are counted per link and address.
  if (actor.kind === "guest") {
    const rl = checkSessionRateLimit(actor.rateKey, "page-export-guest", { limit: 20 });
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
    }
  }
  const t = await getTranslations("ApiErrors");

  const result = await exportPage({
    pageId,
    actorId: actor.id,
    guest: actor.kind === "guest" ? actor : null,
    branch: request.nextUrl.searchParams.get("scope") === "branch",
    format: request.nextUrl.searchParams.get("format") === "csv" ? "csv" : undefined,
  });
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }

  // `filename*` in UTF-8: page titles carry accents and
  // emojis, and a bare `filename=` would make them unreadable on the browser side.
  return new NextResponse(result.body as unknown as BodyInit, {
    headers: {
      "Content-Type": result.contentType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(result.fileName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
