import type { NextRequest } from "next/server";

import { runnerInstallPowerShell } from "@/lib/code-agent/runner-scripts";
import { latestRunnerVersion } from "@/lib/code-agent/runner-version";
import { requestOrigin } from "@/lib/server/same-origin";

/** The runner's install script for Windows PowerShell (MIN-1212), pairing with this instance. */
export function GET(request: NextRequest) {
  return new Response(runnerInstallPowerShell({ origin: requestOrigin(request), version: latestRunnerVersion() }), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
