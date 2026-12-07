import "server-only";

import type { Metadata } from "next";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/config";
import type { PublicSiteTab } from "@/lib/feedback/types";
import { publicTokenMetadata } from "@/lib/seo";
import { getPublicSiteTabs } from "@/lib/server/feedback/public-nav";
import { clientIpFromHeaders } from "@/lib/server/request-ip";
import { recordShareVisit } from "@/lib/server/share-stats";
import { isShareUnlocked, type UnlockableShare } from "@/lib/server/share-unlock";
import type { ShareLinkKind } from "@/lib/share-link-path";

/**
 * Opening a share link, the same way whatever it shares and however the
 * visitor got there: typed address, a tab of the collaboration board, a link
 * in a message (MIN-1060).
 *
 * `/share/[token]` and `/p/[token]` render different surfaces, a board and a
 * page, but the rules around them are one: whether the visitor has unlocked
 * the link, which tabs sit above it, when a visit counts, and what a locked
 * link says about itself. They are written here once, and both routes call
 * them.
 */

export interface OpenedShareLink {
  /** False: render the password form, and nothing about the target. */
  unlocked: boolean;
  /** The collaboration board's tabs; empty for a link that is off the board. */
  tabs: PublicSiteTab[];
}

export async function openShareLink(input: {
  share: UnlockableShare & { id: string };
  projectId: string;
  kind: ShareLinkKind;
  token: string;
}): Promise<OpenedShareLink> {
  const [unlocked, tFeedback] = await Promise.all([
    isShareUnlocked(input.share),
    getTranslations("PublicFeedback"),
  ]);
  const tabs = await getPublicSiteTabs({
    projectId: input.projectId,
    feedbackLabel: tFeedback("title"),
    untitledLabel: tFeedback("untitledPage"),
    current: { kind: input.kind, shareToken: input.token },
  });
  // One rendered view of the link, counted after the response (MIN-1065).
  // The password form is not a visit.
  if (unlocked) recordShareVisit(input.share.id, clientIpFromHeaders(await headers()));
  return { unlocked, tabs };
}

/**
 * The metadata of a link the visitor has not unlocked: it says neither the
 * name of what it protects nor the project's, only that it is locked.
 */
export async function lockedShareMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations("PublicShare"), getLocale()]);
  return publicTokenMetadata({
    title: t("protectedTitle"),
    description: t("metaProtectedDescription"),
    locale: locale as Locale,
  });
}
