import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

process.env.DISCORD_APPLICATION_ID = "111111111111111111";
process.env.DISCORD_BOT_TOKEN = "fixture-bot-token-long-enough-for-the-floor";
process.env.DISCORD_CLIENT_SECRET = "fixture-client-secret-long-enough-32";
process.env.GIT_STATE_SECRET = "test-git-state-secret-long-enough-32";

const {
  discordInstallUrl,
  exchangeDiscordInstallCode,
  listDiscordChannels,
  postDiscordMessage,
} = await import("./api");

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Discord install URL", () => {
  it("asks for the bot with the three posting permissions and carries the state", () => {
    const url = new URL(
      discordInstallUrl({ state: "signed.state", redirectUri: "https://app.example/api/discord/callback" }),
    );
    expect(url.origin + url.pathname).toBe("https://discord.com/oauth2/authorize");
    expect(url.searchParams.get("scope")).toBe("bot applications.commands");
    // View Channel + Send Messages + Embed Links.
    expect(url.searchParams.get("permissions")).toBe("19456");
    expect(url.searchParams.get("state")).toBe("signed.state");
    expect(url.searchParams.get("response_type")).toBe("code");
  });
});

describe("Discord install code exchange", () => {
  it("returns the server Discord confirms and revokes the unused user token", async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ access_token: "user-token", guild: { id: "222222222222222222" } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    const result = await exchangeDiscordInstallCode({
      code: "code",
      redirectUri: "https://app.example/api/discord/callback",
    });

    expect(result).toEqual({ guildId: "222222222222222222" });
    expect(String(fetchMock.mock.calls[1][0])).toContain("/oauth2/token/revoke");
    expect(String(fetchMock.mock.calls[1][1]?.body)).toContain("token=user-token");
  });

  it("refuses an exchange that names no server", async () => {
    fetchMock.mockResolvedValue(Response.json({ access_token: "user-token" }));
    expect(
      await exchangeDiscordInstallCode({ code: "code", redirectUri: "https://app.example/cb" }),
    ).toBeNull();
  });

  it("refuses a code Discord rejects", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 400 }));
    expect(
      await exchangeDiscordInstallCode({ code: "bad", redirectUri: "https://app.example/cb" }),
    ).toBeNull();
  });
});

describe("Discord channel list", () => {
  it("keeps text and announcement channels, in Discord's order", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { id: "3", name: "voice", type: 2, position: 0 },
        { id: "2", name: "news", type: 5, position: 2 },
        { id: "1", name: "general", type: 0, position: 1 },
        { id: "4", name: "category", type: 4, position: 0 },
      ]),
    );
    expect(await listDiscordChannels("222222222222222222")).toEqual({
      state: "ok",
      value: [
        { id: "1", name: "general" },
        { id: "2", name: "news" },
      ],
    });
  });

  it("reads a refused server as gone", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 403 }));
    expect(await listDiscordChannels("222222222222222222")).toEqual({ state: "gone" });
  });
});

describe("Discord message post", () => {
  it("reads a refused or missing channel as disconnected", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));
    expect(await postDiscordMessage("1", {})).toBe("disconnected");
  });

  it("waits out a short rate limit once, then posts", async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(new Response("{}", { status: 429, headers: { "retry-after": "1" } }))
      .mockResolvedValueOnce(Response.json({ id: "9" }));
    const posting = postDiscordMessage("1", {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(await posting).toBe("ok");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("drops the post when the rate limit asks for a long wait", async () => {
    fetchMock.mockResolvedValue(
      new Response("{}", { status: 429, headers: { "retry-after": "60" } }),
    );
    expect(await postDiscordMessage("1", {})).toBe("failed");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reads a network failure as failed, not disconnected", async () => {
    fetchMock.mockRejectedValue(new Error("network"));
    expect(await postDiscordMessage("1", {})).toBe("failed");
  });
});
