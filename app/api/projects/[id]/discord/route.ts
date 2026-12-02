import { NextResponse, type NextRequest } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import {
  isDiscordFeedEvent,
  type DiscordFeedEvent,
  type DiscordSettings,
} from "@/lib/discord";
import { getAuthedUser } from "@/lib/server/api-auth";
import { oauthAppOrigin } from "@/lib/server/app-origin";
import {
  DISCORD_CALLBACK_PATH,
  discordInstallUrl,
  isDiscordConfigured,
  isDiscordId,
  leaveDiscordGuild,
  listDiscordChannels,
  readDiscordGuildName,
} from "@/lib/server/discord/api";
import {
  deleteDiscordLink,
  isDiscordGuildLinked,
  readDiscordLink,
  updateDiscordLink,
} from "@/lib/server/discord/link-store";
import { signGitLinkState } from "@/lib/server/git/link-state";
import { getProjectAccess } from "@/lib/server/project-access";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * The Discord server a project posts its issue activity to (MIN-948).
 * Owner only: a linked channel receives issue titles, which minddy keeps
 * encrypted at rest, so only the project's owner decides to send them out.
 */

type RouteContext = { params: Promise<{ id: string }> };

type Owner =
  | { response: NextResponse }
  | { userId: string; t: Awaited<ReturnType<typeof getTranslations<"ApiErrors">>> };

async function requireOwner(request: NextRequest, projectId: string): Promise<Owner> {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return { response: auth.response };
  const t = await getTranslations("ApiErrors");
  const access = await getProjectAccess(auth.user.id, projectId);
  if (!access) {
    return {
      response: NextResponse.json({ error: t("projectNotFound") }, { status: 404 }),
    };
  }
  if (!access.isOwner) {
    return { response: NextResponse.json({ error: t("ownerOnly") }, { status: 403 }) };
  }
  // Every method here reaches Discord with the instance's bot token.
  const refused = rateLimitRefusal(auth.user.id, "project-discord", { limit: 30 });
  if (refused) return { response: refused };
  return { userId: auth.user.id, t };
}

/** GET — `{ configured, link }`, with the server's name and channels read live. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const owner = await requireOwner(request, id);
  if ("response" in owner) return owner.response;

  if (!isDiscordConfigured()) {
    return NextResponse.json({ configured: false, link: null } satisfies DiscordSettings);
  }
  const link = await readDiscordLink(id);
  if (!link) {
    return NextResponse.json({ configured: true, link: null } satisfies DiscordSettings);
  }
  const [guild, channels] = await Promise.all([
    readDiscordGuildName(link.guildId),
    listDiscordChannels(link.guildId),
  ]);
  const reach =
    guild.state === "gone" || channels.state === "gone"
      ? "gone"
      : guild.state === "ok" && channels.state === "ok"
        ? "ok"
        : "unavailable";
  return NextResponse.json({
    configured: true,
    link: {
      reach,
      guildName: guild.state === "ok" ? guild.value : null,
      channelId: link.channelId,
      channels: channels.state === "ok" ? channels.value : [],
      events: link.events,
      lastStatus: link.lastStatus,
      lastAt: link.lastAt,
    },
  } satisfies DiscordSettings);
}

/** POST — `{ url }`: where to send the owner to add the bot to a server. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const owner = await requireOwner(request, id);
  if ("response" in owner) return owner.response;
  if (!isDiscordConfigured()) {
    return NextResponse.json(
      { error: owner.t("discordNotConfigured") },
      { status: 503 },
    );
  }
  const state = signGitLinkState({
    projectId: id,
    userId: owner.userId,
    provider: "discord",
    // Carries the owner's interface language to the callback: it becomes the
    // language of the messages posted to the channel.
    origin: await getLocale(),
  });
  return NextResponse.json({
    url: discordInstallUrl({
      state,
      redirectUri: `${oauthAppOrigin()}${DISCORD_CALLBACK_PATH}`,
    }),
  });
}

/** PATCH — `{ channel_id?, events? }`. */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const owner = await requireOwner(request, id);
  if ("response" in owner) return owner.response;
  const { t } = owner;

  let body: { channel_id?: unknown; events?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const link = await readDiscordLink(id);
  if (!link) {
    return NextResponse.json({ error: t("discordNotConnected") }, { status: 404 });
  }

  const patch: { channelId?: string | null; events?: DiscordFeedEvent[] } = {};
  if (body.channel_id !== undefined) {
    if (body.channel_id === null) {
      patch.channelId = null;
    } else {
      if (!isDiscordId(body.channel_id)) {
        return NextResponse.json({ error: t("discordChannelUnknown") }, { status: 400 });
      }
      // The channel must belong to the server this project is linked to, and
      // be one the bot can see: an id typed by hand could name any channel
      // the bot reaches through another project.
      const channels = await listDiscordChannels(link.guildId);
      if (channels.state !== "ok") {
        return NextResponse.json(
          { error: t("discordUnavailable") },
          { status: channels.state === "gone" ? 409 : 502 },
        );
      }
      if (!channels.value.some((channel) => channel.id === body.channel_id)) {
        return NextResponse.json({ error: t("discordChannelUnknown") }, { status: 400 });
      }
      patch.channelId = body.channel_id;
    }
  }
  if (body.events !== undefined) {
    if (!Array.isArray(body.events) || !body.events.every(isDiscordFeedEvent)) {
      return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
    }
    patch.events = [...new Set(body.events)];
  }
  await updateDiscordLink(id, patch);
  return NextResponse.json({ ok: true });
}

/** DELETE — forgets the server; the bot leaves it when no project uses it. */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const owner = await requireOwner(request, id);
  if ("response" in owner) return owner.response;

  const guildId = await deleteDiscordLink(id);
  if (guildId && isDiscordConfigured() && !(await isDiscordGuildLinked(guildId))) {
    await leaveDiscordGuild(guildId);
  }
  return NextResponse.json({ ok: true });
}
