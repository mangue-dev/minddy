import "server-only";

import { createTranslator } from "next-intl";
import { mentionPlainText } from "@/lib/mention-link";
import type { SafeEmitter } from "@/lib/server/assistant/sse";
import { markdownForReader } from "@/lib/server/mention-access";
import type { NumoSurfaceDestination } from "@/lib/server/numo/surface-conversations";
import { pushMessages, toPushLocale } from "@/lib/server/push/payload";
import {
  DISCORD_MESSAGE_MAX,
  postDiscordText,
  sendDiscordInteractionText,
  sendDiscordTyping,
} from "./api";

/**
 * Where Numo's words reach Discord (MIN-948): the answer to a mention is a
 * reply in the same channel or thread, the answer to `/numo` fills the
 * command's own response. Only text written for the channel passes here;
 * reasoning and tool results never do.
 */

export type DiscordDestination = Extract<NumoSurfaceDestination, { kind: "discord" }>;

/** The most messages one answer may take: a longer one is cut, not flooded. */
const MAX_PARTS = 4;
/** Discord shows the typing indicator for ten seconds per call. */
const TYPING_REFRESH_MS = 8000;

/** The words minddy itself says in a channel, in `locale`. */
export function discordCopy(locale: string | null | undefined) {
  const resolved = toPushLocale(locale);
  return createTranslator({
    locale: resolved,
    messages: pushMessages(resolved),
    namespace: "Discord",
  });
}

/** The line minddy already shows in the app when an AI budget is spent. */
export function discordBudgetLine(locale: string | null | undefined): string {
  const resolved = toPushLocale(locale);
  return createTranslator({
    locale: resolved,
    messages: pushMessages(resolved),
    namespace: "InAppApiErrors",
  })("usageBudgetExceeded");
}

/**
 * Cuts a text into Discord-sized messages, at a paragraph, a line or a word
 * when one is in reach, so no message ends in the middle of a sentence's word.
 */
export function splitDiscordText(text: string, max = DISCORD_MESSAGE_MAX): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const window = rest.slice(0, max);
    const cut = [window.lastIndexOf("\n\n"), window.lastIndexOf("\n"), window.lastIndexOf(" ")]
      .find((index) => index >= max / 2);
    const end = cut ?? max;
    parts.push(rest.slice(0, end).trimEnd());
    rest = rest.slice(end).trimStart();
  }
  if (rest) parts.push(rest);
  if (parts.length <= MAX_PARTS) return parts;
  const kept = parts.slice(0, MAX_PARTS);
  kept[MAX_PARTS - 1] = `${kept[MAX_PARTS - 1].slice(0, max - 2).trimEnd()} …`;
  return kept;
}

async function send(
  destination: DiscordDestination,
  parts: string[],
): Promise<void> {
  for (const [index, part] of parts.entries()) {
    if (destination.interactionToken) {
      const sent = await sendDiscordInteractionText(
        destination.interactionToken,
        part,
        index === 0 ? "original" : "followup",
      );
      if (sent) continue;
      // The token lasts fifteen minutes; a longer turn answers as the bot.
    }
    const status = await postDiscordText(
      destination.channelId,
      part,
      index === 0 ? destination.messageId : null,
    );
    if (status !== "ok") throw new Error("discord reply failed");
  }
}

/**
 * Posts Numo's final answer. minddy mentions become the plain names the
 * asking account may read: Discord cannot open a `mention:` link.
 */
export async function postDiscordNumoReply(input: {
  actorId: string;
  destination: DiscordDestination;
  markdown: string;
}): Promise<void> {
  const readable = mentionPlainText(
    await markdownForReader(input.actorId, input.markdown),
  );
  await send(input.destination, splitDiscordText(readable));
}

/** Says, in the channel, that this request got no answer. Best effort. */
export async function postDiscordNumoFailure(
  destination: DiscordDestination,
): Promise<void> {
  await send(destination, [discordCopy(destination.locale)("numoFailed")]).catch(
    () => undefined,
  );
}

/**
 * Keeps "Numo is typing" on while a mention's turn works. A slash command
 * already shows Discord's own waiting state.
 */
export function discordTypingEmitter(
  destination: DiscordDestination,
): SafeEmitter | undefined {
  if (destination.interactionToken) return undefined;
  let last = 0;
  return {
    emit() {
      const now = Date.now();
      if (now - last < TYPING_REFRESH_MS) return;
      last = now;
      void sendDiscordTyping(destination.channelId);
    },
    close() {},
    get isClosed() {
      return false;
    },
  };
}
