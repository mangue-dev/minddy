import { NextResponse, type NextRequest } from "next/server";

import { getDeploymentEdition } from "@/lib/env";
import { getAuthedAdmin } from "@/lib/server/admin";
import { retryForgeRelayProvisioning } from "@/lib/server/forge-relay/provisioning";
import { gitChannelStatus } from "@/lib/server/forge-relay/status";

/**
 * The Git section of Administration → Instance (MIN-854), self-hosted only.
 *
 * GET: how the instance reaches GitHub and GitLab (its own app, the managed
 * relay or nothing) and the state of the relay identity.
 *
 * POST { action: "register" }: registers the instance with the relay now
 * instead of at the next connect, skipping the retry delay. It sends what a
 * first connect would send (a public key and the instance's host name), and
 * nothing when the relay is turned off. Changing the mode itself goes through
 * the instance variables (`MINDDY_FORGE_RELAY`).
 */

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function cloudRefusal(): NextResponse | null {
  return getDeploymentEdition() === "cloud"
    ? NextResponse.json({ error: "Not available on minddy Cloud" }, { status: 404, headers: PRIVATE_HEADERS })
    : null;
}

export async function GET(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const refused = cloudRefusal();
  if (refused) return refused;
  return NextResponse.json(await gitChannelStatus(), { headers: PRIVATE_HEADERS });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const refused = cloudRefusal();
  if (refused) return refused;
  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  if (body?.action !== "register") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  const current = await gitChannelStatus();
  if (current.optedOut || current.relay.pinned) {
    return NextResponse.json({ error: "Relay registration is not used here" }, { status: 409, headers: PRIVATE_HEADERS });
  }
  await retryForgeRelayProvisioning();
  return NextResponse.json(await gitChannelStatus(), { headers: PRIVATE_HEADERS });
}
