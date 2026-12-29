const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * The private IPv4 ranges the server installer accepts for its HTTP mode
 * (`isPrivateIpv4` in scripts/self-hosting-install.mjs): 10/8, 172.16/12,
 * 192.168/16 and link-local 169.254/16.
 */
function isPrivateIpv4(hostname: string): boolean {
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) return false;
  const parts = hostname.split(".").map(Number);
  if (parts.some((part) => part > 255)) return false;
  return parts[0] === 10 ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 169 && parts[1] === 254);
}

/**
 * An unencrypted server on the local network: HTTP on a private IPv4
 * address. The desktop app connects to one only after the person confirms
 * the warning (MIN-1143).
 */
export function isPrivateHttpOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    return url.protocol === "http:" && isPrivateIpv4(url.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates and normalizes an origin entered in the desktop server picker.
 * HTTP is allowed on this computer, and on a private IPv4 address when the
 * caller passes `allowPrivateHttp` (the desktop app, whose server choice page
 * asks for confirmation first). The mobile shell keeps HTTPS only.
 */
export function normalizeDesktopServerOrigin(
  raw: unknown,
  { allowPrivateHttp = false }: { allowPrivateHttp?: boolean } = {},
): string {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new Error("Enter the server address, including https://.");
  }

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("Enter a complete address, such as https://minddy.example.com.");
  }

  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Enter the server origin only, without a path, query, or credentials.");
  }
  const hostname = url.hostname.toLowerCase();
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(hostname)) {
    return url.origin;
  }
  if (url.protocol === "http:" && allowPrivateHttp && isPrivateIpv4(hostname)) {
    return url.origin;
  }
  if (url.protocol !== "https:") {
    throw new Error(
      allowPrivateHttp
        ? "Remote servers must use HTTPS. HTTP is allowed only on this computer or a private IPv4 address."
        : "Remote servers must use HTTPS. HTTP is allowed only on this computer.",
    );
  }
  return url.origin;
}

/**
 * The self-hosted server a normalized origin stands for, or null when it is
 * minddy Cloud. Cloud's domain without `www.` is Cloud too: it only redirects
 * there, and the navigation guard would open that redirect in the browser as
 * another site (MIN-1288).
 */
export function selfHostedServerOrigin(origin: string, cloudOrigin: string): string | null {
  const apexOrigin = cloudOrigin.replace("://www.", "://");
  return origin === cloudOrigin || origin === apexOrigin ? null : origin;
}
