import { cache } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PublicPageShell, PublicProjectHeading } from "@/components/public-page-shell";
import type { Locale } from "@/i18n/config";
import { appPageMetadata } from "@/lib/app-metadata";
import { publicTokenMetadata } from "@/lib/seo";
import { publicCanonicalUrl } from "@/lib/public-url";
import { boardServesFeedback } from "@/lib/feedback/board-state";
import { getBoardByToken } from "@/lib/server/feedback/boards";
import {
  FEEDBACK_SESSION_COOKIE,
  getFeedbackSession,
  toPublicIdentity,
} from "@/lib/server/feedback/identity";
import { getPublicSiteTabs } from "@/lib/server/feedback/public-nav";
import { listMyFeedback } from "@/lib/server/feedback/queries";
import { HeaderIdentity } from "../header-identity";
import { MyFeedbackClient, type MyFeedbackItem } from "./me-client";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

const getBoardContext = cache(getBoardByToken);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const [ctx, t, locale] = await Promise.all([
    getBoardContext(token),
    getTranslations("PublicFeedback"),
    getLocale(),
  ]);
  const canonical = publicCanonicalUrl(
    `/f/${token}`,
    "/me",
  );
  // Board absent or deactivated → the page goes to 404: it bears the title,
  // and especially not a canonical to an unresponsive URL.
  if (!ctx || !boardServesFeedback(ctx.board)) {
    return { ...(await appPageMetadata("notFound")), robots: { index: false, follow: false } };
  }
  const project = ctx.project.name;
  return publicTokenMetadata({
    title: `${t("myFeedback")} · ${project}`,
    description: t("metaMineDescription", { project }),
    canonical,
    locale: locale as Locale,
  });
}

export default async function MyFeedbackPage({ params }: PageProps) {
  const { token } = await params;
  const ctx = await getBoardContext(token);
  if (!ctx || !boardServesFeedback(ctx.board)) notFound();
  const t = await getTranslations("PublicFeedback");
  const base = `/f/${token}`;

  const cookie = (await cookies()).get(FEEDBACK_SESSION_COOKIE)?.value;
  const [session, tabs] = await Promise.all([
    getFeedbackSession(ctx.board.id, cookie),
    getPublicSiteTabs({
      projectId: ctx.project.id,
      feedbackLabel: t("title"),
      untitledLabel: t("untitledPage"),
      current: { kind: "feedback" },
    }),
  ]);
  const [entries, identity] = await Promise.all([
    session
      ? listMyFeedback({ projectId: ctx.project.id, viewerId: session.user.id })
      : Promise.resolve<MyFeedbackItem[]>([]),
    toPublicIdentity(session),
  ]);

  return (
    <PublicPageShell
      tabs={tabs}
      // On the board the tab says where the visitor is; alone, the heading does.
      heading={
        <PublicProjectHeading
          as="h1"
          project={ctx.project}
          trail={tabs.length === 0 ? t("title") : undefined}
        />
      }
      actions={<HeaderIdentity token={token} basePath={base} identity={identity} />}
    >
      <main className="min-h-0 flex-1">
        <MyFeedbackClient
          token={token}
          basePath={base}
          project={{
            id: ctx.project.id,
            name: ctx.project.name,
            iconUrl: ctx.project.icon_url,
            orbSeed: ctx.project.orb_seed,
          }}
          identity={identity}
          entries={entries}
        />
      </main>
    </PublicPageShell>
  );
}
