import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isDiscordFeedEvent,
  type DiscordFeedEvent,
  type DiscordLinkStatus,
} from "@/lib/discord";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * The only module that reads or writes `project_discord_links` (MIN-948).
 *
 * The table is reachable by the service role alone, so every caller checks
 * project ownership first. Rows hold Discord ids, never names or secrets.
 */

export interface DiscordLink {
  projectId: string;
  guildId: string;
  channelId: string | null;
  events: DiscordFeedEvent[];
  locale: string;
  lastStatus: DiscordLinkStatus | null;
  lastAt: string | null;
}

const COLUMNS =
  "project_id, guild_id, channel_id, events, locale, last_status, last_at";

interface LinkRow {
  project_id: string;
  guild_id: string;
  channel_id: string | null;
  events: string[] | null;
  locale: string;
  last_status: string | null;
  last_at: string | null;
}

function toLink(row: LinkRow): DiscordLink {
  return {
    projectId: row.project_id,
    guildId: row.guild_id,
    channelId: row.channel_id,
    events: (row.events ?? []).filter(isDiscordFeedEvent),
    locale: row.locale,
    lastStatus: (row.last_status as DiscordLinkStatus | null) ?? null,
    lastAt: row.last_at,
  };
}

export async function readDiscordLink(projectId: string): Promise<DiscordLink | null> {
  const { data, error } = await getServiceClient()
    .from("project_discord_links")
    .select(COLUMNS)
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) throw new Error("discord link read failed");
  return data ? toLink(data as LinkRow) : null;
}

/**
 * Links a project to the server Discord just confirmed. Connecting another
 * server forgets the previous channel: it belongs to the server left behind.
 */
export async function saveDiscordGuild(params: {
  projectId: string;
  guildId: string;
  userId: string;
  locale: string;
}): Promise<{ previousGuildId: string | null }> {
  const existing = await readDiscordLink(params.projectId);
  const sameGuild = existing?.guildId === params.guildId;
  const { error } = await getServiceClient()
    .from("project_discord_links")
    .upsert(
      {
        project_id: params.projectId,
        guild_id: params.guildId,
        locale: params.locale,
        created_by: params.userId,
        updated_at: new Date().toISOString(),
        ...(sameGuild ? {} : { channel_id: null, last_status: null, last_at: null }),
      },
      { onConflict: "project_id" },
    );
  if (error) throw new Error("discord link write failed");
  return { previousGuildId: existing && !sameGuild ? existing.guildId : null };
}

export async function updateDiscordLink(
  projectId: string,
  patch: { channelId?: string | null; events?: DiscordFeedEvent[] },
): Promise<void> {
  const values: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.channelId !== undefined) {
    values.channel_id = patch.channelId;
    // A newly picked channel starts with a clean record: the previous
    // outcome described another channel.
    values.last_status = null;
    values.last_at = null;
  }
  if (patch.events !== undefined) values.events = patch.events;
  const { error } = await getServiceClient()
    .from("project_discord_links")
    .update(values)
    .eq("project_id", projectId);
  if (error) throw new Error("discord link write failed");
}

/** Removes the link and returns the server it pointed to, if any. */
export async function deleteDiscordLink(projectId: string): Promise<string | null> {
  const { data, error } = await getServiceClient()
    .from("project_discord_links")
    .delete()
    .eq("project_id", projectId)
    .select("guild_id")
    .maybeSingle();
  if (error) throw new Error("discord link delete failed");
  return (data?.guild_id as string | undefined) ?? null;
}

/**
 * The projects linked to this server. A request that comes from Discord
 * carries a server id and nothing else: this is where it meets minddy, and
 * the caller still checks the asking account's access to each project.
 */
export async function readDiscordLinksForGuild(guildId: string): Promise<DiscordLink[]> {
  const { data, error } = await getServiceClient()
    .from("project_discord_links")
    .select(COLUMNS)
    .eq("guild_id", guildId)
    .order("created_at", { ascending: true });
  if (error) throw new Error("discord link read failed");
  return ((data ?? []) as LinkRow[]).map(toLink);
}

/** Whether any project still posts to this server. */
export async function isDiscordGuildLinked(guildId: string): Promise<boolean> {
  const { data, error } = await getServiceClient()
    .from("project_discord_links")
    .select("project_id")
    .eq("guild_id", guildId)
    .limit(1);
  // Unknown counts as linked: the caller uses this to decide whether the bot
  // may leave the server, and leaving on a failed read would cut live links.
  if (error) return true;
  return (data ?? []).length > 0;
}

/** The links of these projects that can receive a post right now. */
export async function readPostableDiscordLinks(
  service: SupabaseClient,
  projectIds: string[],
): Promise<Array<DiscordLink & { channelId: string }>> {
  if (projectIds.length === 0) return [];
  const { data } = await service
    .from("project_discord_links")
    .select(COLUMNS)
    .in("project_id", projectIds)
    .not("channel_id", "is", null);
  return ((data ?? []) as LinkRow[])
    .map(toLink)
    .filter(
      (link): link is DiscordLink & { channelId: string } =>
        !!link.channelId && link.lastStatus !== "disconnected",
    );
}

export async function recordDiscordPost(
  service: SupabaseClient,
  projectId: string,
  status: DiscordLinkStatus,
): Promise<void> {
  const { error } = await service
    .from("project_discord_links")
    .update({ last_status: status, last_at: new Date().toISOString() })
    .eq("project_id", projectId);
  if (error) console.error("[discord] last_status update failed");
}
