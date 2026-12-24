import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_MACHINE_ICONS, CODE_MACHINE_NAME_MAX } from "@/lib/code-agent/remote";
import { afterOrNow } from "@/lib/server/after-safe";
import { getAuthedUser } from "@/lib/server/api-auth";
import { tooManyCodeDevices } from "@/lib/server/code-sessions/remote";
import { createRunnerPairing, pruneRunnerPairings } from "@/lib/server/code-sessions/runners";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * Makes a pairing code for a new machine of the caller (MIN-1212): the person
 * pastes it on the machine, whose runner exchanges it once, within 15
 * minutes, for its machine token. The name and icon chosen beforehand go to
 * the machine it creates.
 */

export const runtime = "nodejs";

const inputSchema = z.object({
  name: z.string().trim().min(1).max(CODE_MACHINE_NAME_MAX).nullable().optional(),
  icon: z.enum(CODE_MACHINE_ICONS).nullable().optional(),
}).strict();

export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "code-runner-pairings", { limit: 20 });
  if (limited) return limited;

  const parsed = inputSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  if (await tooManyCodeDevices(auth.user.id)) return NextResponse.json({ error: "too_many_devices" }, { status: 409 });
  const pairing = await createRunnerPairing(auth.user.id, {
    name: parsed.data.name ?? null,
    icon: parsed.data.icon ?? null,
  });
  afterOrNow(() => pruneRunnerPairings());
  return NextResponse.json({ pairing }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
