/**
 * The preview of an external link shown while a Markdown link is hovered
 * (`components/link-preview-card.tsx`), as `GET /api/link-preview` returns it.
 */
export interface LinkCard {
  /** The page's address after redirects. */
  url: string;
  title: string | null;
  description: string | null;
  /** The page's social image, re-encoded by the server as a WebP data URL. */
  image: string | null;
  site_name: string | null;
  /** The same-origin favicon endpoint for the link's site. */
  favicon: string | null;
}

function httpLink(href: string | undefined): URL | null {
  if (!href) return null;
  try {
    const url = new URL(href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

/** Whether a link is an absolute http(s) address, the only kind with a card. */
export function isHttpLink(href: string | undefined): href is string {
  return httpLink(href) !== null;
}

/**
 * Whether a link is worth a preview card: an absolute http(s) address on
 * another site than the one rendering it. Links into minddy have their own
 * cards (mentions, the page panel).
 */
export function isPreviewableLink(href: string | undefined, currentOrigin: string): boolean {
  const url = httpLink(href);
  return url !== null && url.origin !== currentOrigin;
}

/** The address the cache and the request use: the fragment never reaches a server. */
export function linkCardKey(href: string): string {
  const url = new URL(href);
  url.hash = "";
  return url.toString();
}

const MAX_CACHED = 200;
const cache = new Map<string, LinkCard | null>();
const pending = new Map<string, Promise<LinkCard | null>>();
/** Set after a 401: a signed-out reader (the public manual, a board) gets no previews. */
let signedOut = false;

/** A card already fetched in this tab; `null` means the request failed. */
export function cachedLinkCard(key: string): LinkCard | null | undefined {
  return cache.get(key);
}

function remember(key: string, card: LinkCard | null) {
  cache.delete(key);
  cache.set(key, card);
  // Insertion order makes the first key the oldest.
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value as string);
}

/**
 * Fetches a link's card once per tab: concurrent hovers share one request and
 * a later hover reads the cache. A failure resolves to `null` (the card then
 * shows the hostname alone) and is remembered too, so a dead link is not
 * requested again on every hover. A rate-limited request is not remembered.
 */
export function loadLinkCard(key: string): Promise<LinkCard | null> {
  const cached = cache.get(key);
  if (cached !== undefined) return Promise.resolve(cached);
  if (signedOut) return Promise.resolve(null);
  const inFlight = pending.get(key);
  if (inFlight) return inFlight;

  const request = fetch(`/api/link-preview?url=${encodeURIComponent(key)}`, {
    credentials: "same-origin",
  })
    .then(async (response) => {
      if (response.status === 401) signedOut = true;
      if (response.status === 429) return null;
      const card = response.ok ? ((await response.json()) as LinkCard) : null;
      remember(key, card);
      return card;
    })
    .catch(() => null)
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

/** Test hook: forget every cached card and the signed-out state. */
export function resetLinkCardCache() {
  cache.clear();
  pending.clear();
  signedOut = false;
}
