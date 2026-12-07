import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PublicPageShell, PublicProjectHeading } from "@/components/public-page-shell";
import { ShareBoardShell } from "@/components/share-board-shell";
import { guestBoardConfig } from "@/lib/server/view-share-board";
import type { Locale } from "@/i18n/config";
import { appPageMetadata } from "@/lib/app-metadata";
import { publicTokenMetadata } from "@/lib/seo";
import { viewConfigOf } from "@/lib/view-filter";
import { getPublicShareByToken } from "@/lib/server/view-shares";
import { isShareUnlocked } from "@/lib/server/share-unlock";
import { lockedShareMetadata, openShareLink } from "@/lib/server/share-link";
import { SharePasswordForm } from "@/components/share-password-form";

/**
 * A board view shared by link (MIN-26). Anonymous: the token IS the
 * authorization, plus the unlock cookie for a password share.
 *
 * The page renders the application's own board in guest mode (MIN-1060,
 * components/share-board-shell.tsx). It hands the shell the link and the
 * view's columns; the issues come from the API, where the view's filters run
 * on the server so hidden issues never reach the visitor
 * (lib/server/view-share-board.ts).
 */

// Reads cookies and live share state on every request.
export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

// Deduped between generateMetadata and the page render.
const getShareContext = cache(getPublicShareByToken);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const [ctx, t, locale] = await Promise.all([
    getShareContext(token),
    getTranslations("PublicShare"),
    getLocale(),
  ]);
  // Unknown token → the page goes to 404: it bears the title, whatever
  // either that of the two paths (metadata of the road or the border
  // not-found) que Next retient.
  if (!ctx) {
    return { ...(await appPageMetadata("notFound")), robots: { index: false, follow: false } };
  }
  // Locked, the page says neither the name of the view nor that of the project — it
  // only says that it is locked, which the visitor already sees.
  if (!(await isShareUnlocked(ctx.share))) return lockedShareMetadata();
  const project = ctx.project.name;
  return publicTokenMetadata({
    title: `${ctx.view.name} · ${project}`,
    description: t("metaDescription", { project }),
    locale: locale as Locale,
  });
}

export default async function SharedViewPage({ params }: PageProps) {
  const { token } = await params;
  const ctx = await getShareContext(token);
  if (!ctx) notFound();
  const { view } = ctx;
  // Unlock state, the board's tabs and the visit count: the rules every
  // share link follows (lib/server/share-link.ts).
  const { unlocked, tabs } = await openShareLink({
    share: ctx.share, projectId: ctx.project.id, kind: "view", token,
  });

  return (
    <PublicPageShell
      fullHeight
      tabs={tabs}
      // The password gate shows nothing about the view, not even its name. On
      // the board, the project is already named by the tabs around it, and the
      // view by its own tab; a direct link names both.
      heading={
        unlocked || tabs.length > 0 ? (
          <PublicProjectHeading
            as="h1"
            project={ctx.project}
            trail={tabs.length === 0 ? view.name : undefined}
          />
        ) : undefined
      }
    >
      {unlocked ? (
        // Like the project page: the board brings its own side padding.
        <main className="min-h-0 flex-1 pt-3">
          {/* The real board in guest mode (MIN-1060). Only the link, the
              project's name and the view's columns are serialized here: the
              issues come from the API, which filters them by the view. */}
          <ShareBoardShell
            board={{
              token,
              project: {
                id: ctx.project.id,
                key: ctx.project.key,
                name: ctx.project.name,
                owner_id: ctx.project.owner_id,
                icon_url: ctx.project.icon_url,
                orb_seed: ctx.project.orb_seed,
              },
              viewId: view.id,
              config: guestBoardConfig(viewConfigOf(view)),
            }}
          />
        </main>
      ) : (
        <main className="flex flex-1 items-center justify-center p-6">
          <SharePasswordForm token={token} />
        </main>
      )}
    </PublicPageShell>
  );
}
