import { NextResponse, type NextRequest } from "next/server";
import type { DiscordAccountLink } from "@/lib/discord";
import { getAuthedUser } from "@/lib/server/api-auth";
import { isDiscordConfigured } from "@/lib/server/discord/api";
import {
  deleteDiscordUserLink,
  readLinkedDiscordUser,
} from "@/lib/server/discord/user-link-store";

/**
 * The Discord account linked to the signed-in minddy account (MIN-948):
 * Numo answers that Discord account in a linked server, as this account.
 */

/** GET — `{ configured, linked, linkedAt }`. */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  if (!isDiscordConfigured()) {
    return NextResponse.json({
      configured: false,
      linked: false,
      linkedAt: null,
    } satisfies DiscordAccountLink);
  }
  const link = await readLinkedDiscordUser(auth.user.id);
  return NextResponse.json({
    configured: true,
    linked: !!link,
    linkedAt: link?.linkedAt ?? null,
  } satisfies DiscordAccountLink);
}

/** DELETE — unlinks; Numo then stops answering that Discord account. */
export async function DELETE(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  await deleteDiscordUserLink(auth.user.id);
  return NextResponse.json({ ok: true });
}
