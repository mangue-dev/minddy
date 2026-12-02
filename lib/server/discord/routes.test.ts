import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Discord install round trip and the project route (MIN-948): who may
 * link a server, and which server and channel end up stored.
 */

process.env.GIT_STATE_SECRET = "test-git-state-secret-long-enough-32";

const getClaims = vi.fn();
vi.mock("@/lib/server/api-auth", () => ({
  createSupabaseWithCookieSink: () => ({
    supabase: { auth: { getClaims } },
    applyCookies: (response: { cookies: { set: (n: string, v: string) => void } }) => {
      response.cookies.set("sb-access-token", "fresh");
      return response;
    },
  }),
  getAuthedUser: async () => ({ ok: true, user: { id: "owner" } }),
}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "fr",
  getTranslations: async () => (key: string) => key,
}));

const getProjectAccess = vi.fn();
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: (...a: unknown[]) => getProjectAccess(...a),
}));

const exchangeDiscordInstallCode = vi.fn();
const listDiscordChannels = vi.fn();
const leaveDiscordGuild = vi.fn();
vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  isDiscordConfigured: () => true,
  discordInstallUrl: ({ state }: { state: string }) =>
    `https://discord.com/oauth2/authorize?state=${encodeURIComponent(state)}`,
  exchangeDiscordInstallCode: (...a: unknown[]) => exchangeDiscordInstallCode(...a),
  listDiscordChannels: (...a: unknown[]) => listDiscordChannels(...a),
  readDiscordGuildName: async () => ({ state: "ok", value: "Aurora" }),
  leaveDiscordGuild: (...a: unknown[]) => leaveDiscordGuild(...a),
}));

const saveDiscordGuild = vi.fn();
const readDiscordLink = vi.fn();
const updateDiscordLink = vi.fn();
const deleteDiscordLink = vi.fn();
const isDiscordGuildLinked = vi.fn();
vi.mock("./link-store", () => ({
  saveDiscordGuild: (...a: unknown[]) => saveDiscordGuild(...a),
  readDiscordLink: (...a: unknown[]) => readDiscordLink(...a),
  updateDiscordLink: (...a: unknown[]) => updateDiscordLink(...a),
  deleteDiscordLink: (...a: unknown[]) => deleteDiscordLink(...a),
  isDiscordGuildLinked: (...a: unknown[]) => isDiscordGuildLinked(...a),
}));

const { signGitLinkState } = await import("@/lib/server/git/link-state");
const { GET: callbackGET } = await import("@/app/api/discord/callback/route");
const projectRoute = await import("@/app/api/projects/[id]/discord/route");

const PROJECT = "11111111-1111-4111-8111-111111111111";
const GUILD = "222222222222222222";
const context = { params: Promise.resolve({ id: PROJECT }) };

function callback(query: Record<string, string>) {
  const url = new URL("http://localhost:3000/api/discord/callback");
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return callbackGET(new NextRequest(url));
}
const stateFor = (userId: string, provider = "discord") =>
  signGitLinkState({ projectId: PROJECT, userId, provider, origin: "fr" });
const location = (response: Response) => response.headers.get("location") ?? "";

beforeEach(() => {
  vi.clearAllMocks();
  getClaims.mockResolvedValue({ data: { claims: { sub: "owner" } } });
  getProjectAccess.mockResolvedValue({ isOwner: true });
  exchangeDiscordInstallCode.mockResolvedValue({ guildId: GUILD });
  saveDiscordGuild.mockResolvedValue({ previousGuildId: null });
  isDiscordGuildLinked.mockResolvedValue(false);
  readDiscordLink.mockResolvedValue({
    projectId: PROJECT,
    guildId: GUILD,
    channelId: null,
    events: ["issue.created"],
    locale: "fr",
    lastStatus: null,
    lastAt: null,
  });
  listDiscordChannels.mockResolvedValue({
    state: "ok",
    value: [{ id: "333333333333333333", name: "general" }],
  });
});

describe("Discord install callback", () => {
  it("stores the server Discord confirmed, in the owner's language", async () => {
    const response = await callback({ state: stateFor("owner"), code: "code", guild_id: "999" });
    expect(saveDiscordGuild).toHaveBeenCalledWith({
      projectId: PROJECT,
      guildId: GUILD,
      userId: "owner",
      locale: "fr",
    });
    expect(location(response)).toContain("tab=integrations&discord=connected");
    expect(response.cookies.get("sb-access-token")?.value).toBe("fresh");
  });

  it("writes nothing when the returning session is not the one that started", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "someone-else" } } });
    const response = await callback({ state: stateFor("owner"), code: "code" });
    expect(exchangeDiscordInstallCode).not.toHaveBeenCalled();
    expect(saveDiscordGuild).not.toHaveBeenCalled();
    expect(location(response)).toContain("discord=error");
  });

  it("refuses a state signed for another provider", async () => {
    const response = await callback({ state: stateFor("owner", "github"), code: "code" });
    expect(saveDiscordGuild).not.toHaveBeenCalled();
    expect(location(response)).toMatch(/\/home$/);
  });

  it("writes nothing when the user no longer owns the project", async () => {
    getProjectAccess.mockResolvedValue({ isOwner: false });
    await callback({ state: stateFor("owner"), code: "code" });
    expect(exchangeDiscordInstallCode).not.toHaveBeenCalled();
    expect(saveDiscordGuild).not.toHaveBeenCalled();
  });

  it("returns quietly when the owner closed Discord's consent screen", async () => {
    const response = await callback({ state: stateFor("owner"), error: "access_denied" });
    expect(saveDiscordGuild).not.toHaveBeenCalled();
    expect(location(response)).not.toContain("discord=");
  });

  it("leaves the previous server once no project posts to it", async () => {
    saveDiscordGuild.mockResolvedValue({ previousGuildId: "444444444444444444" });
    await callback({ state: stateFor("owner"), code: "code" });
    expect(leaveDiscordGuild).toHaveBeenCalledWith("444444444444444444");
  });
});

describe("project Discord route", () => {
  const request = (method: string, body?: unknown) =>
    new NextRequest(`http://localhost:3000/api/projects/${PROJECT}/discord`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  it("is closed to members who do not own the project", async () => {
    getProjectAccess.mockResolvedValue({ isOwner: false });
    for (const method of ["GET", "POST", "PATCH", "DELETE"] as const) {
      const response = await projectRoute[method](
        request(method, method === "PATCH" ? {} : undefined),
        context,
      );
      expect(response.status).toBe(403);
    }
    expect(updateDiscordLink).not.toHaveBeenCalled();
    expect(deleteDiscordLink).not.toHaveBeenCalled();
  });

  it("starts an install with a state bound to this project and owner", async () => {
    const response = await projectRoute.POST(request("POST"), context);
    const { url } = (await response.json()) as { url: string };
    const state = new URL(url).searchParams.get("state");
    expect(await callback({ state: state!, code: "code" })).toBeTruthy();
    expect(saveDiscordGuild).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: PROJECT, userId: "owner" }),
    );
  });

  it("accepts only a channel of the linked server", async () => {
    const refused = await projectRoute.PATCH(
      request("PATCH", { channel_id: "555555555555555555" }),
      context,
    );
    expect(refused.status).toBe(400);
    expect(updateDiscordLink).not.toHaveBeenCalled();

    const accepted = await projectRoute.PATCH(
      request("PATCH", { channel_id: "333333333333333333" }),
      context,
    );
    expect(accepted.status).toBe(200);
    expect(listDiscordChannels).toHaveBeenCalledWith(GUILD);
    expect(updateDiscordLink).toHaveBeenCalledWith(PROJECT, {
      channelId: "333333333333333333",
    });
  });

  it("refuses an unknown event name", async () => {
    const response = await projectRoute.PATCH(
      request("PATCH", { events: ["issue.deleted"] }),
      context,
    );
    expect(response.status).toBe(400);
    expect(updateDiscordLink).not.toHaveBeenCalled();
  });

  it("keeps the bot in a server another project still uses", async () => {
    deleteDiscordLink.mockResolvedValue(GUILD);
    isDiscordGuildLinked.mockResolvedValue(true);
    await projectRoute.DELETE(request("DELETE"), context);
    expect(leaveDiscordGuild).not.toHaveBeenCalled();

    isDiscordGuildLinked.mockResolvedValue(false);
    await projectRoute.DELETE(request("DELETE"), context);
    expect(leaveDiscordGuild).toHaveBeenCalledWith(GUILD);
  });
});
