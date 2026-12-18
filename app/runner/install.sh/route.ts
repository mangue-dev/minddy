import type { NextRequest } from "next/server";

import { runnerInstallShell } from "@/lib/code-agent/runner-scripts";
import { latestRunnerVersion } from "@/lib/code-agent/runner-version";

/** The runner's install script for macOS and Linux (MIN-1212), pairing with this instance. */
export function GET(request: NextRequest) {
  return new Response(runnerInstallShell({ origin: request.nextUrl.origin, version: latestRunnerVersion() }), {
    headers: { "Content-Type": "text/x-shellscript; charset=utf-8", "Cache-Control": "no-store" },
  });
}
