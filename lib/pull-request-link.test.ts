import { afterEach, describe, expect, it, vi } from "vitest";
import { pullRequestLinkRef, resolvePullRequestLink } from "./pull-request-link";

afterEach(() => vi.unstubAllGlobals());

describe("pullRequestLinkRef", () => {
  it("reads a pull request and a merge request", () => {
    expect(pullRequestLinkRef("https://github.com/acme/web/pull/12"))
      .toEqual({ provider: "github", repoFullName: "acme/web", number: 12 });
    expect(pullRequestLinkRef("https://gitlab.com/acme/team/web/-/merge_requests/7/"))
      .toEqual({ provider: "gitlab", repoFullName: "acme/team/web", number: 7 });
  });

  it("leaves precise places and other sites to the browser", () => {
    for (const href of [
      "https://github.com/acme/web/pull/12#issuecomment-1",
      "https://github.com/acme/web/pull/12/commits/abc",
      "https://github.com/acme/web/issues/12",
      "https://github.com.evil.test/acme/web/pull/12",
      "/acme/web/pull/12",
      undefined,
    ]) expect(pullRequestLinkRef(href)).toBeNull();
  });
});

it("resolves the links of one render in a single request", async () => {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => Response.json({ prIds: ["one", null], states: ["open", null] }));
  vi.stubGlobal("fetch", fetchMock);
  const links = ["https://github.com/acme/web/pull/1", "https://github.com/acme/web/pull/2"];
  expect(await Promise.all(links.map(resolvePullRequestLink))).toEqual([{ id: "one", state: "open" }, null]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ urls: links });
});
