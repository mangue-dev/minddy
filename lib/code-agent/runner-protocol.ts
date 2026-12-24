/**
 * What a runner and the instance agree on (MIN-1212), shared by the routes,
 * the pages that add a machine and the runner itself. Client-safe and free of
 * zod.
 *
 * A runner is the code agent engine without a window: a service on a Mac
 * mini, a VPS or an old computer, signed in to its CLIs by its owner. It
 * pairs once with a short code its owner made in minddy, and from then on
 * proves who it is with a machine token valid on its own routes only.
 */

/** Every machine token starts with this. */
export const RUNNER_TOKEN_PREFIX = "mdr_";
/** A machine token: the prefix and 32 random bytes in base64url. */
export const RUNNER_TOKEN_PATTERN = /^mdr_[A-Za-z0-9_-]{43}$/;

/**
 * The pairing code's alphabet: no 0/O, 1/I/L, nor U, so it reads aloud and
 * types without doubt. Eight characters, shown as `ABCD-2345`.
 */
export const RUNNER_PAIRING_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
export const RUNNER_PAIRING_LENGTH = 8;
/** How long a pairing code works. */
export const RUNNER_PAIRING_TTL_MS = 15 * 60_000;

/** The code as people type it: case, spaces and dashes do not matter. */
export function normalizePairingCode(input: string): string | null {
  const compact = input.toUpperCase().replace(/[\s-]/g, "");
  if (compact.length !== RUNNER_PAIRING_LENGTH) return null;
  for (const character of compact) {
    if (!RUNNER_PAIRING_ALPHABET.includes(character)) return null;
  }
  return compact;
}

export function formatPairingCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** The header a runner names its version in; the routes refuse one older than the minimum. */
export const RUNNER_VERSION_HEADER = "x-minddy-runner-version";
/** The error a runner gets when it is too old for the instance. */
export const RUNNER_OUTDATED = "runner_outdated";

/** What `POST /api/code-runners/pair` returns to the runner, once. */
export interface RunnerPairing {
  token: string;
  deviceId: string;
  /** The minddy account the code came from, for the person at the machine to check (MIN-1275). */
  account?: string;
}

/** What the page gets when it makes a pairing code. */
export interface RunnerPairingCode {
  code: string;
  expiresAt: string;
  /** The machine the code creates, to watch it come online. */
  deviceId: string;
}
