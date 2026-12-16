import "server-only";
import { GITHUB_API_BASE, GITHUB_API_VERSION, USER_AGENT } from "@/lib/server/git/github-rest";
import { isGithubBotLogin } from "@/lib/avatar-source";

/** GitHub serves every account avatar, app bots included, from this host. */
const AVATAR_HOST = "avatars.githubusercontent.com";
const FOUND_TTL_MS = 24 * 60 * 60 * 1000;
const MISSING_TTL_MS = 60 * 60 * 1000;
const LOOKUP_TIMEOUT_MS = 3000;
/** A handful of bots comment on a repository: the cache never grows large. */
const MAX_ENTRIES = 500;

const cache = new Map<string, { url: string | null; expires: number }>();

/**
 * The avatar of a GitHub App bot (`vercel[bot]`). Unlike a person's, it has no
 * address derived from the login: GitHub draws it from the App, at
 * `avatars.githubusercontent.com/in/<app id>`. The public user endpoint names
 * it, so one lookup per bot and per day is enough. Returns null when GitHub is
 * unreachable or the login is not a bot, so the caller falls back to a
 * generated portrait.
 */
export async function resolveGithubBotAvatar(login: string): Promise<string | null> {
  if (!isGithubBotLogin(login)) return null;
  const key = login.toLowerCase();
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return cached.url;

  let url: string | null = null;
  try {
    const response = await fetch(`${GITHUB_API_BASE}/users/${encodeURIComponent(login)}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": GITHUB_API_VERSION,
        "User-Agent": USER_AGENT,
      },
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      cache: "no-store",
    });
    if (response.ok) {
      const body = (await response.json()) as { avatar_url?: unknown };
      url = safeAvatarUrl(body.avatar_url);
    }
  } catch {
    // Offline instance, timeout or rate limit: the portrait falls back.
  }

  if (cache.size >= MAX_ENTRIES) cache.clear();
  cache.set(key, { url, expires: now + (url ? FOUND_TTL_MS : MISSING_TTL_MS) });
  return url;
}

/** Only an https avatar on GitHub's avatar host is ever redirected to. */
export function safeAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== AVATAR_HOST) return null;
    url.searchParams.set("s", "80");
    return url.href;
  } catch {
    return null;
  }
}

export function __clearGithubBotAvatarCacheForTests(): void {
  cache.clear();
}
