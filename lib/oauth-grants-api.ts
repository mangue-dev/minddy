"use client";

import { trackEvent } from "./analytics";
import { CODE_AGENT_CLIENT_PREFIX } from "./mcp-agents";

export interface OAuthGrant {
  id: string;
  client_id: string;
  client_name: string;
  /** Registry agent guessed from the client name (logo); null = unknown. */
  agent: string | null;
  scope: string;
  created_at: string;
  last_used_at: string | null;
}

/**
 * The agents the person connected to minddy themselves. A grant minddy's
 * desktop app made for a CLI it runs (MIN-1132) serves those sessions only:
 * the same CLI opened elsewhere still has no access.
 */
export function connectedAgents(grants: readonly OAuthGrant[]): Array<string | null> {
  return grants.filter((grant) => !grant.client_id.startsWith(CODE_AGENT_CLIENT_PREFIX)).map((grant) => grant.agent);
}

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      (data as { error?: string } | null)?.error || text.trim() || "Request failed";
    throw new Error(message);
  }
  return data as T;
}

export async function fetchOAuthGrantsApi(): Promise<{ grants: OAuthGrant[] }> {
  return parseJson(await fetch("/api/account/oauth-grants"));
}

export async function revokeOAuthGrantApi(grantId: string): Promise<void> {
  trackEvent("oauth_grant_revoked", {});
  await parseJson(
    await fetch(`/api/account/oauth-grants/${encodeURIComponent(grantId)}`, {
      method: "DELETE",
    })
  );
}
