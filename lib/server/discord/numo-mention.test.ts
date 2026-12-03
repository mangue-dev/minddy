import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A request to Numo from Discord (MIN-948): who it runs as, in which
 * project, and what an author minddy does not know gets instead.
 */

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/app-origin", () => ({
  canonicalAppOrigin: () => "https://minddy.test",
}));

const readLinkedMinddyUser = vi.fn();
vi.mock("./user-link-store", () => ({
  readLinkedMinddyUser: (...a: unknown[]) => readLinkedMinddyUser(...a),
}));
const readDiscordLinksForGuild = vi.fn();
vi.mock("./link-store", () => ({
  readDiscordLinksForGuild: (...a: unknown[]) => readDiscordLinksForGuild(...a),
}));
const postDiscordText = vi.fn();
const sendDiscordInteractionText = vi.fn();
const readDiscordChannelParent = vi.fn();
vi.mock("./api", () => ({
  DISCORD_MESSAGE_MAX: 2000,
  postDiscordText: (...a: unknown[]) => postDiscordText(...a),
  sendDiscordInteractionText: (...a: unknown[]) => sendDiscordInteractionText(...a),
  sendDiscordTyping: async () => undefined,
  readDiscordChannelParent: (...a: unknown[]) => readDiscordChannelParent(...a),
}));
const getProjectAccess = vi.fn();
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: (...a: unknown[]) => getProjectAccess(...a),
}));
const hasUsageBudget = vi.fn();
vi.mock("@/lib/server/usage", () => ({
  hasUsageBudget: (...a: unknown[]) => hasUsageBudget(...a),
}));
vi.mock("@/lib/server/auth-users", () => ({
  fetchAuthUsersById: async () =>
    new Map([["user-1", { id: "user-1", user_metadata: { locale: "en", full_name: "Camille" } }]]),
  toNamed: () => ({ email: null, full_name: "Camille" }),
}));
vi.mock("@/lib/server/mention-access", () => ({
  markdownForReader: async (_user: string, markdown: string) => markdown,
}));
const ensureNumoSurfaceThread = vi.fn();
const reserveNumoSurfaceEvent = vi.fn();
const failNumoSurfaceEvent = vi.fn();
vi.mock("@/lib/server/numo/surface-conversations", () => ({
  ensureNumoSurfaceThread: (...a: unknown[]) => ensureNumoSurfaceThread(...a),
  reserveNumoSurfaceEvent: (...a: unknown[]) => reserveNumoSurfaceEvent(...a),
  bindNumoSurfaceEvent: async () => undefined,
  failNumoSurfaceEvent: (...a: unknown[]) => failNumoSurfaceEvent(...a),
}));
const startNumoIntent = vi.fn();
vi.mock("@/lib/server/numo/start-intent", () => ({
  startNumoIntent: (...a: unknown[]) => startNumoIntent(...a),
}));
const executeNumoTurn = vi.fn();
vi.mock("@/lib/server/numo/turns", () => ({
  executeNumoTurn: (...a: unknown[]) => executeNumoTurn(...a),
}));

const { answerDiscordAsk, pickDiscordProject, stripDiscordMention } = await import(
  "./numo-mention"
);
const messages = (await import("@/messages/en.json")).default;

const GUILD = "222222222222222222";
const CHANNEL = "333333333333333333";
const OTHER_CHANNEL = "444444444444444444";
const link = (projectId: string, channelId: string | null = CHANNEL) => ({
  projectId,
  guildId: GUILD,
  channelId,
  events: [],
  locale: "en",
  lastStatus: null,
  lastAt: null,
});
const mention = {
  kind: "mention" as const,
  guildId: GUILD,
  channelId: CHANNEL,
  eventId: "555555555555555555",
  authorId: "666666666666666666",
  text: "what is left this week?",
};

beforeEach(() => {
  vi.clearAllMocks();
  readLinkedMinddyUser.mockResolvedValue("user-1");
  readDiscordLinksForGuild.mockResolvedValue([link("project-a")]);
  getProjectAccess.mockResolvedValue({ isMember: true });
  hasUsageBudget.mockResolvedValue(true);
  postDiscordText.mockResolvedValue("ok");
  sendDiscordInteractionText.mockResolvedValue(true);
  readDiscordChannelParent.mockResolvedValue(null);
  ensureNumoSurfaceThread.mockResolvedValue({ id: "thread-1", conversation_id: "conversation-1" });
  reserveNumoSurfaceEvent.mockResolvedValue({ created: true, event: { id: "event-1" } });
  startNumoIntent.mockResolvedValue({ conversationId: "conversation-1", turnId: "turn-1" });
  executeNumoTurn.mockResolvedValue({ status: "completed" });
});

describe("a Discord author minddy does not know", () => {
  it("gets the link address as a reply, and no Numo turn", async () => {
    readLinkedMinddyUser.mockResolvedValue(null);
    expect(await answerDiscordAsk(mention)).toBe("not_linked");
    expect(postDiscordText).toHaveBeenCalledWith(
      CHANNEL,
      messages.Discord.numoLinkPrompt.replace("{url}", "https://minddy.test/api/discord/link"),
      mention.eventId,
    );
    expect(getProjectAccess).not.toHaveBeenCalled();
    expect(startNumoIntent).not.toHaveBeenCalled();
  });
});

describe("a linked author", () => {
  it("runs Numo as their minddy account, in the project linked to the server", async () => {
    expect(await answerDiscordAsk(mention)).toBe("started");
    expect(getProjectAccess).toHaveBeenCalledWith("user-1", "project-a");
    const intent = startNumoIntent.mock.calls[0][0];
    expect(intent).toMatchObject({
      userId: "user-1",
      projectId: "project-a",
      conversationId: "conversation-1",
      requestId: "event-1",
      triggerSource: "mention",
    });
    expect(intent.prompt).toContain("what is left this week?");
    expect(intent.prompt).toContain("not members of this project");
    expect(reserveNumoSurfaceEvent.mock.calls[0][0]).toMatchObject({
      sourceEventId: mention.eventId,
      actorId: "user-1",
      destination: { kind: "discord", channelId: CHANNEL, messageId: mention.eventId },
    });
    expect(executeNumoTurn).toHaveBeenCalledWith({ turnId: "turn-1", readClient: {} });
  });

  it("is refused when their account cannot reach any linked project", async () => {
    getProjectAccess.mockResolvedValue(null);
    expect(await answerDiscordAsk(mention)).toBe("no_project");
    expect(postDiscordText).toHaveBeenCalledWith(
      CHANNEL,
      messages.Discord.numoNoProject,
      mention.eventId,
    );
    expect(startNumoIntent).not.toHaveBeenCalled();
  });

  it("never reaches a linked project their account is not a member of", async () => {
    readDiscordLinksForGuild.mockResolvedValue([
      link("project-secret", CHANNEL),
      link("project-mine", OTHER_CHANNEL),
    ]);
    getProjectAccess.mockImplementation(async (_user: string, projectId: string) =>
      projectId === "project-mine" ? { isMember: true } : null,
    );
    expect(await answerDiscordAsk(mention)).toBe("started");
    expect(startNumoIntent.mock.calls[0][0].projectId).toBe("project-mine");
  });

  it("is told to use the project's channel when several projects could be meant", async () => {
    readDiscordLinksForGuild.mockResolvedValue([
      link("project-a", OTHER_CHANNEL),
      link("project-b", "777777777777777777"),
    ]);
    expect(await answerDiscordAsk(mention)).toBe("ambiguous_project");
    expect(startNumoIntent).not.toHaveBeenCalled();
  });

  it("uses the project of the channel a thread belongs to", async () => {
    readDiscordLinksForGuild.mockResolvedValue([
      link("project-a", OTHER_CHANNEL),
      link("project-b", "777777777777777777"),
    ]);
    readDiscordChannelParent.mockResolvedValue(OTHER_CHANNEL);
    expect(await answerDiscordAsk(mention)).toBe("started");
    expect(startNumoIntent.mock.calls[0][0].projectId).toBe("project-a");
  });

  it("starts nothing without a budget, or for a message Discord delivered twice", async () => {
    hasUsageBudget.mockResolvedValue(false);
    expect(await answerDiscordAsk(mention)).toBe("no_budget");
    hasUsageBudget.mockResolvedValue(true);
    reserveNumoSurfaceEvent.mockResolvedValue({ created: false, event: { id: "event-1" } });
    expect(await answerDiscordAsk(mention)).toBe("duplicate");
    expect(startNumoIntent).not.toHaveBeenCalled();
  });

  it("answers a command through its interaction, not as a channel message", async () => {
    getProjectAccess.mockResolvedValue(null);
    await answerDiscordAsk({ ...mention, kind: "command", interactionToken: "token" });
    expect(sendDiscordInteractionText).toHaveBeenCalledWith(
      "token",
      messages.Discord.numoNoProject,
      "original",
    );
    expect(postDiscordText).not.toHaveBeenCalled();
  });

  it("says so in the channel when the turn cannot be admitted", async () => {
    startNumoIntent.mockRejectedValue(new Error("boom"));
    expect(await answerDiscordAsk(mention)).toBe("failed");
    expect(failNumoSurfaceEvent).toHaveBeenCalledWith({}, "event-1");
    expect(postDiscordText).toHaveBeenCalledWith(
      CHANNEL,
      messages.Discord.numoFailed,
      mention.eventId,
    );
  });
});

describe("request helpers", () => {
  it("removes the bot's mention in both of Discord's spellings", () => {
    expect(stripDiscordMention("<@42> close MIN-3", "42")).toBe("close MIN-3");
    expect(stripDiscordMention("hey <@!42>, and <@7>?", "42")).toBe("hey , and <@7>?");
  });

  it("prefers the project whose channel was used over a lone candidate", () => {
    const a = link("a", CHANNEL);
    const b = link("b", OTHER_CHANNEL);
    expect(pickDiscordProject([], { channelId: CHANNEL })).toBe("none");
    expect(pickDiscordProject([b], { channelId: CHANNEL })).toBe(b);
    expect(pickDiscordProject([a, b], { channelId: CHANNEL })).toBe(a);
    expect(pickDiscordProject([a, b], { channelId: "9" })).toBe("ambiguous");
    expect(pickDiscordProject([a, b], { channelId: "9", parentChannelId: OTHER_CHANNEL })).toBe(b);
  });
});
