/* Client-safe MCP connection shape and helpers. Keep this module free of
   validation schemas: lib/mcp-client.ts builds zod schemas at import, and a
   value import from it would ship the whole zod runtime with the composer. */

export interface McpConnection {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  has_token: boolean;
  has_headers: boolean;
  transport: "http" | "sse";
  auth_mode: "none" | "bearer" | "oauth";
  oauth_connected: boolean;
  created_at: string;
}

export function mcpConnectionNeedsAuth(connection: {
  auth_mode: McpConnection["auth_mode"];
  oauth_connected: boolean;
  has_token?: boolean;
}): boolean {
  return connection.auth_mode === "oauth"
    ? !connection.oauth_connected
    : connection.auth_mode === "bearer" && !connection.has_token;
}

export function mcpSettingsHref(connectionId?: string): string {
  const params = new URLSearchParams({ tab: "mcp" });
  if (connectionId) params.set("mcp_connection", connectionId);
  return `/settings?${params}`;
}

/**
 * Whether an MCP endpoint names this computer or a private network by its
 * address: loopback, a private or link-local IP literal, or a host name only
 * a local network resolves (`.local`, `.internal`, `.localhost`, one label).
 * minddy calls MCP servers from its own server and only reaches public
 * addresses, so these get their own explanation rather than the generic
 * "public HTTPS address" one (MIN-861). It names the case for a message; the
 * server's address check stays the guard.
 */
export function isPrivateNetworkEndpoint(value: string): boolean {
  let hostname: string;
  try {
    hostname = new URL(value.trim()).hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return false;
  }
  if (!hostname) return false;
  if (hostname.startsWith("[")) {
    const address = hostname.slice(1, -1);
    return address === "::1" || /^f[cd]|^fe[89ab]/.test(address) || address.startsWith("::ffff:");
  }
  const octets = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(hostname);
  if (octets) {
    const [first, second] = [Number(octets[1]), Number(octets[2])];
    return first === 127 || first === 10 || first === 0 ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) ||
      (first === 169 && second === 254) ||
      (first === 100 && second >= 64 && second <= 127);
  }
  return !hostname.includes(".") ||
    /\.(local|localhost|internal|lan|home\.arpa)$/.test(hostname);
}
