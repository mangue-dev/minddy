import { afterEach, describe, expect, it, vi } from "vitest";

import { SHARE_HEADER, SHARE_LOCKED_CODE } from "./share-access";
import { onShareLocked, pageFetch, setShareRequestToken, shareRequestHeaders } from "./share-request";

/** MIN-1065: the one difference between a guest's requests and a member's. */

afterEach(() => {
  setShareRequestToken(null);
  onShareLocked(null);
  vi.unstubAllGlobals();
});

function answer(status: number, body: unknown) {
  const fetchMock = vi.fn(async (_input: string, _init?: RequestInit) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("pageFetch", () => {
  it("sends a member's request untouched", async () => {
    const fetchMock = answer(200, {});
    await pageFetch("/api/projects/p/pages", { headers: { Accept: "application/json" } });
    expect(shareRequestHeaders()).toEqual({});
    expect(fetchMock.mock.calls[0][1]).toEqual({ headers: { Accept: "application/json" } });
  });

  it("names the share on a guest's request and keeps the caller's headers", async () => {
    const fetchMock = answer(200, {});
    setShareRequestToken("share-token");
    await pageFetch("/api/projects/p/pages", { headers: { "Content-Type": "application/json" } });
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get(SHARE_HEADER)).toBe("share-token");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("reports a locked share, and leaves the answer readable", async () => {
    answer(401, { error: "Unauthorized", code: SHARE_LOCKED_CODE });
    setShareRequestToken("share-token");
    const locked = vi.fn();
    onShareLocked(locked);
    const response = await pageFetch("/api/projects/p/pages/x");
    expect(locked).toHaveBeenCalledTimes(1);
    expect(await response.json()).toMatchObject({ code: SHARE_LOCKED_CODE });
  });

  it("does not take a member-only route's 401 for a locked share", async () => {
    answer(401, { error: "Unauthorized", code: "sessionInvalid" });
    setShareRequestToken("share-token");
    const locked = vi.fn();
    onShareLocked(locked);
    await pageFetch("/api/projects/p/issues");
    expect(locked).not.toHaveBeenCalled();
  });
});
