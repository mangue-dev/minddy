import "server-only";

import sharp from "sharp";
import { IMAGE_INPUT_LIMITS, isRasterImage } from "@/lib/server/image-input";
import { isSensitiveLinkUrl, parseLinkCardMeta } from "@/lib/server/link-card-meta";
import { SafeFetchError, safeFetch } from "@/lib/server/safe-fetch";
import { markdownLinkIconUrl } from "@/lib/markdown-link";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { LinkCard } from "@/lib/link-card";

/**
 * The card shown while a Markdown link is hovered: the page's title,
 * description, site name and social image.
 *
 * The page and its image are requested through
 * [safe-fetch.ts](./safe-fetch.ts) only (http(s), public addresses pinned on
 * the socket, each redirect re-validated, one deadline, a byte cap), as the
 * link resources of a project are (MIN-184, MIN-742).
 *
 * The image is never handed to the browser as a third-party address: reading
 * a link must not send the reader's browser to a server its author chose
 * (MIN-1106). It is decoded here, checked to be a raster image, shrunk and
 * re-encoded as WebP, and travels as a data URL. No fetched byte reaches the
 * client unchanged.
 */

const MAX_HTML_BYTES = 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 6_000;
const MAX_REDIRECTS = 3;
const USER_AGENT = `${SITE_NAME}-link-preview/1.0 (+${SITE_URL})`;
const IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
/** The card is 320 CSS px wide: twice that for dense screens. */
const IMAGE_WIDTH = 640;
const IMAGE_HEIGHT = 400;
/** A re-encoded image heavier than this stays out of the response. */
const MAX_IMAGE_DATA_URL_BYTES = 160 * 1024;

/** The link cannot be previewed at all: unsupported, private or unresolvable. */
export class LinkCardUrlError extends Error {
  constructor() {
    super("invalidUrl");
  }
}

function fetchOptions(maxBytes: number, onOverflow: "error" | "truncate") {
  return {
    maxBytes,
    onOverflow,
    maxRedirects: MAX_REDIRECTS,
    timeoutMs: FETCH_TIMEOUT_MS,
    headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" },
  };
}

function mimeOf(contentType: string | null): string {
  return contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
}

async function previewImageDataUrl(imageUrl: string): Promise<string | null> {
  try {
    const response = await safeFetch(imageUrl, fetchOptions(MAX_IMAGE_BYTES, "error"));
    if (!response.ok || !IMAGE_MIME.has(mimeOf(response.headers.get("content-type")))) return null;
    // libvips picks its loader from the bytes, not the declared type.
    if (!isRasterImage(response.bytes)) return null;
    const webp = await sharp(response.bytes, IMAGE_INPUT_LIMITS)
      .rotate()
      .resize(IMAGE_WIDTH, IMAGE_HEIGHT, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer();
    const dataUrl = `data:image/webp;base64,${webp.toString("base64")}`;
    return dataUrl.length <= MAX_IMAGE_DATA_URL_BYTES ? dataUrl : null;
  } catch {
    return null;
  }
}

/**
 * Reads a link's page once and describes it. Throws {@link LinkCardUrlError}
 * only for an address that can never be previewed; an unreachable page, a
 * file that is not HTML or a page without tags gives a card with empty fields,
 * which the client draws as the hostname alone.
 */
export async function resolveLinkCard(link: URL): Promise<LinkCard> {
  const card: LinkCard = {
    url: link.toString(),
    title: null,
    description: null,
    image: null,
    site_name: null,
    favicon: markdownLinkIconUrl(link.toString()),
  };
  if (isSensitiveLinkUrl(link)) return card;

  let html: string | null = null;
  let pageUrl = link;
  try {
    const response = await safeFetch(link, fetchOptions(MAX_HTML_BYTES, "truncate"));
    pageUrl = response.url;
    const mime = mimeOf(response.headers.get("content-type"));
    if (response.ok && (!mime || mime.includes("html"))) html = response.bytes.toString("utf8");
  } catch (err) {
    if (err instanceof SafeFetchError && err.reason === "url") throw new LinkCardUrlError();
    return card;
  }
  if (!html) return card;

  const meta = parseLinkCardMeta(html, pageUrl);
  return {
    ...card,
    url: pageUrl.toString(),
    title: meta.title,
    description: meta.description,
    site_name: meta.siteName,
    image: meta.image ? await previewImageDataUrl(meta.image) : null,
  };
}
