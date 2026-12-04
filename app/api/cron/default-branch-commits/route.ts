import { NextResponse, type NextRequest } from "next/server";

import { verifyCronSecret } from "@/lib/server/cron-auth";
import { sweepDefaultBranches } from "@/lib/server/git/default-branch-sweep";
import { withEventActor } from "@/lib/server/supabase-fetch";

/**
 * Commits pushed straight to the default branch of each linked repository
 * (MIN-1067), every fifteen minutes. Webhooks remain the normal path; this
 * repairs a lost delivery, an installation that does not send `push`, and
 * projects where nobody opens the pull request list that used to trigger it.
 */

export const runtime = "nodejs";
export const maxDuration = 300;

/** Stop starting new repositories well before the function is cut. */
const BUDGET_MS = 240_000;

async function handle(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await sweepDefaultBranches({ deadline: Date.now() + BUDGET_MS });
    return NextResponse.json({ ok: true, ...result });
  } catch {
    console.error("[default-branch-commits] sweep failed");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

/**
 * An issue a pushed commit closes is news for every member, as when the
 * webhook brings it: the journal records it as automated work (MIN-926).
 */
const handleAsSystem = (request: NextRequest) =>
  withEventActor({ kind: "system" }, () => handle(request));

export const GET = handleAsSystem;
export const POST = handleAsSystem;
