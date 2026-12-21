import "server-only";

/**
 * The demo forge (MIN-1094): a fake GitHub or GitLab connection whose pull
 * requests live in minddy's database, so the pull request interface can be
 * tested without a real account, repository or pull request.
 *
 * It exists only where `MINDDY_DEMO_FORGE=true` is set (local development and
 * the preview server), and never on a production deployment, whatever that
 * variable says: Vercel production, or a server that declares
 * `MINDDY_APP_ENV=production` (MIN-1235). Without both conditions the wizard
 * offers no demo connection, the demo routes answer 404, and a demo connection
 * already in the database is refused rather than treated as a real one.
 */

/** `git_connections.source` of a demo connection. */
export const DEMO_CONNECTION_SOURCE = "demo";

export function isDemoForgeEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return (
    env.MINDDY_DEMO_FORGE?.trim() === "true" &&
    env.VERCEL_ENV?.trim() !== "production" &&
    env.MINDDY_APP_ENV?.trim() !== "production"
  );
}

export function isDemoConnectionSource(source: string | null | undefined): boolean {
  return source === DEMO_CONNECTION_SOURCE;
}

export class DemoForgeDisabledError extends Error {
  constructor() {
    super("The demo forge is disabled on this deployment");
    this.name = "DemoForgeDisabledError";
  }
}

/** Throws when a demo connection is used where the demo forge is off. */
export function assertDemoForgeEnabled(): void {
  if (!isDemoForgeEnabled()) throw new DemoForgeDisabledError();
}
