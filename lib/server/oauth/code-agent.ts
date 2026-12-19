import "server-only";

import { createHash } from "node:crypto";

import { CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { CODE_AGENT_CLIENT_PREFIX } from "@/lib/mcp-agents";
import { getClient, registerClient } from "@/lib/server/oauth/clients";
import { ensureGrantWithActorKey, extendAccessToken, issueTokens, type GrantShare } from "@/lib/server/oauth/grants";

/**
 * The MCP access minddy gives the CLIs it runs (MIN-1132). The desktop app
 * asks for it in the name of the person signed in there, so no browser
 * consent takes place: the person started the CLI from minddy.
 *
 * It is an ordinary OAuth grant, one per person, computer and CLI. It shows
 * in Settings → Connected apps, where it can be revoked, and its actor key
 * attributes what the CLI does. Its client has no redirect URI, so nobody
 * else can go through the consent page with it, and the refresh token is
 * never handed out.
 *
 * A teammate's conversation on a shared runner (MIN-1215) gets a grant of the
 * teammate's own, limited to the conversation's project and tied to the
 * share: one per teammate, computer, CLI and project.
 */

export interface CodeAgentToken {
  /** Null when the token the app already holds was extended. */
  token: string | null;
  expiresIn: number;
}

/** Stable per person, computer, CLI and limiting project; reveals none of them. */
function clientIdOf(userId: string, deviceId: string, cli: CodeAgentCli, projectId: string | null): string {
  const digest = createHash("sha256")
    .update(projectId ? `${userId}:${deviceId}:${cli}:${projectId}` : `${userId}:${deviceId}:${cli}`)
    .digest("base64url");
  return `${CODE_AGENT_CLIENT_PREFIX}${digest.slice(0, 22)}`;
}

/**
 * The token a CLI session uses. A grant holds one access token, shared by the
 * sessions of that CLI on that computer: while the app still holds a valid
 * one it is extended rather than replaced, which would cut the sessions
 * already running.
 */
export async function issueCodeAgentToken({ userId, deviceId, cli, held, share = null }: {
  userId: string;
  deviceId: string;
  cli: CodeAgentCli;
  held: string | null;
  /** Limits the grant to a shared runner's project (MIN-1215). */
  share?: GrantShare | null;
}): Promise<CodeAgentToken | null> {
  const clientId = clientIdOf(userId, deviceId, cli, share?.projectId ?? null);
  if (held) {
    const expiresIn = await extendAccessToken({ token: held, userId, clientId });
    if (expiresIn !== null) return { token: null, expiresIn };
  }
  const client = await getClient(clientId)
    ?? await registerClient({ clientId, clientName: `${CODE_AGENT_CLI_LABELS[cli]} (minddy desktop)`, redirectUris: [] })
    // Another request registered it in between.
    ?? await getClient(clientId);
  if (!client) return null;
  const grant = await ensureGrantWithActorKey({ userId, client, share });
  const pair = grant ? await issueTokens(grant.grantId) : null;
  return pair ? { token: pair.accessToken, expiresIn: pair.expiresIn } : null;
}
