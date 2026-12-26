import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { claimCodeMachineRequests } from "@/lib/server/code-sessions/machine-requests";
import { claimCodeCommands } from "@/lib/server/code-sessions/remote";
import { actsOnDevice, forbiddenForRunner, getCodeActor, rateLimitKey } from "@/lib/server/code-sessions/runner-auth";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * Claims the commands another device of the caller sent to this machine
 * (MIN-1200): to the sessions it runs, a conversation to start on it, or a
 * runner's update (MIN-1212). Each command is returned once; the machine runs
 * it and reports through `/api/code-commands/[id]`. A runner also takes the
 * requests its owner sent it (its folders, a repository to link), and
 * answers them through `/api/code-machine-requests/[id]`. The desktop app asks
 * for its own with `?requests=1` (MIN-1292), which a page loaded before it
 * could answer them leaves out: they are then not taken, rather than lost.
 *
 * The desktop app claims on each realtime broadcast. A runner has no realtime
 * session: it asks with `?wait=<seconds>` and the request waits, up to
 * `MAX_WAIT_S`, until a command arrives.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_WAIT_S = 25;
const POLL_MS = 1_000;

export async function POST(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(result.actor, id.data)) return forbiddenForRunner();
  const limited = rateLimitRefusal(rateLimitKey(result.actor), "code-commands-claim", { limit: 240 });
  if (limited) return limited;

  const waitS = result.actor.kind !== "runner" ? 0 : Math.min(MAX_WAIT_S, Math.max(0, Number(request.nextUrl.searchParams.get("wait") ?? 0) || 0));
  const deadline = Date.now() + waitS * 1000;
  const deviceId = id.data.toLowerCase();
  const takesRequests = result.actor.kind === "runner" || request.nextUrl.searchParams.get("requests") === "1";
  for (;;) {
    const commands = await claimCodeCommands(result.actor.userId, deviceId);
    const requests = takesRequests ? await claimCodeMachineRequests(result.actor.userId, deviceId) : [];
    if (commands.length > 0 || requests.length > 0 || Date.now() + POLL_MS > deadline || request.signal.aborted) {
      return NextResponse.json(takesRequests ? { commands, requests } : { commands });
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}
