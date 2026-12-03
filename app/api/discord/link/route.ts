import { NextResponse, type NextRequest } from "next/server";
import { oauthAppOrigin } from "@/lib/server/app-origin";
import {
  DISCORD_ACCOUNT_STATE,
  DISCORD_CALLBACK_PATH,
  discordAccountLinkUrl,
  isDiscordConfigured,
} from "@/lib/server/discord/api";
import { DISCORD_ACCOUNT_LINK_PATH } from "@/lib/server/discord/numo-mention";
import { readForgeCallbackSession } from "@/lib/server/git/callback-session";
import {
  ACCOUNT_CONNECT_PROJECT,
  signGitLinkState,
} from "@/lib/server/git/link-state";

/**
 * GET /api/discord/link — where a person links their Discord account to
 * their minddy account (MIN-948). Numo posts this address to a Discord
 * author it does not know, and the account settings open it too.
 *
 * The address carries nothing about anyone. The session says which minddy
 * account is linking; Discord's own sign-in, next, says which Discord account.
 * A link cannot therefore be made for somebody else's Discord account.
 */
export async function GET(request: NextRequest) {
  const origin = oauthAppOrigin();
  const { userId, applyCookies } = await readForgeCallbackSession(request);
  const redirect = (target: string) =>
    applyCookies(NextResponse.redirect(new URL(target, origin)));

  if (!isDiscordConfigured()) return redirect("/settings?tab=numo&discord=error");
  if (!userId) {
    return redirect(`/login?redirect=${encodeURIComponent(DISCORD_ACCOUNT_LINK_PATH)}`);
  }
  return redirect(
    discordAccountLinkUrl({
      state: signGitLinkState({
        projectId: ACCOUNT_CONNECT_PROJECT,
        userId,
        provider: DISCORD_ACCOUNT_STATE,
      }),
      redirectUri: `${origin}${DISCORD_CALLBACK_PATH}`,
    }),
  );
}
