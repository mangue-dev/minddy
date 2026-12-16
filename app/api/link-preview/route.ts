import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { MAX_LINK_URL_LENGTH } from "@/lib/server/attachments";
import { LinkCardUrlError, resolveLinkCard } from "@/lib/server/link-card";

/** The browser keeps a card for an hour; no shared cache ever stores one. */
const CARD_CACHE = "private, max-age=3600";

/**
 * The link to preview, or null. Only an absolute http(s) address without
 * credentials; the fragment is dropped, since no server ever sees it.
 */
function requestedLink(raw: string | null): URL | null {
  if (!raw || raw.length > MAX_LINK_URL_LENGTH) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

/**
 * GET /api/link-preview?url=… → LinkCard (`lib/link-card.ts`)
 *
 * The card shown while a link rendered from Markdown is hovered: title,
 * description, site name and social image of the page. Links appear outside
 * any project (Numo, the inbox, the manual), so the route asks for a signed-in
 * user rather than project access; it writes nothing and reads nothing of the
 * account.
 *
 * Every call makes the server request a page chosen by someone else, so it is
 * rate limited per user, and `lib/server/link-card.ts` holds the anti-SSRF
 * guards. A public page that cannot be read still answers 200 with empty
 * fields; only an address that can never be previewed is a 400.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const link = requestedLink(request.nextUrl.searchParams.get("url"));
  if (!link) {
    return NextResponse.json({ error: t("linkInvalidUrl") }, { status: 400 });
  }

  const rate = checkSessionRateLimit(auth.user.id, "link-card", { limit: 40 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rate.retryAfter },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  try {
    const card = await resolveLinkCard(link);
    return NextResponse.json(card, { headers: { "Cache-Control": CARD_CACHE } });
  } catch (err) {
    if (err instanceof LinkCardUrlError) {
      return NextResponse.json({ error: t("linkInvalidUrl") }, { status: 400 });
    }
    console.error("[api/link-preview] failed:", err);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}
