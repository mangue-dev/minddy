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
 * Codex: the `config` of `thread/start` and `thread/resume`. Dotted keys add
 * to the person's table of servers; a nested object would replace it.
 */
export function codexMcpConfig(server: CodeMcpServer): Record<string, unknown> {
  const key = `mcp_servers.${MCP_SERVER_NAME}`;
  return { [`${key}.url`]: server.url, [`${key}.http_headers`]: authorization(server), [`${key}.enabled`]: true };
}

/** Codex, with `mcpAlone` (MIN-1215): a whole table, which replaces the person's servers. */
export function codexAloneMcpConfig(server: CodeMcpServer | null): Record<string, unknown> {
  return { mcp_servers: server
    ? { [MCP_SERVER_NAME]: { url: server.url, http_headers: authorization(server), enabled: true } }
    : {} };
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
