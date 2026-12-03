/**
 * Discord integration contract shared by the server and the settings screen
 * (MIN-948).
 */

/** Issue activity a linked Discord channel can receive. */
export const DISCORD_FEED_EVENTS = ["issue.created", "issue.status_changed"] as const;
export type DiscordFeedEvent = (typeof DISCORD_FEED_EVENTS)[number];
export const isDiscordFeedEvent = (v: unknown): v is DiscordFeedEvent =>
  typeof v === "string" && (DISCORD_FEED_EVENTS as readonly string[]).includes(v);

export type DiscordLinkStatus = "ok" | "failed" | "disconnected";

export interface DiscordChannelOption {
  id: string;
  name: string;
}

/** What the settings screen shows for a connected server. */
export interface DiscordLinkView {
  /**
   * `gone`: Discord no longer lets the bot reach the server (it was removed).
   * `unavailable`: Discord did not answer; the stored choices still stand.
   */
  reach: "ok" | "gone" | "unavailable";
  guildName: string | null;
  channelId: string | null;
  channels: DiscordChannelOption[];
  events: DiscordFeedEvent[];
  lastStatus: DiscordLinkStatus | null;
  lastAt: string | null;
}

export interface DiscordSettings {
  /** False when the instance has no Discord application configured. */
  configured: boolean;
  link: DiscordLinkView | null;
}

/** The Discord account linked to the signed-in minddy account. */
export interface DiscordAccountLink {
  /** False when the instance has no Discord application configured. */
  configured: boolean;
  linked: boolean;
  linkedAt: string | null;
}
