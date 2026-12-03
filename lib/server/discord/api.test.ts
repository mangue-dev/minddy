import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

process.env.DISCORD_APPLICATION_ID = "111111111111111111";
process.env.DISCORD_BOT_TOKEN = "fixture-bot-token-long-enough-for-the-floor";
process.env.DISCORD_CLIENT_SECRET = "fixture-client-secret-long-enough-32";
process.env.GIT_STATE_SECRET = "test-git-state-secret-long-enough-32";

const {
  discordAccountLinkUrl,
  discordInstallUrl,
  exchangeDiscordIdentityCode,
  exchangeDiscordInstallCode,
  postDiscordText,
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
  it("asks for the bot with its posting and reply permissions and carries the state", () => {
    const url = new URL(
      discordInstallUrl({ state: "signed.state", redirectUri: "https://app.example/api/discord/callback" }),
    );
    expect(url.origin + url.pathname).toBe("https://discord.com/oauth2/authorize");
    expect(url.searchParams.get("scope")).toBe("bot applications.commands");
    // View Channel, Send Messages, Embed Links, Read Message History and
    // Send Messages in Threads.
    expect(url.searchParams.get("permissions")).toBe("274877991936");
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

  it("sends nothing for an id that is not a Discord id", async () => {
    expect(await postDiscordMessage("1/../../users/@me", {})).toBe("failed");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads a network failure as failed, not disconnected", async () => {
    fetchMock.mockRejectedValue(new Error("network"));
    expect(await postDiscordMessage("1", {})).toBe("failed");
  });
});

describe("Discord account link", () => {
  it("asks Discord for the account's identity and nothing else", () => {
    const url = new URL(
      discordAccountLinkUrl({ state: "signed.state", redirectUri: "https://app.example/cb" }),
    );
    expect(url.searchParams.get("scope")).toBe("identify");
    expect(url.searchParams.get("permissions")).toBeNull();
    expect(url.searchParams.get("state")).toBe("signed.state");
  });

  it("returns the account Discord reports for the code, then revokes the token", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: "user-token" }))
      .mockResolvedValueOnce(Response.json({ id: "666666666666666666", username: "camille" }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    expect(
      await exchangeDiscordIdentityCode({ code: "code", redirectUri: "https://app.example/cb" }),
    ).toEqual({ discordUserId: "666666666666666666" });
    expect(String(fetchMock.mock.calls[1][0])).toContain("/users/@me");
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("authorization")).toBe(
      "Bearer user-token",
    );
    expect(String(fetchMock.mock.calls[2][0])).toContain("/oauth2/token/revoke");
  });

  it("links nothing when Discord does not name the account", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: "user-token" }))
      .mockResolvedValueOnce(new Response("{}", { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    expect(
      await exchangeDiscordIdentityCode({ code: "code", redirectUri: "https://app.example/cb" }),
    ).toBeNull();
  });
});

describe("Discord text reply", () => {
  it("replies to the message without pinging anyone", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await postDiscordText("3", "Done.", "5")).toBe("ok");
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body).toEqual({
      content: "Done.",
      allowed_mentions: { parse: [], replied_user: false },
      message_reference: { message_id: "5", fail_if_not_exists: false },
    });
  });

  it("posts the same text without the reply link when Discord refuses the reply", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("{}", { status: 403 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    expect(await postDiscordText("3", "Done.", "5")).toBe("ok");
    const body = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(body.message_reference).toBeUndefined();
  });
});
