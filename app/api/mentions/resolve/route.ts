import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { boundedText } from "@/lib/server/bounded-body";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import { isMentionLinkType } from "@/lib/mention-link";
import {
  MAX_MENTION_REFS,
  resolvedMentionsForReader,
  type MentionRef,
} from "@/lib/server/mention-access";
import { viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { resolvedMentionsForViewGuest } from "@/lib/server/view-share-board";
import { mentionGuestOfRequest, nameGuestMentions, resolvedMentionsForGuest } from "@/lib/server/share-mentions";

const NO_STORE = { "Cache-Control": "private, no-store" };
const MAX_BODY_BYTES = 32 * 1024;
const RESOLVES_PER_MINUTE = 600;

/**
 * POST /api/mentions/resolve — what the reader (signed in, or the guest of a share link) may see of the
 * mentions a text makes (MIN-734). Body: `{ refs: [{ type, id, meta? }] }`,
 * at most 200; `meta.project` names a skill's project (MIN-872). Answer: `{ mentions: [{ type, id, label, status? }] }`, where `label`
 * is the target's current label, or `null` when it is unknown, deleted or not
 * the reader's to see — the three are indistinguishable on purpose. An
 * objective the reader may see also carries its `status`, and an MCP
 * connection of a known service its `service`, for its logo, and a page its
 * `icon` and whether it is a `database`, for its glyph (MIN-879), and a
 * pull request its `prState`, for the color of its pill (MIN-906), and a
 * member the `seed` of their avatar, for their portrait (MIN-964), and an
 * issue its `issueStatus`, for its glyph (MIN-1006). See
 * lib/server/mention-access.ts.
 */
export async function POST(request: NextRequest) {
  // A share guest (MIN-1065) resolves what their link shows: members, the
  // link's other guests and the pages of the shared branch. A member on a
  // share link resolves as a member.
  // The guest of a shared board view (MIN-1060) resolves what the view shows,
  // whoever they are: the link reads the same for a member and a visitor.
  const shared = await viewShareGuestOfRequest(request, null);
  if (shared && !("guest" in shared) && !shared.otherTarget) return shared.response;
  const viewGuest = shared && "guest" in shared ? shared.guest : null;
  const guest = viewGuest ? null : await mentionGuestOfRequest(request);
  const auth = viewGuest || guest ? null : await getAuthedUser(request);
  if (auth && !auth.ok) return auth.response;
  const limited = rateLimitRefusal((viewGuest ?? guest)?.rateKey ?? auth!.user.id, "mention-resolve",
    { limit: RESOLVES_PER_MINUTE });
  if (limited) return limited;

  const text = await boundedText(request, MAX_BODY_BYTES);
  let body: unknown = null;
  try {
    body = text === null ? null : JSON.parse(text);
  } catch {
    body = null;
  }
  const raw = (body as { refs?: unknown } | null)?.refs;
  if (!Array.isArray(raw) || raw.length > MAX_MENTION_REFS) {
    return NextResponse.json({ error: "Invalid mentions" }, { status: 400, headers: NO_STORE });
  }
  const refs: MentionRef[] = [];
  for (const item of raw) {
    const { type, id, meta } = (item ?? {}) as { type?: unknown; id?: unknown; meta?: unknown };
    const project = (meta as { project?: unknown } | null | undefined)?.project;
    if (!isMentionLinkType(type) || typeof id !== "string" || id.length > 64 ||
        (project !== undefined && (typeof project !== "string" || project.length > 64))) {
      return NextResponse.json({ error: "Invalid mentions" }, { status: 400, headers: NO_STORE });
    }
    refs.push(typeof project === "string" ? { type, id, meta: { project } } : { type, id });
  }
  const tCommon = await getTranslations("Common");
  const guestLabel = (name: string) => tCommon("guestName", { name });
  return NextResponse.json({
    mentions: viewGuest
      ? await resolvedMentionsForViewGuest(viewGuest, refs)
      : guest
      ? await resolvedMentionsForGuest(guest, refs, guestLabel)
      : await nameGuestMentions(auth!.user.id,
          await resolvedMentionsForReader(auth!.user.id, refs), guestLabel),
  }, { headers: NO_STORE });
}
