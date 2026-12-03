import { NextResponse, type NextRequest } from "next/server";
import { afterOrNow } from "@/lib/server/after-safe";
import { isDiscordConfigured, isDiscordId } from "@/lib/server/discord/api";
import {
  answerDiscordAsk,
  discordLinkPrompt,
} from "@/lib/server/discord/numo-mention";
import { discordCopy } from "@/lib/server/discord/numo-reply";
import { verifyDiscordInteractionSignature } from "@/lib/server/discord/request-signatures";
import { readLinkedMinddyUser } from "@/lib/server/discord/user-link-store";

export const runtime = "nodejs";
// The turn the command starts runs after the answer, in this invocation.
export const maxDuration = 300;

const PING = 1;
const APPLICATION_COMMAND = 2;
const PONG = 1;
const MESSAGE = 4;
const DEFERRED_MESSAGE = 5;
/** Only the person who ran the command sees the message. */
const EPHEMERAL = 64;
const TEXT_MAX = 4000;

interface Interaction {
  type?: unknown;
  token?: unknown;
  id?: unknown;
  guild_id?: unknown;
  channel_id?: unknown;
  channel?: { parent_id?: unknown };
  locale?: unknown;
  member?: { user?: { id?: unknown } };
  data?: { name?: unknown; options?: Array<{ name?: unknown; value?: unknown }> };
}

const privately = (content: string) =>
  NextResponse.json({
    type: MESSAGE,
    data: { content, flags: EPHEMERAL, allowed_mentions: { parse: [] } },
  });

/**
 * POST /api/discord/interactions — the Interactions Endpoint URL of the
 * Discord application (MIN-948): Discord's PING, and the `/numo` command.
 *
 * Discord signs every request with the application's Ed25519 key; a request
 * that fails the check gets a 401 and is not read. Discord waits three
 * seconds for an answer, so the command is acknowledged at once and Numo's
 * turn fills the response afterwards.
 */
export async function POST(request: NextRequest) {
  if (!isDiscordConfigured()) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const rawBody = await request.text();
  const signed = verifyDiscordInteractionSignature({
    rawBody,
    signature: request.headers.get("x-signature-ed25519"),
    timestamp: request.headers.get("x-signature-timestamp"),
  });
  if (!signed) return NextResponse.json({ error: "invalid signature" }, { status: 401 });

  let interaction: Interaction;
  try {
    interaction = JSON.parse(rawBody) as Interaction;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (interaction.type === PING) return NextResponse.json({ type: PONG });
  if (interaction.type !== APPLICATION_COMMAND || interaction.data?.name !== "numo") {
    return NextResponse.json({ error: "unsupported interaction" }, { status: 400 });
  }

  const locale = typeof interaction.locale === "string" ? interaction.locale : null;
  const t = discordCopy(locale);
  const { token, id, guild_id: guildId, channel_id: channelId } = interaction;
  const authorId = interaction.member?.user?.id;
  // `member` is only sent from a server: the command has no project elsewhere.
  if (
    typeof token !== "string" || !isDiscordId(id) || !isDiscordId(guildId) ||
    !isDiscordId(channelId) || !isDiscordId(authorId)
  ) {
    return privately(t("numoServerOnly"));
  }
  const message = interaction.data.options?.find((option) => option.name === "message")?.value;
  const text = typeof message === "string" ? message.slice(0, TEXT_MAX).trim() : "";

  let linked: boolean;
  try {
    linked = !!(await readLinkedMinddyUser(authorId));
  } catch {
    return privately(t("numoFailed"));
  }
  // The link prompt is for its reader alone; Numo's answer is for the channel.
  if (!linked) return privately(discordLinkPrompt(locale));

  const parentChannelId = interaction.channel?.parent_id;
  afterOrNow(async () => {
    await answerDiscordAsk({
      kind: "command",
      guildId,
      channelId,
      parentChannelId: isDiscordId(parentChannelId) ? parentChannelId : null,
      eventId: id,
      authorId,
      text,
      locale,
      interactionToken: token,
    });
  });
  return NextResponse.json({ type: DEFERRED_MESSAGE });
}
