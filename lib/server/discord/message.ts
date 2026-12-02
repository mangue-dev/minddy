import type { DiscordFeedEvent } from "@/lib/discord";

/**
 * The Discord message for one issue event (MIN-948). Pure: the caller
 * supplies the words in the channel's language.
 */

/** Discord's embed title limit. */
const TITLE_MAX = 256;
/** minddy's lavender, as the embed's side bar. */
const EMBED_COLOR = 0x9b8afb;

export interface DiscordIssueMessageInput {
  event: DiscordFeedEvent;
  /** "MIN-42". */
  identifier: string;
  title: string;
  /** Absolute link to the issue. */
  url: string;
  labels: {
    /** Line under the title: "New issue", or "Todo → In progress". */
    summary: string;
    open: string;
  };
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function buildDiscordIssueMessage(
  input: DiscordIssueMessageInput,
): Record<string, unknown> {
  // An issue title is one line in minddy; a pasted line break must not turn
  // the embed title into several.
  const title = input.title.replace(/\s+/g, " ").trim();
  return {
    embeds: [
      {
        title: clip(`${input.identifier} · ${title}`, TITLE_MAX),
        url: input.url,
        description: input.labels.summary,
        color: EMBED_COLOR,
      },
    ],
    components: [
      {
        type: 1,
        components: [{ type: 2, style: 5, label: input.labels.open, url: input.url }],
      },
    ],
    // Issue text is written by members: it never pings anyone in Discord.
    allowed_mentions: { parse: [] },
  };
}
