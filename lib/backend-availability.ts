const RETRYABLE_ERROR_NAMES = new Set([
  "AbortError",
  "AuthRetryableFetchError",
  "TimeoutError",
]);

const RETRYABLE_MESSAGE_PATTERNS = [
  /failed to fetch/i,
  /fetch failed/i,
  /network request failed/i,
  /networkerror/i,
  /timed? out/i,
];

export const SERVER_UNAVAILABLE_PATH = "/server-unavailable";
export const BACKEND_REQUEST_TIMEOUT_MS = 8_000;
/**
 * Deadline of the second try of a repeatable auth request. Longer than the
 * first: a browser drops a dead connection on its own only after about 10 s
 * (Chromium) to 15 s (WebKit) from the first send, and the retry waits on that
 * connection until then before moving to a new one (MIN-1064).
 */
export const AUTH_RETRY_TIMEOUT_MS = 12_000;

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** Validates the already-decoded App Router query value used by the retry link. */
export function sanitizeBackendRetryPath(
  raw: string | null | undefined,
  fallback = "/home",
): string {
  const candidate = raw?.trim();
  if (!candidate) return fallback;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  if (candidate.includes("\\") || hasControlCharacter(candidate)) return fallback;
  if (/^\/[^/]*:/i.test(candidate)) return fallback;

  try {
    const parsed = new URL(candidate, "https://minddy.invalid");
    if (parsed.origin !== "https://minddy.invalid") return fallback;
    if (parsed.pathname === SERVER_UNAVAILABLE_PATH) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * API code of a 401 caused by the caller's minddy session itself (missing,
 * invalid or no longer live), as opposed to a forge or relay credential.
 * Only this code may end the browser session (MIN-691).
 */
export const SESSION_INVALID_CODE = "sessionInvalid";

/** An HTTP failure that keeps its status after a client API response is parsed. */
export class HttpResponseError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = "HttpResponseError";
  }
}

/** The stable `code` of an API error body, when it has one. */
export function apiErrorCode(body: unknown): string | undefined {
  const code = (body as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : undefined;
}

/**
 * A read failure that withdraws already-loaded content: the session, access
 * or the resource itself is gone. Timeouts, network and 5xx failures only make
 * the content stale, so screens keep showing it instead of an error.
 */
export function isDefinitiveReadError(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return status === 401 || status === 403 || status === 404;
}

/** Default query retry: one more attempt, except for failures a replay cannot fix. */
export function retryTemporaryReadFailure(failureCount: number, error: unknown): boolean {
  return failureCount < 1 && !isDefinitiveReadError(error);
}

/** True for temporary transport and upstream failures, not normal auth errors. */
export function isBackendUnavailableError(error: unknown, depth = 0): boolean {
  if (!error || depth > 2) return false;
  if (typeof error !== "object") return false;

  const candidate = error as {
    cause?: unknown;
    message?: unknown;
    name?: unknown;
    status?: unknown;
  };

  if (
    typeof candidate.status === "number" &&
    candidate.status >= 500 &&
    candidate.status <= 599
  ) {
    return true;
  }
  if (
    typeof candidate.name === "string" &&
    RETRYABLE_ERROR_NAMES.has(candidate.name)
  ) {
    return true;
  }
  const message = candidate.message;
  if (
    typeof message === "string" &&
    RETRYABLE_MESSAGE_PATTERNS.some((pattern) => pattern.test(message))
  ) {
    return true;
  }

  return isBackendUnavailableError(candidate.cause, depth + 1);
}

/** Adds a hard deadline while preserving any abort signal supplied by the caller. */
export const backendFetchWithTimeout: typeof fetch = (input, init) =>
  fetchWithDeadline(input, init, AbortSignal.timeout(BACKEND_REQUEST_TIMEOUT_MS));

function fetchWithDeadline(input: RequestInfo | URL, init: RequestInit | undefined, deadline: AbortSignal) {
  const signals: AbortSignal[] = [deadline];
  if (input instanceof Request) signals.push(input.signal);
  if (init?.signal) signals.push(init.signal);

  return fetch(input, {
    ...init,
    signal: signals.length === 1 ? signals[0] : AbortSignal.any(signals),
  });
}

/**
 * Whether an auth request can be sent a second time without effect beyond
 * the first (MIN-1064). Only these: a password sign-in (a second one opens
 * one more session), reading the account or the auth settings, and writing
 * account metadata alone. Never a request that sends an email, spends a
 * single-use code or rotates a refresh token (auth-js retries that one
 * itself), and never a password or email change.
 */
export function isRepeatableAuthRequest(url: string, init?: RequestInit): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const path = parsed.pathname;
  if (!path.includes("/auth/v1/")) return false;
  const method = (init?.method ?? "GET").toUpperCase();
  if (method === "GET") return path.endsWith("/auth/v1/user") || path.endsWith("/auth/v1/settings");
  if (method === "POST") {
    return path.endsWith("/auth/v1/token") && parsed.searchParams.get("grant_type") === "password";
  }
  if (method === "PUT" && path.endsWith("/auth/v1/user") && typeof init?.body === "string") {
    try {
      const body = JSON.parse(init.body) as Record<string, unknown>;
      return Object.entries(body).every(([key, value]) => key === "data" || value == null);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * The browser client's fetch: `backendFetchWithTimeout`, plus one more try
 * of a repeatable auth request that got no answer before the deadline.
 *
 * Seen in production (MIN-1064): after a few idle minutes, the first auth
 * request leaves on a connection the network has silently dropped and never
 * reaches Supabase; the next one, a moment later, answers in under a second.
 * The browser notices the dead connection only after our first deadline: the
 * retry then moves to a new connection by itself.
 * Only a deadline of this function's own triggers the retry: a caller's
 * abort, an offline network (fetch rejects at once) or any HTTP answer, even
 * an error, is returned as is.
 */
export const browserBackendFetch: typeof fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : null;
  if (url === null || !isRepeatableAuthRequest(url, init)) return backendFetchWithTimeout(input, init);
  // Read the deadline from its own signal: WebKit rejects with a generic
  // AbortError ("Fetch is aborted"), not the TimeoutError other engines give.
  const deadline = AbortSignal.timeout(BACKEND_REQUEST_TIMEOUT_MS);
  try {
    return await fetchWithDeadline(input, init, deadline);
  } catch (error) {
    if (!deadline.aborted || init?.signal?.aborted) throw error;
    return fetchWithDeadline(input, init, AbortSignal.timeout(AUTH_RETRY_TIMEOUT_MS));
  }
};
