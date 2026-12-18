/**
 * The runner versions this instance works with (MIN-1212). The runner
 * releases with the app and carries the same version: `latest` is the one of
 * this build, so a machine behind it shows "Update available". `minimum` is
 * the oldest one whose requests the routes still take; raise it only when the
 * runner's routes change in a way an older runner cannot follow.
 */

/** The oldest runner this instance accepts: the first one, until the runner's routes change. */
export const RUNNER_MINIMUM_VERSION = "0.50.0";

/** The version of this build (package.json's, inlined by next.config.mjs), which is the latest runner's. */
export function latestRunnerVersion(): string {
  return process.env.NEXT_PUBLIC_APP_VERSION || RUNNER_MINIMUM_VERSION;
}

function parts(version: string): [number, number, number, string] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(version.trim());
  return match ? [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ?? ""] : null;
}

/**
 * Compares two versions: negative when `a` is older. A prerelease comes
 * before its release; an unreadable version counts as the oldest.
 */
export function compareVersions(a: string, b: string): number {
  const left = parts(a);
  const right = parts(b);
  if (!left || !right) return left ? 1 : right ? -1 : 0;
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] as number) - (right[index] as number);
    if (difference !== 0) return difference;
  }
  if (left[3] === right[3]) return 0;
  if (!left[3]) return 1;
  if (!right[3]) return -1;
  return left[3] < right[3] ? -1 : 1;
}

/** A machine running an older version than this instance's latest. */
export function isMachineBehind(version: string | null, latest = latestRunnerVersion()): boolean {
  return version !== null && compareVersions(version, latest) < 0;
}

/** A runner the routes no longer take. */
export function isRunnerTooOld(version: string | null): boolean {
  return version === null || compareVersions(version, RUNNER_MINIMUM_VERSION) < 0;
}
