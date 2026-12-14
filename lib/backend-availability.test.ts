import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AUTH_RETRY_TIMEOUT_MS,
  BACKEND_REQUEST_TIMEOUT_MS,
  browserBackendFetch,
  HttpResponseError,
  isRepeatableAuthRequest,
  isBackendUnavailableError,
  retryTemporaryReadFailure,
  sanitizeBackendRetryPath,
} from "./backend-availability";

describe("sanitizeBackendRetryPath", () => {
  it("preserves the landing page and an already-decoded nested OAuth query", () => {
    const oauthPath =
      "/oauth/authorize?redirect_uri=https%3A%2F%2Fclient.example%2Fcallback%3Fnext%3Da%2526b&state=opaque";

    expect(sanitizeBackendRetryPath("/")).toBe("/");
    expect(sanitizeBackendRetryPath(oauthPath)).toBe(oauthPath);
  });

  it("rejects external and recursive retry targets", () => {
    expect(sanitizeBackendRetryPath("https://evil.example")).toBe("/home");
    expect(sanitizeBackendRetryPath("//evil.example")).toBe("/home");
    expect(sanitizeBackendRetryPath("/server-unavailable?retry=%2Fhome")).toBe(
      "/home",
    );
  });
});

describe("sanitizeBackendRetryPath after normalization", () => {
  it("rejects a dot-segment path that becomes protocol-relative (MIN-1106)", () => {
    expect(sanitizeBackendRetryPath("/a/..//evil.com")).toBe("/home");
  });
});

describe("isBackendUnavailableError", () => {
  it("recognizes retryable Supabase and upstream failures", () => {
    expect(
      isBackendUnavailableError({ name: "AuthRetryableFetchError", status: 522 }),
    ).toBe(true);
    expect(isBackendUnavailableError(new HttpResponseError("Unavailable", 503))).toBe(
      true,
    );
    expect(
      isBackendUnavailableError({ cause: new TypeError("fetch failed") }),
    ).toBe(true);
  });

  it("does not turn expected authentication failures into an outage", () => {
    expect(isBackendUnavailableError({ name: "AuthApiError", status: 401 })).toBe(
      false,
    );
    expect(isBackendUnavailableError(new Error("Invalid refresh token"))).toBe(false);
  });
});

describe("retryTemporaryReadFailure", () => {
  it("retries a temporary failure once", () => {
    for (const error of [new HttpResponseError("Bad gateway", 503), new TypeError("Failed to fetch"), new Error("Request timed out")]) {
      expect(retryTemporaryReadFailure(0, error)).toBe(true);
      expect(retryTemporaryReadFailure(1, error)).toBe(false);
    }
  });

  it.each([401, 403, 404])("does not replay a %s", (status) => {
    expect(retryTemporaryReadFailure(0, new HttpResponseError("Denied", status))).toBe(false);
  });
});

const AUTH = "https://auth.example.test/auth/v1";

describe("isRepeatableAuthRequest", () => {
  it("allows only auth requests a second try cannot change (MIN-1064)", () => {
    expect(isRepeatableAuthRequest(`${AUTH}/token?grant_type=password`, { method: "POST" })).toBe(true);
    expect(isRepeatableAuthRequest(`${AUTH}/user`, { method: "GET" })).toBe(true);
    expect(isRepeatableAuthRequest(`${AUTH}/settings`)).toBe(true);
    const metadata = JSON.stringify({ data: { onboarding_steps: ["numo"] }, code_challenge: null, code_challenge_method: null });
    expect(isRepeatableAuthRequest(`${AUTH}/user`, { method: "PUT", body: metadata })).toBe(true);

    expect(isRepeatableAuthRequest(`${AUTH}/token?grant_type=refresh_token`, { method: "POST" })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/token?grant_type=pkce`, { method: "POST" })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/signup`, { method: "POST" })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/recover`, { method: "POST" })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/user`, { method: "PUT", body: JSON.stringify({ password: "x", data: {} }) })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/user`, { method: "PUT", body: JSON.stringify({ email: "changed address" }) })).toBe(false);
    expect(isRepeatableAuthRequest("https://auth.example.test/rest/v1/issues")).toBe(false);
  });

  it("retries opening a second-factor challenge, never the check that spends the code (MIN-1171)", () => {
    expect(isRepeatableAuthRequest(`${AUTH}/factors/factor-1/challenge`, { method: "POST", body: "{}" })).toBe(true);
    expect(isRepeatableAuthRequest(`${AUTH}/factors/factor-1/verify`, { method: "POST", body: "{}" })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/factors`, { method: "POST", body: "{}" })).toBe(false);
    expect(isRepeatableAuthRequest(`${AUTH}/factors/factor-1`, { method: "DELETE" })).toBe(false);
  });
});

describe("browserBackendFetch", () => {
  const deadlines: AbortController[] = [];
  /** Requests that never answer, rejecting the way the engine does on abort. */
  function stallingFetch(abortError: (signal: AbortSignal) => unknown = (signal) => signal.reason) {
    return vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init!.signal!.addEventListener("abort", () => reject(abortError(init!.signal!)), { once: true });
    }));
  }
  function stubDeadlines() {
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
      const controller = new AbortController();
      deadlines.push(controller);
      return controller.signal;
    });
  }
  const expire = (index: number) => deadlines[index].abort(new DOMException("signal timed out", "TimeoutError"));

  afterEach(() => {
    deadlines.length = 0;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("sends a stalled sign-in once more and returns its answer (MIN-1064)", async () => {
    stubDeadlines();
    const fetchMock = stallingFetch();
    fetchMock.mockImplementationOnce((_input, init) => new Promise<Response>((_resolve, reject) => {
      init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason), { once: true });
    })).mockImplementationOnce(async () => Response.json({ access_token: "t" }));
    vi.stubGlobal("fetch", fetchMock);

    const pending = browserBackendFetch(`${AUTH}/token?grant_type=password`, { method: "POST", body: "{}" });
    await Promise.resolve();
    expire(0);
    const response = await pending;
    expect(await response.json()).toEqual({ access_token: "t" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // The second try outlasts the browser's own dead-connection detection.
    expect(vi.mocked(AbortSignal.timeout).mock.calls.map(([ms]) => ms)).toEqual([BACKEND_REQUEST_TIMEOUT_MS, AUTH_RETRY_TIMEOUT_MS]);
  });

  it("retries when WebKit reports the deadline as a generic AbortError", async () => {
    stubDeadlines();
    const webkitAbort = () => Object.assign(new Error("Fetch is aborted"), { name: "AbortError" });
    const fetchMock = stallingFetch(webkitAbort);
    vi.stubGlobal("fetch", fetchMock);

    const pending = browserBackendFetch(`${AUTH}/user`, { method: "GET" });
    await Promise.resolve();
    expire(0);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expire(1);
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry a request the caller aborted, nor one that is not repeatable", async () => {
    stubDeadlines();
    const fetchMock = stallingFetch();
    vi.stubGlobal("fetch", fetchMock);

    const caller = new AbortController();
    const aborted = browserBackendFetch(`${AUTH}/user`, { method: "GET", signal: caller.signal });
    await Promise.resolve();
    caller.abort();
    await expect(aborted).rejects.toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const refresh = browserBackendFetch(`${AUTH}/token?grant_type=refresh_token`, { method: "POST" });
    await Promise.resolve();
    expire(deadlines.length - 1);
    await expect(refresh).rejects.toMatchObject({ name: "TimeoutError" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("returns an HTTP answer as is, even an error", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await browserBackendFetch(`${AUTH}/token?grant_type=password`, { method: "POST" });
    expect(response.status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
