import type { NextRequest } from "next/server";

import { runnerInstallShell } from "@/lib/code-agent/runner-scripts";
import { latestRunnerVersion } from "@/lib/code-agent/runner-version";
import { requestOrigin } from "@/lib/server/same-origin";

/** The runner's install script for macOS and Linux (MIN-1212), pairing with this instance. */
export function GET(request: NextRequest) {
  return new Response(runnerInstallShell({ origin: requestOrigin(request), version: latestRunnerVersion() }), {
    headers: { "Content-Type": "text/x-shellscript; charset=utf-8", "Cache-Control": "no-store" },
  });
}
