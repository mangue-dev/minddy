"use client";

import { useQuery } from "@tanstack/react-query";
import type { McpConnection } from "@/lib/mcp-connection";

export const MCP_CONNECTIONS_QUERY_KEY = ["account-mcp-connections"];

interface McpConnectionsResponse {
  connections: McpConnection[];
  callback_url: string;
}

export const mcpConnectionsQueryOptions = (userId: string | undefined) => ({
  queryKey: [...MCP_CONNECTIONS_QUERY_KEY, userId],
  queryFn: async (): Promise<McpConnectionsResponse> => {
    const response = await fetch("/api/account/mcp-connections");
    if (!response.ok) throw new Error("Could not load MCP connections");
    return response.json();
  },
});

/** Share account metadata between settings and the Numo composer. */
export function useMcpConnections(userId: string | undefined) {
  return useQuery({
    ...mcpConnectionsQueryOptions(userId),
    enabled: !!userId,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
