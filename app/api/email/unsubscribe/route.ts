import { NextResponse, type NextRequest } from "next/server";

import { verifyUnsubscribeToken } from "@/lib/server/product-email/unsubscribe-token";
import { applyUnsubscribe } from "@/lib/server/product-email/unsubscribe";

/**
 * Unsubscribes from one product email list (MIN-1217). The token names the
 * account and the list; it is the only authorization, and all it allows is
 * turning that list off.
 *
 * Two callers:
 * - a mail client's one-click unsubscribe (RFC 8058): `POST ?token=…` with the
 *   body `List-Unsubscribe=One-Click`, answered with JSON;
 * - the confirmation form of `/email/unsubscribe`, which posts `token` and
 *   `from=page` and is sent back to that page.
 *
 * There is no GET: link scanners open every URL of an email, and opening a
 * link must not unsubscribe anyone.
 */

export const runtime = "nodejs";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function pageUrl(request: NextRequest, token: string, failed: boolean): URL {
  const target = request.nextUrl.clone();
  target.pathname = "/email/unsubscribe";
  target.search = "";
  target.searchParams.set("token", token);
  if (failed) target.searchParams.set("state", "failed");
  return target;
}

export async function POST(request: NextRequest) {
  let token = request.nextUrl.searchParams.get("token");
  let fromPage = false;
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const posted = form?.get("token");
    if (typeof posted === "string" && posted) token = posted;
    fromPage = form?.get("from") === "page";
  }
  const grant = verifyUnsubscribeToken(token);
  if (!grant) {
    if (fromPage && token) return NextResponse.redirect(pageUrl(request, token, false), 303);
    return NextResponse.json({ error: "invalid_token" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  const ok = await applyUnsubscribe(grant);
  if (fromPage) return NextResponse.redirect(pageUrl(request, token!, !ok), 303);
  return ok
    ? NextResponse.json({ ok: true }, { headers: PRIVATE_HEADERS })
    : NextResponse.json({ error: "unsubscribe_failed" }, { status: 500, headers: PRIVATE_HEADERS });
}
