"use client";

import type {
  DiscordAccountLink,
  DiscordFeedEvent,
  DiscordSettings,
} from "./discord";

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new Error((data as { error?: string } | null)?.error || "Request failed");
  }
  return data as T;
}

export const projectDiscordQueryKey = (projectId: string) =>
  ["project-discord", projectId] as const;

export async function fetchProjectDiscordApi(projectId: string): Promise<DiscordSettings> {
  return parseJson(await fetch(`/api/projects/${projectId}/discord`));
}

/** Returns the Discord page where the owner adds the bot to a server. */
export async function startDiscordConnectApi(projectId: string): Promise<{ url: string }> {
  return parseJson(
    await fetch(`/api/projects/${projectId}/discord`, { method: "POST" }),
  );
}

export async function updateProjectDiscordApi(
  projectId: string,
  patch: { channel_id?: string | null; events?: DiscordFeedEvent[] },
): Promise<void> {
  await parseJson(
    await fetch(`/api/projects/${projectId}/discord`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),
  );
}

export async function disconnectProjectDiscordApi(projectId: string): Promise<void> {
  await parseJson(
    await fetch(`/api/projects/${projectId}/discord`, { method: "DELETE" }),
  );
}

export const discordAccountQueryKey = ["account-discord"] as const;

/** Where the browser goes to link a Discord account: a full navigation. */
export const DISCORD_ACCOUNT_LINK_URL = "/api/discord/link";

export async function fetchDiscordAccountApi(): Promise<DiscordAccountLink> {
  return parseJson(await fetch("/api/account/discord"));
}

export async function unlinkDiscordAccountApi(): Promise<void> {
  await parseJson(await fetch("/api/account/discord", { method: "DELETE" }));
}
