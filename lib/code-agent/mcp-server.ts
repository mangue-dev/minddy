import { MCP_SERVER_NAME } from "@/lib/mcp-agents";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "./capabilities";
import type { CodeEventInput } from "./events";

/**
 * minddy's MCP server as one CLI session gets it (MIN-1132). It is passed
 * over the CLI's own channel (stdin or its local API) for that session only:
 * nothing is written in the CLI's configuration, and the token appears
 * neither in an argument list nor in the environment, which the commands the
 * agent runs would inherit.
 */
export interface CodeMcpServer {
  url: string;
  token: string;
}

const authorization = (server: CodeMcpServer) => ({ Authorization: `Bearer ${server.token}` });

/** Claude Code: the `servers` of `mcp_set_servers`. */
export function claudeMcpServers(server: CodeMcpServer): Record<string, unknown> {
  return { [MCP_SERVER_NAME]: { type: "http", url: server.url, headers: authorization(server) } };
}

/**
 * The name minddy's server takes in a Codex thread. Codex merges it into an
 * entry of the same name, whose own token would then be sent in place of the
 * session's: with one there, minddy's takes another name (MIN-1275).
 */
export function codexMcpName(own: readonly string[]): string {
  if (!own.includes(MCP_SERVER_NAME)) return MCP_SERVER_NAME;
  let name = `${MCP_SERVER_NAME}_session`;
  for (let index = 2; own.includes(name); index += 1) name = `${MCP_SERVER_NAME}_session_${index}`;
  return name;
}

/**
 * Codex: the `config` of `thread/start` and `thread/resume`. Codex merges it
 * into the person's own, whose servers are `own`: the person's `minddy` entry
 * gives way to the session's, and with `alone` (MIN-1215) every server of
 * theirs is turned off by name, along with the plugins and the account's apps,
 * which bring servers `own` does not list.
 */
export function codexMcpConfig(server: CodeMcpServer | null, own: readonly string[], alone = false): Record<string, unknown> {
  const off = alone ? own : server ? own.filter((name) => name === MCP_SERVER_NAME) : [];
  const servers = {
    ...Object.fromEntries(off.map((name) => [name, { enabled: false }])),
    ...(server ? { [codexMcpName(own)]: { url: server.url, http_headers: authorization(server), enabled: true } } : {}),
  };
  return {
    ...(alone ? { features: { apps: false, plugins: false } } : {}),
    ...(Object.keys(servers).length ? { mcp_servers: servers } : {}),
  };
}

/** OpenCode: the body of `POST /mcp`. `oauth: false` keeps a refused token from opening a sign-in. */
export function opencodeMcpServer(server: CodeMcpServer): Record<string, unknown> {
  return { name: MCP_SERVER_NAME,
    config: { type: "remote", url: server.url, enabled: true, oauth: false, headers: authorization(server) } };
}

/** OpenCode 2: the body of `PUT /api/experimental/mcp/{name}`, under `MCP_SERVER_NAME`. */
export function opencodeV2McpConfig(server: CodeMcpServer): Record<string, unknown> {
  return { config: { type: "remote", url: server.url, oauth: false, headers: authorization(server) } };
}

/** The session runs without minddy's tools. It is said, and the conversation goes on. */
export function mcpUnavailable(cli: CodeAgentCli, detail?: string | null): CodeEventInput {
  return { type: "error", code: "mcp_unavailable",
    message: `${CODE_AGENT_CLI_LABELS[cli]} could not connect to minddy${detail ? `: ${detail.slice(0, 500)}` : "."}` };
}
