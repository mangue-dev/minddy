/**
 * The commit this server was built from: Vercel's system variable, or the
 * `MINDDY_GIT_COMMIT_SHA` that the release workflow bakes into the
 * self-hosted image (Dockerfile). Empty when neither is set, which turns the
 * new-version detection off (lib/new-version.ts).
 */
export function serverCommit(env: Record<string, string | undefined> = process.env): string {
  return env.VERCEL_GIT_COMMIT_SHA || env.MINDDY_GIT_COMMIT_SHA || "";
}
