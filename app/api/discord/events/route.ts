import { NextResponse, type NextRequest } from "next/server";
import { afterOrNow } from "@/lib/server/after-safe";
import { isDiscordConfigured, isDiscordId } from "@/lib/server/discord/api";
import {
  answerDiscordAsk,
  stripDiscordMention,
} from "@/lib/server/discord/numo-mention";
import {
  isDiscordGatewayConfigured,
  verifyDiscordGatewaySignature,
} from "@/lib/server/discord/request-signatures";

export const runtime = "nodejs";
// The turn the mention starts runs after the answer, in this invocation.
export const maxDuration = 300;

/** Longest message text read: Discord's own limit is 4000 for Nitro users. */
const TEXT_MAX = 4000;

/**
 * POST /api/discord/events — a message that mentions the bot, forwarded by
 * the Gateway listener (MIN-948).
 *
 * The listener is the only caller: it signs the raw body with
 * `DISCORD_GATEWAY_SECRET`. It forwards what Discord delivered and decides
 * nothing; the author's minddy account, the project and its access are all
 * resolved here, by `answerDiscordAsk`.
 */
export async function POST(request: NextRequest) {
  if (!isDiscordConfigured() || !isDiscordGatewayConfigured()) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const rawBody = await request.text();
  const signed = verifyDiscordGatewaySignature({
    rawBody,
    signature: request.headers.get("x-minddy-signature"),
    timestamp: request.headers.get("x-minddy-timestamp"),
  });
  if (!signed) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const {
    bot_user_id: botUserId,
    message_id: messageId,
    guild_id: guildId,
    channel_id: channelId,
    parent_channel_id: parentChannelId,
    author_id: authorId,
    content,
    replied_to: repliedTo,
  } = event;
  if (
    !isDiscordId(botUserId) || !isDiscordId(messageId) || !isDiscordId(guildId) ||
    !isDiscordId(channelId) || !isDiscordId(authorId) || typeof content !== "string"
  ) {
    return NextResponse.json({ error: "invalid event" }, { status: 400 });
  }
  const reply = repliedTo as { author?: unknown; content?: unknown } | null | undefined;

  afterOrNow(async () => {
    await answerDiscordAsk({
      kind: "mention",
      guildId,
      channelId,
      parentChannelId: isDiscordId(parentChannelId) ? parentChannelId : null,
      eventId: messageId,
      authorId,
      text: stripDiscordMention(content.slice(0, TEXT_MAX), botUserId),
      repliedTo:
        reply && typeof reply.content === "string"
          ? {
              author: typeof reply.author === "string" ? reply.author.slice(0, 80) : null,
              text: reply.content.slice(0, TEXT_MAX),
            }
          : null,
    });
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
