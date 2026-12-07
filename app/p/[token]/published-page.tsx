import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { appPageMetadata } from "@/lib/app-metadata";
import { publicTokenMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { getPublicPageBundle } from "@/lib/server/page-publication";
import { cookies } from "next/headers";
import { isShareUnlocked } from "@/lib/server/share-unlock";
import { resolveShareGuest, shareGuestCookieName } from "@/lib/server/share-guests";
import { lockedShareMetadata, openShareLink } from "@/lib/server/share-link";
import { shareLiveTopic } from "@/lib/server/share-live";
import { ShareShell } from "@/components/pages/share-shell";
import { PublicPageShell, PublicProjectHeading } from "@/components/public-page-shell";
import { SharePasswordForm } from "@/components/share-password-form";

/**
 * A PUBLISHED PAGE (MIN-283), rendered for someone who does not have an account.
 *
 * Two routes rely on this file: `/p/[token]` (the page that the link
 * designates) and `/p/[token]/[pageId]` (a page of its branch, when the
 * publication includes subpages). A single rendering for both — the
 * The difference lies in an identifier, not in a screen.
 *
 * **Nothing to add to `lib/public-routes.ts`, and this is deliberate**: one page
 * published is not a public page of the SITE. It does not have content held by
 * us, no `lastModified` in hand, no space for the sitemap, and it carries
 * `noindex` unless expressly requested. The question therefore does not arise.
 */

/** Deduplicated between `generateMetadata` and rendering. */
const bundleOf = cache(getPublicPageBundle);

export async function publishedPageMetadata(
  token: string,
  pageId?: string
): Promise<Metadata> {
  const [bundle, t, locale] = await Promise.all([
    bundleOf(token, pageId),
    getTranslations("PublicPage"),
    getLocale(),
  ]);
  if (!bundle) {
    return {
      ...(await appPageMetadata("notFound")),
      robots: { index: false, follow: false },
    };
  }
  // Locked, the page says neither its title nor the name of the project — only
  // that it is locked, which the visitor already sees.
  if (!(await isShareUnlocked(bundle.share))) return lockedShareMetadata();

  const title = bundle.page.title || t("untitled");
  // `publicTokenMetadata` sets `noindex`, and nothing removes it: publishing is not
  // not reference, and it is not even an option (see the migration
  // `page_shares_no_indexing`). An index removal is not undone with a click.
  return publicTokenMetadata({
    title: `${title} · ${bundle.project.name}`,
    description: t("metaDescription", { project: bundle.project.name }),
    canonical: `${SITE_URL}/p/${token}${pageId ? `/${pageId}` : ""}`,
    locale: locale as Locale,
  });
}

export async function PublishedPage({
  token,
  pageId,
}: {
  token: string;
  pageId?: string;
}) {
  const bundle = await bundleOf(token, pageId);
  if (!bundle) notFound();

  const { unlocked, tabs } = await openShareLink({
    share: bundle.share, projectId: bundle.project.id, kind: "page", token,
  });
  if (!unlocked) {
    return (
      // Locked, a direct link names nothing. On the board the project is
      // already named by the tabs around it.
      <PublicPageShell
        tabs={tabs}
        heading={tabs.length > 0 ? <PublicProjectHeading project={bundle.project} /> : undefined}
      >
        <main className="flex flex-1 items-center justify-center p-6">
          <SharePasswordForm token={token} />
        </main>
      </PublicPageShell>
    );
  }

  // Every link opens the page surface itself, the one members use, as a guest
  // (MIN-1065): a database is its table and a page keeps its header, whatever
  // the link grants. A link open to anyone reads; so does a protected link
  // until its guest gives the name commenting or editing takes.
  const access = bundle.share.level === "password" ? bundle.share.access : "read";
  const session = access === "read" ? null : await resolveShareGuest(bundle.share,
    (await cookies()).get(shareGuestCookieName(token))?.value);
  return (
    // Full height: the page surface scrolls inside its own frame, as in the
    // application, whose document never scrolls.
    <PublicPageShell fullHeight tabs={tabs} heading={<PublicProjectHeading project={bundle.project} />}>
      <ShareShell
        share={{
          token,
          projectId: bundle.project.id,
          rootPageId: bundle.root.id,
          includeChildren: bundle.share.include_children,
          access,
          guest: session ? { id: session.id, name: session.name } : null,
          liveTopic: shareLiveTopic(bundle.share),
        }}
        pageId={bundle.page.id}
      />
    </PublicPageShell>
  );
}
