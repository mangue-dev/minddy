import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The server boundaries of Numo in Discord (MIN-948): the listener's events,
 * Discord's interactions, and the account link round trip.
 */

process.env.GIT_STATE_SECRET = "test-git-state-secret-long-enough-32";
process.env.DISCORD_GATEWAY_SECRET = "test-discord-gateway-secret-32-chars";

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
process.env.DISCORD_PUBLIC_KEY = publicKey
  .export({ format: "der", type: "spki" })
  .subarray(-32)
  .toString("hex");

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (work: () => unknown) => void work(),
}));
vi.mock("@/lib/server/app-origin", () => ({
  canonicalAppOrigin: () => "https://minddy.test",
  oauthAppOrigin: () => "https://minddy.test",
}));
const getClaims = vi.fn();
vi.mock("@/lib/server/api-auth", () => ({
  createSupabaseWithCookieSink: () => ({
    supabase: { auth: { getClaims } },
    applyCookies: <T,>(response: T) => response,
  }),
  getAuthedUser: async () => ({ ok: true, user: { id: "user-1" } }),
}));
const exchangeDiscordIdentityCode = vi.fn();
vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  isDiscordConfigured: () => true,
  discordAccountLinkUrl: ({ state }: { state: string }) =>
    `https://discord.com/oauth2/authorize?scope=identify&state=${encodeURIComponent(state)}`,
  exchangeDiscordIdentityCode: (...a: unknown[]) => exchangeDiscordIdentityCode(...a),
}));
const readLinkedMinddyUser = vi.fn();
const saveDiscordUserLink = vi.fn();
const deleteDiscordUserLink = vi.fn();
vi.mock("./user-link-store", () => ({
  readLinkedMinddyUser: (...a: unknown[]) => readLinkedMinddyUser(...a),
  readLinkedDiscordUser: async () => null,
  saveDiscordUserLink: (...a: unknown[]) => saveDiscordUserLink(...a),
  deleteDiscordUserLink: (...a: unknown[]) => deleteDiscordUserLink(...a),
}));
vi.mock("./link-store", () => ({}));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: vi.fn() }));
const answerDiscordAsk = vi.fn();
vi.mock("./numo-mention", () => ({
  DISCORD_ACCOUNT_LINK_PATH: "/api/discord/link",
  answerDiscordAsk: (...a: unknown[]) => answerDiscordAsk(...a),
  discordLinkPrompt: () => "link your account",
  stripDiscordMention: (text: string, bot: string) => text.replace(`<@${bot}>`, "").trim(),
}));

const { signGitLinkState, ACCOUNT_CONNECT_PROJECT } = await import(
  "@/lib/server/git/link-state"
);
const { signEvent } = await import("../../../deploy/self-hosted/discord-gateway.mjs");
const { POST: eventsPOST } = await import("@/app/api/discord/events/route");
const { POST: interactionsPOST } = await import("@/app/api/discord/interactions/route");
const { GET: linkGET } = await import("@/app/api/discord/link/route");
const { GET: callbackGET } = await import("@/app/api/discord/callback/route");
const accountRoute = await import("@/app/api/account/discord/route");

const BOT = "111111111111111111";
const GUILD = "222222222222222222";
const CHANNEL = "333333333333333333";
const MESSAGE = "555555555555555555";
const AUTHOR = "666666666666666666";
const location = (response: Response) => response.headers.get("location") ?? "";

beforeEach(() => {
  vi.clearAllMocks();
  getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
  readLinkedMinddyUser.mockResolvedValue("user-1");
  exchangeDiscordIdentityCode.mockResolvedValue({ discordUserId: AUTHOR });
  answerDiscordAsk.mockResolvedValue("started");
});

describe("POST /api/discord/events", () => {
  const event = {
    bot_user_id: BOT,
    message_id: MESSAGE,
    guild_id: GUILD,
    channel_id: CHANNEL,
    author_id: AUTHOR,
    content: `<@${BOT}> close MIN-3`,
    replied_to: null,
  };
  const post = (body: string, headers: Record<string, string>) =>
    eventsPOST(
      new NextRequest("http://localhost:3000/api/discord/events", {
        method: "POST",
        body,
        headers,
      }),
    );

  it("hands a signed mention to Numo, without the bot's own mention", async () => {
    const body = JSON.stringify(event);
    const response = await post(body, signEvent(body, process.env.DISCORD_GATEWAY_SECRET));
    expect(response.status).toBe(202);
    expect(answerDiscordAsk).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "mention",
        guildId: GUILD,
        channelId: CHANNEL,
        eventId: MESSAGE,
        authorId: AUTHOR,
        text: "close MIN-3",
      }),
    );
  });

  it("refuses an event that the listener did not sign", async () => {
    const body = JSON.stringify(event);
    const forged = signEvent(body, "another-secret-of-thirty-two-chars!!");
    expect((await post(body, forged)).status).toBe(401);
    expect((await post(body, {})).status).toBe(401);
    expect(answerDiscordAsk).not.toHaveBeenCalled();
  });

  it("refuses a signed event whose ids are not Discord ids", async () => {
    const body = JSON.stringify({ ...event, author_id: "user-1" });
    const response = await post(body, signEvent(body, process.env.DISCORD_GATEWAY_SECRET));
    expect(response.status).toBe(400);
    expect(answerDiscordAsk).not.toHaveBeenCalled();
  });
});

describe("POST /api/discord/interactions", () => {
  const post = (payload: unknown, sign = true) => {
    const body = JSON.stringify(payload);
    const timestamp = "1764760000";
    const signature = sign
      ? crypto.sign(null, Buffer.from(timestamp + body), privateKey).toString("hex")
      : "00".repeat(64);
    return interactionsPOST(
      new NextRequest("http://localhost:3000/api/discord/interactions", {
        method: "POST",
        body,
        headers: { "x-signature-ed25519": signature, "x-signature-timestamp": timestamp },
      }),
    );
  };
  const command = {
    type: 2,
    id: MESSAGE,
    token: "interaction-token",
    guild_id: GUILD,
    channel_id: CHANNEL,
    locale: "fr",
    member: { user: { id: AUTHOR } },
    data: { name: "numo", options: [{ name: "message", type: 3, value: "close MIN-3" }] },
  };

  it("answers 401 to a request Discord did not sign, before reading it", async () => {
    expect((await post({ type: 1 }, false)).status).toBe(401);
    expect((await post(command, false)).status).toBe(401);
    expect(answerDiscordAsk).not.toHaveBeenCalled();
  });

  it("answers Discord's PING with a PONG", async () => {
    const response = await post({ type: 1 });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ type: 1 });
  });

  it("acknowledges /numo from a linked account and starts the request", async () => {
    const response = await post(command);
    expect(await response.json()).toEqual({ type: 5 });
    expect(answerDiscordAsk).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "command",
        guildId: GUILD,
        channelId: CHANNEL,
        eventId: MESSAGE,
        authorId: AUTHOR,
        text: "close MIN-3",
        locale: "fr",
        interactionToken: "interaction-token",
      }),
    );
  });

  it("shows the link prompt to its author alone when the account is not linked", async () => {
    readLinkedMinddyUser.mockResolvedValue(null);
    const answer = await (await post(command)).json();
    expect(answer).toMatchObject({ type: 4, data: { content: "link your account", flags: 64 } });
    expect(answerDiscordAsk).not.toHaveBeenCalled();
  });

  it("starts nothing for a command used outside a server", async () => {
    const answer = await (await post({ ...command, guild_id: undefined, member: undefined })).json();
    expect(answer).toMatchObject({ type: 4, data: { flags: 64 } });
    expect(answerDiscordAsk).not.toHaveBeenCalled();
  });
});

describe("Discord account link", () => {
  const link = () => linkGET(new NextRequest("http://localhost:3000/api/discord/link"));
  const callback = (query: Record<string, string>) => {
    const url = new URL("http://localhost:3000/api/discord/callback");
    for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
    return callbackGET(new NextRequest(url));
  };
  const stateFor = (userId: string) =>
    signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId,
      provider: "discord-account",
    });

  it("sends a signed-out visitor to sign in, then back", async () => {
    getClaims.mockResolvedValue({ data: null });
    expect(location(await link())).toBe(
      "https://minddy.test/login?redirect=%2Fapi%2Fdiscord%2Flink",
    );
  });

  it("sends a signed-in person to Discord's own sign-in", async () => {
    expect(location(await link())).toContain("https://discord.com/oauth2/authorize?scope=identify");
  });

  it("links the Discord account Discord reports to the account of the session", async () => {
    const response = await callback({ state: stateFor("user-1"), code: "code" });
    expect(saveDiscordUserLink).toHaveBeenCalledWith({
      discordUserId: AUTHOR,
      userId: "user-1",
    });
    expect(location(response)).toContain("tab=numo&discord=linked");
  });

  it("links nothing when the state belongs to someone else's session", async () => {
    const response = await callback({ state: stateFor("someone-else"), code: "code" });
    expect(exchangeDiscordIdentityCode).not.toHaveBeenCalled();
    expect(saveDiscordUserLink).not.toHaveBeenCalled();
    expect(location(response)).toContain("discord=error");
  });

  it("links nothing when Discord does not confirm an account", async () => {
    exchangeDiscordIdentityCode.mockResolvedValue(null);
    const response = await callback({ state: stateFor("user-1"), code: "code" });
    expect(saveDiscordUserLink).not.toHaveBeenCalled();
    expect(location(response)).toContain("discord=error");
  });

  it("unlinks the account of the session", async () => {
    const response = await accountRoute.DELETE(
      new NextRequest("http://localhost:3000/api/account/discord", { method: "DELETE" }),
    );
    expect(response.status).toBe(200);
    expect(deleteDiscordUserLink).toHaveBeenCalledWith("user-1");
  });
});
