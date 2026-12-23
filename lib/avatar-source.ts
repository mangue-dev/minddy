/** Prefix distinguishing an uploaded image URL from a Lorelei seed. */
const UPLOADED_AVATAR_PREFIX = "uploaded:";
/** Public bucket containing normalized user avatar images. */
export const USER_AVATAR_BUCKET = "user-avatars";

/**
 * The teammates of the example workspace shown on the public pages. Their
 * portraits are files, so a page that repeats the same four faces dozens of
 * times loads each one once instead of carrying its drawing in every tag.
 */
export const DEMO_PORTRAIT_SEEDS = {
  alice: "alice",
  camille: "camille-aurora",
  noah: "noah",
  tom: "tom",
} as const;
const DEMO_PORTRAIT_PATH_RE = new RegExp(
  `^/marketing/portraits/(?:${Object.keys(DEMO_PORTRAIT_SEEDS).join("|")})\\.svg$`,
);

/** The avatar source of an example teammate, for the figures of the public pages. */
export function demoPortraitSource(name: keyof typeof DEMO_PORTRAIT_SEEDS): string {
  return uploadedAvatarSource(`/marketing/portraits/${name}.svg`);
}

/** Encodes a same-origin avatar route for legacy avatar-seed fields. */
export function uploadedAvatarSource(path: string): string {
  return `${UPLOADED_AVATAR_PREFIX}${path}`;
}

/**
 * Extracts a same-origin avatar path and rejects arbitrary external sources.
 * Public feedback pseudonyms also reach the avatar renderer as seeds, so merely
 * checking for `https:` would turn user-controlled text into a tracking request.
 */
export function uploadedAvatarUrl(source: string | null | undefined): string | null {
  if (!source?.startsWith(UPLOADED_AVATAR_PREFIX)) return null;
  try {
    const value = source.slice(UPLOADED_AVATAR_PREFIX.length);
    if (!value.startsWith("/")) return null;
    if (DEMO_PORTRAIT_PATH_RE.test(value)) return value;
    const url = new URL(value, "https://minddy.invalid");
    if (!/^\/api\/avatars\/[0-9a-f-]{36}$/i.test(url.pathname)) {
      return null;
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

/** External avatars and local upload previews must use image-fetching schemes. */
export function avatarImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const botAvatar = githubBotAvatarPath(value);
  if (botAvatar) return botAvatar;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
    if (url.protocol === "blob:") {
      const origin = new URL(url.pathname);
      if (origin.protocol === "https:" || origin.protocol === "http:") return url.href;
    }
  } catch {
    // Invalid or relative external sources fall back to the account portrait.
  }
  return null;
}

/** GitHub's own username rules: alphanumerics and single inner hyphens. */
const GITHUB_LOGIN = "[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}";
const GITHUB_USER_LOGIN_RE = new RegExp(`^${GITHUB_LOGIN}$`);
const GITHUB_BOT_LOGIN_RE = new RegExp(`^${GITHUB_LOGIN}\\[bot\\]$`);
/** Same-origin route that redirects to a GitHub App bot's avatar. */
const GITHUB_BOT_AVATAR_ROUTE = "/api/forge-avatars/github/";

/** A GitHub App bot login (`vercel[bot]`), checked against GitHub's rules. */
export function isGithubBotLogin(login: string | null | undefined): login is string {
  return !!login && GITHUB_BOT_LOGIN_RE.test(login);
}

/**
 * Portrait of a GitHub author, from their login alone. GitHub serves a
 * person's avatar at `github.com/<login>.png`; an App bot's avatar hangs off
 * its App id instead, so a bot login points at the same-origin route that
 * looks it up (app/api/forge-avatars/github/[login]). The login is checked
 * against GitHub's own username rules so mirrored text never becomes an
 * arbitrary URL. GitLab authors have no such route: null lets the caller fall
 * back to a generated portrait.
 */
export function githubAuthorAvatarUrl(
  provider: "github" | "gitlab" | null | undefined,
  login: string | null | undefined,
): string | null {
  if ((provider ?? "github") !== "github" || !login) return null;
  if (isGithubBotLogin(login)) return `${GITHUB_BOT_AVATAR_ROUTE}${encodeURIComponent(login)}`;
  if (!GITHUB_USER_LOGIN_RE.test(login)) return null;
  return `https://github.com/${login}.png?size=80`;
}

/** The bot avatar route, when `value` is exactly one (see above). */
function githubBotAvatarPath(value: string): string | null {
  if (!value.startsWith(GITHUB_BOT_AVATAR_ROUTE)) return null;
  const encoded = value.slice(GITHUB_BOT_AVATAR_ROUTE.length);
  try {
    return isGithubBotLogin(decodeURIComponent(encoded)) ? value : null;
  } catch {
    return null;
  }
}

/**
 * Whether a forge login is a bot account: GitHub suffixes app accounts with
 * `[bot]` (dependabot[bot]), and GitLab names project and group access-token
 * bots `project_<id>_bot…` / `group_<id>_bot…`. A bot's avatar is drawn
 * square, as the forges draw it, so it never passes for a person.
 */
export function isForgeBotLogin(login: string | null | undefined): boolean {
  if (!login) return false;
  return /\[bot\]$/i.test(login) || /^(?:project|group)_\d+_bot(?:_|$)/i.test(login);
}
