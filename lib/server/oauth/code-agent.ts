import "server-only";

import { createHash } from "node:crypto";

import { CODE_AGENT_CLIS, CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { CODE_AGENT_CLIENT_PREFIX } from "@/lib/mcp-agents";
import { getClient, registerClient } from "@/lib/server/oauth/clients";
import {
  ensureGrantWithActorKey, extendAccessToken, issueTokens, revokeMachineGrants, type GrantShare,
} from "@/lib/server/oauth/grants";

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
 * share: one per teammate, computer, CLI and project. A runner's owner has one
 * per project as well (MIN-1275), limited to that project once the runner was
 * ever shared: a teammate's CLI runs under the same account as the runner, so
 * what the runner may ask for, they may.
 */

export interface CodeAgentToken {
  /** Null when the token the app already holds was extended. */
  token: string | null;
  expiresIn: number;
}

/**
 * Stable per person, computer, CLI and project; reveals none of them. Access
 * limited to its project has an id of its own, so that a grant or a token
 * that reaches everything is never taken up again in its place.
 */
function clientIdOf(userId: string, deviceId: string, cli: CodeAgentCli, project: CodeAgentProject | null): string {
  const digest = createHash("sha256")
    .update([userId, deviceId, cli, ...(project ? [project.projectId] : []), ...(isLimited(project) ? ["limited"] : [])].join(":"))
    .digest("base64url");
  return `${CODE_AGENT_CLIENT_PREFIX}${digest.slice(0, 22)}`;
}

/** The project a machine's token is for (MIN-1275). */
export interface CodeAgentProject {
  projectId: string;
  /** The token reaches this project only. A share always does. */
  limited: boolean;
  /** The share it goes with, for a teammate's conversation (MIN-1215). */
  share: GrantShare | null;
}

function isLimited(project: CodeAgentProject | null): project is CodeAgentProject {
  return project !== null && (project.limited || project.share !== null);
}

/**
 * The token a CLI session uses. A grant holds one access token, shared by the
 * sessions of that CLI on that computer: while the app still holds a valid
 * one it is extended rather than replaced, which would cut the sessions
 * already running. The sessions of a runner share one per project.
 */
export async function issueCodeAgentToken({ userId, deviceId, cli, held, project = null }: {
  userId: string;
  deviceId: string;
  cli: CodeAgentCli;
  held: string | null;
  project?: CodeAgentProject | null;
}): Promise<CodeAgentToken | null> {
  // One computer, however its id is written: its grants are found again when it is removed.
  const machineId = deviceId.toLowerCase();
  const clientId = clientIdOf(userId, machineId, cli, project);
  if (held) {
    const expiresIn = await extendAccessToken({ token: held, userId, clientId });
    if (expiresIn !== null) return { token: null, expiresIn };
  }
  const client = await getClient(clientId)
    ?? await registerClient({ clientId, clientName: `${CODE_AGENT_CLI_LABELS[cli]} (minddy desktop)`, redirectUris: [] })
    // Another request registered it in between.
    ?? await getClient(clientId);
  if (!client) return null;
  const grant = await ensureGrantWithActorKey({
    userId, client,
    machine: {
      machineId,
      projectId: isLimited(project) ? project.projectId : null,
      share: project?.share ?? null,
    },
  });
  const pair = grant ? await issueTokens(grant.grantId) : null;
  return pair ? { token: pair.accessToken, expiresIn: pair.expiresIn } : null;
}

/**
 * Ends the MCP access a person's own CLIs have on one of their machines
 * (MIN-1275): all of it when the machine is removed, only what reaches every
 * project when it is first shared.
 */
export async function revokeCodeAgentGrants(userId: string, deviceId: string,
  { accountWide = false }: { accountWide?: boolean } = {}): Promise<void> {
  const machineId = deviceId.toLowerCase();
  await revokeMachineGrants({
    userId, machineId, accountWide,
    clientIds: CODE_AGENT_CLIS.map((cli) => clientIdOf(userId, machineId, cli, null)),
  });
}
