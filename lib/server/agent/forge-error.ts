/**
 * Error raised by a forge API call (GitHub or GitLab). It carries the HTTP
 * status and, when the forge throttles, its `Retry-After` value, which the
 * PR routes forward to the browser.
 *
 * This module imports nothing so that `pr.ts`, `mr.ts` and `forge.ts` can all
 * extend or test it without an import cycle.
 */
export class ForgeApiError extends Error {
  status: number;
  retryAfter?: string | null;
  constructor(message: string, status: number, retryAfter?: string | null) {
    super(message);
    this.name = "ForgeApiError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export function isForgeApiError(err: unknown): err is ForgeApiError {
  return err instanceof ForgeApiError;
}

/**
 * A fixed, content-free code for why a forge read failed, safe to log: never
 * the message, which may name a repository or quote the forge's answer.
 * `rate_limited` is the forge asking to slow down (429, or 403 with a retry
 * delay); a sweep stamps its repository and retries at the next window, so
 * that case is expected rather than a fault (MIN-1084).
 */
export function forgeFailureReason(err: unknown): string {
  if (isForgeApiError(err)) {
    if (err.status === 429 || (err.status === 403 && Boolean(err.retryAfter?.trim()))) {
      return "rate_limited";
    }
    return Number.isSafeInteger(err.status) && err.status >= 100 && err.status <= 599
      ? `forge_${err.status}` : "forge_error";
  }
  const name = err instanceof Error ? err.name : "";
  if (name === "TimeoutError" || name === "AbortError") return "timeout";
  if (err instanceof TypeError) return "network";
  return "internal";
}

/** Log a failed forge read with its reason, as a warning when the forge throttled. */
export function logForgeFailure(label: string, err: unknown): void {
  const reason = forgeFailureReason(err);
  if (reason === "rate_limited") console.warn(label, { reason });
  else console.error(label, { reason });
}
