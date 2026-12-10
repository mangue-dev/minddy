import { NextResponse, type NextRequest } from "next/server";
import { MAX_LINK_URL_LENGTH } from "@/lib/server/attachments";
import { resolveFavicon } from "@/lib/server/favicon";
import { getClientIp } from "@/lib/server/request-ip";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";

const ICON_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
const FALLBACK_CACHE = "public, max-age=3600, stale-while-revalidate=86400";
const GLOBE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#0085FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20"/></svg>`;

function iconResponse(body: BodyInit, contentType: string, cacheControl: string) {
  return new NextResponse(body, {
    headers: {
      "Cache-Control": cacheControl,
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** `fallback=none` asks for a 404 instead of the globe, so a figure with its
 * own fallback (an MCP connection's plug, MIN-1036) can draw it. */
function fallbackResponse(request: NextRequest) {
  if (request.nextUrl.searchParams.get("fallback") === "none") {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": FALLBACK_CACHE },
    });
  }
  return iconResponse(GLOBE, "image/svg+xml; charset=utf-8", FALLBACK_CACHE);
}

/** Resolve a site favicon without exposing the visitor to a third-party request. */
/**
 * The site whose icon is asked for, or null. Callers send an origin only
 * (lib/markdown-link.ts, lib/mcp-catalog.ts); a path or query would let an
 * anonymous caller make the server request any page (MIN-1106).
 */
function requestedOrigin(raw: string | null): string | null {
  if (!raw || raw.length > MAX_LINK_URL_LENGTH) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const url = requestedOrigin(request.nextUrl.searchParams.get("url"));
  if (!url) return fallbackResponse(request);

  const rate = checkSessionRateLimit(
    `ip:${getClientIp(request)}`,
    "markdown-link-icon",
    { limit: 60 },
  );
  if (!rate.allowed) return fallbackResponse(request);

  try {
    const icon = await resolveFavicon(url);
    return iconResponse(new Uint8Array(icon.bytes), icon.contentType, ICON_CACHE);
  } catch {
    return fallbackResponse(request);
  }
}
