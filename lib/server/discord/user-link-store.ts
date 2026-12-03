import "server-only";

import { getServiceClient } from "@/lib/supabase-service";

/**
 * The only module that reads or writes `discord_user_links` (MIN-948): which
 * minddy account a Discord user speaks for when they ask Numo in a channel.
 *
 * The table is reachable by the service role alone. A row is written only by
 * the account-link callback, where the session proves the minddy account and
 * Discord's OAuth2 answer proves the Discord account.
 */

/** The minddy account linked to this Discord user, if any. */
export async function readLinkedMinddyUser(
  discordUserId: string,
): Promise<string | null> {
  const { data, error } = await getServiceClient()
    .from("discord_user_links")
    .select("user_id")
    .eq("discord_user_id", discordUserId)
    .maybeSingle();
  if (error) throw new Error("discord user link read failed");
  return (data?.user_id as string | undefined) ?? null;
}

/** The Discord account linked to this minddy account, if any. */
export async function readLinkedDiscordUser(
  userId: string,
): Promise<{ discordUserId: string; linkedAt: string } | null> {
  const { data, error } = await getServiceClient()
    .from("discord_user_links")
    .select("discord_user_id, created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("discord user link read failed");
  return data
    ? {
        discordUserId: data.discord_user_id as string,
        linkedAt: data.created_at as string,
      }
    : null;
}

/**
 * Links the two accounts, one to one. Whatever either side was linked to
 * before is replaced: the person just proved both identities, so theirs is
 * the current word on each of them.
 */
export async function saveDiscordUserLink(params: {
  discordUserId: string;
  userId: string;
}): Promise<void> {
  const service = getServiceClient();
  const { error: clearError } = await service
    .from("discord_user_links")
    .delete()
    .or(`user_id.eq.${params.userId},discord_user_id.eq.${params.discordUserId}`);
  if (clearError) throw new Error("discord user link write failed");
  const { error } = await service
    .from("discord_user_links")
    .insert({ discord_user_id: params.discordUserId, user_id: params.userId });
  if (error) throw new Error("discord user link write failed");
}

export async function deleteDiscordUserLink(userId: string): Promise<void> {
  const { error } = await getServiceClient()
    .from("discord_user_links")
    .delete()
    .eq("user_id", userId);
  if (error) throw new Error("discord user link delete failed");
}
