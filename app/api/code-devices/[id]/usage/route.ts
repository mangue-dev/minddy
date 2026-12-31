import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { codeMachineUsageSchema } from "@/lib/code-agent/remote-schemas";
import { actsOnDevice, forbiddenForRunner, getCodeActor, rateLimitKey } from "@/lib/server/code-sessions/runner-auth";
import { saveCodeUsage } from "@/lib/server/code-sessions/usage";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * What one of the caller's machines read of its coding agents' plans
 * (MIN-1431): percentages and reset times. The desktop app sends it with the
 * window's session, a runner with its machine token, for its own machine only.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(result.actor, id.data)) return forbiddenForRunner();
  const limited = rateLimitRefusal(rateLimitKey(result.actor), "code-device-usage", { limit: 60 });
  if (limited) return limited;
  const usage = codeMachineUsageSchema.safeParse(await request.json().catch(() => null));
  if (!usage.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  if (!(await saveCodeUsage(result.actor.userId, id.data.toLowerCase(), usage.data.plans))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
