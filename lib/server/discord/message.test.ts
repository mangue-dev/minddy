import { describe, expect, it } from "vitest";
import { buildDiscordIssueMessage } from "./message";

const base = {
  event: "issue.created" as const,
  identifier: "MIN-42",
  title: "Fix the login page",
  url: "https://minddy.example/projects/min-3f2a9c81?issue=MIN-42",
  labels: { summary: "New issue", open: "Open in minddy" },
};

describe("Discord issue message", () => {
  it("never pings anyone, whatever the issue title says", () => {
    const message = buildDiscordIssueMessage({ ...base, title: "@everyone <@123> urgent" });
    expect(message.allowed_mentions).toEqual({ parse: [] });
  });

  it("links the title and the button to the issue", () => {
    const message = buildDiscordIssueMessage(base) as {
      embeds: Array<{ title: string; url: string; description: string }>;
      components: Array<{ components: Array<{ style: number; url: string; label: string }> }>;
    };
    expect(message.embeds[0]).toMatchObject({
      title: "MIN-42 · Fix the login page",
      url: base.url,
      description: "New issue",
    });
    expect(message.components[0].components[0]).toMatchObject({
      style: 5,
      url: base.url,
      label: "Open in minddy",
    });
  });

  it("keeps the embed title within Discord's limit and on one line", () => {
    const message = buildDiscordIssueMessage({
      ...base,
      title: `first line\nsecond line ${"x".repeat(400)}`,
    }) as { embeds: Array<{ title: string }> };
    const title = message.embeds[0].title;
    expect(title.length).toBe(256);
    expect(title).not.toContain("\n");
    expect(title.endsWith("…")).toBe(true);
  });
});
