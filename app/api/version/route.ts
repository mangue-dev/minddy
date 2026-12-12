import { NextResponse } from "next/server";

import { serverCommit } from "@/lib/server-commit";

/**
 * The SHA and release of the deployment that REALLY serves the traffic
 * (MIN-157, MIN-853).
 *
 * The client compares `commit` to `NEXT_PUBLIC_GIT_COMMIT_SHA`, fixed in its
 * bundle to the build (see next.config.mjs): a gap means that a deployment
 * newer is online, and the tab offers to reload. On Vercel the SHA comes from
 * `VERCEL_GIT_COMMIT_SHA`; a self-hosted image gets `MINDDY_GIT_COMMIT_SHA`
 * from its build. `release` is the published version of this build
 * (package.json's): the admin dashboard and `minddyctl update` compare it
 * with the version they installed.
 *
 * No authentication: the SHA and version of the build are already in the
 * client bundle, and the production ones are public on the repository anyway.
 *
 * `force-dynamic` + `no-store` are the essence of the contract. A response put into
 * cache — by the Vercel CDN or by the browser — would be that of the OLD
 * deployment, that is to say an SHA always equal to that of the bundle: the
 * detection would never trigger.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    { commit: serverCommit(), release: process.env.NEXT_PUBLIC_APP_VERSION ?? "" },
    { headers: { "Cache-Control": "no-store" } }
  );
}
