import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { resolveGithubBotAvatar } from "@/lib/server/git/github-bot-avatar";

type RouteContext = { params: Promise<{ login: string }> };

/**
 * GET /api/forge-avatars/github/[login] → 302 to a GitHub App bot's avatar.
 *
 * Mirrored pull request comments and forge events keep the author's login
 * only. A person's portrait is `github.com/<login>.png`, but a bot's lives
 * under its App id, so this route looks it up once (see
 * lib/server/git/github-bot-avatar.ts) and redirects. Signed-in only: the
 * lookup is an outbound request. A miss answers 404 and the avatar falls back
 * to its generated portrait.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { login } = await params;
  const avatar = await resolveGithubBotAvatar(login);
  if (!avatar) {
    return NextResponse.json({ error: "Avatar not found" }, { status: 404 });
  }
  const response = NextResponse.redirect(avatar, 302);
  response.headers.set("Cache-Control", "private, max-age=86400");
  return response;
}
