import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_MACHINE_PLATFORMS } from "@/lib/code-agent/remote";
import { codeMachineVersionSchema } from "@/lib/code-agent/remote-schemas";
import { RUNNER_OUTDATED } from "@/lib/code-agent/runner-protocol";
import { RUNNER_MINIMUM_VERSION, isRunnerTooOld, latestRunnerVersion } from "@/lib/code-agent/runner-version";
import { exchangeRunnerPairing } from "@/lib/server/code-sessions/runners";
import { getClientIp } from "@/lib/server/request-ip";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * A runner exchanges the pairing code its owner pasted for its machine token
 * (MIN-1212). No session: the code is the proof, valid once and for 15
 * minutes, and the attempts are limited per address so that guessing one is
 * out of reach. The token is in this response only.
 */

export const runtime = "nodejs";

const inputSchema = z.object({
  code: z.string().max(40),
  platform: z.enum(CODE_MACHINE_PLATFORMS),
  version: codeMachineVersionSchema,
}).strict();

export async function POST(request: NextRequest) {
  const limited = rateLimitRefusal(`ip:${getClientIp(request)}`, "code-runner-pair", { limit: 10 });
  if (limited) return limited;

  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (isRunnerTooOld(parsed.data.version)) {
    return NextResponse.json({ error: RUNNER_OUTDATED, minimum: RUNNER_MINIMUM_VERSION, latest: latestRunnerVersion() },
      { status: 426 });
  }

  const pairing = await exchangeRunnerPairing(parsed.data);
  if (!pairing) return NextResponse.json({ error: "invalid_code" }, { status: 404 });
  return NextResponse.json(pairing, { headers: { "Cache-Control": "no-store" } });
}
