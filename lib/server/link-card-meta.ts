import "server-only";

import { extractMetaContent, extractTitleText } from "@/lib/server/html-meta";

/**
 * What a page says about itself, for the card shown while a Markdown link is
 * hovered: its Open Graph and Twitter card tags, with the HTML `<title>` and
 * `description` as fallbacks.
 *
 * Pure and linear in the size of the page: every read goes through
 * [html-meta.ts](./html-meta.ts), which never backtracks on hostile HTML.
 */

const MAX_TITLE_CHARS = 300;
const MAX_DESCRIPTION_CHARS = 500;
const MAX_SITE_NAME_CHARS = 100;
const MAX_IMAGE_URL_LENGTH = 2048;

export interface LinkCardMeta {
  title: string | null;
  description: string | null;
  /** Absolute http(s) address of the page's social image, or null. */
  image: string | null;
  siteName: string | null;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  middot: "·",
  bull: "•",
  copy: "©",
  reg: "®",
  trade: "™",
};

/**
 * Decodes the entities a title or description commonly carries. The result
 * ends up in a React text node, never in HTML, so an unknown entity simply
 * stays as written.
 */
export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,8});/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1] === "x" || entity[1] === "X"
        ? Number.parseInt(entity.slice(2), 16)
        : Number.parseInt(entity.slice(1), 10);
      // Control characters and lone surrogates are not text worth showing.
      if (!Number.isFinite(code) || code < 0x20 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
        return match;
      }
      return String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function cleanText(raw: string | null, maxChars: number): string | null {
  if (raw == null) return null;
  const text = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.length > maxChars ? `${text.slice(0, maxChars - 1).trimEnd()}…` : text;
}

function firstMeta(html: string, names: readonly string[]): string | null {
  for (const name of names) {
    const value = extractMetaContent(html, name);
    if (value?.trim()) return value;
  }
  return null;
}

/**
 * Resolves an image reference against the page that declared it. Only a
 * public-looking http(s) address without credentials is kept: a `data:` or
 * `javascript:` value, or one too long to be an address, is dropped.
 */
export function resolvePreviewImageUrl(raw: string, pageUrl: string | URL): string | null {
  const value = decodeHtmlEntities(raw.trim());
  if (!value || value.length > MAX_IMAGE_URL_LENGTH) return null;
  let url: URL;
  try {
    url = new URL(value, pageUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  const href = url.toString();
  return href.length > MAX_IMAGE_URL_LENGTH ? null : href;
}

const IMAGE_META = ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"] as const;

/** Reads the card's fields from a page's HTML. */
export function parseLinkCardMeta(html: string, pageUrl: string | URL): LinkCardMeta {
  let image: string | null = null;
  for (const name of IMAGE_META) {
    const raw = extractMetaContent(html, name);
    image = raw ? resolvePreviewImageUrl(raw, pageUrl) : null;
    if (image) break;
  }

  return {
    title: cleanText(
      firstMeta(html, ["og:title", "twitter:title"]) ?? extractTitleText(html),
      MAX_TITLE_CHARS,
    ),
    description: cleanText(
      firstMeta(html, ["og:description", "twitter:description", "description"]),
      MAX_DESCRIPTION_CHARS,
    ),
    image,
    siteName: cleanText(firstMeta(html, ["og:site_name", "application-name"]), MAX_SITE_NAME_CHARS),
  };
}

/** Query parameters whose name says the link carries a secret or an action. */
const SENSITIVE_PARAM = /token|secret|signature|^sig$|password|passwd|auth|^code$|otp|magic|session|^key$|apikey|api_key|x-amz-|unsubscribe|confirm|reset|invite/i;
/** Path segments that act when requested rather than describe a page. */
const SENSITIVE_PATH = /\/(?:logout|log-out|signout|sign-out|unsubscribe|confirm|verify|activate|reset-password|magic-link|invite)(?:[/?#.]|$)/i;

/**
 * Whether requesting the link could spend a one-time token or perform an
 * action (a magic sign-in link, an unsubscribe or confirmation link, a signed
 * download). Hovering must never do that on the reader's behalf, so such a
 * link gets the card without its page being read.
 */
export function isSensitiveLinkUrl(url: URL): boolean {
  for (const name of url.searchParams.keys()) {
    if (SENSITIVE_PARAM.test(name)) return true;
  }
  return SENSITIVE_PATH.test(url.pathname);
}
