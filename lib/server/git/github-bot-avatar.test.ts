import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { __clearGithubBotAvatarCacheForTests, resolveGithubBotAvatar, safeAvatarUrl } =
  await import("./github-bot-avatar");

afterEach(() => {
  __clearGithubBotAvatarCacheForTests();
  vi.unstubAllGlobals();
});

describe("GitHub bot avatars", () => {
  it("keeps only https avatars on GitHub's avatar host", () => {
    expect(safeAvatarUrl("https://avatars.githubusercontent.com/in/29110?v=4"))
      .toBe("https://avatars.githubusercontent.com/in/29110?v=4&s=80");
    expect(safeAvatarUrl("http://avatars.githubusercontent.com/in/1")).toBeNull();
    expect(safeAvatarUrl("https://tracker.example/in/1")).toBeNull();
    expect(safeAvatarUrl(42)).toBeNull();
  });

  it("looks a bot up once and serves the next request from the cache", async () => {
    const fetchMock = vi.fn(async () => Response.json({ avatar_url: "https://avatars.githubusercontent.com/in/8329?v=4" }));
    vi.stubGlobal("fetch", fetchMock);
    const first = await resolveGithubBotAvatar("vercel[bot]");
    const second = await resolveGithubBotAvatar("Vercel[bot]");
    expect(first).toBe("https://avatars.githubusercontent.com/in/8329?v=4&s=80");
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe("https://api.github.com/users/vercel%5Bbot%5D");
  });

  it("never asks GitHub for a login that is not a bot", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await resolveGithubBotAvatar("octocat")).toBeNull();
    expect(await resolveGithubBotAvatar("../users/x[bot]")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back when GitHub cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await resolveGithubBotAvatar("dependabot[bot]")).toBeNull();
  });
});
