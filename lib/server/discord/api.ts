import "server-only";

import { capability, requireCapability } from "@/lib/server/capabilities";
import { requireSecret } from "@/lib/server/env-secrets";

/**
 * Discord REST client (MIN-948).
 *
 * minddy talks to Discord over HTTP only: it runs as short-lived functions, so
 * it holds no Gateway connection. Every call goes to Discord's fixed API
 * host with the instance's bot token; no URL here comes from a user.
 *
 * Callers get outcomes, not HTTP details: a channel or server Discord no
 * longer lets the bot reach reads as "gone", which is the only signal an
 * HTTP-only application has that it was removed from a server.
 */

const API = "https://discord.com/api/v10";
const TIMEOUT_MS = 5000;
/** Longest rate-limit wait honored inline; a longer one drops the post. */
const MAX_RETRY_AFTER_MS = 2000;

/**
 * View Channel, Send Messages and Embed Links: what posting an embed to one
 * channel needs, and nothing else.
 */
export const DISCORD_BOT_PERMISSIONS = String((1 << 10) | (1 << 11) | (1 << 14));

/** Guild text (0) and announcement (5) channels: where a bot posts messages. */
const POSTABLE_CHANNEL_TYPES = new Set([0, 5]);

/** Registered once as the redirect URI of the Discord application. */
export const DISCORD_CALLBACK_PATH = "/api/discord/callback";

const SNOWFLAKE = /^[0-9]{1,20}$/;
export const isDiscordId = (value: unknown): value is string =>
  typeof value === "string" && SNOWFLAKE.test(value);

export function isDiscordConfigured(): boolean {
  return capability("discord").configured;
}

function applicationId(): string {
  requireCapability("discord");
  return process.env.DISCORD_APPLICATION_ID!.trim();
}

function botHeaders(): Record<string, string> {
  return {
    Authorization: `Bot ${requireSecret("DISCORD_BOT_TOKEN")}`,
    "User-Agent": "minddy (https://www.minddy.app, 1)",
  };
}

/** Where an owner is sent to add the bot to a server. */
export function discordInstallUrl(params: {
  state: string;
  redirectUri: string;
}): string {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", applicationId());
  url.searchParams.set("scope", "bot applications.commands");
  url.searchParams.set("permissions", DISCORD_BOT_PERMISSIONS);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("state", params.state);
  return url.toString();
}

/**
 * Confirms an installation: exchanges the authorization code and returns the
 * server Discord says the bot was added to. The `guild_id` of the redirect is
 * only a hint a visitor can edit; the exchange is the proof.
 *
 * The user token that comes with it is not needed, so it is revoked at once
 * rather than stored.
 */
export async function exchangeDiscordInstallCode(params: {
  code: string;
  redirectUri: string;
}): Promise<{ guildId: string } | null> {
  const basic = Buffer.from(
    `${applicationId()}:${requireSecret("DISCORD_CLIENT_SECRET")}`,
  ).toString("base64");
  const headers = {
    Authorization: `Basic ${basic}`,
    "Content-Type": "application/x-www-form-urlencoded",
  };
  const res = await fetch(`${API}/oauth2/token`, {
    method: "POST",
    headers,
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: params.redirectUri,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    access_token?: unknown;
    guild?: { id?: unknown };
  };
  if (typeof data.access_token === "string") {
    await fetch(`${API}/oauth2/token/revoke`, {
      method: "POST",
      headers,
      body: new URLSearchParams({
        token: data.access_token,
        token_type_hint: "access_token",
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => undefined);
  }
  const guildId = data.guild?.id;
  return isDiscordId(guildId) ? { guildId } : null;
}

export interface DiscordChannel {
  id: string;
  name: string;
}

export type DiscordRead<T> =
  | { state: "ok"; value: T }
  /** Discord no longer lets the bot reach this server or channel. */
  | { state: "gone" }
  | { state: "unavailable" };

async function botGet<T>(path: string): Promise<DiscordRead<T>> {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: botHeaders(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 403 || res.status === 404) return { state: "gone" };
    if (!res.ok) return { state: "unavailable" };
    return { state: "ok", value: (await res.json()) as T };
  } catch {
    return { state: "unavailable" };
  }
}

export async function readDiscordGuildName(
  guildId: string,
): Promise<DiscordRead<string>> {
  const read = await botGet<{ name?: unknown }>(`/guilds/${guildId}`);
  if (read.state !== "ok") return read;
  return {
    state: "ok",
    value: typeof read.value.name === "string" ? read.value.name : "",
  };
}

/**
 * The channels of a server the bot can post to, in Discord's own order.
 * Discord leaves out the channels the bot cannot view, so this is also the
 * list of channels an owner may pick.
 */
export async function listDiscordChannels(
  guildId: string,
): Promise<DiscordRead<DiscordChannel[]>> {
  const read = await botGet<
    Array<{ id?: unknown; name?: unknown; type?: unknown; position?: unknown }>
  >(`/guilds/${guildId}/channels`);
  if (read.state !== "ok") return read;
  const channels = (Array.isArray(read.value) ? read.value : [])
    .filter(
      (c) =>
        isDiscordId(c.id) &&
        typeof c.name === "string" &&
        POSTABLE_CHANNEL_TYPES.has(c.type as number),
    )
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
    .map((c) => ({ id: c.id as string, name: c.name as string }));
  return { state: "ok", value: channels };
}

export type DiscordPostStatus = "ok" | "failed" | "disconnected";

/**
 * Posts one message to a channel. A rate limit is waited out once when the
 * wait is short; an access refusal reads as "disconnected" so the caller
 * stops posting instead of piling up refused requests.
 */
export async function postDiscordMessage(
  channelId: string,
  message: Record<string, unknown>,
): Promise<DiscordPostStatus> {
  const send = () =>
    fetch(`${API}/channels/${channelId}/messages`, {
      method: "POST",
      headers: { ...botHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  try {
    let res = await send();
    if (res.status === 429) {
      const wait = Number(res.headers.get("retry-after")) * 1000;
      if (!Number.isFinite(wait) || wait > MAX_RETRY_AFTER_MS) return "failed";
      await new Promise((resolve) => setTimeout(resolve, wait));
      res = await send();
    }
    if (res.status === 403 || res.status === 404) return "disconnected";
    return res.ok ? "ok" : "failed";
  } catch {
    return "failed";
  }
}

/** Removes the bot from a server once no project posts to it anymore. */
export async function leaveDiscordGuild(guildId: string): Promise<void> {
  await fetch(`${API}/users/@me/guilds/${guildId}`, {
    method: "DELETE",
    headers: botHeaders(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => undefined);
}
