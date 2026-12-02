import { NextResponse, type NextRequest } from "next/server";
import { projectPath } from "@/lib/app-urls";
import { supportedLocaleForTag } from "@/i18n/config";
import { oauthAppOrigin } from "@/lib/server/app-origin";
import {
  DISCORD_CALLBACK_PATH,
  exchangeDiscordInstallCode,
  isDiscordConfigured,
  leaveDiscordGuild,
} from "@/lib/server/discord/api";
import {
  isDiscordGuildLinked,
  saveDiscordGuild,
} from "@/lib/server/discord/link-store";
import {
  readForgeCallbackSession,
  sessionMatchesState,
} from "@/lib/server/git/callback-session";
import { verifyGitLinkState } from "@/lib/server/git/link-state";
import { getProjectAccess } from "@/lib/server/project-access";

/**
 * GET /api/discord/callback — where Discord returns an owner after they added
 * the bot to a server (MIN-948).
 *
 * Same two proofs as the forge callbacks (MIN-324): the signed `state` says
 * which project the installation is for, the SESSION says who is returning.
 * Then the code exchange says which server: the `guild_id` query parameter is
 * a hint anyone can edit, so it is never read.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = oauthAppOrigin();
  const { userId: sessionUserId, applyCookies } =
    await readForgeCallbackSession(request);
  const redirect = (path: string) =>
    applyCookies(NextResponse.redirect(new URL(path, origin)));

  const state = verifyGitLinkState(searchParams.get("state"));
  if (!state || state.provider !== "discord") return redirect("/home");

  const base = `${projectPath(state.projectId, "settings")}?tab=integrations`;
  if (!isDiscordConfigured() || !sessionMatchesState(sessionUserId, state.userId)) {
    return redirect(`${base}&discord=error`);
  }
  const code = searchParams.get("code");
  // No code: the owner closed Discord's consent screen. Nothing went wrong.
  if (!code) return redirect(base);

  try {
    // Ownership is checked again: the state is 15 minutes old at most, and a
    // project can change hands in that time.
    const access = await getProjectAccess(state.userId, state.projectId);
    if (!access?.isOwner) return redirect(`${base}&discord=error`);

    const installed = await exchangeDiscordInstallCode({
      code,
      redirectUri: `${origin}${DISCORD_CALLBACK_PATH}`,
    });
    if (!installed) return redirect(`${base}&discord=error`);

    const { previousGuildId } = await saveDiscordGuild({
      projectId: state.projectId,
      guildId: installed.guildId,
      userId: state.userId,
      locale: supportedLocaleForTag(state.origin) ?? "en",
    });
    if (previousGuildId && !(await isDiscordGuildLinked(previousGuildId))) {
      await leaveDiscordGuild(previousGuildId);
    }
    return redirect(`${base}&discord=connected`);
  } catch {
    console.error("[discord/callback] failed");
    return redirect(`${base}&discord=error`);
  }
}
