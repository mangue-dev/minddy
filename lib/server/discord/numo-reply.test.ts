import { beforeEach, describe, expect, it, vi } from "vitest";

/** How Numo's answer is written to a Discord channel (MIN-948). */

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/mention-access", () => ({
  markdownForReader: async (_user: string, markdown: string) => markdown,
}));
const postDiscordText = vi.fn();
const sendDiscordInteractionText = vi.fn();
vi.mock("./api", () => ({
  DISCORD_MESSAGE_MAX: 2000,
  postDiscordText: (...a: unknown[]) => postDiscordText(...a),
  sendDiscordInteractionText: (...a: unknown[]) => sendDiscordInteractionText(...a),
  sendDiscordTyping: async () => undefined,
}));

const { postDiscordNumoReply, splitDiscordText } = await import("./numo-reply");

beforeEach(() => {
  vi.clearAllMocks();
  postDiscordText.mockResolvedValue("ok");
  sendDiscordInteractionText.mockResolvedValue(true);
});

describe("splitDiscordText", () => {
  it("keeps a short answer whole", () => {
    expect(splitDiscordText("Done.")).toEqual(["Done."]);
  });

  it("cuts at a paragraph within Discord's limit and loses no word", () => {
    const first = "a".repeat(1500);
    const second = "b".repeat(1500);
    const parts = splitDiscordText(`${first}\n\n${second}`);
    expect(parts).toEqual([first, second]);
  });

  it("cuts a text without any break at the limit", () => {
    const parts = splitDiscordText("x".repeat(4500));
    expect(parts.map((part) => part.length)).toEqual([2000, 2000, 500]);
  });

  it("ends an answer longer than four messages with an ellipsis", () => {
    const parts = splitDiscordText("x".repeat(12000));
    expect(parts).toHaveLength(4);
    expect(parts.every((part) => part.length <= 2000)).toBe(true);
    expect(parts[3].endsWith("…")).toBe(true);
  });
});

describe("postDiscordNumoReply", () => {
  it("replies to the mention and writes minddy mentions as plain names", async () => {
    await postDiscordNumoReply({
      actorId: "user-1",
      destination: { kind: "discord", channelId: "3", messageId: "5", locale: "en" },
      markdown: "Closed [@MIN-42](mention:issue/7dc2586c-a9b4-4c6e-a33b-08b0b0be8cb8).",
    });
    expect(postDiscordText).toHaveBeenCalledWith("3", "Closed @MIN-42.", "5");
  });

  it("fills a command's response, then posts as the bot once the token expired", async () => {
    const destination = {
      kind: "discord" as const,
      channelId: "3",
      interactionToken: "token",
      locale: "en",
    };
    await postDiscordNumoReply({ actorId: "user-1", destination, markdown: "Done." });
    expect(sendDiscordInteractionText).toHaveBeenCalledWith("token", "Done.", "original");
    expect(postDiscordText).not.toHaveBeenCalled();

    sendDiscordInteractionText.mockResolvedValue(false);
    await postDiscordNumoReply({ actorId: "user-1", destination, markdown: "Done." });
    expect(postDiscordText).toHaveBeenCalledWith("3", "Done.", undefined);
  });

  it("fails loudly when Discord takes neither path, so the projection is marked failed", async () => {
    postDiscordText.mockResolvedValue("disconnected");
    await expect(
      postDiscordNumoReply({
        actorId: "user-1",
        destination: { kind: "discord", channelId: "3", messageId: "5", locale: "en" },
        markdown: "Done.",
      }),
    ).rejects.toThrow();
  });
});
