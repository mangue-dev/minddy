import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeMcpServer } from "@/lib/code-agent/mcp-server";
import { mcpEndpoint } from "@/lib/mcp-agents";

/**
 * Where the main process gets the MCP access it hands to each CLI session
 * (MIN-1132): the selected server issues a token to the person signed in to
 * the window. Tokens stay in memory; the page never receives them.
 *
 * The sessions of one CLI share a token, so the one held is sent along and
 * the server extends it. A revoked or expired one, or one of another
 * account, is replaced.
 */

export interface CodeMcpAccessDeps {
  deviceId(): string;
  /** Posts JSON to the server with the window's session. */
  post(url: string, body: unknown): Promise<{ status: number; body: unknown }>;
}

const TOKEN_PATH = "/api/code-sessions/mcp-token";
const TOKEN = /^mdyat_[A-Za-z0-9_-]{20,190}$/;

export class CodeMcpAccess {
  private readonly tokens = new Map<string, string>();
  /** One request at a time per server and CLI: two at once would replace each other's token. */
  private readonly requests = new Map<string, Promise<CodeMcpServer | null>>();

  constructor(private readonly deps: CodeMcpAccessDeps) {}

  /** minddy's server for a session of this CLI, or null when no token could be had. */
  server(origin: string, cli: CodeAgentCli): Promise<CodeMcpServer | null> {
    const key = `${origin} ${cli}`;
    const request = (this.requests.get(key) ?? Promise.resolve(null))
      .then(() => this.issue(key, origin, cli))
      // Offline, or a server without the route: the session starts without minddy's tools.
      .catch(() => null);
    this.requests.set(key, request);
    void request.then(() => {
      if (this.requests.get(key) === request) this.requests.delete(key);
    });
    return request;
  }

  private async issue(key: string, origin: string, cli: CodeAgentCli): Promise<CodeMcpServer | null> {
    const held = this.tokens.get(key) ?? null;
    const response = await this.deps.post(`${origin}${TOKEN_PATH}`, { cli, deviceId: this.deps.deviceId(), held });
    if (response.status !== 200) return null;
    const issued = (response.body as { token?: unknown } | null)?.token;
    const token = issued === null ? held : typeof issued === "string" && TOKEN.test(issued) ? issued : null;
    if (!token) return null;
    this.tokens.set(key, token);
    return { url: mcpEndpoint(origin, undefined, false), token };
  }
}
