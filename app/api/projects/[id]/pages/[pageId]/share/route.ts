import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { requireMember } from "@/lib/server/page-actor";
import { listShareGuests, revokeShareGuest } from "@/lib/server/share-guests";
import {
  deletePageShare,
  getPageShare,
  managedPageShare,
  upsertPageShare,
} from "@/lib/server/view-shares";
import { isShareAccess } from "@/lib/share-access";
import type { ShareAccess } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string; pageId: string }> };

/**
 * PUBLICATION of a page (MIN-283) — one more target for sharing
 * public of MIN-26, therefore the same route form as `/api/views/[id]/share`:
 * GET status, PUT publish or re-set, DELETE unpublish.
 *
 * The `projectId` of the URL is not reread here: access is controlled on the
 * PAGE project (lib/server/view-shares.ts), which is the only truth —
 * accepting a project id in the path and relying on it would open exactly the
 * hole that the verification by the page closes.
 */

// Password terminal, aligned with the view sharing route (MIN-118):
// scrypt hashes what it is given, and refusal is better than truncation
// silent — a truncated password would never unlock anything.
const MAX_PASSWORD_LENGTH = 256;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { pageId } = await params;
  const auth = await requireMember(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const result = await getPageShare(pageId, auth.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  // Everyone who joined the link with a name, whatever its settings are now:
  // the surface that manages the link shows them as its history.
  let guests: Awaited<ReturnType<typeof listShareGuests>> = [];
  if (result.share) {
    try {
      const managed = await managedPageShare(pageId, auth.user.id);
      if (managed) {
        guests = await listShareGuests({
          id: managed.shareId, generation: managed.generation, projectId: managed.projectId,
          disabled: managed.disabled,
        }, auth.user.id);
      }
    } catch {
      console.error("[api/pages/:id/share] guest list failed");
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }
  return NextResponse.json({ share: result.share, guests });
}

/**
 * PUT — publish (or re-set): { level, access?, password?, include_children? }.
 *
 * `access` is what the link lets a visitor do: read, comment or edit. Only a
 * password-protected link grants more than reading (MIN-1065).
 *
 * No indexing settings: a published page always has `noindex`. THE
 * link IS the secret (see the `page_shares_no_indexing` migration).
 */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { pageId } = await params;
  const auth = await requireMember(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const { level, access, password, include_children } = (body ?? {}) as {
    level?: unknown;
    access?: unknown;
    password?: unknown;
    include_children?: unknown;
  };
  if (level !== "password" && level !== "public") {
    return NextResponse.json({ error: t("invalidShareLevel") }, { status: 400 });
  }
  if (access !== undefined && !isShareAccess(access)) {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
  if (typeof password === "string" && password.length > MAX_PASSWORD_LENGTH) {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
  if (include_children !== undefined && typeof include_children !== "boolean") {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }

  const result = await upsertPageShare({
    pageId,
    actorId: auth.user.id,
    level,
    access: access as ShareAccess | undefined,
    password: typeof password === "string" ? password : undefined,
    includeChildren: include_children as boolean | undefined,
  });
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  return NextResponse.json({ share: result.share });
}

/**
 * DELETE — stop sharing: the link stops responding immediately.
 *
 * With `?guest=<id>`, remove that one guest instead: their session ends, the
 * link and the other guests are untouched.
 */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { pageId } = await params;
  const auth = await requireMember(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const guestId = request.nextUrl.searchParams.get("guest");
  if (guestId !== null) {
    if (!UUID.test(guestId)) {
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
    }
    const managed = await managedPageShare(pageId, auth.user.id);
    if (!managed) return NextResponse.json({ error: t("pageNotFound") }, { status: 404 });
    if (!(await revokeShareGuest(managed.shareId, guestId, auth.user.id))) {
      return NextResponse.json({ error: t("pageNotFound") }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  const result = await deletePageShare(pageId, auth.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
